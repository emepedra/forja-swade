'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {createVisibility}=require('../personagem/liberacao.js');
const catalog=require('../catalogo.json');
const rules=require('../personagem/creation-rules.js').createRules({
 catalog,races:require('../racas.json'),powers:require('../poderes.json'),gear:require('../equipamentos.json')
});
const {view}=createVisibility(catalog,rules);
const open={online:true,unlocks:{arcane:true}};
test('fechado por padrão, sem resposta e offline mesmo com liberação antiga',()=>{
 for(const state of [undefined,{online:true},{...open,online:false},{online:true,unlocks:{arcane:1}}]){
  const v=view(rules.initialSheet(),state);
  for(const e of catalog.edges.filter(e=>e.cat==='poder'))a.equal(v.edge(e.id),false,e.id);
  for(const id of ['antecedente-arcano','mago','novos-poderes','recarga-rapida-aprimorada'])a.equal(v.edge(id),false,id);
  for(const name of ['Fé','Conjurar','Foco','Ciência Estranha','Psiônicos'])a.equal(v.skill(name),false);
  for(const id of ['resistencia-arcana','resistencia-arcana-aprimorada','curandeiro'])a.ok(v.edge(id));
  a.ok(v.skill('Curar')&&v.skill('Ocultismo'));
  a.ok(!v.power('a')&&!v.origin('Magia')&&!v.showPowers);
 }
});
test('liberação online mantém o catálogo inteiro',()=>{
 const v=view({},open);
 a.ok(catalog.edges.every(e=>v.edge(e.id)));
 a.ok(v.skill('Fé')&&v.origin('Magia')&&v.power('a')&&v.showPowers);
});
test('ficha importada preserva só as escolhas existentes ao fechar e reabrir',()=>{
 const s={edges:{'antecedente-arcano':1},skills:{Conjurar:6,Fé:0},arcane:'Magia',selectedPowers:['a'],extra:{valor:9}};
 const original=structuredClone(s);
 for(const state of [open,{},open,{}]){
  const v=view(s,state);
  a.ok(v.edge('antecedente-arcano')&&v.skill('Conjurar')&&v.origin('Magia')&&v.power('a')&&v.showPowers);
  for(const visible of [v.power('b'),v.skill('Fé'),v.origin('Dom'),v.edge('mago')])a.equal(visible,v.released);
 }
 a.deepEqual(s,original);
});
test('dependências indiretas e perícias alternativas fora de ordem',()=>{
 const req={filha:[{type:'edge',id:'mae'}],mae:[{type:'trait',options:[{name:'Fé'}]}],outra:[{type:'trait',options:[{name:'Fé'},{name:'Curar'}]}]};
 const v=createVisibility({edges:Object.keys(req).map(id=>({id}))},{requirements:id=>req[id]}).view({});
 a.ok(!v.edge('filha')&&!v.edge('mae')&&v.edge('outra'));
});
