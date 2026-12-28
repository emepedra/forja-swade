/* Layout mobile reversível: os mesmos botões e seus listeners; nenhuma mudança de acesso ou dados. */
(function(root){
'use strict';
let mounted=false;
function mount(){
 if(mounted)return;
 const doc=root.document,bar=doc.querySelector('.pirata-fullscreen-toolbar'),nav=doc.querySelector('.app-tabs'),menu=doc.getElementById('fileActions'),toggle=doc.getElementById('toggleFiles');
 if(!(bar&&nav&&menu&&toggle))return;
 mounted=true;
 const media=root.matchMedia('(max-width:600px)');
 const get=id=>doc.getElementById(id);
 const backdrop=doc.createElement('div');
 backdrop.className='menu-shade';
 bar.append(backdrop,menu);
 nav.querySelector('.pirate-brand')?.remove();
 bar.querySelector('.pirate-brand')?.remove();
 get('tabPersonagem').textContent='Personagem';
 get('tabNavios').textContent='Navios';
 toggle.textContent='Menu';
 toggle.setAttribute('aria-label','Menu da Mesa Pirata');
 toggle.title='Menu da Mesa Pirata';
 toggle.setAttribute('aria-controls','fileActions');
 menu.setAttribute('role','region');
 menu.setAttribute('aria-label','Menu');
 const exit=doc.createElement('button');
 exit.type='button';
 exit.id='menuClose';
 exit.textContent='Fechar (×)';
 const sections=['Referência','Ficha e Arquivos','Conta'].map(label=>{
  const h=doc.createElement('h3');
  h.textContent=label;
  return h;
 });
 function show(open,focus=true){
  menu.classList.toggle('mobile-visible',open);
  toggle.setAttribute('aria-expanded',String(open));
  backdrop.hidden=!open;
  if(focus)(open?exit:toggle).focus({preventScroll:true});
 }
 toggle.onclick=()=>show(backdrop.hidden);
 show(false,false);
 function compactStatus(){const box=get('fichaConta'),line=box?.querySelector('[role=status]');if(!line)return;const value=line.textContent.trim();const short={'Ficha só neste aparelho.':'Só neste aparelho','Ficha só neste aparelho. Ainda não vinculada à mesa.':'Só neste aparelho','Guardada na conta.':'Na conta','Guardando.':'Guardando…','Procurando a ficha da conta.':'Buscando ficha'}[value];if(short)line.dataset.mobileShort=short;else delete line.dataset.mobileShort}

 function populate(){
  for(const key of ['mobileHeader','playerHeader'])delete doc.body.dataset[key];
  doc.body.dataset[media.matches?'mobileHeader':'playerHeader']='true';
  const items=[exit,sections[0],'glossaryButton','toggleGuide','campaignRulesButton','importManual',
   sections[1],'consultarFicha','exportFG','abrirCriacao','finalizeSheet','forjaLevelUp','fichasDaMesa','importSheet','export','pdfSheet',
   ...menu.querySelectorAll('#advancedFileActions button'),sections[2],'pirataFullscreen','appUpdateButton',
   'piratePasswordButton','pirateAccessButton','reset','apagarFicha','pirateSignOut'];
  // XML não tem id. Conservar o próprio botão quando já saiu de details.
  const xml=menu.querySelector('button[data-menu-xml]');
  if(xml)items.splice(items.indexOf(sections[2]),0,xml);
  let prev=null;
  for(const item of items){
   const node=typeof item==='string'?get(item):item;
   if(!node)continue;
   if(!node.id&&node.tagName==='BUTTON')node.dataset.menuXml='';
   const next=prev?prev.nextElementSibling:menu.firstElementChild;
   if(node!==next)menu.insertBefore(node,next);
   prev=node;
  }
  compactStatus();
 }
 const observer=new MutationObserver(populate);
 observer.observe(bar,{childList:true,subtree:true});
 const account=get('fichaConta');
 if(account)new MutationObserver(compactStatus).observe(account,{childList:true,subtree:true});
 menu.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(button&&!button.disabled)queueMicrotask(()=>show(false,button===exit||menu.contains(doc.activeElement)));
 });
 doc.addEventListener('click',e=>{
  if(!backdrop.hidden&&!menu.contains(e.target)&&!toggle.contains(e.target))show(false,e.target===backdrop);
 });
 doc.addEventListener('keydown',e=>{
  if(backdrop.hidden||doc.querySelector('dialog[open]'))return;
  if(e.key==='Escape'){e.preventDefault();show(false)}
  if(e.key==='Tab'){
   const last=[...menu.querySelectorAll('button:enabled')].filter(b=>b.getClientRects().length).pop();
   if(e.shiftKey?doc.activeElement===exit:doc.activeElement===last){
    e.preventDefault();(e.shiftKey?last:exit).focus();
   }
  }
 });
 media.addEventListener?.('change',populate);populate();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>queueMicrotask(mount),{once:true});else queueMicrotask(mount);
})(globalThis);
