/* Layout mobile reversível: os mesmos botões e seus listeners; nenhuma mudança de acesso ou dados. */
(function(root){
'use strict';
let mounted=false;
function mount(){
 if(mounted)return;
 const doc=root.document,bar=doc.querySelector('.pirata-fullscreen-toolbar'),nav=doc.querySelector('.app-tabs'),menu=doc.getElementById('fileActions'),toggle=doc.getElementById('toggleFiles');
 if(!(bar&&nav&&menu&&toggle))return;
 mounted=true;const media=root.matchMedia('(max-width:600px)'),orig=new Map(),labels=new Map(),ids=['pirateAccessButton','piratePasswordButton','pirateSignOut','fichasDaMesa','pirataFullscreen','exportFG'];let mode=false;
 const get=id=>doc.getElementById(id);
 function remember(node){if(!node||orig.has(node))return;if(!node.parentNode)return;const anchor=doc.createComment('mobile-header:'+node.id);node.before(anchor);orig.set(node,anchor)}
 function move(node,parent){if(!node||node.parentElement===parent)return;remember(node);parent.append(node)}
 function restore(node){const anchor=orig.get(node);if(anchor?.parentNode)anchor.replaceWith(node);orig.delete(node)}
 function text(node,value){if(!node)return;if(!labels.has(node))labels.set(node,{text:node.textContent,aria:node.getAttribute('aria-label'),title:node.getAttribute('title'),controls:node.getAttribute('aria-controls')});node.textContent=value}
 function restoreLabels(){for(const [node,old] of labels){node.textContent=old.text;for(const [k,v] of [['aria-label',old.aria],['title',old.title],['aria-controls',old.controls]])v==null?node.removeAttribute(k):node.setAttribute(k,v)}labels.clear()}
 function close(focus=false){if(!menu.classList.contains('mobile-visible'))return;menu.classList.remove('mobile-visible');toggle.setAttribute('aria-expanded','false');if(focus)toggle.focus({preventScroll:true})}
 function compactStatus(){const box=get('fichaConta'),line=box?.querySelector('[role=status]');if(!line)return;const value=line.textContent.trim();const short={'Ficha só neste aparelho.':'Só neste aparelho','Guardada na conta.':'Na conta','Guardando.':'Guardando…','Procurando a ficha da conta.':'Buscando ficha'}[value];if(short)line.dataset.mobileShort=short;else delete line.dataset.mobileShort}
 function populate(){
  if(!mode)return;
  for(const id of ids)move(get(id),menu);
  const advanced=get('advancedFileActions');if(advanced)for(const item of [...advanced.querySelectorAll('button')])move(item,menu);
  compactStatus();
 }
 function implement(){
  if(media.matches){
   if(!mode){mode=true;doc.body.dataset.mobileHeader='true';close();move(menu,bar);text(get('tabPersonagem'),'Personagem');text(get('tabNavios'),'Navio');text(toggle,'Menu');toggle.setAttribute('aria-label','Menu da Mesa Pirata');toggle.setAttribute('title','Menu da Mesa Pirata');toggle.setAttribute('aria-controls','fileActions');toggle.setAttribute('aria-expanded','false')}
   populate();
  }else if(mode){close();mode=false;delete doc.body.dataset.mobileHeader;for(const node of [...orig.keys()].reverse())restore(node);restoreLabels();const line=get('fichaConta')?.querySelector('[role=status]');if(line)delete line.dataset.mobileShort}
 }
 const observer=new MutationObserver(()=>populate());observer.observe(nav,{childList:true});observer.observe(bar,{childList:true});
 const account=get('fichaConta');if(account)new MutationObserver(()=>{if(mode)compactStatus()}).observe(account,{childList:true,subtree:true});
 menu.addEventListener('click',e=>{if(!mode)return;const button=e.target.closest('button');if(button&&!button.disabled)queueMicrotask(()=>close())});
 doc.addEventListener('click',e=>{if(mode&&!menu.contains(e.target)&&!toggle.contains(e.target))close()});
 doc.addEventListener('keydown',e=>{if(mode&&e.key==='Escape'&&!doc.querySelector('dialog[open]')&&menu.classList.contains('mobile-visible')){e.preventDefault();close(true)}});
 media.addEventListener?.('change',implement);implement();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>queueMicrotask(mount),{once:true});else queueMicrotask(mount);
})(globalThis);
