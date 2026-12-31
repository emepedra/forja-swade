(function(){
'use strict';
const $=id=>document.getElementById(id),N=ForjaNavalSync,R=ForjaRecursos;
let session,room,mode='test',coreMode=true,confirmTimer=null,confirmGate=0,players={},sheets=[],links=[],online=false,alive=0,source=null,stops=[],choice={},queue=Promise.resolve();
let attempt='';
async function post(url,body,id=attempt){
 const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...(id?{'X-MP-Campaign':id}:{})},body:JSON.stringify(body),keepalive:url==='/campanha/sair'});
 if(!r.ok)throw Error('A ponte recusou os dados.');
 if(url.startsWith('/campanha/'))return r.json();
}
const release=id=>{if(id)post('/campanha/sair',{},id).catch(()=>{})};
// Em fila, para a ponte receber os totais na ordem em que o Firebase os confirmou.
const later=job=>{const gate=confirmGate;return queue=queue.then(()=>gate===confirmGate&&job()).catch(e=>{if(gate===confirmGate)warn(e.message)})};
const warn=t=>{$('aviso').textContent=t||''};
const el=(tag,props={},...kids)=>{let n=Object.assign(document.createElement(tag),props);n.append(...kids);return n};
const storeKey=()=>'mesa-pirata-fg-vinculos:'+room;
const readLinks=()=>{try{let v=JSON.parse(localStorage.getItem(storeKey()));return Array.isArray(v)?v:[]}catch{return []}};
const fichas=()=>window.PonteFichas,cena=()=>window.PonteCena,npcs=()=>window.PonteNpcs;
function saveLinks(next){links=next;localStorage.setItem(storeKey(),JSON.stringify(links));later(()=>post('/vinculos',{links}));draw();fichas().refresh();cena().refresh()}
const sendValues=()=>{let body={online,players:Object.fromEntries(Object.entries(players).map(([u,p])=>[u,{total:R.totals(p),max:R.limits(p)}]))};later(()=>post('/valores',body))};
const key=()=>Array.from(crypto.getRandomValues(new Uint8Array(4)),n=>n.toString(16).padStart(2,'0')).join('');

function draw(){
 $('mesa').hidden=!source;
 if(!source)return;
 $('estado').textContent=(online?'Firebase conectado. ':'Sem conexão com o Firebase. ')+(alive?'Fantasy Grounds conectado.':'No chat do Fantasy Grounds, digite /ponte on.');
 $('fichas').replaceChildren(...sheets.map(s=>{
  let l=links.find(x=>x.id===s.id),row=el('div',{className:'linha'},el('strong',{textContent:s.name||'(sem nome)'}));
  if(fichas().synced(s.id))row.append(el('small',{textContent:'Ficha inteira sincronizada'}));
  if(l){
   let p=players[l.uid];row.append(p?p.name+' · Ferimentos '+p.wounds+' / '+p.maxWounds+R.LIST.slice(1).filter(x=>R.read(p,x.id)).map(x=>' · '+x.name+(x.flag?'':' '+R.read(p,x.id))).join(''):'Jogador fora da mesa',el('button',{className:'leve',textContent:'Desvincular',onclick:()=>{fichas().loosen(l.id,true);saveLinks(links.filter(x=>x!==l))}}));
  }else{
   let free=Object.entries(players).filter(([u])=>!links.some(x=>x.uid===u)),pick=el('select',{ariaLabel:'Jogador de '+s.name,onchange:e=>{choice[s.id]=e.target.value;draw()}},el('option',{value:'',textContent:'Escolha o jogador'}),...free.map(([u,p])=>el('option',{value:u,textContent:p.name})));
   let uid=free.some(([u])=>u===choice[s.id])?choice[s.id]:'';pick.value=uid;row.append(pick);
   if(uid){let p=players[uid],join=from=>{delete choice[s.id];fichas().loosen(s.id,false);saveLinks([...links,{id:s.id,uid,link:key(),from}])};
    row.append(el('small',{textContent:'No Fantasy Grounds: '+s.text}),el('button',{textContent:'Começar com os valores do Fantasy Grounds',onclick:()=>join('fg')}),el('button',{textContent:'Começar com os valores da Forja',onclick:()=>join('forja')}));}
  }
  return el('li',{},row);
 }));
 if(!sheets.length)$('fichas').append(el('li',{textContent:'Nenhuma ficha recebida ainda.'}));
}
async function run(op){
 const gate=confirmGate;let result={token:op.token,ok:false};
 try{let card=await R.change(session.db.ref('forjaNaval/rooms/'+room+'/players/'+op.uid),{add:op.add,set:op.set,mark:op.mark});result.total=R.totals(card);result.seen=card.fg.seen;result.ok=true;warn('')}
 catch(e){warn(/permission/i.test(e.code||e.message)?'Esta conta não pode alterar os recursos desse jogador.':'Não gravei a mudança: '+e.message)}
 if(gate===confirmGate)later(()=>post('/resultado',result));
}
function stop(){
 confirmGate++;release(attempt);attempt='';clearInterval(confirmTimer);confirmTimer=null;
 $('nomeCampanhaFG').value='';$('confirmarCampanha').hidden=true;
 $('conectarCampanha').onclick=null;$('nomeCampanhaFG').oninput=null;
 for(const f of stops.splice(0))f();
 source?.close();source=null;online=false;alive=0;
 players={};sheets=[];links=[];choice={};draw();
}
async function askCampaign(expected,stillAllowed,lock){
 const gate=++confirmGate,input=$('nomeCampanhaFG'),go=$('conectarCampanha');
 let busy=false,checking=false;
 const valid=()=>gate===confirmGate&&stillAllowed();
 const fail=()=>{if(gate===confirmGate)lock('Sessão encerrada. Confira a conta e a sala. Recarregue o painel, use /ponte on e confirme com novo código.')};
 const verify=async()=>{
  const read=async path=>(await session.db.ref(path).once('value')).val();
  const [owner,current,connected]=await Promise.all(['forjaNaval/ownerReady','forjaNaval/campaignRoom','.info/connected'].map(read));
  if(!valid()||owner!==true||current!==expected||connected!==true)throw Error('Sessão indisponível.');
 };
 for(const [path,value] of [['forjaNaval/ownerReady',true],['forjaNaval/campaignRoom',expected],['.info/connected',true]]){
  const ref=session.db.ref(path),watch=s=>{if(s.val()!==value)fail()};
  stops.push(()=>ref.off('value',watch));ref.on('value',watch,fail);
  if(!valid())return;
 }
 $('acessoPonte').hidden=true;$('sairPonte').hidden=false;
 $('confirmarCampanha').hidden=false;input.value='';go.disabled=true;
 $('estado').textContent='Mestre autenticado. Confirme a sessão do Fantasy Grounds.';
 const refresh=()=>{go.disabled=busy||!valid()||!attempt||!/^\d{8}$/.test(input.value)};
 input.oninput=refresh;
 async function presence(){
  if(checking||busy||!valid())return;
  checking=true;
  try{
   const r=await fetch('/presenca',{cache:'no-store'});
   const live=r.ok&&(await r.json()).fg===true;
   if(!valid()||busy)return;
   if(!live&&attempt)return fail();
   if(live&&!attempt){
    await verify();
    const {attempt:id}=await post('/campanha/iniciar',{});
    if(!valid()){release(id);return}
    if(!id)throw Error();
    attempt=id;
   }
   $('presencaFG').textContent=attempt?'Digite o código do chat do host em até 60 segundos.':'Aguardando sessão. Use /ponte on com a extensão atualizada ou use o modo de teste.';
  }catch{fail()}finally{checking=false;refresh()}
 }
 go.onclick=async()=>{
  if(!valid()||go.disabled||busy)return;
  busy=true;refresh();clearInterval(confirmTimer);
  const code=input.value;input.value='';
  try{
   await verify();
   const {once}=await post('/campanha/confirmar',{code});
   if(!once||!valid())throw Error();
   await verify();
   room=expected;$('confirmarCampanha').hidden=true;
   await open(valid,once,fail);
  }catch{fail()}
 };
 await presence();if(valid()&&!busy)confirmTimer=setInterval(presence,1500);
}
async function open(stillAllowed=()=>true,once='',fail){
 if(!once){
  stop();warn('');$('acessoPonte').hidden=true;
  const campaign=(await session.db.ref('forjaNaval/campaignRoom').once('value')).val();
  if(!stillAllowed())return;
  if(mode==='campaign'||campaign===room)throw Object.assign(Error('A ponte só aceita sala de teste.'),{code:'campanha'});
 }
 let base=session.db.ref('forjaNaval/rooms/'+room+'/players'),conn=session.db.ref('.info/connected');links=readLinks();
 // Hora da observação no host: uma escrita enfileirada offline nunca renova a presença.
 const br=session.db.ref('forjaNaval/rooms/'+room+'/bridge'),off=session.db.ref('.info/serverTimeOffset');
 let skew=null,publicSession='',lastBeat=0,lastPublish=0;
 const onSkew=s=>{skew=Number.isFinite(s.val())?s.val():null};off.on('value',onSkew);stops.push(()=>off.off('value',onSkew));
 const coreSession=()=>source===es&&online&&alive&&stillAllowed()&&Date.now()-lastBeat<15000?publicSession:'';
 function heartbeat(ev){
  const msg=JSON.parse(ev.data||'{}'),at=msg.observedAt;
  if(source!==es||!online||!stillAllowed()||!Number.isFinite(skew)||!Number.isSafeInteger(at)||at>Date.now()+250||Date.now()-at>4500||!/^[a-f0-9]{32}$/.test(msg.sessionId))return;
  const changed=publicSession!==msg.sessionId;publicSession=msg.sessionId;lastBeat=at;
  if(!changed&&at-lastPublish<3500)return;
  lastPublish=at;br.set({sessionId:publicSession,at:Math.floor(at+skew)}).catch(()=>{lastPublish=0});
  fichas().coreTick?.();
 }
 let es=source=new EventSource(once?'/eventos?once='+once:'/eventos'),timer;
 if(once){
  es.onerror=fail;
  await new Promise(resolve=>{es.onopen=resolve;stops.push(resolve)});
  if(es!==source||!stillAllowed())return;
  online=true;warn('');
  confirmTimer=setInterval(()=>post('/campanha/vivo',{}).catch(fail),5000);
  $('estado').textContent='Sessão de campanha confirmada.';
 }
 stops.push(()=>clearTimeout(timer));
 if(coreMode){
  // Sem regras novas ou marcador confirmado, não publicamos presença nem abrimos relay.
  let timerPolicy;
  try{
   await Promise.race([window.ForjaCoreMapPolicy.lockCoreMap({db:session.db,room,valid:()=>es===source&&stillAllowed()}),
    new Promise((_,reject)=>{timerPolicy=setTimeout(()=>reject(Error('Prazo da política Core.')),8000)})]);
   if(es!==source||!stillAllowed())return;
   await post('/core-map-policy',{room,blocked:true});
  }catch(e){if(once)return fail();stop();warn('Política de mapa Core não confirmada. A ponte ficou bloqueada.');return}
  finally{clearTimeout(timerPolicy)}
 }

 if(once&&mode==='campaign'&&window.ForjaCoreNaval)stops.push(window.ForjaCoreNaval.mount({
  db:session.db,room,es,post,coreSession,links:()=>links,sheets:()=>sheets,players:()=>players,
  live:()=>source===es&&online&&alive&&stillAllowed(),stamp:session.sdk.database.ServerValue.TIMESTAMP,warn
 }));
 if(!coreMode&&typeof mobileMovement==='function')stops.push(mobileMovement({db:session.db,room,es,scene:()=>cena().scene(),links:()=>links,players:()=>players,live:()=>source===es&&online&&alive&&stillAllowed(),warn}));
 stops.push(window.ForjaFGMovimento.mount($('movimento'),es));
 const connected=()=>{later(()=>post('/vinculos',{links}));sendValues();draw()};
 if(once||es.readyState===1)connected();else es.onopen=connected;
 es.addEventListener('op',e=>{if(es===source&&stillAllowed())run(JSON.parse(e.data))});
 es.addEventListener('fg',e=>{sheets=JSON.parse(e.data).sheets;draw();fichas().refresh()});
 es.addEventListener('ficha',e=>fichas().photo(JSON.parse(e.data)));
 es.addEventListener('cena',e=>cena().show(JSON.parse(e.data).text));es.addEventListener('acao',e=>cena().answer(JSON.parse(e.data)));
 es.addEventListener('npc',e=>npcs().made(JSON.parse(e.data).id));es.addEventListener('npcpreso',e=>npcs().stuck(JSON.parse(e.data).id));
 es.addEventListener('teimosa',e=>{const s=sheets.find(x=>x.id===JSON.parse(e.data).id);warn('O Fantasy Grounds não aceitou uma mudança na ficha de '+(s?.name||'um personagem')+'. O resto continua sincronizado.')});
 es.addEventListener('core-proof',e=>{if(coreSession())fichas().confirmCore?.(JSON.parse(e.data))});
 es.addEventListener('vivo',e=>{heartbeat(e);clearTimeout(timer);timer=setTimeout(()=>{if(once)return fail();alive=0;draw();cena().refresh();npcs().refresh()},15000);if(!alive){alive=1;draw();cena().refresh();fichas().refresh()}npcs().refresh()});
 es.addEventListener('trocado',()=>{if(once)return fail();stop();$('estado').textContent='A ponte foi aberta em outra aba.'});
 let onPlayers=s=>{players=s.val()||{};sendValues();draw();fichas().refresh();cena().refresh()},onConn=s=>{if(once&&s.val()!==true)return fail();online=s.val()===true;sendValues();draw();cena().refresh();npcs().refresh()};
 stops.push(()=>base.off('value',onPlayers),()=>conn.off('value',onConn));
 base.on('value',onPlayers,()=>{stop();warn('O Firebase recusou a leitura da sala.')});conn.on('value',onConn);
 await fichas().open({db:session.db,uid:session.auth.currentUser.uid,stamp:session.sdk.database.ServerValue.TIMESTAMP,room,coreSession,post:(u,b)=>later(()=>post(u,b)),warn,el,newId:N.roomId,sheets:()=>sheets,players:()=>players,links:()=>links,online:()=>online,alive:()=>!!alive,
  link:(id,uid)=>saveLinks([...links,{id,uid,link:key(),from:'forja'}]),unlink:id=>saveLinks(links.filter(l=>l.id!==id)),draw});
 if(es!==source||!stillAllowed()){if(!source)fichas().close();return}
 stops.push(()=>fichas().close());
 cena().open({db:session.db,coreSession,stamp:session.sdk.database.ServerValue.TIMESTAMP,room,post,warn,players:()=>players,links:()=>links,online:()=>online,alive:()=>!!alive});stops.push(()=>cena().close());
 npcs().open({db:session.db,stamp:session.sdk.database.ServerValue.TIMESTAMP,room,post,warn,online:()=>online,alive:()=>!!alive});stops.push(()=>npcs().close());
}
async function start(){
 let s=await (await fetch('/setup')).json();mode=s.mode==='campaign'?'campaign':'test';coreMode=s.coreMode!==false;room=s.room;session=await N.connectAuth(s);
 let gen=0,offAccess=null;const incoming=mode==='test'&&N.takeAccessLink(),profile=ForjaRoomAccess.createClient({endpoint:'/api/mesa-pirata/acesso',session});
 if(incoming){try{await session.auth.signOut();await N.signInLink(session.auth,incoming,s.accessEndpoint)}catch{warn('O link não funcionou. Confira se ainda está válido.')}}
 const lock=msg=>{stop();$('estado').textContent=msg;$('acessoPonte').hidden=false;$('sairPonte').hidden=!session.auth.currentUser};
 session.auth.onAuthStateChanged(async u=>{
  const mine=++gen;offAccess?.();offAccess=null;stop();
  if(!await N.isLinkUser(u)){if(mine===gen)lock('Entre com a senha do mestre.');return}
  if(mine!==gen)return;const ref=session.db.ref('forjaNaval/access/'+u.uid);
  let opened=false,serial=0,authorized=false;const cb=async snap=>{const revision=++serial;
   let owner=false;try{owner=(await session.db.ref('forjaNaval/ownerReady').once('value')).val()===true}catch{}
   if(mine!==gen||revision!==serial)return;
   authorized=mode==='campaign'?owner:(owner||snap.val()?.role==='manager');
   if(!authorized){opened=false;lock('Este link não tem autorização de mestre.');return}
   if(opened)return;opened=true;
   const stillAllowed=()=>mine===gen&&authorized&&session.auth.currentUser?.uid===u.uid;
   try{if(mode==='campaign'){
     const campaign=(await session.db.ref('forjaNaval/campaignRoom').once('value')).val();if(!stillAllowed())return;
     if(!/^[a-f0-9]{32}$/.test(campaign))throw Error('campanha indisponível');
     await askCampaign(campaign,stillAllowed,msg=>{authorized=false;lock(msg)});
    }else{await open(stillAllowed);if(stillAllowed())$('sairPonte').hidden=false}
   }catch(e){opened=false;lock(mode==='campaign'?'A campanha publicada não está disponível. Confira a conta Mestre.':e.code==='campanha'?'A ponte só aceita sala de teste.':'A ponte não abriu. Verifique a autorização e a sala de teste.')}
  };
  ref.on('value',cb,()=>{if(mine===gen){authorized=false;serial++;lock('A autorização de mestre não pôde ser verificada.')}});offAccess=()=>ref.off('value',cb);
 });
 $('acessoPonte').onsubmit=async ev=>{ev.preventDefault();const input=$('linkPonte'),go=$('entrar');let senha=input.value;input.value='';
  if(!ForjaRoomAccess.validPassword(senha)){warn('Digite o PIN de 4 dígitos do mestre.');return}go.disabled=true;warn('');
  try{await session.auth.signOut();const r=await profile.login('mestre',senha);if(!r.ok)warn(r.error==='invalid_credentials'||r.error==='password_required'?'Senha do mestre incorreta.':'Não foi possível entrar. Tente novamente.')}catch{warn('Não foi possível entrar. Tente novamente.')}finally{senha='';go.disabled=false}};
 $('sairPonte').onclick=()=>{gen++;stop();return session.auth.signOut()};
 window.addEventListener?.('pagehide',stop);
}
window.PonteFG={session:()=>session};
start().catch(()=>{$('estado').textContent='A ponte não abriu.';warn('Não foi possível conectar.')});
})();
