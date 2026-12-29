// O painel autenticado traduz uma célula pedida pelo dono em um comando local.
'use strict';
function mobileMovement({db,room,es,scene,links,players,live,warn}){
 let enabled=false,closed=false,fg=null,received=0,offset=0,channel=null;
 const clock=db.ref('.info/serverTimeOffset'),unlock=db.ref('forjaNaval/rooms/'+room+'/unlocks/movement');
 const stamp={'.sv':'timestamp'};
 const error=()=>{if(!closed)warn('Movimento pelo celular indisponível. Confira as permissões da mesa.')};
 const onClock=s=>{offset=s.val()||0};
 function current(){
  if(closed||!enabled||!live()||!fg?.panelId||Date.now()-received>3000)return;
  const combat=scene(),active=combat?.list.filter(c=>c.turn);
  if(active?.length!==1||!active[0].pc||!active[0].sheet)return;
  const actor=active[0],all=links(),owners=all.filter(l=>l.id===actor.sheet);
  if(owners.length!==1)return;
  const uid=owners[0].uid;
  if(!uid||!Object.hasOwn(players(),uid)||all.filter(l=>l.uid===uid).length!==1)return;
  const token=fg.tokens.find(t=>t.ct===actor.id&&t.pc&&t.tokenId);
  const image=token&&fg.maps.find(m=>m.map===token.map);
  if(!image||!(image.grid>0))return;
  const {map,width,height,grid,mapImageUrl}=image;
  const board={map,width,height,grid};
  if(mapImageUrl)board.mapImageUrl=mapImageUrl;
  // Os nomes brutos da extensão de movimento podem revelar NPCs não identificados.
  const tokens=fg.tokens.filter(t=>t.map===map&&t.tokenId&&Number.isFinite(t.x)&&Number.isFinite(t.y)
   &&t.x>=0&&t.y>=0&&t.x<width&&t.y<height).map(({ct,pc,tokenId,x,y})=>
    ({ct,pc,tokenId,x,y,map,name:combat.list.find(c=>c.id===ct)?.name||''})).sort((a,b)=>a.ct.localeCompare(b.ct));
  const me=tokens.find(t=>t.ct===actor.id);
  if(!me)return;
  const state={turn:combat.round+':'+actor.id,map:board,me,tokens};
  return {uid,state,key:JSON.stringify([fg.panelId,actor.sheet,state])};
 }
 function clear(){
  if(!channel)return;
  const {ask,watch,out}=channel;
  channel=null;
  ask.off('value',watch);
  out.onDisconnect().cancel().catch(error);
  out.remove().catch(error);
 }
 function publish(c,view,result=null){
  c.image=view.state.map.mapImageUrl;
  c.key=view.key;
  c.sent=Date.now();
  c.pending=null;
  c.revision=crypto.randomUUID();
  c.out.set({...view.state,result,revision:c.revision,at:stamp}).catch(error);
 }
 function refresh(){
  const view=current();
  if(!view||view.uid!==channel?.uid||view.state.turn!==channel?.turn)clear();
  if(!view)return;
  if(!channel){
   const path='forjaNaval/actions/'+room+'/'+view.uid;
   const c=channel={uid:view.uid,turn:view.state.turn,out:db.ref(path+'/movement'),ask:db.ref(path+'/moveAsk')};
   c.out.onDisconnect().remove().catch(error);
   publish(c,view);
   c.watch=s=>asked(c,s.val());
   c.ask.on('value',c.watch,error);
   return;
  }
  const c=channel,p=c.pending;
  if(p){
   // A revogação não pode aguardar o recibo do FG. Preserve a revisão.
   if(c.image&&c.image!==view.state.map.mapImageUrl){
    c.image=null;
    c.out.update({'map/mapImageUrl':null}).catch(error);
   }
   const ack=fg.last,me=view.state.me;
   if(p.failed||Date.now()-p.start>16000)return publish(c,view,{revision:c.revision,ok:false});
   if(p.id&&ack?.id===p.id){
    const near=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<.01;
    const ok=ack.code==='ok'&&me.map===p.q.map&&me.tokenId===p.q.tokenId&&
     near(ack.after?.x,me.x)&&near(ack.after?.y,me.y)&&
     Math.floor(me.x/view.state.map.grid)===p.gx&&Math.floor(me.y/view.state.map.grid)===p.gy;
    if(ok||ack.code!=='ok')return publish(c,view,{revision:c.revision,ok});
   }
  }else if(c.key!==view.key)return publish(c,view);
  if(Date.now()-c.sent>=4000){c.sent=Date.now();c.out.update({at:stamp}).catch(error)}
 }
 async function asked(c,a){
  if(channel!==c||!a||c.pending||a.revision!==c.revision)return;
  const view=current();
  if(!view||view.uid!==c.uid||view.key!==c.key)return refresh();
  const {me,map,tokens}=view.state,{gx,gy}=a,{grid,width,height}=map;
  const age=Date.now()+offset-a.at;
  if(fg.pending||!Number.isFinite(a.at)||age>5000||age< -1000||
     !Number.isSafeInteger(gx)||!Number.isSafeInteger(gy)||gx<0||gy<0||
     (gx+1)*grid>width||(gy+1)*grid>height||
     tokens.some(t=>(!t.pc||t.ct===me.ct)&&Math.floor(t.x/grid)===gx&&Math.floor(t.y/grid)===gy))
   return publish(c,view,{revision:c.revision,ok:false});
  const q={op:'move',ct:me.ct,map:me.map,tokenId:me.tokenId,fromX:me.x,fromY:me.y,x:(gx+.5)*grid,y:(gy+.5)*grid};
  const p=c.pending={q,gx,gy,start:Date.now()};
  try{
   const response=await fetch('/painel-movimento',{method:'POST',headers:{'Content-Type':'application/json','X-MP-Painel':fg.panelId},body:JSON.stringify(q)});
   if(!response.ok)throw Error();
   p.id=(await response.json()).id;
   if(!p.id)throw Error();
  }catch{p.failed=true}
  if(channel===c&&c.pending===p)refresh();
 }
 const onUnlock=s=>{enabled=s.val()===true;refresh()};
 const offline=()=>{fg=null;clear()};
 const receive=e=>{fg=JSON.parse(e.data);received=Date.now();refresh()};
 clock.on('value',onClock);
 unlock.on('value',onUnlock,()=>{enabled=false;clear();error()});
 es.addEventListener('movimento',receive);
 es.addEventListener('error',offline);
 const timer=setInterval(refresh,1000);
 return ()=>{
  closed=true;clearInterval(timer);clear();
  clock.off('value',onClock);unlock.off('value',onUnlock);
  es.removeEventListener('movimento',receive);es.removeEventListener('error',offline);
 };
}
if(typeof module==='object')module.exports=mobileMovement;
