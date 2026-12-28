'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
class Element {
 constructor(tag){this.tag=tag;this.children=[];this.value='';this.hidden=false}
 setAttribute(k,v){this[k]=v}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes;if(this.tag==='select')this.value=nodes[0]?.value||''}
 all(tag){return [...(this.tag===tag?[this]:[]),...this.children.flatMap(n=>n.all(tag))]}
}
const document={createElement:tag=>new Element(tag)};
test('separa Combat Tracker, tokens no mapa e alvos, desambigua sufixos CT repetidos',()=>{
 const root=new Element('section'),source=new EventTarget(),window={};
 vm.runInNewContext(fs.readFileSync(require.resolve('../naval/fg-movimento-ui.js'),'utf8'),{window,document,setTimeout,clearTimeout});
 const close=window.ForjaFGMovimento.mount(root,source);
 try{
  const maps=[{map:'image.1',width:1200,height:1200,grid:50},{map:'image.2',width:400,height:400,grid:50}];
  const state={maps,tokens:[
   {pc:true,ct:'combattracker.combatantgroups.id-00001.combatants.id-00001',name:'PJ A',asset:true,tokenId:null,map:null},
   {pc:true,ct:'combattracker.combatantgroups.id-00002.combatants.id-00001',name:'PJ B',asset:true,tokenId:null,map:null},
   {pc:true,ct:'combattracker.combatantgroups.id-00003.combatants.id-00001',name:'PJ C',asset:true,tokenId:'4',map:'image.1',x:125,y:125},
   {pc:false,ct:'combattracker.combatantgroups.id-00004.combatants.id-00001',name:'NPC D',asset:true,tokenId:'5',map:'image.2',x:10,y:20}
  ]};
  source.dispatchEvent(Object.assign(new Event('movimento'),{data:JSON.stringify(state)}));
  const [actor,map,target]=root.all('select');const info=root.children[1].textContent;
  a.match(info,/Combat Tracker: 4/);a.match(info,/No mapa: 1/);a.equal(actor.children.length,4);
  const names=actor.children.map(n=>n.textContent);
  a.match(names[0],/fora do mapa/i);a.match(names[1],/fora do mapa/i);a.match(names[2],/no mapa/i);a.match(names[3],/NPC.*outro mapa/i);
  a.match(names[0],/id-00001\/id-00001/);a.match(names[1],/id-00002\/id-00001/);
  a.equal(target.children.length,2);a.equal(target.children[1].value,state.tokens[2].ct);
  a.ok(root.all('label').some(l=>l.textContent.includes('somente tokens do mapa')));
  map.value='image.2';map.onchange();
  a.match(root.children[1].textContent,/Combat Tracker: 4/);a.match(root.children[1].textContent,/No mapa: 1/);a.equal(target.children[1].value,state.tokens[3].ct);
  a.match(actor.children[2].textContent,/outro mapa/i);
 }finally{close()}
});

