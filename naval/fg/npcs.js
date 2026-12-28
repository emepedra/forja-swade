// NPCs do painel do mestre: leva a ponte os que estao na fila e anota no site os que o FG criou.
window.PonteNpcs=(function(){
'use strict';
const G=ForjaMestreRegras,F=ForjaFichaFG;
let t=null,scenes={},stops=[],sent='',here=false,blocked=false,tried=new Set();
const area=(p='')=>t.db.ref('forjaNaval/master/'+t.room+p);
function failed(e){if(!t||blocked)return;if(/permission/i.test(e.code||e.message)){blocked=true;t.warn('Os NPCs do painel do mestre ainda não funcionam nesta mesa: faltam as regras novas do Firebase. O resto continua sincronizado.')}else t.warn('Não importei os NPCs: '+e.message)}
const all=()=>Object.entries(scenes||{}).flatMap(([sid,c])=>Object.entries(c.npcs||{}).map(([id,n])=>({sid,c,id,n})));
function refresh(){
 if(!t||blocked)return;const on=t.online()&&t.alive();
 // O site mostra "Fantasy Grounds conectado" enquanto esta marca existir. O Firebase a apaga se este painel sumir.
 if(!t.online())here=false;
 else if(on!==here){here=on;if(on)area('/ponte').onDisconnect().remove().then(()=>t&&here&&area('/ponte').set({at:t.stamp})).catch(failed);else area('/ponte').remove().catch(failed)}
 const lines=all().filter(x=>x.n.go&&!x.n.made&&!tried.has(x.id)).slice(0,200).map(x=>G.line(x.id,x.n,x.sid,x.c,F)),key=lines.join('\n');
 if(key!==sent){sent=key;t.post('/npcs',{lines}).catch(e=>{sent='';failed(e)})}
}
return {refresh,
 made(id){const x=all().find(y=>y.id===id);if(!t||!x||x.n.made)return;tried.add(id);area('/scenes/'+x.sid+'/npcs/'+id+'/made').set(t.stamp).catch(e=>{tried.delete(id);failed(e)})},
 stuck(id){const x=all().find(y=>y.id===id);if(x)t.warn('O Fantasy Grounds não criou '+x.n.name+'. Confira se a extensão é a 0.7 ou mais nova.')},
 open(ctx){t=ctx;blocked=here=false;sent='';tried=new Set();const ref=area('/scenes'),f=s=>{scenes=s.val()||{};refresh()};ref.on('value',f,failed);stops=[()=>ref.off('value',f)];refresh()},
 close(){for(const f of stops.splice(0))f();if(t&&here&&!blocked)area('/ponte').remove().catch(()=>{});t=null;scenes={}}};
})();
