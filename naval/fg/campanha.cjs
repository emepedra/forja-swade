'use strict';
const {randomBytes,randomInt}=require('node:crypto');
const token=()=>randomBytes(16).toString('hex');
const TTL=15000;

// Uma instância de host, uma tentativa por painel. Só o poll do host recebe o código.
// O painel autenticado verifica ownerReady e campaignRoom. A ponte não recebe dados do Firebase.
function createCampaign(reset,now=Date.now){
 let host='',heartbeat=0,pair=null,epoch=0,timer;
 function clear(dropHost=false){
  if(dropHost||pair)host='';
  pair=null;epoch++;
  clearTimeout(timer);reset();schedule();
 }
 function schedule(){
  clearTimeout(timer);
  if(!host)return;
  const deadline=Math.min(heartbeat+TTL,pair?.until??Infinity);
  timer=setTimeout(()=>{check();schedule()},Math.max(1,deadline-now())).unref();
 }
 function check(){
  if(host&&now()-heartbeat>=TTL)clear(true);
  else if(pair&&now()>=pair.until)clear();
 }
 function matches(id){check();return !!host&&id===host}
 function sync(q){
  check();
  if(q.get('hello')==='1'&&!q.has('sid')){
   clear(true);host=token();heartbeat=now();schedule();
   return 'sessao~'+host;
  }
  if(!matches(q.get('sid'))){
   if(!q.has('sid'))clear(true);
   return 'fim';
  }
  heartbeat=now();schedule();
  if(pair?.code&&!pair.shown){pair.shown=true;return 'codigo~'+pair.code}
  if(!pair?.stream)return 'espera';
  return q.has('aguarda')?'liberado':'';
 }
 function control(path,b,id){
  check();
  if(path==='/campanha/iniciar'&&host&&!pair){
   pair={id:token(),code:String(randomInt(10000000,100000000)),until:now()+60000};
   schedule();return {attempt:pair.id};
  }
  if(!pair||id!==pair.id)return;
  if(path==='/campanha/sair'){clear();return {ok:true}}
  if(path==='/campanha/confirmar'&&pair.code){
   if(!pair.shown||typeof b?.code!=='string'||b.code!==pair.code){clear();return}
   pair.code=null;pair.once=token();pair.until=now()+10000;schedule();
   return {once:pair.once};
  }
  if(path==='/campanha/vivo'&&pair.stream){
   pair.until=now()+TTL;schedule();return {ok:true};
  }
 }
 function open(once){
  check();if(!once||pair?.once!==once)return false;
  pair.once=null;pair.stream=true;pair.until=now()+TTL;schedule();return true;
 }
 return {sync,control,open,clear,matches,check,
  present(){check();return !!host},
  current(){check();return epoch},
  allowed(id){check();return !!pair?.stream&&id===pair.id},
  active(){check();return !!pair?.stream}};
}
module.exports={createCampaign};
