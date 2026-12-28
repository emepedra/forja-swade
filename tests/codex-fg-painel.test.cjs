'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const script=file=>fs.readFileSync(require.resolve('../naval/'+file),'utf8');
class Element {
 constructor(tag){this.tag=tag;this.children=[];this.value='';this.hidden=false}
 setAttribute(k,v){this[k]=v}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes;if(this.tag==='select')this.value=nodes[0]?.value||''}
 all(tag){return [...(this.tag===tag?[this]:[]),...this.children.flatMap(n=>n.all(tag))]}
}
const document={createElement:tag=>new Element(tag)};
const tick=()=>new Promise(ok=>setImmediate(ok));
async function panel({owner=true,mode='campaign'}={}){
 const ids={},el=id=>ids[id]??=new Element(id);
 const status={room:'a'.repeat(32),fg:false,streams:0};
 const snap=v=>({val:()=>v});
 const db={ref:path=>({
  once:async()=>snap(path.endsWith('ownerReady')?owner:status.room),
  on:(_,fn)=>{if(path.includes('/access/'))fn(snap({role:'manager'}))},off(){}
 })};
 const auth={currentUser:{uid:'test'},onAuthStateChanged(fn){fn(this.currentUser)},signOut(){this.currentUser=null}};
 const sync={connectAuth:async()=>({db,auth,sdk:{database:{ServerValue:{}}}}),isLinkUser:async()=>true,takeAccessLink:()=>null};
 class Stream{constructor(){status.streams++}addEventListener(){}close(){}}
 const unit={open(){},close(){}};
 const ctx={document:{...document,getElementById:el},EventSource:Stream,ForjaNavalSync:sync,ForjaRecursos:{},
  window:{PonteFichas:unit,PonteNpcs:unit,PonteCena:unit,ForjaFGMovimento:{mount:()=>()=>{}}},
  ForjaRoomAccess:{createClient:()=>({})},setInterval:fn=>{status.poll=fn},clearInterval(){},clearTimeout,
  fetch:async url=>({ok:true,json:async()=>url==='/setup'?{mode,room:mode==='test'?status.room:undefined}:{fg:status.fg}})};
 vm.runInNewContext(script('fg/painel.js'),ctx);await tick();
 return {el,status};
}
test('gerente recusado na campanha e sala real recusada no ensaio',async()=>{
 for(const opts of [{owner:false},{mode:'test'}]){
  const {status,el}=await panel(opts);
  a.equal(status.streams,0);a.equal(el('confirmarCampanha').hidden,true);
  a.match(el('estado').textContent,/autorização|sala de teste/);
 }
});
test('confirmação exige FG presente, nome manual, sala estável e abre uma única vez',async()=>{
 const {status,el}=await panel();
 const go=el('conectarCampanha'),name=el('nomeCampanhaFG');
 a.equal(go.disabled,true);name.value='Teste';name.oninput();a.equal(go.disabled,true);
 status.fg=true;await status.poll();a.equal(go.disabled,false);a.equal(status.streams,0);
 status.room='b'.repeat(32);await go.onclick();a.equal(status.streams,0);a.match(el('aviso').textContent,/mudou/);
 status.room='a'.repeat(32);status.fg=false;await go.onclick();a.equal(status.streams,0);
 status.fg=true;await status.poll();await Promise.all([go.onclick(),go.onclick()]);
 a.equal(status.streams,1);a.equal(name.value,'');a.equal(el('confirmarCampanha').hidden,true);
});
test('DOM simulado exige conferência, aguarda o recibo e desliga sem posição recente',async()=>{
 const root=new Element('section'),source=new EventTarget(),calls=[],window={};
 vm.runInNewContext(script('fg-movimento-ui.js'),{window,document,setTimeout,clearTimeout,fetch:async(_,q)=>{
  calls.push(JSON.parse(q.body));return {ok:true,json:async()=>({id:'pedido'})};
 }});
 const close=window.ForjaFGMovimento.mount(root,source);
 try{
  const send=extra=>source.dispatchEvent(Object.assign(new Event('movimento'),{data:JSON.stringify({
   maps:[{map:'m',width:500,height:500}],tokens:[{pc:true,ct:'a',map:'m',name:'Teste',tokenId:'1',x:20,y:30},
   {ct:'b',map:'m',tokenId:'2',x:100,y:30}],...extra})}));
  send();const [x,y,check]=root.all('input'),[,move]=root.all('button'),target=root.all('select')[2];
  target.value='b';target.onchange();
  for(const input of [x,y]){input.value='50';input.valueAsNumber=50;input.oninput()}
  a.equal(move.disabled,true);check.checked=true;check.onchange();a.equal(move.disabled,false);
  await move.onclick();a.equal(calls.length,1);a.equal(calls[0].reference,'b');a.equal(move.disabled,true);
  send({pending:'pedido'});a.match(root.children[3].textContent,/Aguardando/);
  send({last:{id:'pedido',code:'ok',after:{x:50,y:50},distanceBefore:3,distanceAfter:2}});
  a.match(root.children[3].textContent,/3 para 2/);
  source.dispatchEvent(new Event('error'));a.equal(root.children[2].hidden,true);
 }finally{close()}
 a.equal(root.children.length,0);
});
