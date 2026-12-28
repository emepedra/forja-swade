'use strict';
// Teste no FG real sem publicar o site: abre a ponte e a Forja deste repositorio neste PC, as duas na sala ficticia.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {createBridge,load,PORT}=require('./ponte.cjs'),SITE=PORT+1,ROOT=path.join(__dirname,'..','..');
// O site entra sozinho na sala da campanha. Aqui, e so aqui, essa leitura vira o codigo da sala de teste.
const READ="(await session.db.ref('forjaNaval/campaignRoom').once('value')).val()";
function page(html,room){const cut=html.split(READ);if(cut.length!==2)throw Error('O index.html mudou e não sei apontar para a sala de teste. Não abra.');return cut.join(JSON.stringify(room))}
function createSite({setup,vendor}){
 if(setup.mode==='campaign'||!setup.room)throw Error('Ensaio exige uma sala de teste.');
 const html=page(fs.readFileSync(path.join(ROOT,'index.html'),'utf8'),setup.room);
 const config='window.FORJA_NAVAL_FIREBASE='+JSON.stringify({config:setup.config,accessEndpoint:setup.accessEndpoint})+';';
 return http.createServer((req,res)=>{
  const reply=(code,type,body)=>{res.writeHead(code,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(body)};
  const p=new URL(req.url,'http://x').pathname,lib=p.match(/^\/naval\/vendor\/(firebase-(app|auth|database|storage)-compat\.js)$/);
  if(req.headers.host!=='localhost:'+req.socket.localPort||req.method!=='GET')return reply(403,'text/plain','');
  if(p==='/'||p==='/index.html'||/^\/navios(\/|$)/.test(p))return reply(200,'text/html',html);
  if(p==='/naval/firebase-config.js')return reply(200,'text/javascript',config);
  if(lib&&fs.existsSync(path.join(vendor,lib[1])))return reply(200,'text/javascript',fs.readFileSync(path.join(vendor,lib[1])));
  reply(404,'text/plain','')});
}
module.exports={createSite,page,READ};
if(require.main===module){try{
 if(process.argv.includes('--campanha'))throw Error('O ensaio não aceita --campanha. Use ponte.cjs.');
 const got=load(process.argv.slice(2)),busy=e=>{console.error(e.code==='EADDRINUSE'?'O ensaio ou a ponte já está aberto em outra janela.':e.message);process.exit(1)};
 createBridge(got).server.on('error',busy).listen(PORT,'127.0.0.1');
 createSite(got).on('error',busy).listen(SITE,'127.0.0.1',()=>console.log('Ensaio no ar, só na sala de teste.\n  Mestre: http://localhost:'+PORT+'/\n  Forja:  http://localhost:'+SITE+'/\nDeixe esta janela aberta.'));
}catch(e){console.error(e.message);process.exitCode=1}}
