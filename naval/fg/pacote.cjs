'use strict';
// Reproducible distribution. Explicit source allowlist, no live auth or database data.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const WEB_KEYS=new Set(['apiKey','appId','authDomain','databaseURL','projectId','storageBucket','messagingSenderId','measurementId','projectNumber','version']);
const VENDOR=['app','auth','database','storage'];
const BRIDGE_FILES=[
 'Abrir-Ponte-Mesa-Pirata.cmd','naval/fg/ponte.cjs','naval/fg/verificacao.cjs','naval/fg/navios-core.cjs','naval/fg/navios-sync-core.js','naval/fg/map-policy.js','naval/fg/campanha.cjs','naval/fg/movimento.cjs','naval/fg/painel.html','naval/fg/painel.js',
 'naval/fg/mapa-imagem.cjs','naval/fg/celular.js','naval/fg/cena.js','naval/fg/fichas.js','naval/fg/npcs.js','naval/fg-movimento-ui.js',
 'naval/sync.js','naval/room-access.js','naval/recursos.js','naval/acao.js','naval/mestre-regras.js','naval/sheet.js',
 'personagem/ficha-fg.js','catalogo.json','racas.json','poderes.json','equipamentos.json'
];
function publicConfig(file){
 const txt=fs.readFileSync(file,'utf8').trim(),match=/^window\.FORJA_NAVAL_FIREBASE\s*=\s*([\s\S]*?)\s*;?$/.exec(txt);
 let data;try{data=JSON.parse(match?.[1])}catch{throw Error('Configuração web pública inválida; downloads não gerados.')}
 if(data===null)return null;
 if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).some(k=>!['config','accessEndpoint'].includes(k)))throw Error('Configuração web pública contém campos não previstos.');
 const c=data.config,required=['apiKey','appId','authDomain','databaseURL','projectId','storageBucket'];
 if(!c||typeof c!=='object'||Array.isArray(c)||required.some(k=>typeof c[k]!=='string'||!c[k])||Object.entries(c).some(([k,v])=>!WEB_KEYS.has(k)||typeof v!=='string'||/[\r\n]/.test(v)))throw Error('Configuração web pública inválida ou com campos não previstos.');
 if(data.accessEndpoint!==undefined&&data.accessEndpoint!==''){
  const endpoint=data.accessEndpoint;
  let u;try{u=new URL(endpoint,'https://mesa-pirata-agghhhh.web.app/')}catch{throw Error('Configuração web pública: endpoint inválido.')}
  if(typeof endpoint!=='string'||u.protocol!=='https:'||u.username||u.password||u.search||u.hash||!['mesa-pirata-agghhhh.web.app','mesa-pirata.web.app','mesa-pirata-agghhhh.firebaseapp.com','mesa-pirata.firebaseapp.com'].includes(u.hostname)||u.pathname!=='/api/mesa-pirata/acesso')throw Error('Configuração web pública: endpoint não permitido.');
 }
 return Buffer.from('window.FORJA_NAVAL_FIREBASE='+JSON.stringify(data)+';\n');
}
function crc32(data){let c=0xffffffff;for(const x of data){c^=x;for(let b=0;b<8;b++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
// Small ZIP writer, fixed DOS date 1980-01-01, standard DEFLATE.
// No runtime dependencies and identical input produces identical bytes.
function zip(entries){
 const primary=[],central=[];let offset=0;
 for(const [name,input] of entries){
  if(!/^[A-Za-z0-9_.\/-]+$/.test(name)||name.split('/').some(p=>!p||p==='..'||p==='.'))throw Error('Nome de arquivo inesperado.');
  const n=Buffer.from(name),raw=Buffer.from(input),data=zlib.deflateRawSync(raw),crc=crc32(raw);
  const local=Buffer.alloc(30);local.writeUInt32LE(0x04034b50,0);local.writeUInt16LE(20,4);local.writeUInt16LE(8,8);local.writeUInt16LE(33,12);local.writeUInt32LE(crc,14);local.writeUInt32LE(data.length,18);local.writeUInt32LE(raw.length,22);local.writeUInt16LE(n.length,26);
  const header=Buffer.alloc(46);header.writeUInt32LE(0x02014b50,0);header.writeUInt16LE(20,4);header.writeUInt16LE(20,6);header.writeUInt16LE(8,10);header.writeUInt16LE(33,14);header.writeUInt32LE(crc,16);header.writeUInt32LE(data.length,20);header.writeUInt32LE(raw.length,24);header.writeUInt16LE(n.length,28);header.writeUInt32LE(offset,42);
  primary.push(local,n,data);central.push(header,n);offset+=local.length+n.length+data.length;
 }
 const directory=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16);
 return Buffer.concat([...primary,directory,end]);
}
function guide(version,extHash){
 return Buffer.from([
  'MESA PIRATA AGGHHHH | Ponte '+version,'',
  '1. No computador Windows do mestre, instale Node.js 24 de https://nodejs.org/ se ainda não tiver. O ZIP não instala programas.',
  '2. Extraia TODO o ZIP em uma pasta nova (não rode de dentro do ZIP). Mantenha os arquivos juntos.',
  '3. Feche o Fantasy Grounds. Abra a pasta de dados do FG pelo seu menu e entre em extensions. Faça backup FORA dessa pasta das extensões anteriores Mesa Pirata e Movimento POC. Não apague os backups nem mexa em outras extensões.',
  '4. Copie Mesa-Pirata-Ponte-'+version+'.ext da pasta extraída para extensions. Deixe somente esta versão da Mesa Pirata ativa. Confira o hash SHA-256 da extensão: '+extHash,
  '5. Abra Abrir-Ponte-Mesa-Pirata.cmd na pasta extraída. Não feche o terminal. No navegador do mesmo PC, abra http://localhost:47841/ e informe a senha do mestre somente ali.',
  '6. Abra a campanha correta no Fantasy Grounds, marque Mesa Pirata - Ponte com a Forja '+version+' na lista de extensões e, no chat, digite /ponte on.',
  '7. Confira a campanha aberta no FG e digite no painel o código do chat do mestre. Ele confirma somente esta sessão.',
  '8. Deixe o terminal e painel abertos durante a sessão. Ao terminar, use /ponte off e feche a ponte. Desconecte antes de mudar de campanha.',
  '', 'O painel local utiliza apenas 127.0.0.1; não publique essa porta nem envie senha. Os jogadores usam apenas o site normal.',
  'A extensão avulsa é para quem já possui o pacote da mesma versão. Para primeira instalação, use o ZIP completo.',
  'O movimento nativo não garante paredes/terreno/limite de deslocamento; o mestre confere sua legalidade. Teste primeiro uma campanha/fichas fictícias.',
  'Se necessário desfazer: feche o FG, retire esta extensão e restaure o backup anterior. A versão anterior exige a ponte correspondente.', ''
 ].join('\r\n'),'utf8');
}
function extensionBytes(extRoot,sourceXml){
 const txt=sourceXml.toString('latin1');
 const scripts=[...txt.matchAll(/<script\b[^>]*\bfile="(scripts\/[A-Za-z0-9_]+\.lua)"[^>]*\/>/g)].map(m=>m[1]);
 if(!scripts.includes('scripts/mesa_pirata_movimento.lua')||!scripts.includes('scripts/mesa_pirata_ponte.lua')||new Set(scripts).size!==scripts.length)throw Error('Extensão unificada incompleta.');
 return zip([['extension.xml',sourceXml],...scripts.map(n=>[n,fs.readFileSync(path.join(extRoot,n))])]);
}
function stagePackage({root=path.resolve(__dirname,'../..'),out=path.join(root,'firebase-public'),web=path.join(out,'naval'),channel='compat'}={}){
 const file=path.join(web,'firebase-config.js');
 if(!fs.existsSync(file))return null;
 const cfg=publicConfig(file);if(!cfg)return null;
 const extRoot=path.join(root,'naval/fg/extension'),xml=fs.readFileSync(path.join(extRoot,'extension.xml')),txt=xml.toString('latin1');
 const baseVersion=/<version>([0-9]+(?:\.[0-9]+)+)<\/version>/.exec(txt)?.[1];
 if(!baseVersion)throw Error('Versão da extensão não identificada.');
 if(!['compat','core-rc'].includes(channel))throw Error('Canal do pacote desconhecido.');
 // O RC distingue inclusive o XML lido pelo FG. O pipeline antigo mantém os nomes de download.
 const rc=channel==='core-rc',version=rc?'0.9.5':baseVersion,artifact=rc?version+'-core-rc':version;
 const sourceXml=rc?Buffer.from(txt.replace('<version>'+baseVersion+'</version>','<version>'+version+'</version>'),'latin1'):xml;
 const ext=extensionBytes(extRoot,sourceXml);
 const guideBytes=guide(version,hash(ext)),extFile='mesa-pirata-ponte-'+artifact+'.ext',zipFile='mesa-pirata-ponte-'+artifact+'.zip',guideFile='guia-ponte-'+artifact+'.txt',manifest='manifesto-ponte-'+artifact+'.json';
 const all=[...BRIDGE_FILES.map(n=>[n,fs.readFileSync(path.join(root,n))]),['naval/fg/bridge-channel.json',Buffer.from(JSON.stringify({channel})+'\n')],['Mesa-Pirata-Ponte-'+version+'.ext',ext],['LEIA-ME.txt',guideBytes],['firebase-public/naval/firebase-config.js',cfg],...VENDOR.map(n=>{
  const f='firebase-'+n+'-compat.js';return ['firebase-public/naval/vendor/'+f,fs.readFileSync(path.join(web,'vendor',f))];
 })];
 const bundle=zip(all),meta=(f,b)=>({file:f,bytes:b.length,sha256:hash(b)}),m={version,channel,build:'core-receipt.1',extension:meta(extFile,ext),zip:meta(zipFile,bundle),guide:meta(guideFile,guideBytes),manifest};
 const dest=path.join(out,'downloads');fs.mkdirSync(dest,{recursive:true});
 for(const [name,bytes] of [[extFile,ext],[zipFile,bundle],[guideFile,guideBytes],[manifest,Buffer.from(JSON.stringify(m,null,2)+'\n')]])fs.writeFileSync(path.join(dest,name),bytes);
 return m;
}
module.exports={stagePackage};
if(require.main===module && process.argv[2]==='--ext'){
 require('./gerar-catalogo.cjs').generate(true);
 const dest=process.argv[3];
 if(!dest||!dest.endsWith('.ext'))throw Error('Informe o caminho do arquivo .ext de teste.');
 const extRoot=path.join(__dirname,'extension');
 const bytes=extensionBytes(extRoot,fs.readFileSync(path.join(extRoot,'extension.xml')));
 fs.writeFileSync(dest,bytes);
 console.log(hash(bytes)+'  '+dest);
}else if(require.main===module){const m=stagePackage({channel:process.argv.includes('--core-rc')?'core-rc':'compat'});if(m)console.log(JSON.stringify(m,null,2));else console.log('Sem configuração web pública: downloads não gerados.');}

