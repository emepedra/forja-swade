(function(root,factory){const m=factory();if(typeof module==='object'&&module.exports)module.exports=m;else root.ForjaEquipamentoAcao=m})(globalThis,function(){
'use strict';
const KINDS=Object.freeze({e:'Equipar',g:'Guardar'});
const isKind=k=>Object.hasOwn(KINDS,k);
const valid=q=>!!q&&isKind(q.kind)&&q.target==='-'&&typeof q.item==='string'&&/^[\w-]{1,64}$/.test(q.item);
function section(doc,acts,{pending=false,send}={}){
 const rows=Object.values(acts||{}).filter(a=>a&&isKind(a.kind));
 if(!rows.length)return null;
 const el=(tag,props={},...kids)=>{const n=Object.assign(doc.createElement(tag),props);n.append(...kids);return n};
 return el('section',{className:'acao-equipamentos'},el('h3',{textContent:'Equipamento'}),
  el('div',{className:'acao-grade'},...rows.map(a=>{
   const tip=a.note||'',s=el('small',{textContent:tip});
   const btn=el('button',{type:'button',disabled:!!pending,textContent:KINDS[a.kind],onclick:()=>send('-',a.kind,a.item)});
   btn.setAttribute('aria-label',KINDS[a.kind]+' '+a.name);
   return el('article',{},el('b',{textContent:a.name}),s,btn);
  })),
  el('p',{textContent:'Munição e cadência vêm do Fantasy Grounds. Registre a recarga no FG; não há gasto ou recarga automática pelo site.'}));
}
return {KINDS,isKind,valid,section};
});
