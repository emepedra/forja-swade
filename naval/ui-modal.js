/* Modais legados: fechamento seguro por Escape/backdrop (100ms, reduced-motion, sem perder edição). */
(function(root,f){const m=f();if(typeof module==='object'&&module.exports)module.exports=m;else root.ForjaModal=m})(globalThis,function(){
'use strict';
const CLOSE_MS=100;
const SKIP_IDS=new Set(['modoAcao']);
const FILTER_IDS=new Set(['catalogSearch','catalogFilter','catalogSort','glossarySearch','glossaryCategory']);
const enhanced=new WeakSet();
const dirtyMap=new WeakMap();
const outsideDownMap=new WeakMap();
const timers=new WeakMap();
const openers=new WeakMap(),replaying=new WeakSet(),modalStack=[];let modalSerial=0;

const reduced=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const isExcluded=dlg=>!dlg||SKIP_IDS.has(dlg.id)||dlg.dataset?.modalSkip==='true';
const isManaged=dlg=>!isExcluded(dlg)&&!dlg.matches?.('.room-access-dialog'); // login/perfil continua sua própria política
const isDraftStage=dlg=>isManaged(dlg)&&dlg.matches?.('.forja-level-up')&&!!dlg.querySelector?.('ol > [aria-current=step]:not(:first-child)');
function labelDialog(dlg){if(!isManaged(dlg)||dlg.hasAttribute?.('aria-label')||dlg.hasAttribute?.('aria-labelledby'))return;const h=dlg.querySelector?.('h1,h2,h3');if(!h)return;if(!h.id)h.id='forja-dialog-title-'+(++modalSerial);dlg.setAttribute('aria-labelledby',h.id)}
function syncStack(){for(let i=modalStack.length-1;i>=0;i--)if(!modalStack[i].open||!modalStack[i].isConnected){modalStack[i].removeAttribute?.('data-modal-covered');modalStack.splice(i,1)}const top=modalStack.at(-1);for(const d of modalStack){if(d===top)d.removeAttribute('data-modal-covered');else d.setAttribute('data-modal-covered','true')}}
function restoreFocus(dlg){const opener=openers.get(dlg);openers.delete(dlg);const q=globalThis.queueMicrotask||((f)=>setTimeout(f,0));q(()=>{const doc=dlg.ownerDocument,a=doc?.activeElement;if(!doc||!opener?.isConnected||!opener.getClientRects?.().length)return;if(!a||a===doc.body||!a.isConnected||dlg.contains?.(a))opener.focus?.({preventScroll:true})})}
function explicitDismiss(dlg,target){if(!isManaged(dlg))return null;const b=target?.closest?.('button');if(!b||b.disabled||b.classList?.contains('primary')||b.classList?.contains('ms-main')||b.type==='submit'&&b.form)return null;const text=(b.textContent||'').trim(),id=b.id||'';return (/^(?:close[A-Z]|cancel(?:NewSheet|Finalize)|navalDialogCancel|pirateAdminClose)/.test(id)||b.dataset?.ms==='fecha'||/^Fechar(?: |$)/i.test(b.getAttribute?.('aria-label')||'')||/^(?:Fechar|Cancelar|Voltar ao jogo|Decidir depois)$/i.test(text))?b:null}
const isEditableEvent=target=>{
 if(!target||!target.matches)return false;
 if(target.id&&FILTER_IDS.has(target.id))return false;
 if(target.matches('input[type="search"],[data-modal-search],[data-modal-filter]'))return false;
 return target.matches('input,textarea,select');
};
function isDirty(dlg){
 if(!dlg)return false;
 return dirtyMap.get(dlg)===true||dlg.dataset?.modalDirty==='true'||!!isDraftStage(dlg);
}
function isSafeToDismiss(dlg){
 if(isExcluded(dlg))return false;
 if(dlg.dataset?.modalLock==='true')return false;
 return !isDirty(dlg);
}
function resetDirty(dlg){
 if(!dlg)return;
 dirtyMap.set(dlg,false);
 dlg.classList?.remove('ui-modal-closing','ui-modal-blocked');
 dlg.querySelector?.('[data-modal-feedback]')?.remove();
 const t=timers.get(dlg);if(t){clearTimeout(t);timers.delete(dlg)}
}
function pulseBlocked(dlg){
 if(!dlg?.classList)return;
 dlg.classList.add('ui-modal-blocked');
 if(isManaged(dlg)&&dlg.ownerDocument&&!dlg.querySelector('[data-modal-feedback]')){const n=dlg.ownerDocument.createElement('p');n.dataset.modalFeedback='';n.setAttribute('role','status');n.textContent='Há uma escolha ou edição em andamento. Use Fechar ou Cancelar se quiser descartá-la.';dlg.append(n)}
 setTimeout(()=>dlg.classList.remove('ui-modal-blocked'),220);
}
function closeSmooth(dlg,{isReduced=reduced,finish=()=>dlg.close()}={}){
 if(!dlg||!dlg.open)return false;
 if(dlg.classList?.contains('ui-modal-closing'))return true;
 if(isReduced()){
  resetDirty(dlg);
  finish();
  return true;
 }
 dlg.classList?.add('ui-modal-closing');
 const t=setTimeout(()=>{
  timers.delete(dlg);
  dlg.classList?.remove('ui-modal-closing');
  if(dlg.open)finish();
 },CLOSE_MS);
 timers.set(dlg,t);
 return true;
}
function isBackdropClick(dlg,e){
 if(!dlg||!e||e.target!==dlg)return false;
 // Ignora cliques sintéticos de teclado (0,0) quando o foco está dentro do modal.
 if(e.clientX===0&&e.clientY===0)return false;
 const r=dlg.getBoundingClientRect?.();
 if(!r)return false;
 return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;
}
function enhance(dlg){
 if(!dlg||isExcluded(dlg)||enhanced.has(dlg))return dlg;
 enhanced.add(dlg);
 dirtyMap.set(dlg,false);
 const markDirty=e=>{if(isEditableEvent(e.target))dirtyMap.set(dlg,true)};
 dlg.addEventListener('input',markDirty);
 dlg.addEventListener('change',markDirty);
 dlg.addEventListener('close',()=>{resetDirty(dlg);if(isManaged(dlg)){syncStack();restoreFocus(dlg)}});
 dlg.addEventListener('click',e=>{const b=explicitDismiss(dlg,e.target);if(!b||replaying.has(b)||reduced())return;e.preventDefault();e.stopImmediatePropagation?.();closeSmooth(dlg,{finish:()=>{if(!b.isConnected)return dlg.close();replaying.add(b);try{b.click()}finally{replaying.delete(b)}}})},true);
 dlg.addEventListener('cancel',e=>{
  if(!isSafeToDismiss(dlg)){
   e.preventDefault();
   pulseBlocked(dlg);
   return;
  }
  if(!reduced()){
   e.preventDefault();
   closeSmooth(dlg);
  }
 });
 dlg.addEventListener('pointerdown',e=>{
  outsideDownMap.set(dlg,isBackdropClick(dlg,e));
 });
 dlg.addEventListener('click',e=>{
  const wasOutside=isManaged(dlg)?outsideDownMap.get(dlg)===true:outsideDownMap.get(dlg)!==false;
  outsideDownMap.delete(dlg);
  if(!dlg.open||!wasOutside||!isBackdropClick(dlg,e))return;
  if(!isSafeToDismiss(dlg)){
   pulseBlocked(dlg);
   return;
  }
  closeSmooth(dlg);
 });
 return dlg;
}
function attachAll(doc=globalThis.document){
 if(!doc?.querySelectorAll)return;
 for(const d of doc.querySelectorAll('dialog'))enhance(d);
}
function install(){
 const proto=globalThis.HTMLDialogElement?.prototype;
 if(proto&&!proto.__forjaModalInstalled){
  const origShowModal=proto.showModal;
  proto.showModal=function(){
   if(!isExcluded(this)){enhance(this);if(!this.open)resetDirty(this)}
   const managed=isManaged(this),wasOpen=this.open; if(managed&&!wasOpen){labelDialog(this);openers.set(this,this.ownerDocument?.activeElement)}
   const result=origShowModal.apply(this,arguments);if(managed&&!wasOpen){modalStack.push(this);syncStack()}return result;
  };
  proto.__forjaModalInstalled=true;
 }
 if(globalThis.document){
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>attachAll(document),{once:true});
  else attachAll(document);
 }
}
install();
return {CLOSE_MS,isDirty,isSafeToDismiss,resetDirty,closeSmooth,isBackdropClick,enhance,attachAll};
});
