// Tema autorizado: visibilidade artística depende da fase da sala, não de um botão de teste.
(function(root){
'use strict';
let mounted=false,observer=null;
function release(store,data,connected){return store?.mode==='firebase'&&connected===true&&root.ForjaAccess?.isAllowed?.()===true&&data?.unlocks?.arcane===true}
function update(store,data,connected){const b=document.body;if(!b)return;const phase=release(store,data,connected)?'fantasia':'historico';if(b.dataset.tema!==phase)b.dataset.tema=phase}
function mount(){if(mounted)return;const nav=document.querySelector('.app-tabs'),toolbar=document.querySelector('.pirata-fullscreen-toolbar'),file=document.getElementById('toggleFiles'),full=document.getElementById('pirataFullscreen');if(!(nav&&toolbar&&file&&full))return;
 mounted=true;document.body.dataset.temaMesa='true';const brand=nav.querySelector('.pirate-brand');if(brand)toolbar.prepend(brand);toolbar.append(file,full);file.setAttribute('aria-label','Arquivos e opções');file.title='Arquivos e opções';const apply=()=>document.body.style.setProperty('--mesa-topo-altura',Math.ceil(toolbar.getBoundingClientRect().height)+'px');observer=new ResizeObserver(apply);observer.observe(toolbar);apply();
 if(!document.body.dataset.tema)document.body.dataset.tema='historico';
}
root.ForjaTemaMesa={update,mount};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>queueMicrotask(mount),{once:true});else mount();
})(globalThis);
