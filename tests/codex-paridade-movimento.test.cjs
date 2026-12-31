'use strict';
// M01–M18. Sem rede ou escrita. HTTP e Firebase simulados, sem runtime FG.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const { EventEmitter } = require('node:events');
const { request, receipt } = require('../naval/fg-movimento-ui.js');
const { parseSnapshot, parseAck, validate, createMovement } = require('../naval/fg/movimento.cjs');
const G = require('../naval/mestre-regras.js');
const F = require('../personagem/ficha-fg.js');
const source = name => fs.readFileSync(path.join(__dirname, '../naval/fg', name), 'utf8');
const rows = ['M~ilha~120~60~5','M~barco~5~6~-',
  'C~g1.id-1~41~0~ilha~7~10~15~1','C~g2.id-1~42~1~ilha~8~23~24~1',
  'C~g3.id-1~43~0~-~-~-~-~1','C~g4.id-1~44~0~-~-~-~-~0','C~g5.id-1~45~1~barco~2~1~1~1'].join(',');
const s = parseSnapshot(rows);
const dest = { x:0, y:59.99 };
const move = request(s,'g1.id-1','ilha','g2.id-1',dest);

test('M06 NPC e PJ com sufixos iguais preservam CT inteiro, origem e referência', () => {
  assert.deepEqual(move, {op:'move',ct:'g1.id-1',map:'ilha',reference:'g2.id-1',tokenId:'7',fromX:10,fromY:15,...dest});
  assert.equal(validate(move,s),null);
  const back = request(s,'g2.id-1','ilha','g1.id-1',dest);
  assert.equal(back.tokenId,'8');
  assert.equal(validate(back,s),null);
});
test('M07 colocar NPC exige imagem e ausência de token, inclusive em outro mapa', () => {
  const place = request(s,'g3.id-1','ilha',null,dest);
  assert.deepEqual(place,{op:'place',ct:'g3.id-1',map:'ilha',...dest});
  assert.equal(validate(place,s),null);
  for (const ct of ['g4.id-1','g5.id-1','g1.id-1','ausente']) assert.ok(validate({...place,ct},s));
  assert.throws(()=>request(s,'g4.id-1','ilha',null,dest), /imagem/);
});
test('M08 medir ignora destino e exige outro token visível no mesmo mapa', () => {
  const measure = request(s,move.ct,move.map,move.reference);
  assert.deepEqual(measure,{op:'measure',ct:move.ct,map:move.map,reference:move.reference});
  assert.equal(validate(measure,s),null);
  for (const reference of [undefined,move.ct,'g3.id-1','g5.id-1','oculto']) {
    assert.throws(()=>request(s,move.ct,move.map,reference));
    assert.ok(validate({...measure,reference},s));
  }
});
test('M09 ponte rejeita campos extras, tipos incorretos, limites e origem desatualizada', () => {
  for (const change of [{x:120},{y:60},{x:-1},{x:NaN},{y:Infinity},{y:'1'},{ct:[move.ct]},
    {tokenId:7},{tokenId:'8'},{map:'fechado'},{op:'quit'},{fromY:15.02},{reference:[]},{extra:1}])
    assert.ok(validate({...move,...change},s),JSON.stringify(change));
  assert.equal(validate({...move,fromY:15.009},s),null);
  assert.throws(()=>request(s,move.ct,move.map,null,{x:10,y:15}),/já está/);
});
test('M10 limite observado de 120 linhas pode excluir todos os mapas ordenados pelo Lua', () => {
  const many = Array.from({length:120},(_,i)=>'C~ct.'+i+'~41~1~ilha~'+i+'~10~10~1');
  const snapshot = parseSnapshot([...many,'M~ilha~120~60~5'].join(','));
  assert.equal(snapshot.tokens.length,120);
  assert.equal(snapshot.maps.length,0);
  assert.ok(validate({...move,ct:'ct.7'},snapshot));
});

// Chama o handler real, troca apenas transporte, relógio (via ttl) e callbacks do painel.
function fixture(ttl=15000) {
  let active = true, state;
  const m = createMovement({delay:0,ttl,cli:false,activePanel:id=>active&&id==='painel',publish:x=>{state=x}});
  function http(url,body,panel,headers={}) {
    const req=Object.assign(new EventEmitter(),{url,method:body?'POST':'GET',socket:{remoteAddress:'127.0.0.1'},
      headers:{host:'localhost:47841',...headers}});
    return new Promise(resolve=>{
      let status;
      m.handle(req,{writeHead:n=>{status=n},end:data=>resolve({status,data:data.startsWith('MPM1;')?data:JSON.parse(data)})},47841,panel);
      if(body){req.emit('data',JSON.stringify(body));req.emit('end')}
    });
  }
  return {http,post:()=>http('/painel-movimento',move,'painel'),drop:()=>{active=false},state:()=>state,
    poll:(ack='',snapshot=rows)=>http('/movimento/fg/poll?'+new URLSearchParams({s:snapshot,a:ack}))};
}
test('M11 campanha bloqueia CLI, origem de browser no poll, painel offline e sessão perdida',async()=>{
  const f=fixture();
  assert.equal((await f.post()).status,409);
  assert.equal((await f.http('/movimento/fg/poll',null,null,{origin:'https://invalid.example'})).status,403);
  await f.poll();
  assert.equal((await f.http('/movimento/command',move,null,{'x-mp-poc':'movimento-v1'})).status,403);
  f.drop();
  assert.equal((await f.post()).status,403);
});
test('M12 somente um envio, ACK precoce e alheio ignorados, retorno numérico ao painel',async()=>{
  const f=fixture();
  await f.poll();
  const r=await f.post(), id=r.data.id;
  assert.equal(r.status,202);
  assert.equal((await f.post()).status,409);
  const ack='A~'+id+'~ok~10~15~0~59.99~8~4';
  assert.equal((await f.poll(ack)).data,'MPM1;move~'+id+'~g1.id-1~ilha~7~10~15~0~59.99~g2.id-1');
  assert.equal(f.state().pending,id);
  const wrong=(id[0]==='0'?'1':'0')+id.slice(1);
  assert.equal((await f.poll(ack.replace(id,wrong))).data,'MPM1;');
  assert.equal(f.state().pending,id);
  await f.poll(ack);
  assert.equal(f.state().pending,undefined);
  assert.deepEqual(f.state().last.after,dest);
  assert.match(receipt(f.state().last),/8 para 4/);
});
for (const cause of ['posição alterada','painel desligado','timeout']) test('M13 sem reenvio após '+cause,async()=>{
  const f=fixture(cause==='timeout'?-1:15000);
  await f.poll();
  const {data:{id}}=await f.post();
  if(cause==='painel desligado') f.drop();
  const snap=cause==='posição alterada'?rows.replace('~10~15~','~11~15~'):rows;
  assert.equal((await f.poll('',snap)).data,'MPM1;');
  assert.equal(f.state().last.id,id);
  assert.equal(f.state().last.code,cause==='timeout'?'timeout':'cancelled');
  await f.poll('A~'+id+'~ok~10~15~0~59.99~8~4');
  assert.notEqual(f.state().last.code,'ok');
  assert.match(receipt(f.state().last),/Sem confirmação/);
});
test('M14 diagnóstico de produto — ACK ok sem coordenadas ainda produz confirmação com null',()=>{
  const ack=parseAck('A~0123456789abcdef~ok~-~-~-~-~-~-');
  assert.deepEqual(ack.after,{x:null,y:null});
  assert.match(receipt(ack),/confirmou.*null, null/);
  assert.equal(parseAck('A~x~ok~-~-~-~-~-~-'),null);
});

const npcId='a'.repeat(32), sceneId='b'.repeat(32);
function npcs(n) {
  const window={}, posts=[],writes=[];
  vm.runInNewContext(source('npcs.js'),{window,ForjaFichaFG:F,ForjaMestreRegras:G});
  const bridge=window.PonteNpcs;
  bridge.open({room:'sala',online:()=>false,alive:()=>false,stamp:5,
    post:async(url,{lines})=>posts.push({url,lines}),db:{ref:p=>({
      on:(_,cb)=>cb({val:()=>({[sceneId]:{name:'Mar',npcs:{[npcId]:n}}})}),
      set:async v=>writes.push([p,v]),off:()=>{}
    })}});
  return {bridge,posts,writes};
}
for (const wild of [true,false]) for (const faction of ['friend','foe'])
  test('M01–03 fila simulada '+faction+' '+(wild?'Wild Card':'Extra')+' e recibo por ID',()=>{
    const {bridge,posts,writes}=npcs({name:'Eco',go:1,count:3,wild,faction,skills:'Lutar d8+1',attrs:Object.fromEntries(G.ATTRS.map(a=>[a,6]))});
    bridge.refresh();
    assert.equal(posts.length,1);
    assert.equal(posts[0].url,'/npcs');
    const parts=posts[0].lines[0].split('~');
    assert.deepEqual(parts.slice(0,5),['P',npcId,sceneId,F.enc('Mar'),'3']);
    const fields=Object.fromEntries(parts[5].split(';').map(s=>{const [k,,v]=s.split(':');return [k,v]}));
    assert.equal(fields.wildcard,wild?'1':'0');
    assert.equal(fields.faction,faction==='friend'?'friend':undefined);
    assert.deepEqual([fields.parry,fields.toughness,fields.pace],['6','5','6']);
    assert.deepEqual(parts[6].split(':'),[F.enc('Fighting'),'d8','1',F.enc('reference.skills.fighting'+F.BOOK)]);
    bridge.made('desconhecido');bridge.made(npcId);
    assert.deepEqual(writes,[['forjaNaval/master/sala/scenes/'+sceneId+'/npcs/'+npcId+'/made',5]]);
    bridge.made(npcId); // sem eco do Firebase entre ACKs
    assert.equal(writes.length,2,'diagnóstico M03 — ACK duplicado repete set antes do eco');
    bridge.close();
  });
test('M03 sem go ou já feito não entra na fila',()=>{
  for(const n of [{},{go:1,made:2}]) {
    const f=npcs(n);
    assert.deepEqual(f.posts,[]);
    f.bridge.close();
  }
});

// stagePackage real com fs virtual. Apenas o XML e Lua vêm do disco.
// Todos os outros arquivos do pacote são marcadores, inclusive a configuração.
function stage(config) {
  const files = new Map(),mod={exports:{}};
  const fake = {
    existsSync:()=>config!==undefined, mkdirSync:()=>{},
    writeFileSync:(file,bytes)=>files.set(path.basename(file),bytes),
    readFileSync(file) {
      if(path.basename(file)==='firebase-config.js')return 'window.FORJA_NAVAL_FIREBASE='+JSON.stringify(config)+';';
      if(file.endsWith('.lua')||file.endsWith('extension.xml')) return fs.readFileSync(file);
      return Buffer.from('fixture');
    }
  };
  vm.runInNewContext(source('pacote.cjs'),{module:mod,Buffer,URL,require:n=>n==='node:fs'?fake:require(n)});
  const manifest=mod.exports.stagePackage({root:path.resolve(__dirname,'..'),out:'virtual'});
  return {files,manifest};
}
test('M16 sem configuração não gera pacote e rejeita campo desconhecido',()=>{
  for(const value of [undefined,null]) assert.equal(stage(value).files.size,0);
  assert.throws(()=>stage({extra:true}),/não previstos/);
});
test('M17 pacote em memória contém manifesto, XML e todos os scripts registrados recuperáveis',t=>{
  const config=Object.fromEntries(['apiKey','appId','authDomain','databaseURL','projectId','storageBucket'].map(k=>[k,'fixture']));
  const {manifest:m,files}=stage({config});
  assert.equal(m.version,'0.9.4');
  assert.equal(files.size,4);
  assert.deepEqual(JSON.parse(files.get(m.manifest)),JSON.parse(JSON.stringify(m)));
  for(const meta of [m.extension,m.guide,m.zip]) {
    const bytes=files.get(meta.file);
    assert.equal(bytes.length,meta.bytes);
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),meta.sha256);
  }
  const b=files.get(m.extension.file);
  const names=[];
  for(let i=0;b.readUInt32LE(i)===0x04034b50;){
    const start=i+30+b.readUInt16LE(i+26),end=start+b.readUInt32LE(i+18);
    const name=b.subarray(i+30,start).toString();
    assert.match(name,/^(extension\.xml|scripts\/\w+\.lua)$/);
    names.push(name);
    assert.deepEqual(zlib.inflateRawSync(b.subarray(start,end)),fs.readFileSync(path.join(__dirname,'../naval/fg/extension',name)));
    i=end;
  }
  // O módulo naval acrescenta um script legítimo ao XML. Validar a lista exata,
  // sem perder a garantia de que todos os scripts registrados foram empacotados.
  const xml=fs.readFileSync(path.join(__dirname,'../naval/fg/extension/extension.xml'),'latin1');
  const registered=[...xml.matchAll(/<script\b[^>]*\bfile="(scripts\/[A-Za-z0-9_]+\.lua)"[^>]*\/>/g)].map(m=>m[1]);
  assert.deepEqual(names,['extension.xml',...registered]);
  assert.equal(new Set(names).size,names.length);
  assert.ok(registered.includes('scripts/mesa_pirata_navios_core.lua'));
  assert.equal(names[0],'extension.xml');
  assert.ok(names.includes('scripts/mesa_pirata_movimento.lua'));
  t.diagnostic('ext reconstruída em memória '+b.length+' bytes SHA256 '+m.extension.sha256);
});
