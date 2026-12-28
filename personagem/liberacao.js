// Consulta pura. Não filtrar os dados usados para salvar, sincronizar ou exportar.
(function(root){
'use strict';
function createVisibility(catalog,rules){
 const skills=new Set(['Ciência Estranha','Conjurar','Fé','Foco','Psiônicos']);
 const edges=new Set(['antecedente-arcano']);
 const requires=r=>r.type==='arcane'||r.type==='arcaneSkill'||
  (r.type==='trait'&&r.options.length>0&&r.options.every(o=>skills.has(o.name)))||
  (r.type==='edge'&&edges.has(r.id));
 // Fecho transitivo, independente da ordem das vantagens no catálogo.
 const deps=catalog.edges.map(e=>[e.id,rules.requirements(e.id)||[]]);
 let before;
 do{
  before=edges.size;
  for(const [id,req] of deps)if(req.some(requires))edges.add(id);
 }while(edges.size!==before);
 function view(sheet,{online=false,unlocks}={}){
  const released=online===true&&unlocks?.arcane===true;
  const edge=id=>released||!edges.has(id)||!!sheet?.edges?.[id];
  const skill=name=>released||!skills.has(name)||sheet?.skills?.[name]>0;
  const power=id=>released||(Array.isArray(sheet?.selectedPowers)&&sheet.selectedPowers.includes(id));
  const origin=name=>released||!!name&&sheet?.arcane===name;
  const showPowers=released||!!sheet?.arcane||!!sheet?.selectedPowers?.length;
  return {released,edge,skill,power,origin,showPowers};
 }
 return {view};
}
if(typeof module==='object'&&module.exports)module.exports={createVisibility};
else root.ForjaLiberacao={createVisibility};
})(globalThis);
