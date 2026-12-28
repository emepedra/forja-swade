/* Adaptador injetável de confirmação. Sem DOM, armazenamento ou Firebase. */
(function(root,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else root.ForjaAcoesNavio=api})(globalThis,function(){
'use strict';
const clone=x=>JSON.parse(JSON.stringify(x));
function createActions({rules,adapter,id,now}){
 if(!rules||typeof adapter?.read!=='function'||typeof adapter?.commit!=='function'||typeof id!=='function'||typeof now!=='function')throw Error('Dependências ausentes');
 let pending=null,busy=false,sequence=0;
 async function prepare(op){
  if(busy)throw Error('Confirmação em andamento');const tag=++sequence;pending=null;
  const {state,ctx,rev}=await adapter.read();if(tag!==sequence)throw Error('Prévia substituída');
  if(rev==null)throw Error('Falta revisão para validar concorrência');
  const p=rules.preview(state,op,ctx);const meta={id:id(),at:now()};
  if(state.log.some(e=>e.id===meta.id))throw Error('ID já utilizado');
  pending={p,rev,meta,by:ctx.by,sent:false};
  // A UI só recebe o necessário para explicar a proposta. A guarda privada não sai daqui.
  return clone({kind:p.kind,before:p.before,after:p.after,result:p.result,provisional:p.provisional,source:p.source});
 }
 async function accept(){
  if(!pending||busy)throw Error('Nenhuma prévia disponível');const action=pending;busy=true;
  try{
   const {state,ctx,rev}=await adapter.read();
   if(ctx.by!==action.by)throw Error('Identidade mudou; gere outra prévia');
   const prior=state.log.find(e=>e.id===action.meta.id);
   if(prior){
    if(!action.sent||prior.by!==action.by||prior.at!==action.meta.at||JSON.stringify(prior.input)!==JSON.stringify(action.p.input))throw Error('Conflito de ID de evento');
    pending=null;return {id:prior.id,alreadyCommitted:true};
   }
   if(rev!==action.rev){pending=null;throw Error('Ficha mudou; gere outra prévia')}
   const next=rules.confirm(state,action.p,ctx,action.meta);action.sent=true;
   // commit deve ser atômico: grava ficha, revisão e UMA entrada de diário, ou nada.
   const accepted=await adapter.commit({expectedRev:rev,next,event:next.log.at(-1)});
   if(accepted!==true){pending=null;throw Error('Conflito na gravação; gere outra prévia')}
   pending=null;return {id:action.meta.id,alreadyCommitted:false};
  }finally{busy=false}
 }
 function cancel(){if(busy)throw Error('Confirmação em andamento');sequence++;pending=null}
 return {prepare,accept,cancel};
}
return {createActions};
});
