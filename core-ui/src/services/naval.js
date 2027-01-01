import {validId,values,guid,stable} from './projections.js';
import {ackChannel,success,fail} from './requests.js';
const ident=x=>typeof x==='string'&&/^[\w.-]{1,128}$/.test(x);
const pending=()=>({...fail('A operação naval aguarda confirmação. Não repita o pedido antes de conferir a mesa.'),pending:true});
const list=x=>values(x).filter(v=>v&&typeof v==='object');
const label=x=>typeof x==='string'?x.slice(0,120):'';
function project(v){
 const ships=list(v.ships).filter(x=>ident(x.id)).map(x=>({id:x.id,name:label(x.name),...(x.state?{state:Object.fromEntries(['type','cp','cpLimit','wounds','woundsMax','morale','commonCrew'].filter(k=>x.state[k]!==undefined).map(k=>[k,x.state[k]]))}:{}),roles:list(x.roles).filter(r=>ident(r.id)).map(r=>({id:r.id,name:label(r.name),...(r.occupant?{occupant:ident(r.occupant.id)&&['npc','player'].includes(r.occupant.kind)?{id:r.occupant.id,kind:r.occupant.kind,name:label(r.occupant.name)}:{kind:'unknown'}}:{})}))}));
 const ids=new Set(ships.map(s=>s.id)),requests=list(v.requests).filter(r=>ident(r.id)&&ids.has(r.shipId)&&r.status==='pending').map(r=>({id:r.id,shipId:r.shipId,fromShipId:ids.has(r.fromShipId)?r.fromShipId:null,profileId:ident(r.profileId)?r.profileId:null,name:label(r.name),shipName:ships.find(s=>s.id===r.shipId)?.name,status:r.status}));
 return {hostOnly:v.hostOnly===true,sessionId:v.sessionId,revision:v.revision,shipId:ids.has(v.shipId)?v.shipId:null,ships,requests,memberships:list(v.memberships).filter(m=>ident(m.profileId||m.id)&&ids.has(m.shipId)).map(m=>({profileId:m.profileId||m.id,shipId:m.shipId}))};
}
const pathOf=c=>'forjaNaval/coreNaval/'+c.room;
const projectionPath=c=>pathOf(c)+(c.session.role==='master'?'/master':'/players/'+c.uid);
export async function readNaval(t,c,bridge){
 const beat=await bridge(t,c);if(!beat.connected)return null;
 let v;try{v=await t.read(projectionPath(c))}catch{return null}
 const offset=await t.read('.info/serverTimeOffset'),age=Date.now()+(Number(offset)||0)-v?.at;
 if(v?.configured!==true||v.sessionId!==beat.sessionId||!Number.isFinite(age)||age<-1000||age>15000||!Number.isSafeInteger(v.revision)||v.revision<0||!c.valid())return null;
 const p=project(v);if(v.shipId&&!p.shipId)return null;return p;
}
const simpleShip=s=>({id:s.id,name:s.name,roles:s.roles,...s.state,hull:Number.isFinite(s.state?.wounds)&&Number.isFinite(s.state?.woundsMax)?Math.max(0,s.state.woundsMax-s.state.wounds):null,maxHull:s.state?.woundsMax??null,crew:[],actions:[],membershipKnown:true,capabilities:{navalAction:false}});
export function navalShip(v,c,selected){
 if(!v)return null;
 const s=v.ships.find(x=>x.id===(selected??v.shipId));
 if(selected&&!s)return null;
 const myRoleId=c.session.role==='player'?s?.roles.find(r=>r.occupant?.kind==='player'&&r.occupant.id===c.uid)?.id:null;
 return {...(s?simpleShip(s):{id:null,name:'',roles:[],crew:[],hull:null,maxHull:null,actions:[],membershipKnown:true}),
 hostOnly:v.hostOnly===true,sessionId:v.sessionId,revision:v.revision,myRoleId,eligibleShips:c.session.role==='player'?v.ships.map(({id,name})=>({id,name})):[],requests:v.requests,
 capabilities:{requestShip:!v.hostOnly&&c.session.role==='player',selectRole:!v.hostOnly&&c.session.role==='player'&&!!s,navalAction:false}};
}
export function navalMaster(v){return {sessionId:v.sessionId,revision:v.revision,ships:v.ships.map(simpleShip),requests:v.requests,memberships:v.memberships}}
export async function sendNaval({t,c,kind,p,bridge,timeout,storage}){
 const master=c.session.role==='master',root=pathOf(c),view=await readNaval(t,c,bridge);
 if(!view||!validId(p.sessionId)||p.sessionId!==view.sessionId||p.revision!==view.revision||!t.transaction||!storage)return fail('A sessão ou a revisão naval mudou. Atualize a mesa.');
 if(view.hostOnly)return fail('O mestre edita o navio no Fantasy Grounds.');
 if(master!==(kind==='decideShipRequest'))return fail('Seu perfil não permite esta operação naval.');
 let body;
 if(kind==='requestShip'){
  if(!view.ships.some(s=>s.id===p.shipId)||p.shipId===view.shipId||view.requests.some(x=>x.status==='pending'))return fail('Embarque indisponível ou pedido pendente.');
  body={kind,shipId:p.shipId};
 }else if(kind==='selectRole'){
  const role=view.ships.find(s=>s.id===p.shipId)?.roles.find(r=>r.id===p.roleId);
  if(view.shipId!==p.shipId||!role||role.occupant&&role.occupant.kind!=='npc')return fail('A função não está disponível.');
  body={kind,shipId:p.shipId,roleId:p.roleId};
 }else if(kind==='decideShipRequest'){
  if(typeof p.approve!=='boolean'||!view.requests.some(x=>x.id===p.requestId))return fail('Este pedido não está mais disponível.');
  body={kind,requestId:p.requestId,approve:p.approve};
 }else return fail('Operação naval indisponível.');
 const ask=root+(master?'/masterAsk':'/asks/'+c.uid),receipt=root+(master?'/masterReceipt':'/receipts/'+c.uid),prior=await t.read(ask),oldReceipt=await t.read(receipt);
 const terminal=order=>oldReceipt?.id===order.id&&oldReceipt.sessionId===view.sessionId&&typeof oldReceipt.ok==='boolean'&&(oldReceipt.ok===true?oldReceipt.code==='ok'&&oldReceipt.revision===order.revision+1:oldReceipt.code!=='uncertain')&&Number.isSafeInteger(oldReceipt.revision)&&oldReceipt.revision>=0&&view.revision>=oldReceipt.revision;
 if(prior?.sessionId===view.sessionId&&!terminal(prior))return pending();
 const q={id:guid(),sessionId:view.sessionId,revision:view.revision,...body,at:t.stamp};
 const journal='mesa-pirata-core:naval:'+c.room+':'+c.uid, previous=JSON.parse(storage.getItem(journal)||'null');
 if(previous?.sessionId===view.sessionId&&!terminal(previous))return pending();
 storage.setItem(journal,JSON.stringify(q));
 // Um recibo sozinho pode chegar antes do snapshot. Observamos os dois, e nunca projetamos localmente a mutação.
 const chan={...t,watch(_p,fn,bad){let r=null,v=null;const emit=()=>fn({r,v});const off=[t.watch(receipt,x=>{r=x;emit()},bad),t.watch(projectionPath(c),x=>{v=x;emit()},bad)];return()=>off.forEach(f=>f())}};
 const watch={...chan,watch(path,f,bad){return path==='__naval' ? chan.watch(path,f,bad):t.watch(path,f,bad)}};
 const res=await ackChannel({t:watch,path:'__naval',timeout,valid:c.valid,disconnectPaths:[['.info/connected',x=>x===true],['forjaNaval/campaignRoom',x=>x===c.room],[c.r+'/bridge',x=>x?.sessionId===q.sessionId]],
  send:async()=>{const now=await readNaval(t,c,bridge);if(!now||now.sessionId!==q.sessionId||now.revision!==q.revision)throw Error('A revisão naval mudou.');const tx=await t.transaction(ask,v=>c.valid()&&stable(v??null)===stable(prior??null)?q:undefined);if(!tx.committed)throw Error('Outro aparelho enviou um pedido antes.');},
  receipt:({r,v})=>{if(r?.id!==q.id||r.sessionId!==q.sessionId||!Number.isSafeInteger(r.revision))return null;
   if(typeof r.ok!=='boolean'||r.revision<0)return null;
   // Commit (inclusive replay idempotente) avança exatamente a revisão esperada.
   if(r.ok===true&&(r.code!=='ok'||r.revision!==q.revision+1))return null;
   if(r.ok===false&&r.code==='uncertain')return pending();
   if(v?.configured!==true||v.sessionId!==q.sessionId||!Number.isSafeInteger(v.revision)||v.revision<r.revision)return null;
   if(r.ok===false)return {...fail('Operação naval recusada pelo Fantasy Grounds ('+label(r.code)+').'),data:{requestId:q.id,sessionId:r.sessionId,revision:r.revision}};
   return success({requestId:q.id,sessionId:r.sessionId,revision:r.revision});}
 });
 if(res.data?.requestId===q.id){const then=await readNaval(t,c,bridge);if(!then||then.sessionId!==q.sessionId||then.revision<res.data.revision)return pending()}
 if(!res.pending)storage.removeItem(journal);return res;
}
