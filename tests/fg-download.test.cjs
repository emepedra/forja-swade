'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),zlib=require('node:zlib'),crypto=require('node:crypto'),http=require('node:http');
const {stagePackage}=require('../naval/fg/pacote.cjs');
const root=path.resolve(__dirname,'..'),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const fake='window.FORJA_NAVAL_FIREBASE='+JSON.stringify({config:{projectId:'demo-forja',apiKey:'public-fake',authDomain:'demo-forja.example',databaseURL:'https://demo-forja.example',appId:'public-fake',storageBucket:'demo-forja.example'}})+';\n';
function fixture(t,text=fake){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mp-download-')),web=path.join(dir,'naval');
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));fs.mkdirSync(path.join(web,'vendor'),{recursive:true});
 fs.writeFileSync(path.join(web,'firebase-config.js'),text);
 for(const item of ['app','auth','database','storage'])fs.writeFileSync(path.join(web,'vendor','firebase-'+item+'-compat.js'),'// fixture');
 fs.writeFileSync(path.join(web,'private-secret.json'),'never package');
 return dir;
}
function unzip(buf){
 const files={};let pos=0;
 while(buf.readUInt32LE(pos)===0x04034b50){const flags=buf.readUInt16LE(pos+6),method=buf.readUInt16LE(pos+8),size=buf.readUInt32LE(pos+18),n=buf.readUInt16LE(pos+26),extra=buf.readUInt16LE(pos+28);a.equal(flags&8,0);
 const name=buf.subarray(pos+30,pos+30+n).toString(),start=pos+30+n+extra,data=buf.subarray(start,start+size);
 a.ok(!name.startsWith('/')&&!name.includes('..')&&!name.includes('\\'));
 files[name]=method===8?zlib.inflateRawSync(data):data;pos=start+size}
 a.equal(buf.readUInt32LE(pos),0x02014b50);return files;
}
test('gera ZIP completo e extensão única 0.9.4, repetível e com SHA256 verificável',t=>{
 const d=fixture(t),m=stagePackage({root,out:d});a.equal(m.version,'0.9.4');
 const downloads=path.join(d,'downloads'),read=f=>fs.readFileSync(path.join(downloads,f));
 const bundle=read(m.zip.file),ext=read(m.extension.file);
 a.equal(hash(bundle),m.zip.sha256);a.equal(hash(ext),m.extension.sha256);
 const nested=unzip(bundle);a.deepEqual(nested['Mesa-Pirata-Ponte-0.9.4.ext'],ext);
 a.match(unzip(ext)['extension.xml'].toString(),/<version>0\.9\.4<\/version>/);
 a.ok(unzip(ext)['scripts/mesa_pirata_movimento.lua']);a.ok(unzip(ext)['scripts/mesa_pirata_ponte.lua']);
 for(const f of ['Abrir-Ponte-Mesa-Pirata.cmd','LEIA-ME.txt','naval/fg/ponte.cjs','naval/fg/campanha.cjs','naval/fg/movimento.cjs','naval/fg/painel.js','naval/fg/painel.html','naval/fg/npcs.js','naval/fg-movimento-ui.js','personagem/ficha-fg.js','firebase-public/naval/firebase-config.js','firebase-public/naval/vendor/firebase-auth-compat.js','catalogo.json'])a.ok(nested[f],f);
 a.match(nested['LEIA-ME.txt'].toString(),/\/ponte on/);
 a.doesNotMatch(Object.keys(nested).join('\n'),/private|secret|\.env|node_modules|\.bak|database-rules|service-account/i);
 a.equal(Object.keys(nested).filter(x=>x.endsWith('.ext')).length,1);
 a.doesNotMatch(Object.keys(nested).join('\n'),/fg-campaign-physical-demo|campaign-id-browser|link-auth-fixture/);
 a.match(nested['LEIA-ME.txt'].toString(),/código do chat do mestre/);
 const m2=stagePackage({root,out:d});a.deepEqual(m2,m);
});
test('config privada ou inválida recusa pacote e não grava ZIP',t=>{
 const d=fixture(t,fake.replace('};',' "secret":"no"};'));
 a.throws(()=>stagePackage({root,out:d}),/configura/i);
 a.equal(fs.existsSync(path.join(d,'downloads')),false);
});
test('site sem configuração pública não publica pacote funcional enganoso',t=>{
 const d=fixture(t,'window.FORJA_NAVAL_FIREBASE = null;\n');
 a.equal(stagePackage({root,out:d}),null);
 a.equal(fs.existsSync(path.join(d,'downloads')),false);
});
test('arquivos baixáveis respondem por HTTP local e SHA bate com manifesto',async t=>{
 const d=fixture(t),m=stagePackage({root,out:d});
 const names=new Set([m.zip.file,m.extension.file,m.guide.file,m.manifest]);
 const server=http.createServer((req,res)=>{const f=req.url.slice('/downloads/'.length);if(!req.url.startsWith('/downloads/')||!names.has(f)){res.writeHead(404).end();return;}fs.createReadStream(path.join(d,'downloads',f)).pipe(res);});
 await new Promise((ok,no)=>server.listen(0,'127.0.0.1',ok).on('error',no));t.after(()=>server.close());
 const base='http://127.0.0.1:'+server.address().port+'/downloads/';
 for(const item of [m.zip,m.extension,m.guide]){const response=await fetch(base+item.file);a.equal(response.status,200);a.equal(hash(Buffer.from(await response.arrayBuffer())),item.sha256);}
 const manifest=await (await fetch(base+m.manifest)).json();a.deepEqual(manifest,m);
});
test('painel Mestre expõe versão e downloads completos e avulso com guia',()=>{
 const s=fs.readFileSync(path.join(root,'naval/mestre.js'),'utf8');
 a.match(s,/\/downloads\/mesa-pirata-ponte-0\.9\.4\.zip/);
 a.match(s,/\/downloads\/mesa-pirata-ponte-0\.9\.4\.ext/);
 a.match(s,/\/downloads\/guia-ponte-0\.9\.4\.txt/);
 a.match(s,/download/);a.match(s,/0\.9\.4/);
});

