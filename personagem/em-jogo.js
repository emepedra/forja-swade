// P4: projeção de jogo. O estado pertence à ficha original e aos controles navais.
globalThis.ForjaEmJogo = (function () {
 'use strict';
 const $=id=>document.getElementById(id), node=(tag,txt,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
 let shell,surface,account,frame,observer,consulta=false,identity=null,signature='';
 function button(label,fn,key=label){const b=node('button',label);b.type='button';b.dataset.p4=key;b.onclick=fn;return b}
 const box=(label,cls='')=>{const n=node('section',null,'ej-card '+cls);n.append(node('h3',label));return n};
 function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;render()})}
 function mount(){
  const main=$('personagemWorkspace'),d=$('derived');if(!main||!d)return false;
  if(shell)return true;shell=node('section');shell.id='emJogo';shell.hidden=true;shell.setAttribute('aria-label','Ficha em jogo');surface=node('div');account=node('div',null,'ej-account');shell.append(surface,account);main.prepend(shell);
  observer=new MutationObserver(schedule);observer.observe(d,{childList:true,subtree:true,characterData:true,attributes:true});
  observer.observe(document.body,{attributes:true,attributeFilter:['class']});return true
 }
 function catalog(ids,map){return [...new Set(ids)].map(id=>map[id]?.name||id)}
 function resourceNodes(){return Array.from(document.querySelectorAll('#derived .naval-personal-wounds, #derived .naval-condicoes'))}
 function projection(){
  const nav=window.ForjaNaval,uid=nav?.getStore()?.uid,ph=uid&&nav.read()?.players?.[uid]?.portrait;
  const res=resourceNodes(),rr=raceRules(S);
  return {name:S.name||'Personagem sem nome',concept:S.concept||'',photo:/^(https:\/\/|data:image\/jpeg;base64,)/i.test(ph||'')?ph:'',
   metrics:Array.from(document.querySelectorAll('#derived .metric'),m=>[m.querySelector('small')?.textContent,m.querySelector('strong')?.textContent]).filter(v=>v.every(Boolean)),
   resources:res.map(group=>({name:group.querySelector('span')?.textContent||'Condições',buttons:[...group.querySelectorAll('button')].map(b=>({a:b.getAttribute('aria-label'),t:b.textContent,p:b.getAttribute('aria-pressed'),off:b.disabled}))})),
   attributes:D.attrs.map(a=>a+' '+die(S.attrs[a])),
   skills:D.skills.filter(sk=>S.skills[sk.name]).map(sk=>sk.name+' '+die(S.skills[sk.name])),
   edges:catalog([...(rr.edges||[]),...Object.keys(S.edges||{}).filter(k=>S.edges[k])],edgeMap),
   gear:[...Object.entries(S.inventory||{}).filter(([,q])=>q>0).map(([id,q])=>(gearMap[id]?.name||id)+' × '+q),...(S.gear?[S.gear]:[])],
   powers:catalog(S.selectedPowers||[],powerMap),hasLevel:!!window.ForjaLevelUpHost?.open,canRoll:typeof ForjaModoAcao!=='undefined'&&ForjaModoAcao.canRoll?.()};
 }
 function applyNative(data){
  const src=resourceNodes().flatMap(n=>[...n.querySelectorAll('button')]).find(b=>data.a?b.getAttribute('aria-label')===data.a:b.textContent===data.t);
  if(src&&!src.disabled)src.click()
 }
 function draw(s){
  const previous=document.activeElement,focused=shell.contains(previous)?previous.dataset.p4:null;
  const opened=new Set([...shell.querySelectorAll('details[open]')].map(d=>d.dataset.group));
  const hero=node('div',null,'ej-hero'),avatar=node('div',null,'ej-avatar'),title=node('div');
  if(s.photo){const im=node('img');im.alt='';im.src=s.photo;avatar.append(im)}else{avatar.textContent=s.name.trim().slice(0,1).toUpperCase();avatar.setAttribute('aria-hidden','true')}
  title.append(node('small',consulta?'Ficha de consulta':'Personagem · Em jogo'),node('h2',s.name));if(s.concept)title.append(node('p',s.concept));
  const actions=node('div',null,'ej-actions');actions.append(button(consulta?'Voltar ao resumo':'Consultar ficha',()=>{consulta=!consulta;render()},'consulta'));
  if(s.canRoll)actions.append(button('Rolagens',()=>ForjaModoAcao.open(),'rolagens'));
  if(s.hasLevel){const lvl=button('Level up',()=>window.ForjaLevelUpHost.open(),'level');lvl.setAttribute('aria-haspopup','dialog');actions.append(lvl)}
  const send=button('Exportar para Fantasy Grounds',()=>ForjaFicha.exportFG(),'fg-export');send.classList.add('primary');actions.append(send);hero.append(avatar,title,actions);
  const grid=node('div',null,'ej-grid'),resources=box('Recursos'),conditions=box('Condições'),metrics=box('Estatísticas');
  const dl=node('dl');s.metrics.forEach(([k,v])=>{const pair=node('div');pair.append(node('dt',k),node('dd',v));dl.append(pair)});metrics.append(dl);
  for(const g of s.resources){const isFlag=g.buttons.some(b=>b.p!==null),row=node('div',null,isFlag?'ej-flags':'ej-row');if(!isFlag)row.append(node('span',g.name));
   for(const d of g.buttons){const label=d.a||'Marcar '+d.t,b=button(d.t,()=>applyNative(d),label);b.disabled=d.off;b.setAttribute('aria-label',label);if(d.p!==null)b.setAttribute('aria-pressed',d.p);row.append(b)}
   (isFlag?conditions:resources).append(row)}
  grid.append(resources,conditions,metrics);
  if(consulta){const c=box('Consulta da ficha','ej-consulta'),groups=[['Atributos',s.attributes],['Perícias',s.skills],['Vantagens',s.edges],['Equipamentos',s.gear]];if(s.powers.length)groups.push(['Poderes',s.powers]);for(const [k,items] of groups){const d=node('details'),sum=node('summary',k);sum.dataset.p4='details-'+k;d.dataset.group=k;d.open=opened.has(k);d.append(sum);
   if(items.length){const ul=node('ul');for(const it of items)ul.append(node('li',it));d.append(ul)}else d.append(node('p','Nenhum item registrado.'));c.append(d)}grid.append(c)}
  const advanced=ForjaFicha.advancedFiles();advanced.dataset.group='files';advanced.open=opened.has('files');surface.replaceChildren(hero,grid,advanced);if(focused){const next=[...shell.querySelectorAll('[data-p4]')].find(b=>b.dataset.p4===focused);if(next&&!next.disabled)next.focus({preventScroll:true})}
 }
 function render(){
  if(!mount())return;const on=S.phase==='play'&&!window.ForjaCriacao?.active()&&!ForjaFicha.viewing();
  const b=document.body;if(b.classList.contains('forja-em-jogo')!==on)b.classList.toggle('forja-em-jogo',on);shell.hidden=!on;
  if(!on){consulta=false;signature='';identity=null;if(account.children.length)document.querySelector('#sheetPanel .sheet-heading')?.after(...account.children);return}
  if(identity!==S.characterId){identity=S.characterId;consulta=false;signature='';surface.replaceChildren()}
  for(const part of [document.getElementById('fichaConta'),document.getElementById('fichaExtras')])if(part&&part.parentElement!==account)account.append(part);
  const s=projection(),sig=JSON.stringify([consulta,s]);if(sig!==signature){draw(s);signature=sig}
 }
 render();return {render}
})();
