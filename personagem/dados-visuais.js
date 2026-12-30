/* Peças separadas do acervo Gemini; pré-carregadas no boot para zero delay ao trocar dados. */
(function(root){
'use strict';
const DICE=['4','6','8','10','12'];
if(typeof Image==='function')for(const d of DICE){const pre=new Image();pre.src='assets-gemini/C06-peca-dado-d'+d+'.png';}
function decorate(node,value){const match=String(value??'').match(/^d(4|6|8|10|12)(?:\+\d+)?$/i);if(!node||!match)return node;
 const im=document.createElement('img');im.src='assets-gemini/C06-peca-dado-d'+match[1]+'.png';im.alt='';im.setAttribute('aria-hidden','true');im.width=20;im.height=20;im.decoding='sync';im.className='forja-dice-icon';node.classList.add('forja-dice-value');node.prepend(im);return node}
root.ForjaDadosVisual={decorate};
})(globalThis);
