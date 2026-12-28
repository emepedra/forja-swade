(function(root,factory){const m=factory();if(typeof module==='object'&&module.exports)module.exports=m;else root.ForjaRecursos=m})(globalThis,function(){
'use strict';
// Recursos de jogo, iguais no site do jogador, no site do mestre e no Fantasy Grounds.
// A ordem vale para a ponte e para a extensao: acrescente no fim, nunca troque de lugar.
// Contadores entram por diferenca; condicoes valem pela ultima mudanca.
const LIST=[
 {id:'wounds',name:'Ferimentos',max:8},
 {id:'fatigue',name:'Fadiga',max:2},
 {id:'bennies',name:'Benes',max:20},
 {id:'pp',name:'Pontos de Poder',max:99},
 {id:'shaken',name:'Abalado',flag:true},
 {id:'distracted',name:'Distraído',flag:true},
 {id:'vulnerable',name:'Vulnerável',flag:true},
 {id:'stunned',name:'Atordoado',flag:true},
 {id:'entangled',name:'Enredado',flag:true},
 {id:'bound',name:'Preso',flag:true},
 {id:'incapacitated',name:'Incapacitado',flag:true}
].map(r=>r.flag?{...r,max:1}:r);
const byId=Object.fromEntries(LIST.map(r=>[r.id,r])),whole=v=>Number.isInteger(v)&&v>=0;
const limit=(card,id)=>id==='wounds'?card.maxWounds:byId[id].max;
const read=(card,id)=>{const v=id==='wounds'?card?.wounds:card?.play?.[id];return whole(v)?v:null};
const totals=card=>LIST.map(r=>read(card,r.id)),limits=card=>LIST.map(r=>limit(card,r.id));
// change: {add:{wounds:1}, set:{shaken:1}, mark:{link,n,seen}}. A marca impede que a mesma mudanca do FG conte duas vezes.
function apply(card,change){
 const {add={},set={},mark}=change;if(mark&&card.fg?.link===mark.link&&card.fg.n>=mark.n)return card;
 const next={...card,play:{...card.play}},put=(id,v)=>{v=Math.min(limit(card,id),Math.max(0,v));if(id==='wounds')next.wounds=v;else next.play[id]=v};
 for(const [id,v] of Object.entries(set))if(byId[id]&&whole(v))put(id,v);
 for(const [id,v] of Object.entries(add))if(byId[id]&&!byId[id].flag&&Number.isInteger(v))put(id,(read(card,id)??0)+v);
 if(!Object.keys(next.play).length)delete next.play;
 if(mark)next.fg={link:mark.link,n:mark.n,seen:mark.seen};
 return next;
}
// what tambem pode ser uma funcao, quando a mudanca depende de como o cartao esta na hora de gravar.
async function trade(ref,what){
 if(!(await ref.child('maxWounds').once('value')).exists())throw Error('Ficha não encontrada na mesa.');
 let before=null;const tx=await ref.transaction(card=>{before=card;return card?apply(card,typeof what==='function'?what(card):what):null},undefined,false),after=tx.snapshot.val();
 if(!tx.committed||!after)throw Error('A mudança não foi gravada.');return {before,after};
}
const change=(ref,what)=>trade(ref,what).then(x=>x.after);
return {LIST,byId,read,totals,limits,apply,change,trade};
});
