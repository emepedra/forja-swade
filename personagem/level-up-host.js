// Adaptador local da ficha: o guia não cria uma segunda ficha nem outro mecanismo de sync.
globalThis.ForjaLevelUpHost=(function(){
 let rules,canon,button,fallbackBtn;
 const BACKUP_PREFIX='forja-levelup-fallback-v1:';
 const keyFor=cid=>BACKUP_PREFIX+(cid||'local');
 function listBackups(cid=globalThis.S?.characterId){
  try{const raw=localStorage.getItem(keyFor(cid));const arr=raw?JSON.parse(raw):[];return Array.isArray(arr)?arr:[]}catch{return []}
 }
 function saveBackup(sheet,reason){
  if(!sheet||!sheet.characterId)return null;
  const lvl=Array.isArray(sheet.advanceLog)?sheet.advanceLog.length:(Number(sheet.advances)||0);
  const entry={id:Date.now()+'-'+Math.random().toString(16).slice(2,8),at:Date.now(),level:lvl,reason:reason||('Antes do avanço '+(lvl+1)),name:sheet.name||'Sem nome',sheet:JSON.parse(JSON.stringify(sheet))};
  const all=[entry,...listBackups(sheet.characterId)].slice(0,12);
  try{localStorage.setItem(keyFor(sheet.characterId),JSON.stringify(all))}catch{}
  return entry;
 }
 function openFallback(){
  const cid=globalThis.S?.characterId;
  let d=document.getElementById('levelUpFallbackDialog');
  if(!d){d=document.createElement('dialog');d.id='levelUpFallbackDialog';document.body.append(d)}
  const draw=()=>{
   const items=listBackups(cid);
   const fmt=t=>{try{return new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}catch{return ''}};
   d.innerHTML='<div class="dialog-top"><h2>Fallback de Level Up</h2><button type="button" data-close aria-label="Fechar">×</button></div>'
    +'<p class="hint">Salva um ponto de restauração antes de cada Level Up (ou manualmente antes de abrir o Fantasy Grounds) para desfazer avanços indevidos.</p>'
    +'<div class="lu-fb-actions"><button type="button" class="primary" data-snap>Salvar backup do nível atual</button></div>'
    +'<div class="lu-fb-list">'+(items.length?items.map(it=>'<div class="ficha-linha"><div><strong>'+String(it.reason||'Backup').replace(/[<>&"]/g,'')+'</strong><small>Nv '+it.level+' · '+fmt(it.at)+'</small></div><button type="button" data-restore="'+it.id+'">Restaurar</button></div>').join(''):'<p class="muted">Nenhum backup de Level Up salvo ainda para este personagem.</p>')+'</div>';
   d.querySelector('[data-close]').onclick=()=>d.close();
   d.querySelector('[data-snap]').onclick=()=>{saveBackup(S,'Ponto manual (Nv '+(Array.isArray(S.advanceLog)?S.advanceLog.length:0)+')');draw()};
   for(const rb of d.querySelectorAll('[data-restore]')){
    rb.onclick=async()=>{
     const item=items.find(x=>x.id===rb.dataset.restore);if(!item?.sheet)return;
     const restored={...JSON.parse(JSON.stringify(item.sheet)),progressRevision:ForjaNavalSync.roomId()};
     saveBackup(S,'Antes de restaurar fallback');
     if(globalThis.ForjaFicha?.commitProgress){
      try{await ForjaFicha.commitProgress(restored,S)}catch{localStorage.setItem(sheetKey,JSON.stringify(restored));S=restored;renderContent();ForjaFicha.schedule()}
     }else{localStorage.setItem(sheetKey,JSON.stringify(restored));S=restored;renderContent()}
     d.close();
    };
   }
  };
  draw();
  if(!d.open)d.showModal();
 }
 function engine(){rules??=ForjaCreationRules.createRules({catalog:D,races:RACAS,powers:POWERS,gear:GEAR});return canon??=ForjaProgress.createProgress({catalog:D,rules});}
 function budgetSheet(s){if(s.phase!=='play'||!s.advanceLog?.length)return s;try{return engine().creationBasis(s)}catch{return s}}
 function open(){if(globalThis.ForjaNivel && !ForjaNivel.allowed())return;const origin=S.characterId,originKey=sheetKey;
  const guard=()=>{if(globalThis.ForjaNivel && !ForjaNivel.allowed())throw Error('Level Up bloqueado.');if(S.characterId!==origin||sheetKey!==originKey)throw Error('A ficha aberta mudou. Feche e abra a evolução novamente.');return S;};
  return ForjaLevelUp.open({sheet:()=>S,catalog:D,engine:engine(),save:async(next,old)=>{if(guard()!==old)throw Error('A ficha mudou. Revise o progresso.');
   saveBackup(old,'Antes do avanço '+((old.advanceLog?.length||0)+1));
   if(await ForjaFicha.commitProgress(next,old))return;
   if(guard()!==old)throw Error('A ficha mudou. Revise o progresso.');
   const updated={...next,progressRevision:ForjaNavalSync.roomId()};localStorage.setItem(sheetKey,JSON.stringify(updated));S=updated;renderContent();ForjaFicha.schedule();
  }});
 }
 function render(){const fin=document.getElementById('finalizeSheet');if(!fin)return;
  if(!button){button=document.createElement('button');button.id='forjaLevelUp';button.type='button';button.textContent='Level up';button.setAttribute('aria-haspopup','dialog');button.onclick=open;button.dataset.levelLocal='';fin.before(button);}
  if(!fallbackBtn){fallbackBtn=document.createElement('button');fallbackBtn.id='forjaLevelUpFallback';fallbackBtn.type='button';fallbackBtn.textContent='Fallback Level Up';fallbackBtn.title='Salvar ou restaurar backup antes de um Level Up';fallbackBtn.setAttribute('aria-haspopup','dialog');fallbackBtn.onclick=openFallback;fin.before(fallbackBtn);}
  button.hidden=S.phase!=='play'||!globalThis.ForjaNivel?.local();
  fallbackBtn.hidden=S.phase!=='play';
 }
 render();return {render,open,openFallback,saveBackup,listBackups,budgetSheet};
})();