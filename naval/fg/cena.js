// Modo acao no painel: publica o combate do FG para o site e leva os pedidos dos jogadores a ponte.
window.PonteCena=(function(){
'use strict';
const A=ForjaAcao,LATE=20000;
let t=null,text='',now=null,done={},sent={},sentScene='',seen={},skew=0,stops=[],blocked=false,joined=false;
const base=()=>t.db.ref('forjaNaval/actions/'+t.room),room=()=>t.db.ref('forjaNaval/rooms/'+t.room+'/scene');
const uidOf=sheet=>t.links().find(l=>l.id===sheet)?.uid;
function failed(e){if(!t)return;if(/permission/i.test(e.code||e.message)){blocked=true;t.warn('O modo ação ainda não funciona nesta mesa: faltam as regras novas do Firebase. O resto continua sincronizado.')}else t.warn('Não enviei o combate ao site: '+e.message)}
const put=(ref,value)=>(value?ref.set({...value,at:t.stamp}):ref.remove()).catch(failed);
// Grava so o que mudou. Sem FG ou sem combate, o modo acao some do site.
function refresh(){
 if(!t||blocked)return;if(!t.online()){joined=false;return}
 // Ao (re)conectar: o Firebase apaga a cena se este painel sumir, entao ela precisa ser escrita de novo.
 if(!joined){joined=true;sentScene='';sent={};room().onDisconnect().remove().catch(()=>{})}
 const live=t.alive()&&now,on=live&&now.scene.list.length;
 const scene=on?{round:now.scene.round,list:now.scene.list.map(({sheet,...c})=>{const uid=sheet&&uidOf(sheet);return uid?{...c,uid}:c})}:null,key=JSON.stringify(scene);
 if(key!==sentScene){sentScene=key;put(room(),scene)}
 const next={};if(live)for(const [sheet,s] of Object.entries(now.sheets)){const uid=uidOf(sheet);if(uid&&t.players()[uid])next[uid]={targets:s.targets,acts:s.acts,hits:s.hits}}
 for(const uid of new Set([...Object.keys(next),...Object.keys(sent)])){
  const value=next[uid]?{...next[uid],...(done[uid]?{done:done[uid]}:{})}:null,k=JSON.stringify(value);
  if(k===(sent[uid]||'null'))continue;const ref=base().child(uid+'/state');if(value){if(!sent[uid])ref.onDisconnect().remove().catch(()=>{});sent[uid]=k}else{delete sent[uid];ref.onDisconnect().cancel?.().catch(()=>{})}put(ref,value);
 }
}
const finish=(uid,id,code,sessionId,roll)=>{done[uid]={id,code,...(sessionId&&roll?{roll}:{}),...(sessionId?{sessionId}:{})};refresh()};
async function asked(uid,q){
 if(!q||seen[uid]===q.id)return;seen[uid]=q.id;
 // Pedido antigo, de antes de a ponte abrir: nao rola nada atrasado.
 if(!A.valid(q)||Date.now()+skew-q.at>LATE)return;
 const refuse=code=>finish(uid,q.id,code,q.sessionId);
 if(q.sessionId!==undefined&&q.sessionId!==t.coreSession?.())return;
 const link=t.links().find(l=>l.uid===uid);if(!link||!t.players()[uid]||!t.alive())return refuse('perdida');
 const current=now?.sheets[link.id],inCombat=now?.scene.list.some(c=>c.sheet===link.id);if(!current)return refuse('fora');
 if(!inCombat&&!A.optionalOutside(q))return refuse('fora');
 if(q.kind==='t'&&!now.scene.list.some(c=>c.sheet===link.id&&c.pc&&c.turn))return refuse('turno');
 if(q.kind!=='-'&&q.kind!=='d'&&!current.acts.some(a=>a.kind===q.kind&&a.item===q.item))return refuse('acao');
 if(!['x','-'].includes(q.target)&&!now.scene.list.some(c=>c.id===q.target))return refuse('alvo');
 try{await t.post('/acao',{sheet:link.id,id:q.id,target:q.target,kind:q.kind,item:q.item,...(q.sessionId?{sessionId:q.sessionId}:{})})}catch{refuse('perdida')}
}
return {refresh, scene:()=>now?.scene,
 show(raw){text=raw;now=text?A.read(text,ForjaFichaFG.dec):null;refresh()},
 answer({id,acao,code,sessionId,roll}){const uid=t&&uidOf(id);if(uid&&(!sessionId||sessionId===t.coreSession?.()))finish(uid,acao,code,sessionId,roll)},
 open(ctx){
  t=ctx;blocked=joined=false;sentScene='';sent={};done={};seen={};
  const offset=t.db.ref('.info/serverTimeOffset'),onOffset=s=>{skew=s.val()||0},add=s=>asked(s.key,s.child('ask').val());
  offset.on('value',onOffset);const list=base();list.on('child_added',add,failed);list.on('child_changed',add,()=>{});
  stops=[()=>offset.off('value',onOffset),()=>{list.off('child_added',add);list.off('child_changed',add)}];refresh()},
 close(){for(const f of stops.splice(0))f();if(t&&!blocked){room().remove().catch(()=>{});for(const uid of Object.keys(sent)){const ref=base().child(uid+'/state');ref.onDisconnect().cancel?.().catch(()=>{});ref.remove().catch(()=>{})}}t=null;now=null;text=''}};
})();
