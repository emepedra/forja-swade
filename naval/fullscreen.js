/* Tela cheia progressiva; nenhuma alteração em dados ou layout de jogo. */
(function(root,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else{root.ForjaFullscreen=api;const mount=()=>api.mount(root.document,root);if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',mount,{once:true});else mount()}})(globalThis,function(){
'use strict';
function createController({doc,win,onChange=()=>{}}){
 const el=doc.documentElement,media=win.matchMedia?.('(display-mode: standalone)');
 function api(){
  if(doc.fullscreenEnabled===true&&typeof el.requestFullscreen==='function'&&typeof doc.exitFullscreen==='function')return {request:()=>el.requestFullscreen(),exit:()=>doc.exitFullscreen()};
  if(doc.webkitFullscreenEnabled===true&&typeof el.webkitRequestFullscreen==='function'&&typeof doc.webkitExitFullscreen==='function')return {request:()=>el.webkitRequestFullscreen(),exit:()=>doc.webkitExitFullscreen()};
  return null;
 }
 function state(){const current=doc.fullscreenElement||doc.webkitFullscreenElement;return {installed:!!(media?.matches||win.navigator?.standalone===true),supported:!!api(),active:current===el,foreign:!!current&&current!==el}}
 const sync=()=>onChange(state());let busy=false;
 for(const event of ['fullscreenchange','webkitfullscreenchange','fullscreenerror','webkitfullscreenerror'])doc.addEventListener(event,sync);
 media?.addEventListener?.('change',sync);
 async function toggle(){
  const s=state(),a=api();if(s.installed)return {status:'installed'};if(s.foreign)return {status:'foreign'};if(!a)return {status:'help'};if(busy)return {status:'busy'};
  busy=true;try{await (s.active?a.exit():a.request());return {status:state().active?'active':'inactive'}}
  catch(e){return {status:'error'}}finally{busy=false;sync()}
 }
 function dispose(){for(const event of ['fullscreenchange','webkitfullscreenchange','fullscreenerror','webkitfullscreenerror'])doc.removeEventListener(event,sync);media?.removeEventListener?.('change',sync)}
 return {state,toggle,dispose};
}
function mount(doc,win){
 const nav=doc.querySelector('.app-tabs');if(!nav||doc.getElementById('pirataFullscreen'))return null;
 const wrap=doc.createElement('div');wrap.className='pirata-fullscreen-toolbar';
 nav.before(wrap);wrap.append(nav);
 const button=doc.createElement('button');button.type='button';button.id='pirataFullscreen';button.className='pirata-fullscreen-button';button.setAttribute('aria-pressed','false');
 wrap.append(button);
 const dialog=doc.createElement('dialog');dialog.className='pirata-fullscreen-help';dialog.id='pirataFullscreenHelp';dialog.setAttribute('aria-labelledby','pirataFullscreenTitle');
 const title=doc.createElement('h2');title.id='pirataFullscreenTitle';title.textContent='Ampliar a área de jogo';
 const message=doc.createElement('p');message.id='pirataFullscreenMessage';
 const helpLink=doc.createElement('a');helpLink.href='https://support.apple.com/pt-br/guide/iphone/-iphb3100d149/ios';helpLink.target='_blank';helpLink.rel='noopener noreferrer';helpLink.textContent='Veja como na ajuda da Apple';helpLink.hidden=true;
 const close=doc.createElement('button');close.type='button';close.textContent='Voltar ao jogo';close.addEventListener('click',()=>dialog.close());
 dialog.append(title,message,helpLink,close);doc.body.append(dialog);
 const controller=createController({doc,win,onChange:render});
 function render(s){
  button.hidden=s.installed;button.disabled=s.foreign;
  button.textContent=s.active?'Sair da tela cheia':s.supported?'Tela cheia':'Como ampliar';
  button.setAttribute('aria-pressed',String(s.active));button.setAttribute('aria-label',s.active?'Sair da tela cheia':s.supported?'Entrar em tela cheia':'Como ampliar a tela no navegador');
  button.removeAttribute('aria-haspopup');if(!s.supported)button.setAttribute('aria-haspopup','dialog');
 }
 function showHelp(result){
  const iphone=/iPhone|iPod/.test(win.navigator?.userAgent||'');
  if(result.status==='error'){message.textContent='O navegador não autorizou a mudança para tela cheia. Você pode tentar novamente. '; }
  else message.textContent='Este navegador não oferece tela cheia para a página. ';
  if(iphone){message.textContent+='No Safari, abra o menu da página (Mais, se necessário) e escolha Ocultar Barra de Ferramentas. Para voltar, toque na parte de baixo da tela. Isso amplia a página, mas não é tela cheia real.';helpLink.hidden=false}
  else{message.textContent+='Se o seu navegador oferecer uma opção própria de tela cheia ou de ocultar barras, use-a. A Mesa Pirata não remove as barras por conta própria.';helpLink.hidden=true}
  if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');
 }
 button.addEventListener('click',async()=>{const result=await controller.toggle();if(['help','error'].includes(result.status))showHelp(result);});
 render(controller.state());return controller;
}
return {createController,mount};
});
