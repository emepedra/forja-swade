/* Peças separadas do acervo Gemini; imagem decorativa, texto do dado continua acessível. */
(function(root){
'use strict';
function decorate(node,value){const match=String(value??'').match(/^d(4|6|8|10|12)(?:\+\d+)?$/i);if(!node||!match)return node;
 const im=document.createElement('img');im.src='assets-gemini/C06-peca-dado-d'+match[1]+'.png';im.alt='';im.setAttribute('aria-hidden','true');im.width=20;im.height=20;im.decoding='async';im.className='forja-dice-icon';node.classList.add('forja-dice-value');node.prepend(im);return node}
root.ForjaDadosVisual={decorate};
})(globalThis);
