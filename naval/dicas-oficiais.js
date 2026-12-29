/* Consultas da ficha e do movimento. Mantém os controles de rolagem independentes. */
;(()=>{
'use strict';
const movimento={
 Correr:'Some +d6 (d8 com Ligeiro) ao Deslocamento, sem Ás. Aplique -2 nas outras ações deste turno.',
 'Terreno difícil':'Cada quadro custa 2× o deslocamento habitual.',
 Rastejar:'Avance deitado. Cada quadro custa 2× o deslocamento habitual.',
 Levantar:'Levantar-se consome 2 quadros do seu Deslocamento (-2).',
 Retirada:'Ao sair do alcance de um inimigo adjacente ativo, você pode sofrer um ataque livre dele.'
};
function catalogo(d,poderes,glossario){
 const termos=new Map(Object.entries({
  Ferimentos:'Cada Ferimento impõe -1 nos testes de Característica e no Deslocamento, até -3.',
  Fadiga:'Cada nível impõe -1 nos testes de Característica. Após Exausto, outro nível incapacita.',
  Benes:'Gaste para repetir um teste permitido ou fazer uma rolagem de Absorção.',
  Abalado:'Só pode realizar ações livres. Teste Espírito no início do turno para se recuperar ou gaste um Bene.',
  'Pontos de Poder':'Recurso gasto para ativar poderes e aplicar modificadores.',
  Carisma:'Não há Carisma como atributo derivado padrão em SWADE. Confira os modificadores de Persuadir da sua ficha.'
 }));
 for(const [,nome,texto] of glossario)if(texto)termos.set(nome,texto);
 termos.set('Deslocamento',termos.get('Movimentação')||'Distância normal que você pode percorrer no turno.');
 for(const [nome,texto] of Object.entries({...d.attrDescriptions,...movimento}))termos.set(nome,texto);
 function efeitos(lista){return new Map(lista.filter(x=>x.effect).map(x=>[x.name,x.effect]))}
 const poderesPorNome=new Map(poderes.map(p=>[p.name,p.effect||p.description||
  [p.pp&&'Custo em PP: '+p.pp,p.range&&'Alcance: '+p.range,p.duration&&'Duração: '+p.duration].filter(Boolean).join(' · ')]));
 return {termos,skills:efeitos(d.skills),edges:efeitos(d.edges),hinds:efeitos(d.hinds),powers:poderesPorNome};
}
if(typeof module==='object'&&module.exports){module.exports={catalogo};return}
function instalar(){
 const dados=catalogo(D,POWERS,GLOSSARY);
 const caixa=document.createElement('aside');
 caixa.id='dicaSwade';caixa.setAttribute('role','tooltip');
 if(caixa.showPopover)caixa.popover='manual';
 let ativo=null;
 function fechar(){
  if(!ativo)return;
  ativo.removeAttribute('aria-describedby');ativo=null;
  caixa.remove();
 }
 function abrir(el,nome,texto){
  if(ativo===el)return;
  fechar();ativo=el;
  const titulo=document.createElement('strong');titulo.textContent=nome;
  caixa.replaceChildren(titulo,document.createTextNode(texto));
  (el.closest('dialog')||document.body).append(caixa);
  caixa.showPopover?.();
  el.setAttribute('aria-describedby',caixa.id);
  const r=el.getBoundingClientRect(),w=caixa.offsetWidth,h=caixa.offsetHeight;
  caixa.style.left=Math.max(8,Math.min(innerWidth-w-8,r.x+(r.width-w)/2))+'px';
  caixa.style.top=Math.max(8,r.bottom+h+16<=innerHeight?r.bottom+8:r.top-h-8)+'px';
 }
 function ligar(el,nome,texto,consulta){
  const exibir=()=>abrir(el,nome,texto);
  el.addEventListener('mouseenter',()=>{if(matchMedia('(hover:hover)').matches)exibir()});
  el.addEventListener('mouseleave',()=>{if(ativo===el&&matchMedia('(hover:hover)').matches)fechar()});
  el.addEventListener('focusin',()=>{if(el.matches(':focus-visible'))exibir()});
  el.addEventListener('focusout',()=>{if(ativo===el)fechar()});
  if(consulta){
   el.addEventListener('click',e=>{e.stopPropagation();exibir()});
   if(el.tagName!=='BUTTON'){
    el.tabIndex=0;el.classList.add('swade-termo');
    el.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();exibir()}});
   }
  }else el.addEventListener('click',fechar);
 }
 const vistos=new WeakSet();
 function preparar(el){
  if(vistos.has(el))return;
  let nome=el.textContent.trim(),grupo='termos';
  if(el.matches('.ej-row')){
   nome=el.querySelector('.ej-trait-label')?.textContent.trim();
   if(el.closest('.ej-skills'))grupo='skills';
  }else if(el.matches('.ej-attack')){
   nome=el.querySelector('.ej-skill-badge')?.textContent.split(' ')[0];grupo='skills';
  }else if(el.matches('.ej-simple-list li')){
   const sec=el.closest('details')?.dataset.group;
   if(/^van(-tab)?$|^Vantagens$/.test(sec)||nome.startsWith('Vantagem: '))grupo='edges';
   else if(/^comp(-tab)?$|^Complicações$/.test(sec)||nome.startsWith('Complicação: '))grupo='hinds';
   else if(['power-summary','Poderes'].includes(sec))grupo='powers';
   else if(sec!=='stats')return;
   nome=nome.replace(/^(Vantagem|Complicação): /,'').split(':')[0];
  }else if(el.matches('th')){
   if(!el.closest('table')?.querySelector('thead th')?.textContent.startsWith('Poder'))return;
   grupo='powers';
  }else if(el.matches('.mg-info')){
   if(!nome.includes('Retirada'))return;
   nome='Retirada';
  }else if(el.matches('.mg-bar button'))nome=nome.split(' (')[0];
  const texto=dados[grupo].get(nome);
  if(!texto)return;
  vistos.add(el);
  const acao=el.matches('button');
  ligar(el,nome,texto,!acao);
  if(!acao)return;
  const ajuda=document.createElement('button');
  ajuda.type='button';ajuda.className='swade-ajuda';ajuda.setAttribute('aria-label','Explicar '+nome);
  ligar(ajuda,nome,texto,true);
  if(el.closest('.mg-bar')){
   const par=document.createElement('div');par.className='swade-par';
   el.replaceWith(par);par.append(el,ajuda);
  }else el.after(ajuda);
 }
 const seletor='.ej-row,.ej-attack,.ej-resource h3,.ej-stat-title,.ej-simple-list li,.ej-table-card tbody th,.mg-bar button:not(.swade-ajuda),.mg-info';
 function incluir(no){
  if(no.nodeType!==1)return;
  if(no.matches(seletor))preparar(no);
  no.querySelectorAll(seletor).forEach(preparar);
 }
 incluir(document.body);
 new MutationObserver(mudancas=>{
  if(ativo&&!ativo.isConnected)fechar();
  for(const m of mudancas)m.addedNodes.forEach(incluir);
 }).observe(document.body,{childList:true,subtree:true});
 document.addEventListener('pointerdown',e=>{if(!ativo?.contains(e.target)&&!caixa.contains(e.target))fechar()},true);
 document.addEventListener('keydown',e=>{if(ativo&&e.key==='Escape'){e.preventDefault();e.stopPropagation();fechar()}},true);
 document.addEventListener('scroll',e=>{if(e.target!==caixa)fechar()},true);
 window.addEventListener('resize',fechar);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',instalar);
else instalar();
})();
