// Mostra na ficha o que o verificador encontra. As regras ficam em creation-rules.js.
globalThis.ForjaRegras=(function(){
'use strict';
const PLAY_LIMIT='Os pontos de criação acabaram. Em jogo, a ficha cresce com os progressos.';
const BUDGETS=['points-exceeded','free-edges-exceeded','funds-exceeded'];
let rules=null,open={error:true,notice:true,pending:false},timer;
const R=()=>rules??=ForjaCreationRules.createRules({catalog:D,races:RACAS,powers:POWERS,gear:GEAR});
const make=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n};
// O mestre com a ficha de um jogador aberta pode sair das regras: a ficha aceita e avisa.
const master=()=>!!ForjaFicha.viewing();
const line=i=>i.message+(i.page?' (p. '+i.page+')':'');
const list=items=>make('ul',{},...items.map(i=>make('li',{textContent:line(i)})));

function show(title,items){
 clearTimeout(timer);
 // Espera a tela terminar de mudar. Um dialogo aberto cobre a pagina, entao o aviso entra nele.
 timer=setTimeout(()=>{
  document.getElementById('regrasAviso')?.remove();
  const close=make('button',{textContent:'×',type:'button',onclick:()=>box.remove()}),box=make('div',{id:'regrasAviso'},make('div',{},make('strong',{textContent:title}),list(items)),close);
  box.setAttribute('role','alert');close.setAttribute('aria-label','Fechar aviso');
  ([...document.querySelectorAll('dialog[open]')].pop()||document.body).append(box);
 },0);
}
const clear=()=>{clearTimeout(timer);document.getElementById('regrasAviso')?.remove()};

const creation=s=>({...s,phase:'creation'});
// Pontos que ja passavam do limite antes da mudanca, e que sao o unico problema dela.
function alreadyOver(before,items){const over=R().check(creation(before)).issues.filter(i=>i.severity==='error'&&BUDGETS.includes(i.code)).map(i=>i.code);return items.every(i=>over.includes(i.code))}

// Compara antes e depois. Devolve os motivos da recusa, ou null se a mudanca pode ficar.
function refuse(before,after){
 const limit=i=>BUDGETS.includes(i.code);
 let items=R().newErrors(before,after);
 // Em jogo os pontos nao contam para a ficha existente, mas tambem nao servem para crescer.
 if(!items.length&&after.phase==='play'&&!master()){const over=R().newErrors(creation(before),creation(after)).filter(limit);if(over.length)items=[{message:PLAY_LIMIT,code:over[0].code}]}
 // Pontos que ja passavam do limite podem ter vindo do mestre: gastar mais avisa, mas nao trava.
 if(!master()&&items.length&&alreadyOver(before,items)){show('A ficha já passava dos pontos. Confira com o mestre:',items);return null}
 if(!items.length){clear();return null}
 if(master()){show('Mudança fora das regras. A ficha aceitou porque você é o mestre.',items);return null}
 return items;
}
const refused=items=>show('Não dá para fazer isso. Com essa mudança:',items);
// Para botoes que a ficha ja barrava em silencio.
function explain(decision){const r=R().decide(S,decision,{rank:0});refused(r.reasons.length?r.reasons:[{message:PLAY_LIMIT}])}
// Para desenhar um botao: os motivos se a escolha seria recusada, ou null se ela entra.
function blocked(decision){const r=R().decide(S,decision,{rank:0});return r.legal||master()||!['edge','power'].includes(decision.type)&&alreadyOver(S,r.reasons)?null:r.reasons}
// Motivo ao lado de um botao desligado, sem repetir os requisitos que o cartao ja lista.
function why(decision){
 if(master())return '';
 return R().decide(S,decision,{rank:0}).reasons.filter(i=>!['edge-requirement','edge-rank','power-rank'].includes(i.code)).map(i=>'<p class="warning">'+esc(i.code==='points-exceeded'?i.message.split('. ')[0]+'.':line(i))+'</p>').join('');
}

const PARTS=[['error','Fora das regras','O mestre pode permitir. A ficha continua editável.'],['notice','Confira com o mestre',''],['pending','Falta escolher','']];
function render(){
 const {issues}=R().check(S);
 const parts=PARTS.map(([kind,title,note])=>{
  const items=issues.filter(i=>i.severity===kind);if(!items.length)return null;
  const box=make('details',{className:'regras regras-'+kind,open:open[kind]},make('summary',{textContent:title+' ('+items.length+')'}),...(note?[make('p',{textContent:note})]:[]),list(items));
  box.ontoggle=()=>{open[kind]=box.open};return box;
 }).filter(Boolean);
 const place=document.getElementById('warnings');place.querySelectorAll('.regras').forEach(n=>n.remove());place.append(...parts);
}
// Aviso antes de finalizar. O jogador nao cria erros, entao os que existirem vieram do mestre, do FG ou de um arquivo.
function beforeFinalize(box,button){
 const {issues}=R().check(S),errors=issues.filter(i=>i.severity==='error'),pending=issues.filter(i=>i.severity==='pending');
 box.hidden=!errors.length&&!pending.length;
 box.replaceChildren(...(errors.length?[make('strong',{textContent:'Fora das regras. Finalize só se o mestre permitiu:'}),list(errors)]:[]),...(pending.length?[make('strong',{textContent:'Ainda falta escolher:'}),list(pending)]:[]));
 button.textContent=errors.length||pending.length?'Finalizar mesmo assim':'Finalizar criação';
}
return {refuse,refused,explain,why,render,beforeFinalize,master,blocked,line,check:()=>R().check(S),budget:()=>R().budget(S)};
})();
ForjaRegras.render();
