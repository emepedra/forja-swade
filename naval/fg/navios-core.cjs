'use strict';
// Transporte somente do painel local emparelhado do mestre. Nao resolve papel web,
// nao guarda ficha/navio e nao executa regras. A resposta HTTP confirma apenas a fila.
const {randomBytes}=require('node:crypto');
const hex32=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x);
const key=x=>typeof x==='string'&&/^[\w-]{1,96}$/.test(x)&&x!=='-';
const rev=x=>Number.isInteger(x)&&x>=0&&x<=2147483646;
const errors=new Set(['forbidden','busy','persistence','capacity','invalid_command','invalid_state','duplicate_id','conflict','unknown_ship','already_member','request_pending','not_pending','stale_request','not_member','unknown_role','occupied','binding_changed']);
function naviosCore({enabled,live,matches,binding,sheets,emit,now=Date.now}){
 let sid='',revision=null,last=0,queue=[],known=new Map(),reading=null;
 function reset(){sid='';revision=null;last=0;queue=[];known.clear();reading=null}
 function current(p){
  if(!enabled||!live()||!matches(p.q.sessionId)||p.q.sessionId!==sid||revision===null||now()-last>=15000)return false;
  if(p.q.kind==='decideShipRequest')return true;
  const b=binding(p.q.sheet),rows=sheets().filter(s=>s.ficha===p.q.characterId);
  return !!b&&b===p.binding&&b.uid===p.q.uid&&b.link===p.q.link&&rows.length===1&&rows[0].id===p.q.sheet&&rows[0].link===p.q.link;
 }
 function beat(sessionId,raw){
  if(!enabled)return;
  if(sessionId!==sid){reset();sid=sessionId}
  const v=typeof raw==='string'&&/^\d{1,10}$/.test(raw)?Number(raw):null;
  const next=rev(v)?v:null;
  if(next!==revision||!last)emit('core-navios-status',{sessionId:sid,revision:next,configured:next!==null});
  revision=next;last=now();
 }
 function submit(q){
  if(!q||!hex32(q.id)||!hex32(q.sessionId)||!rev(q.revision))return false;
  const common='id,kind,revision,sessionId';
  const master=q.kind==='decideShipRequest';
  const expected=(common+ (master?',approve,requestId':',characterId,link,sheet,shipId,uid'+(q.kind==='selectRole'?',roleId':''))).split(',').sort().join(',');
  if(Object.keys(q).sort().join(',')!==expected)return false;
  if(master){if(!hex32(q.requestId)||typeof q.approve!=='boolean')return false;}
  else if(!['requestShip','selectRole'].includes(q.kind)||!key(q.shipId)||q.kind==='selectRole'&&!key(q.roleId)||
    typeof q.sheet!=='string'||!/^id-\d{1,64}$/.test(q.sheet)||!hex32(q.characterId)||typeof q.link!=='string'||!/^[a-f0-9]{8}$/.test(q.link)||typeof q.uid!=='string'||!q.uid||q.uid.length>128)return false;
  const p={q:{...q},binding:master?null:binding(q.sheet),at:now(),nonce:randomBytes(16).toString('hex'),sent:0,
   signature:JSON.stringify(Object.keys(q).sort().map(k=>[k,q[k]]))};
  if(!current(p))return false;
  const prior=known.get(q.id);if(prior){if(prior.signature!==p.signature||prior.binding!==p.binding)return false;if(prior.result)emit("core-navios-result",prior.result);return true;}
  if(queue.length>=32||known.size>=512)return false;
  known.set(q.id,p);queue.push(p);return true;
 }
 function requestSnapshot(q){
  if(!q||Object.keys(q).sort().join(',')!=='id,sessionId'||!hex32(q.id)||!hex32(q.sessionId)||!enabled||!live()||q.sessionId!==sid||!matches(sid)||revision===null)return false;
  if(reading)return reading.q.id===q.id;
  reading={q:{...q},nonce:randomBytes(16).toString('hex'),at:now(),sent:0,parts:[]};return true;
 }
 function commands(){
  while(queue.length){
   const p=queue[0],q=p.q;
   if(!current(p)||now()-p.at>20000||p.sent>=4){queue.shift();known.delete(q.id);emit('core-navios-result',{sessionId:q.sessionId,id:q.id,ok:false,code:'uncertain',revision:null});continue}
   p.sent++;
   const master=q.kind==='decideShipRequest';
   return [['J',q.id,p.nonce,q.kind,master?'master':'player',master?'-':q.sheet,master?'-':q.link,master?'-':q.characterId,q.revision,master?q.requestId:q.shipId,master?(q.approve?'yes':'no'):(q.roleId||'-')].join('~')];
  }
  if(reading){
   if(!live()||!matches(sid)||revision===null||now()-reading.at>20000||reading.sent>=3){reading=null;return []}
   reading.parts=[];reading.total=null;reading.sent++;
   return [['Y',reading.q.id,reading.nonce].join('~')];
  }
  return [];
 }
 function ack(raw){
  if(typeof raw!=='string'||raw.length>250)return false;
  const a=raw.split('~');if(a.length!==5)return false;
  const [id,nonce,code,r,replay]=a,p=queue[0];
  if(!p?.sent||!current(p)||p.q.id!==id||p.nonce!==nonce)return false;
  const n=/^\d{1,10}$/.test(r)?Number(r):null;
  const success=code==='ok';
  if(!['yes','no'].includes(replay)||success&&(!rev(n)||n>revision||(replay==='no'&&n!==p.q.revision+1))||!success&&(!errors.has(code)||replay!=='no'||n!==null&&!rev(n)))return false;
  queue.shift();p.result={sessionId:p.q.sessionId,id,ok:success,code,revision:n,replayed:replay==='yes'};emit('core-navios-result',p.result);return true;
 }
 function part({id,nonce,index,total,data}){
  const r=reading;
  if(!r?.sent||!live()||!matches(sid)||r.q.sessionId!==sid||now()-r.at>20000||r.q.id!==id||r.nonce!==nonce||
     !Number.isInteger(index)||!Number.isInteger(total)||index<1||index>total||total>200||typeof data!=='string'||data.length>1500||
     !/^[\w.=/-]+$/.test(data)||r.total&&r.total!==total)return false;
  r.total=total;if(r.parts[index-1]!==undefined&&r.parts[index-1]!==data)return false;r.parts[index-1]=data;
  if(r.parts.filter(x=>x!==undefined).length!==total)return true;
  reading=null;
  // Encoding de bytes do protocolo FG; o snapshot exportado usa somente ASCII.
  const wire=r.parts.join(''),raw=wire.replace(/=([0-9A-F]{2})/g,(_,x)=>String.fromCharCode(parseInt(x,16)));
  if(raw.length>131072)return false;
  const snap=parseSnapshot(raw);
  if(!snap||snap.revision!==revision)return false;
  emit('core-navios-snapshot',{sessionId:sid,id,...snap});return true;
 }
 return {reset,beat,submit,commands,ack,requestSnapshot,part};
}
function parseSnapshot(raw){
 const ships=new Map(),memberships=[],requests=[];let revision=null,hostOnly=false;
 const pc=x=>/^charsheet\.id-\d+$/.test(x),npc=x=>/^npc\.id-\d+$/.test(x);
 const occupied=new Set(),requestIds=new Set();
 for(const row of raw.split('\n')){
  const a=row.split('|'),[type,k,v,w,x]=a;
  if(type==='V'&&(a.length===2||a.length===3&&v==='host')&&revision===null&&/^\d{1,10}$/.test(k)&&rev(Number(k))){revision=Number(k);hostOnly=v==='host'}
  else if(type==='S'&&a.length===3&&key(k)&&!ships.has(k)&&/^([a-f0-9]{2}){0,320}$/.test(v)){
   const b=Buffer.from(v,'hex');let name=b.toString('utf8');if(name.includes('\ufffd'))name=b.toString('latin1');
   ships.set(k,{id:k,name,roles:[]});
  }else if(type==='D'&&hostOnly&&a.length===9&&ships.has(k)&&!ships.get(k).state){
   if(!['-','escuna','brig','navio-pirata','fragata','galeao','nau'].includes(v))return null;
   const state=v==='-'?{}:{type:v};
   const fields=['cp','wounds','morale','commonCrew','woundsMax','cpLimit'];
   for(const [i,field] of fields.entries()){
    const raw=a[i+3];if(raw==='-')continue;
    if(!/^\d{1,10}$/.test(raw)||Number(raw)>(field==='morale'?3:1000000000))return null;
    state[field]=Number(raw);
   }
   ships.get(k).state=state;
  }else if(type==='R'&&a.length===5&&ships.has(k)&&key(v)&&!ships.get(k).roles.some(r=>r.id===v)&&
    (w==='-'&&x==='-'||w==='player'&&pc(x)||w==='npc'&&npc(x))){
   if(x!=='-'&&occupied.has(x))return null;if(x!=='-')occupied.add(x);
   ships.get(k).roles.push({id:v,...(w==='-'?{}:{occupant:{kind:w,id:x}})});
  }else if(type==='M'&&a.length===3&&pc(k)&&ships.has(v)&&!memberships.some(m=>m.id===k))memberships.push({id:k,shipId:v});
  else if(type==='Q'&&a.length===5&&hex32(k)&&pc(v)&&(w==='-'||ships.has(w))&&ships.has(x)&&!requestIds.has(k)){
   requestIds.add(k);requests.push({id:k,member:v,fromShipId:w==='-'?null:w,shipId:x,status:'pending'});
  }else return null;
 }
 if(revision===null)return null;
 for(const s of ships.values())for(const r of s.roles)if(r.occupant?.kind==='player'&&!memberships.some(m=>m.id===r.occupant.id&&m.shipId===s.id))return null;
 return {revision,...(hostOnly?{hostOnly:true}:{}),ships:[...ships.values()],memberships,requests};
}
module.exports={naviosCore};
