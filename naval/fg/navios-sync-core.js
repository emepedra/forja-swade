(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.ForjaCoreNaval=v})(globalThis,function(){
'use strict';
const hex=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x),uidOk=x=>typeof x==='string'&&/^mp-link-[a-f0-9]{32}$/.test(x),key=x=>typeof x==='string'&&/^[\w-]{1,96}$/.test(x)&&x!=='-',rev=x=>Number.isInteger(x)&&x>=0&&x<=2147483646;
const rows=x=>Array.isArray(x)?x:[];
function project(snapshot,bindings,at){
 const bySheet=new Map(bindings.map(b=>['charsheet.'+b.sheet,b]));
 const memberMap=new Map(rows(snapshot.memberships).map(m=>[m.id,m.shipId]));
 let ordinal=0;
 const ships=rows(snapshot.ships).map(s=>({id:s.id,name:String(s.name||s.id).slice(0,80),...(s.state?{state:Object.fromEntries(['type','wounds','woundsMax','cp','cpLimit','morale','commonCrew'].filter(k=>s.state[k]!==undefined).map(k=>[k,s.state[k]]))}:{}),roles:rows(s.roles).map(r=>{
  const item={id:r.id,name:String(r.id).slice(0,96)};
  if(r.occupant){const b=bySheet.get(r.occupant.id);item.occupant=r.occupant.kind==='npc'?{kind:'npc',id:'npc-'+(++ordinal),name:'Oficial NPC'}:{kind:'player',id:b?.uid||'unlinked-'+(++ordinal),name:b?.name||'Tripulante'};
  }return item
 })}));
 const requests=rows(snapshot.requests).flatMap(q=>{const b=bySheet.get(q.member);return b?[{id:q.id,shipId:q.shipId,...(q.fromShipId?{fromShipId:q.fromShipId}:{}),status:'pending',profileId:b.uid}]:[]});
 const meta={sessionId:snapshot.sessionId,revision:snapshot.revision,at,configured:true,...(snapshot.hostOnly?{hostOnly:true}:{})};
 const master={...meta,ships,requests,memberships:bindings.flatMap(b=>memberMap.has('charsheet.'+b.sheet)?[{profileId:b.uid,shipId:memberMap.get('charsheet.'+b.sheet)}]:[])};
 const players=Object.fromEntries(bindings.map(b=>{
  const id=memberMap.get('charsheet.'+b.sheet);
  return [b.uid,{...meta,...(id?{shipId:id}:{}),ships:ships.filter(s=>s.id===id),requests:requests.filter(r=>r.profileId===b.uid&&r.shipId===id).map(r=>({id:r.id,shipId:id,status:r.status}))}];
 }));
 return {master,players};
}
function packageAsk(q,uid,{sessionId,revision,now,bindings,staleOnly=false}){
 if(!q||!hex(q.id)||!hex(q.sessionId)||q.sessionId!==sessionId||!rev(q.revision)||(staleOnly?q.revision>=revision:q.revision!==revision)||!Number.isFinite(q.at)||(!staleOnly&&now-q.at>15000)||q.at-now>1000)return null;
 const common='at,id,kind,revision,sessionId',master=uid===null;
 const fields=master?',approve,requestId':q.kind==='selectRole'?',roleId,shipId':',shipId';
 if(Object.keys(q).sort().join(',')!==(common+fields).split(',').sort().join(','))return null;
 const out={id:q.id,kind:q.kind,revision:q.revision,sessionId};
 if(master)return q.kind==='decideShipRequest'&&hex(q.requestId)&&typeof q.approve==='boolean'?{...out,requestId:q.requestId,approve:q.approve}:null;
 const b=bindings.filter(b=>b.uid===uid);
 if(b.length!==1||!key(q.shipId)||!['selectRole','requestShip'].includes(q.kind)||q.kind==='selectRole'&&!key(q.roleId))return null;
 return {...out,shipId:q.shipId,...(q.kind==='selectRole'?{roleId:q.roleId}:{}),uid,sheet:b[0].sheet,link:b[0].link,characterId:b[0].characterId};
}
function mount({db,room,es,post,coreSession,links,sheets,players,live,warn,stamp,now=Date.now}){
 const base=db.ref('forjaNaval/coreNaval/'+room),off=db.ref('.info/serverTimeOffset');
 let stopped=false,grants={},offset=0,status=null,view=null,inFlight=null,reading=null,publishBusy=false,lastRead=0,askMap={},masterAsk=null,lastPublication='',dirty=false;
 const done=new Set(),attempted=new Set(),stops=[],token=()=>crypto.randomUUID().replaceAll('-','');
 const still=()=>!stopped&&live()&&!!coreSession()&&status?.configured&&status.sessionId===coreSession(),clock=()=>now()+offset;
 function bindings(){
  const ls=links(),ss=sheets(),ps=players();
  return ls.flatMap(l=>{const s=ss.filter(s=>s.id===l.id);return uidOk(l.uid)&&grants[l.uid]?.role==='player'&&ps[l.uid]&&s.length===1&&hex(s[0].ficha)&&ss.filter(x=>x.ficha===s[0].ficha).length===1&&ls.filter(x=>x.uid===l.uid).length===1&&ls.filter(x=>x.id===l.id).length===1?[{sheet:l.id,uid:l.uid,link:l.link,characterId:s[0].ficha,name:String(ps[l.uid].name||'Tripulante').slice(0,80)}]:[]});
 }
 function listen(ref,fn){ref.on('value',fn,()=>warn('Projeção naval indisponível.'));stops.push(()=>ref.off('value',fn))}
 function event(name,fn){es.addEventListener(name,fn);stops.push(()=>es.removeEventListener(name,fn))}
 function invalidate(){view=null;reading=null;inFlight=null;done.clear();attempted.clear();lastPublication='';lastRead=0}
 listen(off,s=>{offset=Number(s.val())||0});
 listen(db.ref('forjaNaval/access'),s=>{grants=s.val()||{};dirty=true;tick()});
 listen(base.child('asks'),s=>{askMap=s.val()||{};tick()});listen(base.child('masterAsk'),s=>{masterAsk=s.val();tick()});
 event('core-navios-status',e=>{const s=JSON.parse(e.data);if(s.sessionId!==coreSession())return;if(status?.sessionId!==s.sessionId||!s.configured)invalidate();status=s;dirty=true;tick()});
 event('core-navios-snapshot',e=>{const s=JSON.parse(e.data);if(!still()||!reading||s.id!==reading.id||s.sessionId!==coreSession()||s.revision!==status.revision)return;reading=null;view=s;dirty=true;tick()});
 event('core-navios-result',e=>{const r=JSON.parse(e.data);if(!still()||!inFlight||r.id!==inFlight.q.id||r.sessionId!==coreSession())return;
  if(!r.ok&&r.code==='uncertain'){inFlight=null;view=null;return}
  if(r.ok&&!rev(r.revision))return;inFlight.result=r;view=null;reading=null;dirty=true;tick()});
 async function tick(){
  if(!still()||publishBusy)return;
  publishBusy=true;
  try{
   if(inFlight&&now()-inFlight.at>25000&&!inFlight.result){inFlight=null;view=null}
   if(reading&&now()-reading.at>20000)reading=null;
   if(!view||view.revision!==status.revision||now()-lastRead>4500){
    if(!reading){const id=token();reading={id,at:now()};lastRead=now();try{await post('/core-navios-read',{id,sessionId:coreSession()})}catch{reading=null}}
    if(!view||view.revision!==status.revision)return;
   }
   const bs=bindings(),signature=JSON.stringify([view.revision,bs]);
   const read=view;
   if(dirty||signature!==lastPublication){
    const value=project(view,bs,stamp);await base.update({master:value.master,players:Object.keys(value.players).length?value.players:null});
    if(!still()||view!==read)return;lastPublication=signature;dirty=false;
   }
   if(inFlight?.result){
    const f=inFlight,r=f.result;if(r.ok&&view.revision<r.revision)return;
    const dest=f.uid?'receipts/'+f.uid:'masterReceipt';await base.child(dest).set({...r,revision:rev(r.revision)?r.revision:view.revision,at:stamp});if(inFlight===f){done.add(f.q.id);inFlight=null}
   }
   if(view.hostOnly||inFlight||reading)return;
   for(const [uid,q] of [[null,masterAsk],...Object.entries(askMap)]){
    if(!q||done.has(q.id))continue;
    const context={sessionId:coreSession(),revision:view.revision,now:clock(),bindings:bs};
    const packed=packageAsk(q,uid,context);
    // Uma corrida é rejeitada só depois de observar a nova revisão no FG.
    // Nunca afirme que um comando já enviado falhou: seu ACK pode ter sido perdido.
    const stale=!packed&&!attempted.has(q.id)&&packageAsk(q,uid,{...context,staleOnly:true});
    if(!packed&&!stale)continue;
    // O RTDB não autentica um corpo enviado ao relay; cada pedido veio de Rules por UID.
    // Confira Grant novamente antes de enviar, nunca confie no UID declarado no payload.
    if(uid&&(await db.ref('forjaNaval/access/'+uid+'/role').once('value')).val()!=='player')continue;
    if(!still()||view!==read||view.revision!==status.revision||inFlight||(uid?askMap[uid]:masterAsk)!==q)return;
    if(stale){
     if(uid&&!bindings().some(b=>b.uid===uid&&b.sheet===stale.sheet&&b.link===stale.link&&b.characterId===stale.characterId))continue;
     const dest=uid?'receipts/'+uid:'masterReceipt';
     await base.child(dest).set({id:q.id,sessionId:q.sessionId,ok:false,code:'conflict',revision:read.revision,at:stamp});
     done.add(q.id);continue;
    }
    attempted.add(q.id);inFlight={uid,q:packed,at:now()};try{await post('/core-navios',packed)}catch{inFlight=null}
    break;
   }
  }catch(e){warn('Projeção naval não confirmada: '+String(e.message||e));}
  finally{publishBusy=false}
 }
 const timer=setInterval(tick,400);return ()=>{stopped=true;clearInterval(timer);stops.forEach(f=>f())};
}
return {project,packageAsk,mount};
});
