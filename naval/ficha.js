// Ficha guardada na conta: a mesma no celular, no computador e na tela do mestre.
const ForjaFicha=(function(){
'use strict';
const X=ForjaSheet,$f=id=>document.getElementById(id),KEEP='forja-fichas-guardadas-v1',MAIN='swade-forja-v01';
const get=k=>{try{return localStorage.getItem(k)}catch{return null}},put=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v);return true}catch{return false}};
const parse=t=>{try{return JSON.parse(t)}catch{return null}};
const el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n};
let hooks={},table=null,sync=null,view=null,mine=null,info={},timer,asked='',lists=null,problem='',online=false;
const uid=()=>table?.uid,base=()=>'forja-ficha-conta-v1:'+table.id+':'+(view||uid());
const blank=()=>initial();
// Uma ficha de outra versao pode trazer algo que este catalogo nao conhece. Fica no banco, mas fora da tela.
function clean(s){
 if(!RACAS[s.race])s.race='human';if(!RACAS[s.heritage])s.heritage='human';
 for(const [k,map] of [['hinds',hindMap],['edges',edgeMap],['inventory',gearMap]])s[k]=Object.fromEntries(Object.entries(s[k]).filter(([id])=>map[id]));
 s.selectedPowers=s.selectedPowers.filter(id=>powerMap[id]);
 for(const k of ['attrs','skills']){const known=blank()[k];s[k]=Object.fromEntries(Object.entries(known).map(([n,v])=>[n,Number.isInteger(s[k][n])?s[k][n]:v]))}
 return s;
}
const wounds=(next,old)=>{next.currentWounds=old?.currentWounds||0;return next};
function store(){put(sheetKey,JSON.stringify(S))}
// Troca a ficha na tela sem apagar o que a pessoa esta digitando.
function showSheet(next){
 const f=document.activeElement,typing=f&&f.id&&['INPUT','TEXTAREA'].includes(f.tagName)&&$f('personagemWorkspace')?.contains(f)||f&&['name','concept'].includes(f.id)?{id:f.id,value:f.value,at:f.selectionStart}:null;
 S=next;if(selected&&S.phase==='play'&&!edgeMap[selected]&&!hindMap[selected])selected=null;
 $f('name').value=S.name;$f('concept').value=S.concept;store();render();
 if(typing){const n=$f(typing.id);if(n){n.value=typing.value;n.focus({preventScroll:true});if(typing.at!=null)try{n.setSelectionRange(typing.at,typing.at)}catch{}}}
}
function keepHere(s,reason){const all=parse(get(KEEP))||[];all.unshift({at:Date.now(),reason,name:s.name||'Sem nome',sheet:s});return put(KEEP,JSON.stringify(all.slice(0,5)))}
const say=t=>{problem=t||'';status()};
const failed=e=>say(/permission/i.test(e?.code||e?.message||'')?'Sua conta não pode alterar esta ficha.':'Não guardei a ficha: '+(e?.message||e));

function status(){
 let box=$f('fichaConta');if(!box){box=el('div',{id:'fichaConta',className:'ficha-conta'});$f('sheetPanel').querySelector('.sheet-heading').after(box)}
 const on=!!sync?.isActive(),waits=on&&(info.sending||sync.pending(S)),text=problem||(!table?'Ficha só neste aparelho.':!on?(info.ready===false||info.ready===undefined?'Procurando a ficha da conta…':'Ficha só neste aparelho.'):!online?'Sem conexão. As mudanças serão enviadas depois.':waits?'Guardando…':'Guardada na conta.');
 const line=el('span',{role:'status',textContent:text}),bits=[line];
 if(view)bits.unshift(el('strong',{textContent:'Ficha de '+(S.name||'jogador')}));
 if(view)bits.push(el('button',{textContent:'Voltar para a minha',onclick:closeView}));
 else if(table&&info.ready&&!on&&S.name.trim())bits.push(el('button',{textContent:'Guardar na conta',onclick:()=>hooks.link()}));
 if(on)bits.push(el('button',{textContent:'Versões',onclick:versions}));
 const key=JSON.stringify([text,view,bits.length,S.name]);if(box.dataset.key===key)return;box.dataset.key=key;box.classList.toggle('alerta',!!problem||(on&&!online));box.replaceChildren(...bits);
 const b=$f('fichasDaMesa');if(b)b.hidden=!(table&&ForjaAccess.isAdmin());
}
function dialog(title,...kids){let d=$f('fichaDialog');if(!d){d=el('dialog',{id:'fichaDialog'});d.setAttribute('aria-labelledby','fichaDialogTitle');document.body.append(d)}
 const x=el('button',{textContent:'×',onclick:()=>d.close()});x.setAttribute('aria-label','Fechar');d.replaceChildren(el('div',{className:'dialog-top'},el('h2',{id:'fichaDialogTitle',textContent:title}),x),...kids);if(!d.open)d.showModal();return d}
const when=t=>t?new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';

function schedule(){status();if(!sync?.isActive())return;clearTimeout(timer);timer=setTimeout(send,350)}
async function send(){
 const s=sync;if(!s?.isActive())return;
 // Outra ficha tomou o lugar desta (Nova ficha ou Importar): so vai para a conta pelo botao Guardar na conta.
 if(s.remote()?.characterId&&S.characterId!==s.remote().characterId){s.pause();status();return}
 try{await s.push(()=>S)}catch(e){if(s===sync)failed(e)}
 if(s===sync)status();
}
function arrived(remote){
 if(!sync||remote===undefined)return;
 if(sync.isActive()){if(!remote){sync.pause();return}
  if(remote.characterId!==S.characterId){if(view||sync.base()?.characterId===S.characterId){sync.start(remote);showSheet(wounds(sync.read({json:JSON.stringify(remote)}),null));if(!view)hooks.saveLink(S.characterId)}return}
  const next=sync.pull(S);if(next)showSheet(wounds(next,S));schedule();return}
 decide();
}
// Primeiro encontro entre a ficha deste aparelho e a da conta.
function decide(){
 const remote=sync.remote();
 if(view){if(remote)takeRemote();return}
 // Quem so vinculou nome e ferimentos ainda nao aceitou enviar a ficha inteira: espera o botao.
 if(!remote)return;
 if(info.meta?.active===false)return;
 if(remote.characterId===S.characterId){sync.start();const next=sync.pull(S);if(next)showSheet(wounds(next,S));hooks.saveLink(S.characterId);schedule();return}
 if(X.isBlank(S,blank())&&!parse(get(MAIN))?.name){takeRemote();return}
 const pair=remote.characterId+S.characterId;if(asked===pair)return;asked=pair;
 dialog('Qual ficha vale?',el('p',{textContent:'A ficha da conta é diferente da ficha deste aparelho. A que você não escolher fica guardada em Versões.'}),
  el('div',{className:'ficha-escolha'},
   el('button',{className:'primary',textContent:'Usar a da conta: '+(remote.name||'sem nome'),onclick:()=>{$f('fichaDialog').close();if(!keepHere(S,'Trocada pela ficha da conta'))return say('Este aparelho está sem espaço para guardar a ficha atual. Exporte uma cópia antes.');takeRemote()}}),
   el('button',{textContent:'Usar a deste aparelho: '+(S.name||'sem nome'),onclick:async()=>{$f('fichaDialog').close();if(!S.name.trim())return say('Dê um nome à ficha antes de guardar na conta.');try{await sync.replace(S);await hooks.publish()}catch(e){failed(e)}}}),
   el('button',{textContent:'Decidir depois',onclick:()=>$f('fichaDialog').close()})));
}
function takeRemote(){const r=sync.remote();sync.start(r);showSheet(wounds(sync.read({json:JSON.stringify(r)}),null));if(!view){hooks.saveLink(S.characterId);hooks.publish()}hooks.refresh();status()}

function open(){
 sync?.close();problem='';info={};asked='';
 const k=base(),s=X.createSync({ref:table.db.ref('forjaNaval/sheets/'+table.id+'/'+(view||uid())),me:uid(),stamp:table.stamp,newId:ForjaNavalSync.roomId,load:()=>parse(get(k)),save:v=>put(k,v&&JSON.stringify(v)),clean,initial:blank,
  onRemote:(r,meta)=>{if(s!==sync)return;info.meta=meta;arrived(r)},onState:v=>{info={...info,...v};status()},onError:e=>{if(s===sync)failed(e)}});
 sync=s;s.listen();
}
function attach(next,connected){
 online=connected;
 if(next===table||next?.mode!=='firebase'&&!table){status();return}
 if(view)closeView(true);clearTimeout(timer);sync?.close();sync=null;stopList();table=next?.mode==='firebase'?next:null;problem='';
 if(table)open();status();
}
function openView(who){
 if(who===uid())return closeView();
 clearTimeout(timer);if(!view){store();mine=S}
 view=who;sheetKey='forja-ficha-mesa:'+table.id+':'+who;put(base(),null);selected=null;S=initial();S.characterId='';$f('fichaDialog')?.close();hooks.reset();open();status();
}
function closeView(quiet){
 if(!view)return;clearTimeout(timer);const s=sync,last=S;if(s?.isActive())s.push(()=>last).catch(()=>{}).finally(()=>s.close());else s?.close();
 put(sheetKey,null);put(base(),null);view=null;sync=null;sheetKey=MAIN;selected=null;const back=mine;mine=null;hooks.reset();if(table&&quiet!==true)open();showSheet(back);status();
}
function stopList(){lists?.();lists=null}
// Lista do mestre. Mostra so os campos de identificacao; a ficha abre inteira ao tocar.
async function openList(){
 const rows=el('div',{className:'ficha-lista'},el('p',{textContent:'Carregando…'})),d=dialog('Fichas da mesa',rows);stopList();
 const t=table,ref=t.db.ref('forjaNaval/sheets/'+t.id),cards=()=>t.read().players;
 const draw=s=>{const all=Object.entries(s.val()||{}).filter(([,v])=>v.meta?.active!==false);
  rows.replaceChildren(...all.map(([who,v])=>el('div',{className:'ficha-linha'},el('div',{},el('strong',{textContent:v.fields?.name||'Sem nome'}),el('small',{textContent:[v.fields?.concept,cards()[who]?'Ferimentos '+cards()[who].wounds+' / '+cards()[who].maxWounds:'','Alterada em '+when(v.meta?.at)].filter(Boolean).join(' · ')})),el('button',{textContent:who===uid()?'Minha ficha':'Abrir',onclick:()=>{d.close();openView(who)}}))));
  if(!all.length)rows.replaceChildren(el('p',{textContent:'Nenhum jogador guardou a ficha na conta ainda.'}))};
 ref.on('value',draw,()=>rows.replaceChildren(el('p',{textContent:'Sua conta não pode ver as fichas da mesa.'})));lists=()=>ref.off('value',draw);d.addEventListener('close',stopList,{once:true});
}
async function versions(){
 const box=el('div',{className:'ficha-lista'},el('p',{textContent:'Carregando…'}));dialog('Versões da ficha',el('p',{textContent:'Restaurar troca a ficha atual. A atual também fica guardada aqui.'}),box);
 const s=sync,here=view?[]:(parse(get(KEEP))||[]).map(v=>({...v,here:true}));let all=here;try{all=[...await s.versions(),...here].sort((a,b)=>b.at-a.at)}catch(e){failed(e)}
 box.replaceChildren(...all.map(v=>el('div',{className:'ficha-linha'},el('div',{},el('strong',{textContent:v.name||'Sem nome'}),el('small',{textContent:when(v.at)+' · '+v.reason+(v.here?' · neste aparelho':'')})),el('button',{textContent:'Restaurar',onclick:async()=>{
  const next=wounds(v.here?clean({...blank(),...v.sheet}):s.read(v),S);$f('fichaDialog').close();try{await s.replace(next,'Antes de restaurar');showSheet(next);if(!view)hooks.saveLink(S.characterId);hooks.publish();status()}catch(e){failed(e)}}}))));
 if(!all.length)box.replaceChildren(el('p',{textContent:'Ainda não há versões anteriores.'}));
}
function init(h){
 hooks=h;const b=el('button',{id:'fichasDaMesa',textContent:'Fichas da mesa',hidden:true,onclick:openList});$f('tabNavios').after(b);
 for(const t of ['input','change','click'])$f('personagemWorkspace').addEventListener(t,schedule);
 for(const id of ['name','concept'])$f(id).addEventListener('input',schedule);
 addEventListener('pagehide',()=>{if(sync?.isActive())send()});status();
}
return {init,attach,schedule,status,viewing:()=>view,
 // Chamado ao vincular: a ficha deste aparelho passa a ser a da conta.
 async link(){if(sync&&!view){asked='';await sync.replace(S)}},
 async unlink(){if(sync&&!view)await sync.retire()},openView,closeView};
})();
