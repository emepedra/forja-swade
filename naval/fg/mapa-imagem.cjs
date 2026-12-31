'use strict';

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { createHash } = require('node:crypto');

const types = { '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp' };
const manual = new Map();
let lastDb, lastImage;
const failure = reason => ({ ok:false, reason, fallbackManual:true });
function check(condition, reason = 'invalid-path') {
  if (!condition) throw Object.assign(new Error(reason), { reason });
}
function limit(n = 8 * 1024 * 1024) {
  check(Number.isSafeInteger(n) && n > 0, 'invalid-limit');
  return n;
}
function safe(name, single = false) {
  const parts = name.replaceAll('\\','/').split('/');
  check(!single || parts.length === 1);
  for (const p of parts) check(p && !/[<>:"|?*\x00-\x1f]|[. ]$/.test(p) &&
    !/^(con|nul|prn|aux|com\d|lpt\d)(\.|$)/i.test(p));
  return parts.join('/');
}
function locate(root, relative) {
  const candidate = path.join(root, safe(relative));
  try {
    const filePath = fs.realpathSync(candidate);
    const rel = path.relative(root, filePath);
    check(rel && !path.isAbsolute(rel) && rel !== '..' && !rel.startsWith('..'+path.sep));
    const stat = fs.statSync(filePath);
    check(stat.isFile());
    return { filePath, size:stat.size, mtimeMs:stat.mtimeMs,
      key:JSON.stringify([filePath, stat.mtimeMs, stat.size]) };
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
}
function read(fd, pos, length) {
  const b = Buffer.alloc(length);
  check(fs.readSync(fd,b,0,length,pos) === length, 'short-read');
  return b;
}
function opened(file, fn) {
  const fd = fs.openSync(file.filePath,'r');
  try {
    const s = fs.fstatSync(fd);
    check(s.size === file.size && s.mtimeMs === file.mtimeMs, 'changed');
    return fn(fd);
  } finally { fs.closeSync(fd); }
}

// Walk only the selected record. Nested <image> tags cannot end it early.
function metadata(db, id) {
  const key = db.key + id;
  if (lastDb?.key === key) return structuredClone(lastDb.value);
  const bytes = fs.readFileSync(db.filePath);
  const xml = bytes.toString(/encoding=["']iso-8859-1/i.test(bytes.toString('ascii',0,150)) ? 'latin1':'utf8');
  const stack = [], fields = {};
  let active = false, occludersCount = 0, closed = false;
  for (const [token] of xml.matchAll(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<[^>]*>|[^<]+/g)) {
    if (/^<[?!]/.test(token) && !token.startsWith('<![CDATA[')) continue;
    if (token.startsWith('</')) {
      const name = stack.pop();
      check(name === token.slice(2,-1).trim(),'invalid-xml');
      if (active && name === id && stack.at(-1) === 'image') { closed = true; break; }
    } else if (token.startsWith('<') && !token.startsWith('<!')) {
      const name = /^<([^\s/>]+)/.exec(token)?.[1];
      if (name === id && stack.at(-1) === 'image' && stack.length <= 2) active = true;
      if (active && stack.at(-1) === 'occluders') occludersCount++;
      if (!token.endsWith('/>')) stack.push(name);
      else if (active && name === id) break;
    } else if (active) {
      const field = stack.at(-1);
      if (!['bitmap','gridsize','gridoffset','width','height'].includes(field)) continue;
      const value = token.startsWith('<!') ? token.slice(9,-3) :
        token.replace(/&(amp|lt|gt|quot|apos|#x[\da-f]+|#\d+);/gi, (_,s) =>
          s[0] === '#' ? String.fromCodePoint(Number(s.slice(1).replace(/^x/,'0x'))) :
          ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"})[s]);
      if (value.trim()) fields[field] ||= value.trim();
    }
  }
  check(closed && fields.bitmap,'not-found');
  const offset = fields.gridoffset?.split(/[\s,]+/).map(Number);
  const number = s => Number.isFinite(+s) && +s > 0 ? +s : null;
  const value = { bitmap:fields.bitmap, gridSize:number(fields.gridsize),
    gridOffset:offset?.length === 2 && offset.every(Number.isFinite) ? {x:offset[0],y:offset[1]} : null,
    widthHint:number(fields.width), heightHint:number(fields.height), occludersCount };
  lastDb = {key,value:structuredClone(value)};
  return value;
}

// Standard single-volume ZIP. Read the tail, directory and one member only.
function member(fd, size, entry, max) {
  const valid = c => check(c,'invalid-zip');
  const tail = read(fd, Math.max(0,size-65557), Math.min(65557,size));
  let end = tail.length - 22;
  while (end >= 0 && (tail.readUInt32LE(end) !== 0x06054b50 ||
    end + 22 + tail.readUInt16LE(end+20) !== tail.length)) end--;
  valid(end >= 0 && tail.readUInt32LE(end+4) === 0);
  const start = tail.readUInt32LE(end+16), length = tail.readUInt32LE(end+12);
  valid(length <= 16*1024*1024 && start+length <= size-tail.length+end);
  const dir = read(fd,start,length);
  for (let i=0; i<length;) {
    valid(i+46 <= length && dir.readUInt32LE(i) === 0x02014b50);
    const n = dir.readUInt16LE(i+28);
    const next = i+46+n+dir.readUInt16LE(i+30)+dir.readUInt16LE(i+32);
    valid(next <= length);
    const name = dir.subarray(i+46,i+46+n);
    if (name.toString().replaceAll('\\','/') !== entry) { i=next; continue; }
    check(!(dir.readUInt16LE(i+8)&1),'vault-encrypted');
    const method = dir.readUInt16LE(i+10), packed = dir.readUInt32LE(i+20);
    const raw = dir.readUInt32LE(i+24), pos = dir.readUInt32LE(i+42);
    check(raw <= max && packed <= max + Math.ceil(max/100) + 1024,'too-large');
    const h = read(fd,pos,30);
    valid(h.readUInt32LE() === 0x04034b50 && h.readUInt16LE(8) === method &&
      h.readUInt16LE(26) === n && read(fd,pos+30,n).equals(name));
    const data = pos+30+n+h.readUInt16LE(28);
    valid(data+packed <= start && (method === 0 || method === 8));
    const compressed = read(fd,data,packed);
    const b = method === 8 ? zlib.inflateRawSync(compressed,{maxOutputLength:max}) : compressed;
    valid(b.length === raw && zlib.crc32(b) === dir.readUInt32LE(i+16));
    return b;
  }
  check(false,'not-found');
}

function resolveMapImage({fgDataDir,campaignName,mapPath,maxBytes}) {
  try {
    const id = /^image\.(id-\d+)\.image$/.exec(mapPath)?.[1];
    check(id && fgDataDir);
    const root = fs.realpathSync(fgDataDir);
    const base = 'campaigns/'+safe(campaignName,true)+'/';
    const db = locate(root,base+'db.xml');
    check(db,'not-found');
    const {bitmap,...meta} = metadata(db,id);
    const [raw,mod,...extra] = bitmap.split('@');
    check(!extra.length);
    if (mod !== undefined) safe(mod,true);
    const entry = safe(raw), ext = path.extname(entry).toLowerCase();
    const mime = types[ext], max = limit(maxBytes);
    check(mime,'unsupported-type');
    // O FG Unity grava mapas importados da campanha como campaign/images/...
    // Esse prefixo aponta só para esta campanha; nunca caia no catálogo global.
    if (/^campaign\//i.test(entry)) {
      check(mod === undefined && /^campaign\/images\/.+/i.test(entry));
      const relative = entry.replace(/^campaign\//i,'');
      const file = locate(root,base+relative);
      check(file,'not-found');
      const campaignRoot = fs.realpathSync(path.join(root,base));
      const within = path.relative(campaignRoot,file.filePath);
      check(within && !path.isAbsolute(within) && within !== '..' && !within.startsWith('..'+path.sep));
      check(path.extname(file.filePath).toLowerCase() === ext);
      check(file.size <= max,'too-large');
      return {ok:true,...file,...meta,mime,source:'campaign'};
    }
    const image = entry.replace(/^images\//i,'');
    for (const [source,relative] of [['campaign',base+'images/'+image],['campaign',base+entry],['global','images/'+image]]) {
      const file = locate(root,relative);
      if (!file) continue;
      check(path.extname(file.filePath).toLowerCase() === ext);
      check(file.size <= max,'too-large');
      return {ok:true,...file,...meta,mime,source};
    }
    if (mod) {
      const file = locate(root,'modules/'+mod+'.mod');
      if (file) {
        check(path.extname(file.filePath).toLowerCase() === '.mod');
        const key = JSON.stringify([file.key,entry]);
        const buffer = lastImage?.key === key ? lastImage.buffer :
          opened(file,fd=>member(fd,file.size,entry,max));
        check(buffer.length <= max,'too-large');
        return {ok:true,...file,...meta,key,mime,source:'module',buffer:Buffer.from(buffer)};
      }
      if (locate(root,'vault/'+mod+'.dat') || locate(root,'modules/'+mod+'.dat')) return failure('vault-encrypted');
    }
    return failure('not-found');
  } catch(e) { return failure(e.reason || 'not-found'); }
}

function signature(b,mime) {
  switch (mime) {
    case 'image/png': return b.length >= 24 && b.toString('hex',0,8) === '89504e470d0a1a0a' &&
      b.toString('latin1',12,16) === 'IHDR';
    case 'image/jpeg': return b.toString('hex',0,3) === 'ffd8ff';
    case 'image/webp': return b.toString('latin1',0,4) === 'RIFF' && b.toString('latin1',8,12) === 'WEBP';
    default: return false;
  }
}
function payload(buffer,mime,source) {
  const etag = createHash('sha256').update(buffer).digest('hex').slice(0,24);
  const png = mime === 'image/png' && signature(buffer,mime);
  return {ok:true,buffer,mime,source,etag,widthHint:png?buffer.readUInt32BE(16):null,
    heightHint:png?buffer.readUInt32BE(20):null,gridSize:null,gridOffset:null,occludersCount:0};
}
function copy(p,max) {
  return p.buffer.length > max ? failure('too-large') : {...p,buffer:Buffer.from(p.buffer),
    gridOffset:p.gridOffset && {...p.gridOffset}};
}
function manualPayload(mapPath, data) {
  const {buffer,mime,maxBytes} = data || {};
  if (!/^image\.id-\d+\.image$/.test(mapPath) || !Buffer.isBuffer(buffer) || !buffer.length ||
    !Object.values(types).includes(mime)) return failure('unsupported-type');
  if (maxBytes !== undefined && (!Number.isSafeInteger(maxBytes) || maxBytes <= 0)) return failure('invalid-limit');
  const max = limit(maxBytes);
  if (buffer.length > max) return failure('too-large');
  if (!signature(buffer,mime)) return failure('unsupported-type');
  return payload(Buffer.from(buffer),mime,'manual');
}
function setManualMapImage(mapPath, data) {
  if (typeof mapPath === 'object') { data = mapPath; mapPath = data.mapPath; }
  if (data === null) return manual.delete(mapPath);
  const p=manualPayload(mapPath,data);
  if(!p.ok)return p;
  manual.set(mapPath,p);
  return getManualMapImage(mapPath);
}
function getManualMapImage(mapPath) {
  const p = manual.get(mapPath);
  return p ? copy(p,Infinity) : null;
}
function loadMapImagePayload(options) {
  try {
    const max = limit(options.maxBytes);
    const override = manual.get(options.mapPath);
    if (override) return copy(override,max);
    const r = resolveMapImage(options);
    if (!r.ok) return r;
    if (lastImage?.key !== r.key) {
      const buffer = r.buffer || opened(r,fd=>read(fd,0,r.size));
      lastImage = {key:r.key,...payload(buffer,r.mime,r.source)};
    }
    const {key,...p} = lastImage;
    return copy({...p,source:r.source,gridSize:r.gridSize,gridOffset:r.gridOffset,
      occludersCount:r.occludersCount,widthHint:r.widthHint ?? p.widthHint,
      heightHint:r.heightHint ?? p.heightHint},max);
  } catch(e) { return failure(e.reason || 'read-error'); }
}
module.exports = {resolveMapImage,loadMapImagePayload,setManualMapImage,getManualMapImage,manualPayload};
