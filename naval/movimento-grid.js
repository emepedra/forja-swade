globalThis.MovimentoGrid=(()=>{
 'use strict';
 const R=globalThis.MovimentoRegras;
 let dialog,identity='',session='',off=()=>{},ref,remote,offset=0,preview,turn,practice,points=[],hard=false,pending,message='',armed=false;
 const sheet=()=>({...S,r:typeof raceRules==='function'?raceRules():S.r});
 const demo=()=>{
  const me={pc:true,x:625,y:625,ct:'eu'};
  return {turn:'demo',me,map:{grid:50,width:1250,height:1250},tokens:[me,{x:725,y:575,pc:false},{x:525,y:675,pc:true}]};
 };
 function reset(){points=[];armed=false;message=''}
 function receive(b){
  if(pending&&b?.result?.revision===pending.revision){
   if(b.result.ok&&turn?.turn===b.turn){
    turn=R.applyStep(turn,pending.cost);
    message='Movimento confirmado.';
   }else message='Movimento recusado. Confira a posição no mapa.';
   pending=null;points=[];armed=false;
  }else if(remote?.revision!==b?.revision)reset();
  remote=b;
  if(b&&turn?.turn!==b.turn){pending=null;turn=R.createTurnMovement(sheet(),b.turn);hard=false}
  draw();
 }
 function connect(store,enabled){
  const id=[store.mode,store.id,store.uid,S.characterId,enabled].join('/');
  if(session===id)return;
  off();off=()=>{};session=id;remote=ref=null;reset();offset=0;
  const who=JSON.stringify([store.id,store.uid,S.characterId]);
  if(identity!==who){identity=who;turn=pending=null;dialog?.close()}
  if(dialog)draw();
  if(!session.startsWith('firebase/')||!enabled||!store.db)return;
  ref=store.db.ref('forjaNaval/actions/'+store.id+'/'+store.uid);
  const state=ref.child('movement'),clock=store.db.ref('.info/serverTimeOffset');
  const read=s=>receive(s.val()),time=s=>{offset=s.val()||0};
  state.on('value',read,()=>receive(null));clock.on('value',time);
  off=()=>{state.off('value',read);clock.off('value',time)};
 }
 function decorate(name){
  const host=name.parentElement;
  if(!host||host.querySelector('.mg-open')||ForjaFicha.viewing())return;
  const b=document.createElement('button');
  b.type='button';b.textContent='Mover';b.className='mg-open';b.onclick=open;
  (host.querySelector('.ej-rank')||host).append(b);
 }
 function open(){
  if(dialog||ForjaFicha.viewing())return;
  dialog=document.createElement('dialog');dialog.id='mg';dialog.setAttribute('aria-label','Movimento tático');
  document.body.append(dialog);
  preview=demo();practice=R.createTurnMovement(sheet(),'demo');reset();
  if(pending&&Date.now()-pending.at>21000)pending=null;
  const timer=setInterval(()=>{
   if(remote&&!fresh())receive(null);
   if(pending&&Date.now()-pending.at>21000){pending=null;message='Sem confirmação. Confira no FG.';draw()}
  },1000);
  dialog.onclose=()=>{clearInterval(timer);dialog.remove();dialog=null};
  draw();dialog.showModal();
 }
 const fresh=()=>remote&&Math.abs(Date.now()+offset-remote.at)<10000;
 const key=p=>p.gx+','+p.gy;
 function draw(){
  if(!dialog)return;
  if(ForjaFicha.viewing()){dialog.close();return}
  const live=fresh(),b=live?remote:preview,s=live?turn:practice;
  const {me,map,tokens}=b,g=map.grid,locked=!!pending;
  const options={...map,me,tokens,remaining:s.remaining,difficult:hard,crawl:s.prone,sheet:sheet()};
  const route=R.planPath(options,points);
  const available=new Set(R.reachableCells(options).map(key)),path=new Set(route?.cells.map(key));
  dialog.replaceChildren();
  function add(parent,tag,cls,label=''){
   const e=document.createElement(tag);e.className=cls;e.textContent=label;parent.append(e);return e;
  }
  function button(parent,label,fn,disabled=false,cls=''){
   const e=add(parent,'button',cls,label);e.type='button';e.disabled=disabled;e.onclick=fn;return e;
  }
  const head=add(dialog,'div','mg-head');
  add(head,'strong','','Deslocamento: '+s.remaining+' / '+(s.pace+s.run));
  button(head,'Fechar',()=>dialog.close());
  add(dialog,'div','mg-status',live?'Seu turno · Confira paredes no FG.':'Demonstração local · Aguarde a ponte do Mestre no seu turno.');
  const grid=add(dialog,'div','mg-board'),cx=Math.floor(me.x/g),cy=Math.floor(me.y/g);
  const url=map.mapImageUrl||map.dataUrl;
  if(url&&/^(https:\/\/|data:image\/(png|jpeg|webp);base64,)/i.test(url)){
   const img=add(grid,'img','');img.alt='';img.src=url;img.referrerPolicy='no-referrer';
   Object.assign(img.style,{width:100*map.width/(13*g)+'%',height:100*map.height/(13*g)+'%',left:(6-cx)*100/13+'%',top:(6-cy)*100/13+'%'});
  }
  for(let gy=cy-6;gy<=cy+6;gy++)for(let gx=cx-6;gx<=cx+6;gx++){
   const p={gx,gy},k=key(p),can=available.has(k);
   const distance=t=>Math.max(Math.abs(Math.floor(t.x/g)-gx),Math.abs(Math.floor(t.y/g)-gy));
   const mine=gx===cx&&gy===cy,t=tokens.find(t=>!distance(t));
   const threat=tokens.some(t=>!t.pc&&distance(t)===1);
   const label=mine?'◆':t?t.pc?'●':'▲':path.has(k)?'•':'';
   const cell=button(grid,label,()=>{

    const next=[...points,p];
    if(R.planPath(options,next)){points=next;message=''}else message='Sem saldo para esse trecho. Desfaça um ponto.';
    armed=false;draw();
   },!can||locked,'mg-cell');
   cell.setAttribute('aria-label','Casa '+k+(mine?' você':t?t.pc?' aliado':' inimigo':''));
   cell.classList.toggle('reach',can);cell.classList.toggle('danger',threat);
   cell.classList.toggle('path',path.has(k));
   if(mine||t)cell.classList.add(mine?'self':t.pc?'friend':'foe');
  }
  const info=add(dialog,'div','mg-info',locked?'Aguardando confirmação do FG…':route?'Custo '+route.cost+(route.warning?' · Retirada! Risco de ataque livre.':' · Toque para adicionar outro ponto.'):message||'◆ Você   ● Aliado   ▲ Inimigo   ·   Toque no destino');
  info.setAttribute('role','status');
  if(s.run)add(dialog,'strong','mg-alert','Corrida +'+s.run+' · -2 nas outras ações deste turno');
  const bar=add(dialog,'div','mg-bar');
  function change(next){if(live)turn=next;else practice=next;reset();draw()}
  button(bar,'Correr (+d'+s.runDie+', -2 ações)',()=>change(R.rollRun(s)),locked||!!s.run);
  button(bar,'Terreno difícil (2×)',()=>{hard=!hard;reset();draw()},locked).setAttribute('aria-pressed',hard);
  button(bar,s.prone?'Levantar (-2)':'Rastejar (2×)',()=>change(s.prone?R.standUp(s):{...s,prone:true}),locked||s.prone&&s.remaining<2);
  button(bar,'Desfazer passo',()=>{points.pop();armed=false;message='';draw()},locked||!points.length);
  button(dialog,armed?'Confirmar retirada':live?'Mover agora':'Mover agora · simular',()=>{
   if(route.warning&&!armed){armed=true;draw();return}
   if(!live){Object.assign(me,{x:route.x,y:route.y});change(R.applyStep(s,route.cost));return}
   if(!fresh()||b!==remote||!ref||pending||ForjaFicha.viewing())return;
   const job=pending={revision:b.revision,cost:route.cost,at:Date.now()};
   draw();
   ref.child('moveAsk').set({...points.at(-1),revision:b.revision,at:{'.sv':'timestamp'}}).catch(()=>{
    if(pending===job){pending=null;reset();message='Pedido recusado pela mesa.';draw()}
   });
  },locked||!route,'mg-go');
 }
 return {connect,decorate,open};
})();
