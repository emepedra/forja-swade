'use strict';
const http=require('node:http'),crypto=require('node:crypto');
const PORT=47847,PATH=/^[\w.-]{1,180}$/,ID=/^[a-f0-9]{16}$/;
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
 if(!q||!['move','place','measure'].includes(q.op)||!PATH.test(q.ct)||!PATH.test(q.map)||q.reference!=null&&!PATH.test(q.reference))return 'pedido inválido';
 if(Object.keys(q).some(k=>!['op','ct','map','tokenId','fromX','fromY','x','y','reference'].includes(k)))return 'campo desconhecido';
 const me=s.tokens.find(t=>t.ct===q.ct&&t.pc),map=s.maps.find(m=>m.map===q.map);
 if(!me||!map)return 'PJ ou mapa aberto não encontrado';
 if(q.reference){const r=s.tokens.find(t=>t.ct===q.reference&&t.map===q.map&&t.tokenId);if(!r||r.ct===me.ct)return 'referência inválida'}
 if(q.op==='measure')return !me.tokenId||me.map!==q.map||!q.reference?'medição requer dois tokens do mesmo mapa':null;
 if(!validNum(q.x)||!validNum(q.y)||q.x<0||q.y<0||q.x>=map.width||q.y>=map.height)return 'destino fora da imagem bitmap';
 if(q.op==='move'&&(!me.tokenId||me.map!==q.map||String(q.tokenId)!==me.tokenId||!near(q.fromX,me.x)||!near(q.fromY,me.y)))return 'posição ou token mudou, consulte status';
 if(q.op==='place'&&(me.tokenId||!me.asset))return 'PJ já possui token ou não tem asset';
 return null;
}
function create({delay=500,ttl=15000}={}){
 let snapshot={maps:[],tokens:[]},lastPoll=0,pending=null,last=null;
 const stale=()=>Date.now()-lastPoll>3000;
 const respond=(r,status,body,type='application/json')=>{r.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store'});r.end(type==='application/json'?JSON.stringify(body):body)};
 function expire(){if(pending&&Date.now()-pending.at>ttl){last={id:pending.id,code:'timeout',note:'Confira o estado atual antes de repetir; não reenviado.'};pending=null}}
 const server=http.createServer((req,res)=>{
  const port=server.address().port;
  if(!['127.0.0.1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||![`127.0.0.1:${port}`,`localhost:${port}`].includes(req.headers.host)||req.headers.origin||req.headers['sec-fetch-site'])return respond(res,403,{error:'somente a ponte local'});
  let u;try{if((req.url||'').length>32000)throw Error();u=new URL(req.url,'http://localhost')}catch{return respond(res,400,{error:'URL inválida'})}
  expire();
  if(req.method==='GET'&&u.pathname==='/fg/poll'){
   snapshot=parseSnapshot(u.searchParams.get('s'));lastPoll=Date.now();const ack=parseAck(u.searchParams.get('a'));
   if(pending&&ack?.id===pending.id){last=ack;pending=null}
   const command=pending&&!pending.sent?pending.wire:'';if(command)pending.sent=true;
   setTimeout(()=>respond(res,200,'MPM1;'+command,'text/plain'),command?5:delay);return;
  }
  if(req.headers['x-mp-poc']!=='movimento-v1')return respond(res,403,{error:'use o cliente local'});
  if(req.method==='GET'&&u.pathname==='/status')return respond(res,200,{online:!stale(),...snapshot,pending:pending?{id:pending.id}:null,last});
  if(req.method==='POST'&&u.pathname==='/command'){
   if(stale())return respond(res,409,{error:'FG offline'});if(pending)return respond(res,409,{error:'há comando pendente'});
   let body='';req.on('data',d=>{body+=d;if(body.length>4096)req.destroy()});req.on('end',()=>{
    let q;try{q=JSON.parse(body)}catch{return respond(res,400,{error:'JSON inválido'})}
    const err=validate(q,snapshot);if(err)return respond(res,400,{error:err});
    if(pending||stale())return respond(res,409,{error:'estado mudou'});const id=crypto.randomBytes(8).toString('hex');
    let wire=[q.op,id,q.ct,q.map,q.op==='move'?q.tokenId:'-',q.op==='move'?q.fromX:'-',q.op==='move'?q.fromY:'-',q.op==='measure'?'-':q.x,q.op==='measure'?'-':q.y,q.reference||'-'].join('~');
    pending={id,wire,at:Date.now(),sent:false};respond(res,202,{id});
   });return;
  }
  return respond(res,404,{error:'rota desconhecida'});
 });
 return {server};
}
if(require.main===module){const b=create();b.server.listen(PORT,'127.0.0.1',()=>console.log('POC movimento: 127.0.0.1:'+PORT))}
module.exports={create,parseSnapshot,parseAck,validate};
