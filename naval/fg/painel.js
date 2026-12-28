(function(){
'use strict';
const $=id=>document.getElementById(id),N=ForjaNavalSync,R=ForjaRecursos;
let session,room,mode='test',confirmTimer=null,confirmGate=0,players={},sheets=[],links=[],online=false,alive=0,source=null,stops=[],choice={},queue=Promise.resolve();
const post=(url,body)=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(r=>{if(!r.ok)throw Error('A ponte recusou os dados.')});
// Em fila, para a ponte receber os totais na ordem em que o Firebase os confirmou.
const later=job=>queue=queue.then(job).catch(e=>warn(e.message));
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
 let result={token:op.token,ok:false};
 try{let card=await R.change(session.db.ref('forjaNaval/rooms/'+room+'/players/'+op.uid),{add:op.add,set:op.set,mark:op.mark});result.total=R.totals(card);result.seen=card.fg.seen;result.ok=true;warn('')}
 catch(e){warn(/permission/i.test(e.code||e.message)?'Esta conta não pode alterar os recursos desse jogador.':'Não gravei a mudança: '+e.message)}
 later(()=>post('/resultado',result));
}
function stop(){
 confirmGate++;clearInterval(confirmTimer);confirmTimer=null;
 $('nomeCampanhaFG').value='';$('confirmarCampanha').hidden=true;
 $('conectarCampanha').onclick=null;$('nomeCampanhaFG').oninput=null;
 for(const f of stops.splice(0))f();
 source?.close();source=null;online=false;alive=0;
 players={};sheets=[];links=[];choice={};draw();
}
async function askCampaign(expected,stillAllowed,confirmed){
 const gate=++confirmGate,name=$('nomeCampanhaFG'),go=$('conectarCampanha');
 let fg=false,busy=false,revision=0;
 $('acessoPonte').hidden=true;$('sairPonte').hidden=false;
 $('confirmarCampanha').hidden=false;name.value='';go.disabled=true;
 $('estado').textContent='Mestre autenticado. Confirme a campanha do Fantasy Grounds.';
 const valid=()=>gate===confirmGate&&stillAllowed();
 const refreshButton=()=>{go.disabled=busy||!valid()||!fg||!name.value.trim()};
 name.oninput=refreshButton;
 async function presence(){
  const mine=++revision;
  let online=false;
  try{
   const r=await fetch('/presenca',{cache:'no-store'});
   online=r.ok&&(await r.json()).fg===true;
  }catch{}
  if(!valid()||mine!==revision)return;
  fg=online;
  $('presencaFG').textContent=fg?'Fantasy Grounds está respondendo. Confirme a campanha aberta.':'Aguardando Fantasy Grounds. Digite /ponte on no chat.';
  refreshButton();
 }
 go.onclick=async()=>{
  if(!valid()||go.disabled||busy)return;
  busy=true;refreshButton();await presence();
  if(!valid())return;
  if(!fg||!name.value.trim()){busy=false;refreshButton();return}
  try{
   const now=(await session.db.ref('forjaNaval/campaignRoom').once('value')).val();
   if(!valid()||now!==expected)throw Error('mudou');
   room=expected;name.value='';await confirmed();
  }catch{
   if(valid()){busy=false;warn('A campanha publicada mudou ou a conexão falhou. Saia e entre novamente.');refreshButton()}
  }
 };
 await presence();if(valid())confirmTimer=setInterval(()=>{if(!busy)return presence()},1500);
}
async function open(stillAllowed=()=>true,confirmed=false){
 stop();warn('');$('acessoPonte').hidden=true;
 let campaign=(await session.db.ref('forjaNaval/campaignRoom').once('value')).val();
 if(!stillAllowed())return;
 if(mode==='campaign'){if(!confirmed||!room||campaign!==room)throw Object.assign(Error('Confirme a campanha publicada.'),{code:'campanha'})}else if(campaign===room)throw Object.assign(Error('A ponte só aceita sala de teste.'),{code:'campanha'});
 let base=session.db.ref('forjaNaval/rooms/'+room+'/players'),conn=session.db.ref('.info/connected');links=readLinks();
 let es=source=new EventSource('/eventos'),timer;
 stops.push(()=>clearTimeout(timer));
 stops.push(window.ForjaFGMovimento.mount($('movimento'),es));
 es.onopen=()=>{later(()=>post('/vinculos',{links}));sendValues();draw()};
 es.addEventListener('op',e=>run(JSON.parse(e.data)));
 es.addEventListener('fg',e=>{sheets=JSON.parse(e.data).sheets;draw();fichas().refresh()});
 es.addEventListener('ficha',e=>fichas().photo(JSON.parse(e.data)));
 es.addEventListener('cena',e=>cena().show(JSON.parse(e.data).text));es.addEventListener('acao',e=>cena().answer(JSON.parse(e.data)));
 es.addEventListener('npc',e=>npcs().made(JSON.parse(e.data).id));es.addEventListener('npcpreso',e=>npcs().stuck(JSON.parse(e.data).id));
 es.addEventListener('teimosa',e=>{const s=sheets.find(x=>x.id===JSON.parse(e.data).id);warn('O Fantasy Grounds não aceitou uma mudança na ficha de '+(s?.name||'um personagem')+'. O resto continua sincronizado.')});
 es.addEventListener('vivo',()=>{clearTimeout(timer);timer=setTimeout(()=>{alive=0;draw();cena().refresh();npcs().refresh()},15000);if(!alive){alive=1;draw();cena().refresh();fichas().refresh()}npcs().refresh()});
 es.addEventListener('trocado',()=>{stop();$('estado').textContent='A ponte foi aberta em outra aba.'});
 let onPlayers=s=>{players=s.val()||{};sendValues();draw();fichas().refresh();cena().refresh()},onConn=s=>{online=s.val()===true;sendValues();draw();cena().refresh();npcs().refresh()};
 stops.push(()=>base.off('value',onPlayers),()=>conn.off('value',onConn));
 base.on('value',onPlayers,()=>{stop();warn('O Firebase recusou a leitura da sala.')});conn.on('value',onConn);
 await fichas().open({db:session.db,uid:session.auth.currentUser.uid,stamp:session.sdk.database.ServerValue.TIMESTAMP,room,post:(u,b)=>later(()=>post(u,b)),warn,el,newId:N.roomId,sheets:()=>sheets,players:()=>players,links:()=>links,online:()=>online,alive:()=>!!alive,
  link:(id,uid)=>saveLinks([...links,{id,uid,link:key(),from:'forja'}]),unlink:id=>saveLinks(links.filter(l=>l.id!==id)),draw});
 if(es!==source||!stillAllowed()){if(!source)fichas().close();return}
 stops.push(()=>fichas().close());
 cena().open({db:session.db,stamp:session.sdk.database.ServerValue.TIMESTAMP,room,post,warn,players:()=>players,links:()=>links,online:()=>online,alive:()=>!!alive});stops.push(()=>cena().close());
 npcs().open({db:session.db,stamp:session.sdk.database.ServerValue.TIMESTAMP,room,post,warn,online:()=>online,alive:()=>!!alive});stops.push(()=>npcs().close());
}
async function start(){
 let s=await (await fetch('/setup')).json();mode=s.mode==='campaign'?'campaign':'test';room=s.room;session=await N.connectAuth(s);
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
   const stillAllowed=()=>mine===gen&&authorized;
   try{if(mode==='campaign'){
     const campaign=(await session.db.ref('forjaNaval/campaignRoom').once('value')).val();if(!stillAllowed())return;
     if(!/^[a-f0-9]{32}$/.test(campaign))throw Error('campanha indisponível');
     await askCampaign(campaign,stillAllowed,async ()=>{try{await open(stillAllowed,true);if(stillAllowed())$('sairPonte').hidden=false}catch{opened=false;if(stillAllowed())lock('A conexão publicada não foi concluída. Entre e confirme novamente.')}});
    }else{await open(stillAllowed);if(stillAllowed())$('sairPonte').hidden=false}
   }catch(e){opened=false;lock(mode==='campaign'?'A campanha publicada não está disponível. Confira a conta Mestre.':e.code==='campanha'?'A ponte só aceita sala de teste.':'A ponte não abriu. Verifique a autorização e a sala de teste.')}
  };
  ref.on('value',cb,()=>{if(mine===gen){authorized=false;serial++;lock('A autorização de mestre não pôde ser verificada.')}});offAccess=()=>ref.off('value',cb);
 });
 $('acessoPonte').onsubmit=async ev=>{ev.preventDefault();const input=$('linkPonte'),go=$('entrar');let senha=input.value;input.value='';
  if(!ForjaRoomAccess.validPassword(senha)){warn('Digite a senha do mestre.');return}go.disabled=true;warn('');
  try{await session.auth.signOut();const r=await profile.login('mestre',senha);if(!r.ok)warn(r.error==='invalid_credentials'||r.error==='password_required'?'Senha do mestre incorreta.':'Não foi possível entrar. Tente novamente.')}catch{warn('Não foi possível entrar. Tente novamente.')}finally{senha='';go.disabled=false}};
 $('sairPonte').onclick=()=>session.auth.signOut();
}
window.PonteFG={session:()=>session};
start().catch(()=>{$('estado').textContent='A ponte não abriu.';warn('Não foi possível conectar.')});
})();
