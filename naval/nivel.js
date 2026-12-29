// A desconexão temporária de uma sala não transforma a ficha em ficha local.
globalThis.ForjaNivel=(function(){
 'use strict';
 let mode='',released=false,partyLevel=null,races=false,offEraEquipment=false;
 const local=()=>mode==='local';
 const currentAdvances=()=>Array.isArray(globalThis.S?.advanceLog)?globalThis.S.advanceLog.length:Math.max(0,Number(globalThis.S?.advances)||0);
 const underPartyCap=()=>partyLevel!==null?currentAdvances()<partyLevel:released;
 const enabled=()=>mode==='firebase'&&underPartyCap()&&ForjaAccess.isAllowed()&&!ForjaFicha.viewing();
 const allowed=()=>local()||enabled();
 function decorate(name){
  if(!name)return;
  globalThis.MovimentoGrid?.decorate(name);
  const on=enabled(),previous=name.querySelector('.ej-level-icon');
  name.classList.toggle('ej-level-ready',on);
  if(!on){previous?.remove();return}
  if(previous){
   previous.title=partyLevel!==null?'Level Up liberado (Party Nv '+partyLevel+', você está em '+currentAdvances()+')':'Level Up liberado pelo Mestre';
   return;
  }
  const b=document.createElement('button');
  b.type='button';b.className='ej-level-icon';b.dataset.p4='level';
  b.title=partyLevel!==null?'Level Up liberado (Party Nv '+partyLevel+', você está em '+currentAdvances()+')':'Level Up liberado pelo Mestre';
  b.setAttribute('aria-label','Abrir Level Up');b.setAttribute('aria-haspopup','dialog');
  b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 12 12 3l9 9h-6v6H9v-6Z M8 21h8"/></svg>';
  b.onclick=()=>{if(enabled())globalThis.ForjaLevelUpHost?.open()};
  name.append(b);
 }
 function update(store,data,online){
  mode=store.mode;
  globalThis.MovimentoGrid?.connect(store,online===true&&data?.unlocks?.movement===true);
  const rawCap=data?.unlocks?.partyLevel;
  partyLevel=mode==='firebase'&&online===true&&Number.isInteger(rawCap)&&rawCap>=0&&rawCap<=20?rawCap:null;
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
 return {local,allowed,decorate,update,partyLevel:()=>partyLevel,currentAdvances,races:()=>races,offEraEquipment:()=>offEraEquipment};
})();
