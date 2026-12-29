// A desconexão temporária de uma sala não transforma a ficha em ficha local.
globalThis.ForjaNivel=(function(){
 'use strict';
 let mode='',released=false,races=false,offEraEquipment=false;
 const local=()=>mode==='local';
 const enabled=()=>released&&ForjaAccess.isAllowed()&&!ForjaFicha.viewing();
 const allowed=()=>local()||enabled();
 function decorate(name){
  if(!name)return;
  globalThis.MovimentoGrid?.decorate(name);
  const on=enabled(),previous=name.querySelector('.ej-level-icon');
  name.classList.toggle('ej-level-ready',on);
  if(!on){previous?.remove();return}
  if(previous)return;
  const b=document.createElement('button');
  b.type='button';b.className='ej-level-icon';b.dataset.p4='level';
  b.title='Level Up liberado pelo Mestre';
  b.setAttribute('aria-label','Abrir Level Up');b.setAttribute('aria-haspopup','dialog');
  b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 12 12 3l9 9h-6v6H9v-6Z M8 21h8"/></svg>';
  b.onclick=()=>{if(enabled())globalThis.ForjaLevelUpHost?.open()};
  name.append(b);
 }
 function update(store,data,online){
  mode=store.mode;
  globalThis.MovimentoGrid?.connect(store,online===true&&data?.unlocks?.movement===true);
  released=mode==='firebase'&&online===true&&data?.unlocks?.levelUp===true;
  const connected=mode==='firebase'&&online===true&&ForjaAccess.isAllowed();
  const nextRaces=connected&&data?.unlocks?.races===true;
  const nextEquipment=connected&&data?.unlocks?.offEraEquipment===true;
  const changed=races!==nextRaces||offEraEquipment!==nextEquipment;
  races=nextRaces;
  offEraEquipment=nextEquipment;
  if(changed)globalThis.ForjaCriacao?.refreshUnlocks?.();
  decorate(document.querySelector('#emJogo .ej-title h2'));
  for(const b of document.querySelectorAll('[data-level-local]'))b.hidden=!local()||S.phase!=='play';
 }
 return {local,allowed,decorate,update,races:()=>races,offEraEquipment:()=>offEraEquipment};
})();
