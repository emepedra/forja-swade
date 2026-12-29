const test=require('node:test');
const assert=require('node:assert/strict');
const {catalogo}=require('../naval/dicas-oficiais.js');
const html=require('node:fs').readFileSync(require.resolve('../index.html'),'utf8');
const d=JSON.parse(html.match(/const D=(.*);/)[1]);
const poderes=JSON.parse(html.match(/const POWERS=(\[.*?\]);/)[1]);
const glossario=JSON.parse(html.match(/const GLOSSARY=(\[.*?\])\.concat/)[1]);
const dicas=catalogo(d,poderes,glossario);

test('Dicas SWADE preservam efeitos, atributos e glossário reais',()=>{
 for(const grupo of ['edges','hinds','skills']){
  for(const item of d[grupo])assert.equal(dicas[grupo].get(item.name),item.effect,item.name);
 }
 for(const nome of d.attrs)assert.equal(dicas.termos.get(nome),d.attrDescriptions[nome]);
 for(const nome of ['Aparar','Resistência'])assert.equal(dicas.termos.get(nome),glossario.find(x=>x[1]===nome)[2]);
 for(const nome of ['Deslocamento','Carisma','Ferimentos','Fadiga','Benes','Abalado','Pontos de Poder'])assert.ok(dicas.termos.get(nome),nome);
});
test('Dicas de poderes usam o resumo disponível sem misturar nomes de outras categorias',()=>{
 for(const p of poderes)assert.ok(dicas.powers.get(p.name).includes(p.duration),p.name);
 assert.notEqual(dicas.powers.get('Curar'),dicas.skills.get('Curar'));
});
test('Dicas de movimento distinguem custos e penalidades',()=>{
 const t=dicas.termos;
 assert.match(t.get('Correr'),/\+d6.*d8.*sem Ás.*-2/);
 for(const nome of ['Terreno difícil','Rastejar'])assert.match(t.get(nome),/2×/);
 assert.match(t.get('Levantar'),/-2/);
 assert.match(t.get('Retirada'),/adjacente ativo.*ataque livre/);
});

test('C10 mantém a ajuda separada da rolagem no toque, foco e hover',()=>{
 class Elemento extends EventTarget {
  constructor(tag,classe='',textContent=''){
   super();Object.assign(this,{tagName:tag.toUpperCase(),classe,textContent,style:{},nodeType:1});
  }
  matches(s){return [this.classe,'button',':focus-visible'].includes(s)&&this.tagName==='BUTTON'}
  closest(s){return s==='.ej-skills'&&this.textContent==='Lutar'?this:null}
  querySelector(){return this}
  querySelectorAll(){return linhas}
  after(el){this.ajuda=el}
  setAttribute(k,v){this[k]=v}
  removeAttribute(k){delete this[k]}
  append(el){this.pop=el}
  remove(){body.pop=null}
  replaceChildren(titulo,texto){this.texto=texto}
  getBoundingClientRect(){return {x:10,width:100,top:50,bottom:80}}
  emitir(tipo){this.dispatchEvent(new Event(tipo))}
 }
 const linhas=[new Elemento('button','.ej-row','Vigor'),new Elemento('button','.ej-row','Lutar'),
  new Elemento('button','.ej-attack','Lutar d6')];
 const body=new Elemento('body'),document=Object.assign(new EventTarget(),{
  body,createElement:tag=>new Elemento(tag),createTextNode:t=>t
 });
 let rolagens=0;
 for(const el of linhas)el.addEventListener('click',()=>rolagens++);
 require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../naval/dicas-oficiais.js'),'utf8'),{
  D:d,POWERS:poderes,GLOSSARY:glossario,document,window:new EventTarget(),innerWidth:390,innerHeight:844,
  matchMedia:()=>({matches:true}),MutationObserver:class{observe(){}}
 });
 for(const [i,el] of linhas.entries()){
  for(const evento of ['mouseenter','focusin']){
   el.emitir(evento);assert.ok(body.pop?.texto);el.emitir('focusout');assert.equal(body.pop,null);
  }
  el.ajuda.emitir('click');assert.ok(body.pop?.texto);assert.equal(rolagens,i);
  document.dispatchEvent(Object.assign(new Event('keydown'),{key:'Escape'}));
  assert.equal(body.pop,null);el.emitir('click');assert.equal(rolagens,i+1);
 }
});
