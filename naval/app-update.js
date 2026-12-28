/* Atualização sob demanda, sem limpar dados ou alterar o escopo de armazenamento. */
(function(root){
'use strict';
const KEY='_mp_update';
function checkReady(state){
 if(state.online===false)return 'Sem internet. Conecte-se antes de atualizar.';
 if(state.dialog||state.busy)return 'Termine a ação aberta antes de atualizar.';
 if(!state.serialized||state.stored!==state.serialized)return 'A ficha ainda não está guardada neste aparelho. Guarde-a antes de atualizar.';
 if(state.syncReady===false||(state.syncReady!==true&&!['Guardada na conta.','Ficha só neste aparelho.'].includes(state.status)))return 'Aguarde a ficha terminar de guardar ou sincronizar antes de atualizar.';
 return '';
}
function extractVersion(html){
 // Só aceita a identidade do aplicativo e versão exibida no HTML, não uma resposta de erro genérica.
 const marker=String(html).match(/<div\b[^>]*\bclass=["'][^"']*\bforja-brand\b[^"']*["'][^>]*>[\s\S]{0,500}?<small\b[^>]*>[\s\S]{0,180}?\bv(\d+\.\d+\.\d+)(?:[\s<]|$)/i);
 return marker?.[1]||null;
}
function createController(deps){
 let running=false;
 async function run(){
  if(running)return false;
  running=true;
  try{
   const first=deps.guard();if(first){deps.announce(first);return false;}
   deps.announce('Buscando a versão publicada…');
   const destination=new URL(deps.href());if(destination.origin!==deps.origin||!/^https?:$/.test(destination.protocol))throw Error('invalid origin');
   // Parametriza tanto o fetch quanto a navegação, para evitar o reaproveitamento do HTML anterior.
   destination.searchParams.set(KEY,String(deps.clock()));
   const request=new URL(destination.href);request.hash='';
   const response=await deps.fetch(request.href,{cache:'no-store',credentials:'same-origin',redirect:'error',signal:AbortSignal.timeout(10000)});
   if(!response.ok||new URL(response.url).origin!==deps.origin||!String(response.headers?.get('content-type')).toLowerCase().includes('text/html'))throw Error('invalid response');
   const published=extractVersion(await response.text());if(!published)throw Error('version missing');
   const later=deps.guard();if(later){deps.announce(later);return false;}
   deps.announce(published===deps.version()?'Você já está na versão '+published+'. Recarregando…':'Versão '+published+' encontrada. Recarregando…');
   deps.navigate(destination.href);return true;
  }catch{deps.announce('Não foi possível conferir a atualização. Sua ficha foi mantida. Tente novamente.');return false;}
  finally{running=false;}
 }
 return {run};
}
function mount(){
 const d=root.document,menu=d.getElementById('fileActions');if(!menu||d.getElementById('appUpdateButton'))return;
 const feedback=d.createElement('p');feedback.id='appUpdateFeedback';feedback.className='app-update-feedback';feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');feedback.hidden=true;d.body.append(feedback);
 const button=d.createElement('button');button.type='button';button.id='appUpdateButton';button.textContent='Atualizar aplicativo';button.setAttribute('aria-describedby',feedback.id);menu.append(button);
 const version=()=>d.querySelector('.forja-brand small')?.textContent.match(/\bv(\d+\.\d+\.\d+)/)?.[1]||'';
 let fade;
 const announce=m=>{clearTimeout(fade);feedback.hidden=false;feedback.textContent=m;fade=setTimeout(()=>{feedback.hidden=true;feedback.textContent=''},8500);};
 const guard=()=>{
  let serialized,stored,status,syncReady;
  try{serialized=JSON.stringify(S);stored=root.localStorage.getItem(sheetKey);status=d.querySelector('#fichaConta [role=status]')?.textContent.trim();syncReady=typeof ForjaFicha!=='undefined'?ForjaFicha.refreshReady?.():undefined;}catch{}
  return checkReady({online:root.navigator.onLine,dialog:!!d.querySelector('dialog[open]'),busy:!!d.querySelector('[aria-busy="true"]:not(#appUpdateButton)')||(typeof ForjaFicha!=='undefined'&&!!ForjaFicha.viewing?.()),serialized,stored,status,syncReady});
 };
 const controller=createController({href:()=>root.location.href,origin:root.location.origin,clock:()=>Date.now(),version,guard,fetch:(...a)=>root.fetch(...a),navigate:url=>root.location.replace(url),announce});
 button.addEventListener('click',async()=>{button.disabled=true;button.setAttribute('aria-busy','true');try{await controller.run()}finally{button.disabled=false;button.removeAttribute('aria-busy')}});
}
if(typeof module==='object'&&module.exports)module.exports={createController,checkReady,extractVersion};
if(root.document){if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',()=>queueMicrotask(mount),{once:true});else queueMicrotask(mount);}
})(typeof globalThis!=='undefined'?globalThis:this);