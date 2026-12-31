'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto');
const {stagePackage}=require('../naval/fg/pacote.cjs');
const unzip=buf=>{const files={};for(let i=0;buf.readUInt32LE(i)===0x04034b50;){const size=buf.readUInt32LE(i+18),len=buf.readUInt16LE(i+26),start=i+30+len+buf.readUInt16LE(i+28),name=buf.subarray(i+30,i+30+len).toString();files[name]=buf.readUInt16LE(i+8)===8?zlib.inflateRawSync(buf.subarray(start,start+size)):buf.subarray(start,start+size);i=start+size}return files};
test('distribuição RC tem nomes e versão FG próprios, manifesto verificável e nenhum pacote instalado',t=>{
 const out=fs.mkdtempSync(path.join(os.tmpdir(),'core-rc-')),web=path.join(out,'naval');t.after(()=>fs.rmSync(out,{recursive:true,force:true}));
 fs.mkdirSync(path.join(web,'vendor'),{recursive:true});for(const lib of ['app','auth','database','storage'])fs.writeFileSync(path.join(web,'vendor','firebase-'+lib+'-compat.js'),'// fixture');
 fs.writeFileSync(path.join(web,'firebase-config.js'),'window.FORJA_NAVAL_FIREBASE='+JSON.stringify({config:{projectId:'demo-core-proof',apiKey:'public-fake',authDomain:'demo-core-proof.example',databaseURL:'https://demo-core-proof.example',appId:'public-fake',storageBucket:'demo-core-proof.example'}})+';');
 const m=stagePackage({out,channel:'core-rc'});a.equal(m.version,'0.9.5');a.equal(m.channel,'core-rc');a.match(m.manifest,/0\.9\.5-core-rc/);
 const get=k=>fs.readFileSync(path.join(out,'downloads',m[k].file));const zip=unzip(get('zip'));
 a.ok(zip['naval/fg/verificacao.cjs']);a.ok(zip['naval/fg/navios-sync-core.js']);a.ok(zip['naval/fg/map-policy.js']);a.equal(JSON.parse(zip['naval/fg/bridge-channel.json']).channel,'core-rc');a.ok(unzip(get('extension'))['scripts/mesa_pirata_navios_core.lua']);a.ok(zip['Mesa-Pirata-Ponte-0.9.5.ext']);a.match(unzip(get('extension'))['extension.xml'].toString(),/<version>0\.9\.5<\/version>/);
 for(const k of ['zip','guide','extension']){a.equal(crypto.createHash('sha256').update(get(k)).digest('hex'),m[k].sha256);a.match(m[k].file,/0\.9\.5-core-rc/)}
 a.deepEqual(stagePackage({out,channel:'core-rc'}),m);
 // Testa o startup do ZIP extraído (inclusive execução direta, sem a opção naval):
 // o marcador do próprio artefato impede opt-out acidental do bloqueio Core.
 const unpackTo=(files,dir)=>{for(const [name,data] of Object.entries(files)){const target=path.join(dir,name);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,data)}};
 const coreDir=path.join(out,'unpacked-core');unpackTo(zip,coreDir);const core=require(path.join(coreDir,'naval/fg/ponte.cjs'));
 a.equal(core.load(['--campanha']).setup.coreMode,true);a.throws(()=>core.load(['--campanha','--legacy-movement']),/Core RC/);
 const legacyMeta=stagePackage({out,channel:'compat'}),legacy=unzip(fs.readFileSync(path.join(out,'downloads',legacyMeta.zip.file))),legacyDir=path.join(out,'unpacked-compat');unpackTo(legacy,legacyDir);
 a.equal(JSON.parse(legacy['naval/fg/bridge-channel.json']).channel,'compat');a.equal(require(path.join(legacyDir,'naval/fg/ponte.cjs')).load(['--campanha']).setup.coreMode,false);

});
