(function(root,factory){const m=factory();if(typeof module==='object'&&module.exports)module.exports=m;else root.ForjaIniciativa=m})(globalThis,function(){
'use strict';
// Ordem e visibilidade pertencem exclusivamente ao Fantasy Grounds.
// Sem sort, sem previsão de carta/grupo e sem pedidos para a ponte.
const SIDES={aliado:'Aliado',inimigo:'Inimigo',neutro:'Neutro'};
const visible=c=>!!c&&typeof c.id==='string'&&!!c.id&&c.hidden!==true&&c.visible!==false;
function model(scene,{uid='',ownStatus=null,players={}}={}){
 const items=Object.values(scene?.list||{}).filter(visible).map((c,i)=>({
  id:c.id,name:String(c.name||'Desconhecido'),uid:typeof c.uid==='string'?c.uid:'',side:Object.hasOwn(SIDES,c.side)?c.side:'neutro',
  position:i+1,turn:c.turn===true,own:!!uid&&c.uid===uid,pc:c.pc===true,record:c.uid&&Object.hasOwn(players,c.uid)?players[c.uid]:null,
  card:uid&&c.uid===uid&&typeof ownStatus?.note==='string'?ownStatus.note.trim():''
 }));
 const active=items.filter(c=>c.turn),last=active.length?items.lastIndexOf(active.at(-1)):-1;
 // Não voltar ao primeiro: SWADE pode distribuir cartas novas no próximo round.
 const next=last<0?null:items[last+1]||null;
 return {round:Number.isInteger(scene?.round)&&scene.round>0?scene.round:null,items,active,next,awaitRound:active.length>0&&!next};
}
function cardParts(text){
 const s=String(text||'').trim(),m=s.match(/^([2-9]|10|Valete|Dama|Rei|Ás|As|Coringa)(?: de (Paus|Ouros|Copas|Espadas))?$/i);
 if(!m)return null;
 const rank={valete:'V',dama:'D',rei:'R','ás':'A',as:'A',coringa:'C'}[m[1].toLowerCase()]||m[1];
 return {rank,suit:m[2]?.toLowerCase()||'',label:s};
}
function resourceLabels(card,R){
 if(!card||!R?.read)return [];const out=[],w=R.read(card,'wounds'),f=R.read(card,'fatigue');
 if(w>0)out.push('Ferimentos '+w+(Number.isInteger(card.maxWounds)?'/'+card.maxWounds:''));
 if(f>0)out.push('Fadiga '+f);for(const r of R.LIST||[])if(r.flag&&R.read(card,r.id))out.push(r.name);return out;
}
function snapshot(bar){const strip=bar?.querySelector('.mp-initiative-strip');return {x:strip?.scrollLeft||0,current:bar?.dataset.current||'',focused:!!strip&&strip===bar.ownerDocument.activeElement}}
const initials=name=>String(name||'?').trim().split(/\s+/).slice(0,2).map(s=>s[0]||'').join('').toUpperCase().slice(0,2)||'?';
function render(doc,scene,opts={}){
 const M=model(scene,opts);if(!M.items.length)return null;
 const el=(tag,cls,txt)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
 const section=el('section','mp-initiative'),head=el('header','mp-initiative-header'),headline=el('h3','','Iniciativa'),summary=el('div','mp-init-summary'),strip=el('ol','mp-initiative-strip');
 section.setAttribute('aria-label','Iniciativa: ordem visível no Fantasy Grounds');section.dataset.current=M.active.map(x=>x.id).join('|');
 head.append(headline);if(M.round&&opts.showRound!==false)head.append(el('span','mp-init-round','Rodada '+M.round));
 const now=el('div','mp-now'),next=el('div','mp-next');now.append(el('small','','Agora'),el('strong','',M.active.length?M.active.map(c=>c.name).join(', '):'Turno não visível'));
 next.append(el('small','','Próximo visível'),el('strong','',M.next?.name||(M.awaitRound?'Fim da ordem; aguarde nova rodada':'Não informado')));
 summary.append(now,next);summary.setAttribute('aria-live','polite');strip.setAttribute('aria-label','Combatentes na ordem informada pelo Fantasy Grounds');strip.tabIndex=0;
 const suitPath={paus:'M12 3a4 4 0 0 0-3 6 4 4 0 1 0 2 7l-1 5h4l-1-5a4 4 0 1 0 2-7 4 4 0 0 0-3-6z',ouros:'M12 2 21 12 12 22 3 12z',copas:'M12 21C2 14 1 8 5 5c3-3 6-1 7 1 1-2 4-4 7-1 4 3 3 9-7 16z',espadas:'M12 2C5 9 2 12 4 16c2 3 5 3 7 0l-1 5h4l-1-5c2 3 5 3 7 0 2-4-1-7-8-14z'};
 for(const c of M.items){
  const li=el('li','mp-init-card mp-side-'+c.side);li.dataset.actor=c.id;li.dataset.turn=String(c.turn);if(c.turn)li.setAttribute('aria-current','step');
  if(M.next?.id===c.id)li.dataset.next='true';
  const index=el('div','mp-init-position',String(c.position));index.setAttribute('aria-label','Posição '+c.position+' na ordem visível');
  const token=el('span','mp-init-token',initials(c.name));token.setAttribute('aria-hidden','true');
  const ref=c.record?.portrait;const portrait=(retry=0)=>{if(!ref||typeof opts.portrait!=='function')return;const url=opts.portrait(ref);
   if(url){const img=el('img');img.alt='';img.src=url;img.decoding='async';img.addEventListener('error',()=>token.replaceChildren(doc.createTextNode(initials(c.name))),{once:true});token.replaceChildren(img)}
   else if(retry<3)setTimeout(()=>{if(token.isConnected)portrait(retry+1)},[180,450,900][retry]); // consulta só o cache de retratos existente; sem novo polling FG
  };portrait();
  const name=el('strong','mp-init-name',c.name),relation=el('span','mp-init-relation',c.own?(opts.selfViewer===false?'Ficha aberta':'Você')+' · '+SIDES[c.side]:SIDES[c.side]);
  const state=el('span','mp-init-state',c.turn?'Agora':M.next?.id===c.id?'Próximo':'');if(M.next?.id===c.id)state.setAttribute('aria-label','Próximo visível');if(!state.textContent)state.setAttribute('aria-hidden','true');
  const labels=resourceLabels(c.record,opts.resources);const note=c.own&&opts.ownStatus?.name==='Aguardando'?'Em espera':'';
  if(note)labels.unshift(note);
  const cond=el('small','mp-init-conditions',labels.length?labels.slice(0,2).join(' · ')+(labels.length>2?' · +'+(labels.length-2):''):'');
  if(labels.length)cond.setAttribute('aria-label',labels.join(', '));else cond.setAttribute('aria-hidden','true');
  const playing=c.card?el('span','mp-playing-card'):null;
  if(playing){const cp=cardParts(c.card);if(cp){const face=el('span','mp-card-face',cp.rank),suit=suitPath[cp.suit];if(suit){const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg'),p=doc.createElementNS(svg.namespaceURI,'path');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');p.setAttribute('d',suit);svg.append(p);face.append(svg);face.dataset.suit=cp.suit}playing.append(face,el('span','mp-card-label',cp.label))}else playing.append(el('span','mp-card-label',c.card))}
  li.append(index,state,token,name,relation,cond);if(playing)li.append(playing);strip.append(li);
 }
 section.append(head,summary,strip);
 // Mantém o scroll manual quando a cena só atualiza estados. Quando muda a vez,
 // enquadra o token ativo dentro da barra sem reposicionar o corpo da página.
 const prev=opts.previous||{x:0,current:''};requestAnimationFrame(()=>{if(!section.isConnected)return;const active=strip.querySelector('[aria-current="step"]');
  if(active&&prev.current!==section.dataset.current){const r=active.getBoundingClientRect(),box=strip.getBoundingClientRect();strip.scrollLeft+=r.left-box.left-(box.width-r.width)/2}else strip.scrollLeft=prev.x;
  if(prev.focused)strip.focus({preventScroll:true})
 });
 return section;
}
return {visible,model,cardParts,resourceLabels,snapshot,render};
});
