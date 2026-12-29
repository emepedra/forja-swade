'use strict';
const crypto=require('node:crypto');
const {loadMapImagePayload,manualPayload}=require('./mapa-imagem.cjs');
const maxBytes=700000; // base64 precisa caber em um campo da sala.
const PATH=/^[\w.-]{1,180}$/,ID=/^[a-f0-9]{16}$/;
const validNum=n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=1e6;
const numeric=s=>s==='-'?null:/^-?\d+(?:\.\d+)?$/.test(s)&&validNum(+s)?+s:null;
const near=(a,b)=>validNum(a)&&validNum(b)&&Math.abs(a-b)<0.01;
function parseSnapshot(text){
 const maps=[],tokens=[];
 for(const row of String(text||'').split(',').slice(0,120)){const a=row.split('~');
  if(a[0]==='M'&&a.length===5&&PATH.test(a[1])){const width=numeric(a[2]),height=numeric(a[3]);if(width>0&&height>0)maps.push({map:a[1],width,height,grid:numeric(a[4])})}
  if(a[0]==='C'&&a.length===9&&PATH.test(a[1])&&/^(?:[a-f0-9]{2}){0,80}$/.test(a[2])&&['0','1'].includes(a[3])&&(a[4]==='-'||PATH.test(a[4]))&&(a[5]==='-'||/^\d+$/.test(a[5]))){
   tokens.push({ct:a[1],name:Buffer.from(a[2],'hex').toString('utf8'),pc:a[3]==='1',map:a[4]==='-'?null:a[4],tokenId:a[5]==='-'?null:a[5],x:numeric(a[6]),y:numeric(a[7]),asset:a[8]==='1'});
  }
 }return {maps,tokens};
}
function parseAck(text){const a=String(text||'').split('~');if(a[0]!=='A'||a.length!==9||!ID.test(a[1])||!/^[a-z]{2,20}$/.test(a[2]))return null;return {id:a[1],code:a[2],before:{x:numeric(a[3]),y:numeric(a[4])},after:{x:numeric(a[5]),y:numeric(a[6])},distanceBefore:numeric(a[7]),distanceAfter:numeric(a[8])}}
function validate(q,s){
 if(!q||typeof q.ct!=='string'||typeof q.map!=='string'||(q.reference!=null&&typeof q.reference!=='string')||(q.op==='move'&&typeof q.tokenId!=='string')||!['move','place','measure'].includes(q.op)||!PATH.test(q.ct)||!PATH.test(q.map)||q.reference!=null&&!PATH.test(q.reference))return 'pedido inválido';
 if(Object.keys(q).some(k=>!['op','ct','map','tokenId','fromX','fromY','x','y','reference'].includes(k)))return 'campo desconhecido';
 const me=s.tokens.find(t=>t.ct===q.ct),map=s.maps.find(m=>m.map===q.map);
 if(!me||!map)return 'Combatente ou mapa aberto não encontrado';
 if(q.reference){const r=s.tokens.find(t=>t.ct===q.reference&&t.map===q.map&&t.tokenId);if(!r||r.ct===me.ct)return 'referência inválida'}
 if(q.op==='measure')return !me.tokenId||me.map!==q.map||!q.reference?'medição requer dois tokens do mesmo mapa':null;
 if(!validNum(q.x)||!validNum(q.y)||q.x<0||q.y<0||q.x>=map.width||q.y>=map.height)return 'destino fora da imagem bitmap';
 if(q.op==='move'&&(!me.tokenId||me.map!==q.map||String(q.tokenId)!==me.tokenId||!near(q.fromX,me.x)||!near(q.fromY,me.y)))return 'posição ou token mudou, consulte status';
 if(q.op==='place'&&(me.tokenId||!me.asset))return 'Combatente já possui token ou não tem imagem atribuída';
 return null;
}
function createMovement({fgDataDir,campaignName,delay=500,ttl=15000,cli=true,activePanel=()=>false,publish=()=>{}}={}){
 let snapshot={maps:[],tokens:[]},lastPoll=0,pending=null,last=null;
 const stale=()=>Date.now()-lastPoll>3000;
 const respond=(r,status,body,type='application/json')=>{r.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store'});r.end(type==='application/json'?JSON.stringify(body):body)};
 // Um único bitmap autorizado por painel. A troca do arquivo em disco não
 // deve publicar novas áreas sem uma nova confirmação.
 let shared=null,version=0;
 const visible=map=>snapshot.maps.some(m=>m.map===map);
 function broadcast(){
  const maps=snapshot.maps.map(m=>shared?.map===m.map?{...m,mapImageUrl:shared.url}:m);
  publish({...snapshot,maps,pending:pending?.id,last});
 }
 function bitmap(req,res,u,panelId){
  const map=u.searchParams.get('map');
  if(!panelId||!activePanel(panelId))return respond(res,403,{});
  if(stale()||!visible(map)||!/^image\.id-\d+\.image$/.test(map))return respond(res,404,{});
  if(req.method==='GET'){
   if(shared?.panelId!==panelId||shared.map!==map)return respond(res,403,{});
   const {mime,buffer,etag}=shared.payload,tag='"'+etag+'"';
   res.setHeader('ETag',tag);
   res.setHeader('Cache-Control','private, no-cache');
   res.setHeader('X-Content-Type-Options','nosniff');
   if(req.headers['if-none-match']===tag){res.writeHead(304);return res.end()}
   res.writeHead(200,{'Content-Type':mime,'Content-Length':buffer.length});return res.end(buffer);
  }
  if(req.method!=='POST')return respond(res,405,{});
  const action=u.searchParams.get('action')||'upload';
  if(!['on','off','upload'].includes(action))return respond(res,400,{});
  const current=++version;
  if(action==='off'){
   shared=null;broadcast();return respond(res,200,{enabled:false});
  }
  function enable(payload){
   if(current!==version||!activePanel(panelId)||stale()||!visible(map))return respond(res,409,{});
   if(!payload.ok)return respond(res,payload.reason==='too-large'?413:422,payload);
   shared={panelId,map,payload,url:'data:'+payload.mime+';base64,'+payload.buffer.toString('base64')};
   broadcast();return respond(res,200,{enabled:true});
  }
  if(action==='on')return enable(loadMapImagePayload({fgDataDir,campaignName,mapPath:map,maxBytes}));
  const chunks=[];let size=0;
  if(Number(req.headers['content-length'])>maxBytes)return respond(res,413,{});
  req.on('data',chunk=>{
   size+=chunk.length;
   if(size<=maxBytes)chunks.push(chunk);
   else if(!res.writableEnded)respond(res,413,{});
  });
  req.on('end',()=>{
   if(!res.writableEnded)enable(manualPayload(map,{buffer:Buffer.concat(chunks),mime:req.headers['content-type'],maxBytes}));
  });
 }
 function expire(){if(pending&&Date.now()-pending.at>ttl){last={id:pending.id,code:'timeout',note:'Confira o estado atual antes de repetir; não reenviado.'};pending=null}}
 const handle=(req,res,port,panelId)=>{
  if(!['127.0.0.1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||![`127.0.0.1:${port}`,`localhost:${port}`].includes(req.headers.host)||(!panelId&&(req.headers.origin||req.headers.referer||req.headers['sec-fetch-site'])))return respond(res,403,{error:'somente a ponte local'});
  let u;try{if((req.url||'').length>32000)throw Error();u=new URL(req.url,'http://localhost')}catch{return respond(res,400,{error:'URL inválida'})}
  expire();
  if(u.pathname==='/movimento/mapa-imagem')return bitmap(req,res,u,panelId);
  if(req.method==='GET'&&u.pathname==='/movimento/fg/poll'){
   const interrupted=stale();
   snapshot=parseSnapshot(u.searchParams.get('s'));lastPoll=Date.now();const ack=parseAck(u.searchParams.get('a'));
   if(pending?.sent&&ack?.id===pending.id){last=ack;pending=null}
   if(pending&&!pending.sent&&(interrupted||validate(pending.request,snapshot)||(pending.panelId&&!activePanel(pending.panelId)))){
    last={id:pending.id,code:'cancelled'};pending=null;
   }
   if(interrupted||shared&&(!visible(shared.map)||!activePanel(shared.panelId))){shared=null;version++}
   broadcast();
   const command=pending&&!pending.sent?pending.wire:'';if(command)pending.sent=true;
   const owner=pending?.panelId;
   setTimeout(()=>respond(res,200,'MPM1;'+(command&&owner&&!activePanel(owner)?'':command),'text/plain'),command?5:delay);return;
  }
  if(!panelId&&(!cli||req.headers['x-mp-poc']!=='movimento-v1'))return respond(res,403,{error:'use o cliente local'});
  if(req.method==='GET'&&u.pathname==='/movimento/status')return respond(res,200,{capability:'movimento-v1',online:!stale(),...snapshot,pending:pending?{id:pending.id}:null,last});
  if(req.method==='POST'&&u.pathname===(panelId?'/painel-movimento':'/movimento/command')){
   if(stale())return respond(res,409,{error:'FG offline'});if(pending)return respond(res,409,{error:'há comando pendente'});
   let body='';req.on('data',d=>{body+=d;if(body.length>4096)req.destroy()});req.on('end',()=>{
    let q;try{q=JSON.parse(body)}catch{return respond(res,400,{error:'JSON inválido'})}
    if(panelId&&!activePanel(panelId))return respond(res,403,{error:'painel desconectado'});
    const err=validate(q,snapshot);if(err)return respond(res,400,{error:err});
    if(pending||stale())return respond(res,409,{error:'estado mudou'});const id=crypto.randomBytes(8).toString('hex');
    let wire=[q.op,id,q.ct,q.map,q.op==='move'?q.tokenId:'-',q.op==='move'?q.fromX:'-',q.op==='move'?q.fromY:'-',q.op==='measure'?'-':q.x,q.op==='measure'?'-':q.y,q.reference||'-'].join('~');
    pending={panelId,request:q,id,wire,at:Date.now(),sent:false};respond(res,202,{id});
   });return;
  }
  return respond(res,404,{error:'rota desconhecida'});
 };
 return {handle};
}
module.exports={createMovement,parseSnapshot,parseAck,validate};
