// Modo acao: em combate, o jogador escolhe um alvo e uma acao aqui, e o Fantasy Grounds marca e rola.
const ForjaModoAcao=(function(){
'use strict';
const A=ForjaAcao,R=ForjaRecursos,SHUT='forja-modo-acao-fechado',WAIT=25000;
const ATTRS={agility:'Agilidade',smarts:'Astúcia',spirit:'Espírito',strength:'Força',vigor:'Vigor'};
let store=null,uid='',mine=true,scene=null,state=null,stops=[],pick=null,pending=null,note='',wasIn=false,drawn='',dlg=null,tab=null;
const el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n};
const list=v=>Object.values(v||{}),me=()=>list(scene?.list).find(c=>c.uid===uid),inside=()=>!!me()&&!!state;
const shut=v=>{try{if(v===undefined)return sessionStorage.getItem(SHUT)==='1';v?sessionStorage.setItem(SHUT,'1'):sessionStorage.removeItem(SHUT)}catch{return false}};
const canRoll=()=>!!state&&!!store&&typeof S!=='undefined'&&S.phase==='play'&&!inside()&&list(state.acts).some(a=>['a','s','b','j'].includes(a.kind));
const find=q=>q&&(q.kind==='d'?list(state?.hits).find(h=>h.item===q.item):list(state?.acts).find(a=>a.kind===q.kind&&a.item===q.item));
const who=id=>list(scene?.list).find(c=>c.id===id)?.name||'alvo';
const unskilled=a=>a.kind==='s'&&(a.key==='unskilled'||/^\(?unskilled\)?$/i.test(a.name));
function title(a){
 if(unskilled(a))return 'Teste sem perícia';
 if(a.kind==='a')return ATTRS[a.item]||a.name;const i=(a.key||'').indexOf('/'),group=a.key?.slice(0,i),id=a.key?.slice(i+1);
 if(group==='skills')return id;if(group==='selectedPowers')return powerMap[id]?.name||a.name;if(group==='inventory')return gearMap[id]?.name||a.name;
 return /^unskilled/i.test(a.name)?'Sem treino':a.name;
}
const detail=a=>unskilled(a)?'Base d4−2; Dado Selvagem d6−2 se aplicável. Só para tarefas permitidas pelo mestre.':a.kind==='p'?A.powerCostLabel(a.note):a.note||'';
// O alvo que vale: o que acabou de ser tocado ou, sem isso, o que esta marcado no Fantasy Grounds.
const targets=()=>!inside()?[]:pending&&pending.target!=='-'?pending.target==='x'?[]:[pending.target]:list(state?.targets);

function send(target,kind,item){
 const id=ForjaNavalSync.roomId().slice(0,8),p={id,target,kind,item};clearTimeout(pending?.timer);
 p.timer=setTimeout(()=>{if(pending===p)settle('perdida')},WAIT);pending=p;note=kind==='-'?'Marcando no Fantasy Grounds…':A.SPECIAL.includes(kind)?'Enviando ação ao Fantasy Grounds.':'Rolando no Fantasy Grounds…';render();
 store.db.ref('forjaNaval/actions/'+store.id+'/'+uid+'/ask').set({id,at:store.stamp,target,kind,item}).catch(e=>{if(pending!==p)return;clearTimeout(p.timer);pending=null;note=/permission/i.test(e.code||e.message)?'Sua conta não pode agir por este personagem.':'O pedido não foi enviado: '+e.message;render()});
}
function settle(code){
 const p=pending;clearTimeout(p.timer);pending=null;
 note=code!=='ok'?A.ANSWERS[code]||A.ANSWERS.erro:p.kind==='-'?(p.target==='x'?'Sem alvo no Fantasy Grounds.':'Alvo marcado no Fantasy Grounds.'):p.kind==='t'?'Turno atualizado no Fantasy Grounds.':A.SPECIAL.includes(p.kind)?'Ação recebida pelo Fantasy Grounds. Confira o estado.':'Rolagem feita. Veja o resultado no Fantasy Grounds.';
 if(p.kind==='d')pick=null;render();
}
const rolling=()=>pending&&pending.kind!=='-';
function aim(id){if(rolling())return;send(targets().length===1&&targets()[0]===id?'x':id,'-','-')}
// Se o alvo ainda esta a caminho, ele vai junto com a rolagem.
function roll(){const a=find(pick);if(a&&!rolling()&&(inside()||canRoll()&&['a','s'].includes(a.kind)))send(inside()?(pick.kind==='d'||!pending?'-':pending.target):'x',pick.kind,pick.item)}

function changed(){
 const now=inside();if(pending&&state?.done?.id===pending.id)return settle(state.done.code);
 if(now&&!wasIn){note='';const f=document.activeElement,typing=f&&['INPUT','TEXTAREA','SELECT'].includes(f.tagName);if(mine&&!shut()&&!typing&&!document.querySelector('dialog[open]'))open()}
 // Some do rastreador, ou a ponte fechou: volta para a ficha.
 if(!now&&wasIn){clearTimeout(pending?.timer);pending=pick=null;shut(false);dlg?.close()}
 if(!now&&!canRoll()&&dlg?.open)dlg.close();
 wasIn=now;if(pick&&!find(pick))pick=null;render();
}
function build(){
 dlg=el('dialog',{id:'modoAcao'});dlg.setAttribute('aria-labelledby','modoAcaoTitulo');document.body.append(dlg);dlg.addEventListener('cancel',()=>shut(true));
}
function open(){if(!inside()&&!canRoll())return;if(!dlg)build();drawn='';if(!dlg.open)dlg.showModal();render()}
function close(){if(inside())shut(true);dlg.close()}
function choice(props,on,name,...notes){const b=el('button',{type:'button',...props},el('b',{textContent:name}),...notes.filter(Boolean).map(t=>el('small',{textContent:t})));b.setAttribute('aria-pressed',String(!!on));return b}
function specialSection(kinds,heading){
 const a=list(state?.acts).filter(x=>kinds.includes(x.kind));if(!a.length)return null;
 return el('section',{},el('h3',{textContent:heading}),el('div',{className:'acao-grade'},...a.map(x=>choice({disabled:!!pending,onclick:()=>{if(pending)return; if((['b','o','h'].includes(x.kind)||x.kind==='j')&&!confirm(x.name+'? '+(x.note||'')))return;send('-',x.kind,x.item)}},false,x.name,x.note))));
}
function turnControls(){
 const rows=list(state?.acts).filter(a=>a.kind==='t'),status=rows.find(a=>a.item==='status');if(!status)return null;
 const box=el('section',{className:'acao-turno'},el('h3',{textContent:'Sua iniciativa'}),el('p',{textContent:[status.note,status.name].filter(Boolean).join(' · ')}));
 for(const a of rows.filter(a=>/^(pass|hold)-[1-9][0-9]{0,2}$/.test(a.item))){const btn=el('button',{type:'button',disabled:!!pending||!mine||!me()?.turn,textContent:a.name,onclick:()=>send('-','t',a.item)});btn.dataset.foco='turno:'+a.item;box.append(btn)}return box;
}
function render(){
 if(tab){tab.hidden=!inside();tab.classList.toggle('vez',!!me()?.turn)}
 window.ForjaEmJogo?.render();
 if(!dlg?.open||(!inside()&&!canRoll()))return;
 const roomPlayers=store.read().players,card=roomPlayers[uid],shownPlayers=Object.fromEntries(list(scene?.list).filter(c=>c.uid&&Object.hasOwn(roomPlayers,c.uid)).map(c=>[c.uid,roomPlayers[c.uid]])),key=JSON.stringify([scene,state,pick,pending?.id,note,card,shownPlayers]);if(key===drawn)return;drawn=key;
 const fight=inside(),own=me(),aimed=targets(),chosen=find(pick),old=dlg.querySelector('.acao-corpo'),top=old?.scrollTop||0,focus=document.activeElement?.dataset?.foco;
 const res=card?[['wounds','Ferimentos',card.maxWounds],['fatigue','Fadiga',2],['bennies','Benes'],['pp','PP']].filter(([id])=>R.read(card,id)!=null).map(([id,n,max])=>n+' '+R.read(card,id)+(max?'/'+max:'')).concat(R.LIST.filter(r=>r.flag&&R.read(card,r.id)).map(r=>r.name)):[];
 const people=(fight?list(scene?.list):[]).map(c=>{const b=choice({className:'acao-alvo '+c.side,disabled:!!rolling(),onclick:()=>aim(c.id)},aimed.includes(c.id),c.name,[c.uid===uid?'você':c.side,c.turn?'vez agora':''].filter(Boolean).join(' · '));b.dataset.foco='alvo:'+c.id;return el('li',{},b)});
 const groups=(fight?['d','w','p','s','a']:['s','a']).map(k=>{
  const all=k==='d'?list(state.hits).map(h=>({kind:'d',item:h.item,name:h.name,target:h.target,raise:h.raise})):list(state.acts).filter(a=>a.kind===k);if(!all.length)return null;
  const rows=all.map(a=>({a,name:k==='d'?a.name+' em '+who(a.target):title(a)}));if(k==='s')rows.sort((x,y)=>Number(unskilled(y.a))-Number(unskilled(x.a))||x.name.localeCompare(y.name,'pt-BR'));
  return el('section',{className:k==='d'?'acao-acertos':''},el('h3',{textContent:k==='d'?'Acertou: role o dano':A.KINDS[k]}),el('div',{className:'acao-grade'},...rows.map(({a,name})=>{const b=choice({onclick:()=>{pick={kind:a.kind,item:a.item};note='';render()}},pick?.kind===a.kind&&pick.item===a.item,name,k==='d'?(a.raise?'com ampliação':''):detail(a));if(a.kind==='p'){b.classList.add('acao-poder');const content=el('span',{className:'acao-poder-miolo'},...b.childNodes);b.replaceChildren(content)}b.dataset.foco=a.kind+':'+a.item;return b})));
 }).filter(Boolean);
 const text=!chosen?'Escolha uma ação':pick.kind==='d'?'Rolar dano: '+chosen.name+' em '+who(chosen.target):'Rolar '+title(chosen)+(aimed.length?' em '+aimed.map(who).join(', '):' sem alvo');
 const go=el('button',{type:'button',className:'primary',disabled:!chosen||!!rolling(),textContent:rolling()?'Rolando…':text,onclick:roll});go.dataset.foco='rolar';
 const back=el('button',{type:'button',textContent:'Ver ficha',onclick:close});back.dataset.foco='ficha';
 const extra=[fight?turnControls():null,specialSection(['j'],'Pontos de Poder'),specialSection(['o','k','h','i'],'Defesa'),specialSection(['b'],'Benes'),fight?ForjaEquipamentoAcao.section(document,state.acts,{pending:!!pending,send}):null].filter(Boolean);
 const body=el('div',{className:'acao-corpo'},...(fight?[el('section',{className:'acao-ordem'},el('h3',{textContent:'Alvo'}),el('ol',{},...people))]:[]),el('div',{className:'acao-acoes'},...extra,...groups));
 const initiative=fight?ForjaIniciativa.render(document,scene,{uid,selfViewer:mine,ownStatus:list(state?.acts).find(a=>a.kind==='t'&&a.item==='status'),players:shownPlayers,portrait:ref=>window.ForjaNaval?.imageURL?.(ref)||'',resources:R,showRound:false,previous:ForjaIniciativa.snapshot(dlg.querySelector('.mp-initiative'))}):null;
 dlg.classList.toggle('acao-fora-combate',!fight);dlg.replaceChildren(el('div',{className:'acao-topo'},el('div',{},el('h2',{id:'modoAcaoTitulo',textContent:fight?'Modo ação':'Rolagens'}),el('small',{textContent:[own?.name||card?.name||(typeof S!=='undefined'&&S.name)||'Personagem',fight&&scene?.round?'Rodada '+scene.round:'',...res].filter(Boolean).join(' · ')})),...(!initiative&&own?.turn?[el('strong',{textContent:'Sua vez'})]:[]),back),
  ...(initiative?[initiative]:[]),body,el('div',{className:'acao-rodape'},el('p',{role:'status',textContent:note}),go));
 body.scrollTop=top;if(focus)[...dlg.querySelectorAll('[data-foco]')].find(n=>n.dataset.foco===focus)?.focus({preventScroll:true});
}
function detach(){for(const f of stops.splice(0))f();clearTimeout(pending?.timer);scene=state=pending=pick=null;note='';wasIn=false;dlg?.close();render()}
return {
 // own: a propria ficha. Quando o mestre abre a ficha de um jogador, a tela nao se abre sozinha.
 attach(next,id,own=true){
  if(!tab){tab=el('button',{id:'abrirModoAcao',type:'button',textContent:'Modo ação',hidden:true,onclick:()=>{shut(false);open()}});document.getElementById('tabNavios').after(tab)}
  if(next?.mode!=='firebase')next=null;if(next===store&&id===uid){render();return}
  detach();store=next;uid=id;mine=own;if(!store)return;
  const on=(path,f)=>{const ref=store.db.ref(path),g=s=>{f(s.val());changed()};ref.on('value',g,()=>{});stops.push(()=>ref.off('value',g))};
  on('forjaNaval/rooms/'+store.id+'/scene',v=>scene=v);on('forjaNaval/actions/'+store.id+'/'+uid+'/state',v=>state=v);
 },open,canRoll};
})();
