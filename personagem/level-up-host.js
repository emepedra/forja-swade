// Adaptador local da ficha: o guia não cria uma segunda ficha nem outro mecanismo de sync.
globalThis.ForjaLevelUpHost=(function(){
 let rules,canon,button;
 function engine(){rules??=ForjaCreationRules.createRules({catalog:D,races:RACAS,powers:POWERS,gear:GEAR});return canon??=ForjaProgress.createProgress({catalog:D,rules});}
 function budgetSheet(s){if(s.phase!=='play'||!s.advanceLog?.length)return s;try{return engine().creationBasis(s)}catch{return s}}
 function open(){const origin=S.characterId,originKey=sheetKey;
  const guard=()=>{if(S.characterId!==origin||sheetKey!==originKey)throw Error('A ficha aberta mudou. Feche e abra a evolução novamente.');return S;};
  return ForjaLevelUp.open({sheet:()=>S,catalog:D,engine:engine(),save:async(next,old)=>{if(guard()!==old)throw Error('A ficha mudou. Revise o progresso.');
   if(await ForjaFicha.commitProgress(next,old))return;
   if(guard()!==old)throw Error('A ficha mudou. Revise o progresso.');
   const updated={...next,progressRevision:ForjaNavalSync.roomId()};localStorage.setItem(sheetKey,JSON.stringify(updated));S=updated;renderContent();ForjaFicha.schedule();
  }});
 }
 function render(){const fin=document.getElementById('finalizeSheet');if(!fin)return;
  if(!button){button=document.createElement('button');button.id='forjaLevelUp';button.type='button';button.textContent='Level up';button.setAttribute('aria-haspopup','dialog');button.onclick=open;(fin.closest('#fileActions')||fin).before(button);}
  button.hidden=S.phase!=='play';
 }
 render();return {render,open,budgetSheet};
})();