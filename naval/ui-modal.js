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

const reduced=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const isExcluded=dlg=>!dlg||SKIP_IDS.has(dlg.id)||dlg.dataset?.modalSkip==='true';
const isEditableEvent=target=>{
 if(!target||!target.matches)return false;
 if(target.id&&FILTER_IDS.has(target.id))return false;
 if(target.matches('input[type="search"],[data-modal-search],[data-modal-filter]'))return false;
 return target.matches('input,textarea,select');
};
function isDirty(dlg){
 if(!dlg)return false;
 return dirtyMap.get(dlg)===true||dlg.dataset?.modalDirty==='true';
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
 const t=timers.get(dlg);if(t){clearTimeout(t);timers.delete(dlg)}
}
function pulseBlocked(dlg){
 if(!dlg?.classList)return;
 dlg.classList.add('ui-modal-blocked');
 setTimeout(()=>dlg.classList.remove('ui-modal-blocked'),220);
}
function closeSmooth(dlg,{isReduced=reduced}={}){
 if(!dlg||!dlg.open)return false;
 if(dlg.classList?.contains('ui-modal-closing'))return true;
 if(isReduced()){
  resetDirty(dlg);
  dlg.close();
  return true;
 }
 dlg.classList?.add('ui-modal-closing');
 const t=setTimeout(()=>{
  timers.delete(dlg);
  dlg.classList?.remove('ui-modal-closing');
  if(dlg.open)dlg.close();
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
 dlg.addEventListener('close',()=>resetDirty(dlg));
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
  const wasOutside=outsideDownMap.get(dlg)!==false;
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
   if(!isExcluded(this)){enhance(this);resetDirty(this)}
   return origShowModal.apply(this,arguments);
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
