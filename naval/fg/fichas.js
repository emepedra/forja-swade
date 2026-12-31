// Ficha inteira nas tres vias: junta a ficha da conta (Firebase) com o retrato que o FG manda.
window.PonteFichas=(function(){
'use strict';
const X=ForjaSheet,GAP=350;
let t=null,FG=null,docs={},photos={},written={},busy={},timers={},sentFichas='',promoting=new Set();
const cid=uid=>docs[uid]?.fields?.characterId,active=uid=>!!docs[uid]?.fields&&docs[uid].meta?.active!==false;
// O personagem do FG daquela ficha. Uma copia feita no FG leva o mesmo codigo; vale a vinculada ou a mais antiga.
function sheetOf(uid){const all=t.sheets().filter(s=>s.ficha&&s.ficha===cid(uid));return all.find(s=>t.links().some(l=>l.id===s.id&&l.uid===uid))||all.find(s=>!t.links().some(l=>l.id===s.id))}
const linked=(id,uid)=>t.links().some(l=>l.id===id&&l.uid===uid),uidOf=id=>Object.keys(docs).find(u=>active(u)&&sheetOf(u)?.id===id&&linked(id,u));
// Desvinculada de proposito: nao volta sozinha.
const looseKey=()=>'mesa-pirata-fg-soltas:'+t.room,loose=()=>{try{return JSON.parse(localStorage.getItem(looseKey()))||[]}catch{return []}};
const requested=uid=>{const d=docs[uid],f=d?.fg||{};return active(uid)&&f.asked>0&&f.requestedCharacterId===cid(uid)&&/^[a-f0-9]{32}$/.test(cid(uid))};
const wants=uid=>{const f=docs[uid].fg||{};return (f.go||0)>(f.made||0)&&active(uid)&&(!f.requestedCharacterId||f.requestedCharacterId===cid(uid))};
const ref=uid=>t.db.ref('forjaNaval/sheets/'+t.room+'/'+uid);
const failed=e=>t?.warn(/permission/i.test(e.code||e.message)?'Esta conta não pode alterar a ficha desse jogador.':'Não sincronizei a ficha: '+e.message);

// A assinatura cobre a árvore persistida, não os campos de UI nem o relógio local.
const coreSent=new Map(),coreVerified=new Map();
// Firebase representa mapas com chaves 1,2,... como arrays esparsos em val().
function canonical(v){
 if(v===null||typeof v!=='object')return JSON.stringify(v);
 const keys=Object.keys(v).filter(k=>!Array.isArray(v)||v[k]!=null).sort();
 return '{'+keys.map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
}
async function coreDigest(fields){
 const encoded=new TextEncoder().encode(canonical(fields)),bytes=await crypto.subtle.digest('SHA-256',encoded);
 return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
}
async function checkCore(id,proof=null){
 const ctx=t,p=photos[id],uid=ctx&&uidOf(id),d=docs[uid],r=d?.fg?.coreRequest,link=ctx?.links().find(l=>l.id===id&&l.uid===uid);
 if(!p||!uid||!r||!link||!ctx.alive()||!ctx.online()||ctx.coreSession?.()!==r.sessionId||r.characterId!==cid(uid)||!active(uid)||!ctx.players()[uid]||ctx.sheets().filter(s=>s.ficha===r.characterId).length!==1||Object.keys(docs).filter(u=>active(u)&&cid(u)===r.characterId).length!==1)return;
 const fields=d.fields,flat=X.fromTree(fields),plan=FG.plan(flat,p.text,{written:written[id]||{},prefer:link.from});
 if(plan.changed||plan.lines.length||Object.keys(plan.set).length||!p.text.split('!')[1])return;
 const q={id:r.id,sessionId:r.sessionId,characterId:r.characterId,digest:r.digest,sheet:id,uid,hash:p.hash,link:link.link};
 const key=canonical(q);if(coreVerified.get(uid)===key||proof&&canonical(proof)!==key)return;
 if(!proof&&coreSent.get(uid)?.key===key&&Date.now()-coreSent.get(uid).at<10000)return;
 if(await coreDigest(fields)!==r.digest||ctx!==t||r!==docs[uid]?.fg?.coreRequest||fields!==docs[uid]?.fields||p!==photos[id]||uidOf(id)!==uid||ctx.coreSession?.()!==r.sessionId||!ctx.online()||!ctx.alive())return;
 if(proof){
  coreVerified.set(uid,key);
  try{await ctx.db.ref('forjaNaval/actions/'+ctx.room+'/'+uid+'/sheetReceipt').set({id:r.id,characterId:r.characterId,sessionId:r.sessionId,digest:r.digest,at:ctx.stamp})}
  catch(e){if(coreVerified.get(uid)===key)coreVerified.delete(uid);throw e}
 }else{
  coreSent.set(uid,{key,at:Date.now()});
  await ctx.post('/core-verificar',q);
 }
}
function watch(uid){
 if(docs[uid])return;const d=docs[uid]={stops:[]};
 for(const k of ['fields','meta','fg']){const r=ref(uid).child(k),f=s=>{d[k]=s.val();refresh()};r.on('value',f,()=>{});d.stops.push(()=>r.off('value',f))}
}
function promote(uid){
 const d=docs[uid],f=d.fg||{};if(!requested(uid)||f.error||f.asked<=(f.go||0)||promoting.has(uid)||!t.online()||!t.alive?.())return;
 const ctx=t,character=cid(uid),asked=f.asked;promoting.add(uid);
 ref(uid).child('fg/go').transaction(old=>t===ctx&&cid(uid)===character&&docs[uid]?.fg?.asked===asked&&(old||0)<asked?asked:undefined).catch(failed).finally(()=>{promoting.delete(uid)});
}
function refresh(){
 if(!t)return;for(const u of Object.keys(t.players()))watch(u);
 const create=[],tags=[];
 for(const uid of Object.keys(docs)){
  if(!active(uid)||!t.players()[uid])continue;const character=cid(uid),d=docs[uid],f=d.fg||{};if(!/^[a-f0-9]{32}$/.test(character))continue;
  const duplicate=Object.keys(docs).some(u=>u!==uid&&active(u)&&cid(u)===character)||t.sheets().some(s=>s.ficha===character&&t.links().some(l=>l.id===s.id&&l.uid!==uid));
  if(duplicate){if(requested(uid)&&!f.error&&t.online())ref(uid).child('fg/error').set('identidade').catch(failed);continue}
  promote(uid);const s=sheetOf(uid),link=t.links().find(l=>l.uid===uid);
  // O jogador trocou de ficha: o personagem antigo fica no FG, solto, e o novo pode ser importado.
  if(!s&&link){const x=t.sheets().find(y=>y.id===link.id);if(x?.ficha)return t.unlink(link.id)}
  if(!s){if(link){const x=t.sheets().find(y=>y.id===link.id);if(x&&!x.ficha)tags.push({id:x.id,ficha:cid(uid)})}else if(wants(uid))create.push(cid(uid));continue}
  if((!f.requestedCharacterId||f.requestedCharacterId===character)&&(wants(uid)||!f.made))ref(uid).child('fg/made').set(t.stamp).catch(failed);
  if(!link&&!t.links().some(l=>l.id===s.id)&&t.players()[uid]&&!loose().includes(s.id))return t.link(s.id,uid);
  soon(s.id);
 }
 const now=JSON.stringify([create,tags]);if(now!==sentFichas){sentFichas=now;t.post('/fichas',{create,tags})}
 draw();
}
// Com a aba escondida atras do FG, o navegador segura os timers por ate um minuto. Mensagens nao sao seguradas.
const tick=new MessageChannel(),queue=new Set();tick.port1.onmessage=()=>{const ids=[...queue];queue.clear();ids.forEach(work)};
function soon(id){clearTimeout(timers[id]);if(document.hidden){queue.add(id);tick.port2.postMessage(0)}else timers[id]=setTimeout(()=>work(id),GAP)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const id of Object.keys(photos))soon(id)});
async function work(id){
 const uid=t&&uidOf(id),p=photos[id],s=t?.sheets().find(x=>x.id===id);if(!uid||!p||!t.online()||!s)return;
 if(busy[id]){busy[id]='again';return}busy[id]=true;
 try{
  const flat=X.fromTree(docs[uid].fields),link=t.links().find(l=>l.id===id),plan=FG.plan(flat,p.text,{written:written[id]||{},prefer:link?.from});
  if(Object.keys(plan.set).length){
   // Primeiro a conta, depois a confirmacao para o FG. A versao anterior fica guardada.
   const first=!p.text.split('!')[1];
   await X.keepVersion({ref:ref(uid),remote:flat,reason:plan.conflict?'Mudou nos dois lados':'Mudança no Fantasy Grounds',auto:!plan.conflict&&!first,me:t.uid,stamp:t.stamp,newId:t.newId});
   const update={'meta/at':t.stamp,'meta/by':t.uid};for(const [k,v] of Object.entries(plan.set))update['fields/'+k]=v;
   await ref(uid).update(update);written[id]={...written[id],...plan.wrote};busy[id]='again';
  }else{const b=ForjaFichaFG.readBase(p.text.split('!')[1]||'')||{};for(const [k,v] of Object.entries(written[id]||{}))if((b[k]??null)===v)delete written[id][k];
   await t.post('/ordens',{id,hash:p.hash,...(p.grant!==undefined?{grant:p.grant}:{}),lines:plan.lines.length||plan.changed?[...plan.lines,'B~'+plan.base]:[]});await checkCore(id)}
 }catch(e){failed(e)}
 const again=busy[id]==='again';busy[id]=false;if(again)soon(id);
}
const ask=uids=>Promise.all(uids.map(u=>ref(u).child('fg/go').set(t.stamp))).catch(failed);
function draw(){
 const box=document.getElementById('exportadas');if(!box||!t)return;const all=Object.keys(docs).filter(u=>active(u)&&!sheetOf(u));
 box.replaceChildren(...all.map(u=>t.el('li',{},t.el('div',{className:'linha'},t.el('strong',{textContent:docs[u].fields.name||'Sem nome'}),t.el('small',{textContent:wants(u)?'Será criado quando o Fantasy Grounds responder':docs[u].fg?.asked?(requested(u)?'Aguardando conexão da ponte':'Exportado pelo jogador'):'Ainda não exportado pelo jogador'}),t.el('button',{textContent:requested(u)?'Envio automático':'Importar',disabled:wants(u)||requested(u),onclick:()=>ask([u])})))));
 if(!all.length)box.append(t.el('li',{textContent:'Nenhum personagem esperando importação.'}));
 const ready=all.filter(u=>docs[u].fg?.asked&&!requested(u)&&!wants(u)),b=document.getElementById('importar');b.disabled=!ready.length;b.onclick=()=>ask(ready);
}
return {refresh,confirmCore:q=>checkCore(q?.sheet,q).catch(failed),coreTick:()=>{for(const id of Object.keys(photos))if(docs[uidOf(id)]?.fg?.coreRequest)checkCore(id).catch(failed)},loosen(id,on){localStorage.setItem(looseKey(),JSON.stringify([...loose().filter(x=>x!==id),...(on?[id]:[])]))},synced:id=>!!(t&&uidOf(id)&&photos[id]),
 photo(p){photos[p.id]=p;if(!t)return;t.draw();soon(p.id)},
 async open(ctx){
  if(!FG){const [catalog,races,powers,gear]=await Promise.all(['catalogo','racas','poderes','equipamentos'].map(f=>fetch('/'+f+'.json').then(r=>r.json())));FG=ForjaFichaFG.createFG({catalog,races,powers,gear})}
  t=ctx;sentFichas='';promoting=new Set();refresh()},
 close(){for(const d of Object.values(docs))for(const f of d.stops)f();for(const k of Object.values(timers))clearTimeout(k);t=null;docs={};photos={};written={};busy={};coreVerified.clear();coreSent.clear();promoting.clear()}};
})();
