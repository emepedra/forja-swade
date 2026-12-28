// NPCs do painel do mestre: leva a ponte os que estao na fila e anota no site os que o FG criou.
window.PonteNpcs=(function(){
'use strict';
const G=ForjaMestreRegras,F=ForjaFichaFG;
let t=null,scenes={},stops=[],sent=JSON.stringify([[],{}]),here=false,blocked=false,tried=new Set(),beatWriting=false,beatBlocked=false,beatRev=0,beatWarned=false,pendingPost=null,posting=false;
const area=(p='')=>t.db.ref('forjaNaval/master/'+t.room+p);
function failed(e){if(!t||blocked)return;if(/permission/i.test(e.code||e.message)){blocked=true;t.warn('Os NPCs do painel do mestre ainda não funcionam nesta mesa: faltam as regras novas do Firebase. O resto continua sincronizado.')}else t.warn('Não importei os NPCs: '+e.message)}
const all=()=>Object.entries(scenes||{}).flatMap(([sid,c])=>Object.entries(c.npcs||{}).map(([id,n])=>({sid,c,id,n})));
// Marca somente a sala desta ponte após Firebase + FG vivos. Uma falha de rede não vira falso conectado.
function markBridge(on){
 if(!t)return;
 if(!t.online()){here=beatWriting=false;beatRev++;return}
 if(!on){if(here||beatWriting){here=beatWriting=false;beatRev++;area('/ponte').remove().catch(()=>{})}return}
 if(here||beatWriting||beatBlocked)return;
 const ctx=t,ref=area('/ponte'),rev=++beatRev,current=()=>ctx===t&&rev===beatRev&&t.online()&&t.alive();beatWriting=true;
 ref.onDisconnect().remove().then(()=>current()?ref.set({at:ctx.stamp}):null).then(()=>{
  if(current()){here=true;beatWriting=false;beatWarned=false}
 }).catch(e=>{
  if(ctx!==t||rev!==beatRev)return;
  beatWriting=here=false;beatBlocked=/permission/i.test(e.code||e.message);
  if(!beatWarned){beatWarned=true;ctx.warn(beatBlocked?'O Firebase recusou a marca desta ponte. Confira a autorização do mestre.':'A marca da ponte não foi gravada. Tentarei novamente.')}
 });
}
function npcLine(x){
 const parts=G.line(x.id,x.n,x.sid,x.c,F).split('~');
 if(x.n.faction==='friend')parts[5]+=';faction:string:friend';
 return parts.join('~');
}
// Serializa apenas snapshots da fila NPC; um retry novo não pode chegar antes de uma retirada antiga.
function flush(){if(posting||!pendingPost)return;const p=pendingPost;pendingPost=null;if(p.ctx!==t)return;posting=true;p.ctx.post('/npcs',p.body).catch(e=>{if(p.ctx===t&&sent===p.key){sent='';failed(e)}}).finally(()=>{posting=false;flush()})}
function refresh(){
 if(!t)return;const on=t.online()&&t.alive();
 markBridge(on);if(blocked)return;
 const queue=all().filter(x=>Number.isSafeInteger(x.n.go)&&x.n.go>0&&!x.n.made&&!tried.has(x.id)).slice(0,200),lines=queue.map(npcLine),attempts=Object.fromEntries(queue.map(x=>[x.id,x.n.go])),key=JSON.stringify([lines,attempts]);
 if(key!==sent){sent=key;pendingPost={ctx:t,body:{lines,attempts},key};flush()}
}
return {refresh,
 made(id){const x=all().find(y=>y.id===id);if(!t||!x||x.n.made)return;tried.add(id);area('/scenes/'+x.sid+'/npcs/'+id+'/made').set(t.stamp).catch(e=>{tried.delete(id);failed(e)})},
 stuck(id){const x=all().find(y=>y.id===id);if(x)t.warn('O Fantasy Grounds ainda não confirmou a importação de '+x.n.name+'. Confira o encontro no Fantasy Grounds e, se necessário, tente novamente no painel do mestre.')},
 open(ctx){t=ctx;blocked=here=beatWriting=beatBlocked=beatWarned=false;pendingPost=null;beatRev++;sent=JSON.stringify([[],{}]);tried=new Set();const ref=area('/scenes'),f=s=>{scenes=s.val()||{};refresh()};ref.on('value',f,failed);stops=[()=>ref.off('value',f)];refresh()},
 close(){pendingPost=null;for(const f of stops.splice(0))f();if(t&&(here||beatWriting)&&!beatBlocked)area('/ponte').remove().catch(()=>{});beatRev++;here=beatWriting=false;t=null;scenes={}}};
})();
