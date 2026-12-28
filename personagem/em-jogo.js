// P4: projeção de jogo. Estado e mutações continuam na ficha original e controles navais.
globalThis.ForjaEmJogo = (function(){
'use strict';
const $=id=>document.getElementById(id),node=(tag,txt,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
let shell,surface,account,extras,frame,observer,consulta=false,identity=null,signature='',tab='ataques',mobile=matchMedia('(max-width:790px)').matches;
const chooseDefault=()=>mobile?'resumo':'ataques';
tab=chooseDefault();
function button(label,fn,key=label){const b=node('button',label);b.type='button';b.dataset.p4=key;b.onclick=fn;return b}
const card=(title,cls='')=>{const n=node('section',null,'ej-card '+cls);if(title)n.append(node('h3',title));return n};
function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;render()})}
function mount(){
 const main=$('personagemWorkspace'),d=$('derived');if(!main||!d)return false;
 if(shell)return true;shell=node('section');shell.id='emJogo';shell.className='ej-fiel';shell.hidden=true;shell.setAttribute('aria-label','Ficha em jogo');
 surface=node('div');account=node('div',null,'ej-account ej-account-inline');extras=node('div',null,'ej-account ej-account-extras');shell.append(surface,account,extras);main.prepend(shell);
 observer=new MutationObserver(schedule);observer.observe(d,{childList:true,subtree:true,characterData:true,attributes:true});
 observer.observe(document.body,{attributes:true,attributeFilter:['class','data-tema']});
 const media=matchMedia('(max-width:790px)');media.addEventListener?.('change',ev=>{mobile=ev.matches;tab=chooseDefault();signature='';schedule()});return true;
}
function catalog(ids,map){return [...new Set(ids)].map(id=>map[id]?.name||id)}
function resourceNodes(){return Array.from(document.querySelectorAll('#derived .naval-personal-wounds,#derived .naval-condicoes'))}
function projection(){
 const nav=window.ForjaNaval,ph=nav?.portrait?.()||'',res=resourceNodes(),rr=raceRules(S);
 const gear=Object.entries(S.inventory||{}).filter(([,q])=>q>0).map(([id,q])=>{const item=gearMap[id];return {name:item?.name||id,qty:q,weight:item?.stats?.PESO||'—',damage:item?.stats?.DANO||'',range:item?.stats?.['DIST.']||'',group:item?.group||'',note:item?.stats?.NOTAS||item?.stats?.['OBSERVAÇÕES']||''}});
 const metrics=Array.from(document.querySelectorAll('#derived .metric'),m=>[m.querySelector('small')?.textContent,m.querySelector('strong')?.textContent]).filter(v=>v.every(Boolean));
 return {name:S.name||'Personagem sem nome',concept:S.concept||'',race:rr.name||'',rank:window.ForjaProgress?.RANKS[window.ForjaProgress.rankOf(Number(S.advances)||0)]||ranks[0],photo:ph,photoRef:nav?.portraitRef?.()||'',photoStatus:nav?.portraitStatus?.()||'',
  metrics,resources:res.map(g=>({name:g.querySelector('span')?.textContent||'Condições',buttons:[...g.querySelectorAll('button')].map(b=>({a:b.getAttribute('aria-label'),t:b.textContent,p:b.getAttribute('aria-pressed'),off:b.disabled}))})),
  attributes:D.attrs.map(a=>[a,die(S.attrs[a])]),skills:D.skills.filter(sk=>S.skills[sk.name]).map(sk=>[sk.name,die(S.skills[sk.name])]),
  edges:catalog([...(rr.edges||[]),...Object.keys(S.edges||{}).filter(k=>S.edges[k])],edgeMap),hinds:catalog([...Object.keys(rr.hinds||{}),...Object.keys(S.hinds||{}).filter(k=>S.hinds[k])],hindMap),
  gear,gearNote:S.gear||'',notes:S.background||'',powers:(S.selectedPowers||[]).map(id=>{const p=powerMap[id]||{};return {name:p.name||id,pp:p.pp??'—',range:p.range||'—',duration:p.duration||'—'}}),
  canRoll:typeof ForjaModoAcao!=='undefined'&&ForjaModoAcao.canRoll?.(),hasLevel:!!window.ForjaLevelUpHost?.open};
}
function applyNative(data){
 const src=resourceNodes().flatMap(n=>[...n.querySelectorAll('button')]).find(b=>data.a?b.getAttribute('aria-label')===data.a:b.textContent===data.t);
 if(src&&!src.disabled)src.click();
}
function nativeButton(d,label=d.t){const a=d.a||'Marcar '+d.t,b=button(label,()=>applyNative(d),a);b.disabled=d.off;b.setAttribute('aria-label',a);if(d.p!==null)b.setAttribute('aria-pressed',d.p);return b}
function metric(s,key){return s.metrics.find(([n])=>n===key)?.[1]||'—'}
function headingMetric(s,k,title,icon){const n=node('div',null,'ej-stat'),head=node('span',null,'ej-stat-title');head.append(node('span',icon,'ej-mark'),document.createTextNode(title));n.append(head,node('strong',metric(s,k)));return n}
const resLabel={'Ferimentos atuais':'Ferimentos','Fadiga':'Fadiga','Benes atuais':'Benes','Pontos de Poder atuais':'Pontos de Poder'};
function resourceCard(g,s){
 const [raw,value='—']=g.name.split(/:\s*/,2),title=resLabel[raw]||raw,power=raw==='Pontos de Poder atuais';
 let [num,max]=value.split(/\s*\/\s*/).map(Number);if(raw==='Benes atuais')max=Number(metric(s,'Benes por sessão'));
 const n=node('section',null,'ej-resource '+(power?'ej-pp':'')+(raw==='Ferimentos atuais'?' ej-wounds':'')),v=node('strong',Number.isFinite(num)?String(num)+(Number.isFinite(max)&&max>0?'/'+max:''):value);
 n.append(node('h3',title),v);
 if(!power&&Number.isInteger(max)&&max>0&&max<=8){const track=node('div',null,'ej-slots');track.setAttribute('aria-hidden','true');for(let i=0;i<max;i++)track.append(node('i',null,i<num?'filled':''));n.append(track)}
 const controls=node('div',null,'ej-resource-controls');for(const d of g.buttons)controls.append(nativeButton(d));n.append(controls);return n;
}
function flagsCard(list){const n=node('section',null,'ej-resource ej-shaken'),d=list.find(f=>f.t==='Abalado');n.append(node('h3','Abalado'));
 if(d){const b=nativeButton(d,d.p==='true'?'✓':'□');b.className='ej-shaken-box';n.append(b)}
 return n;
}
const ICONS={'Agilidade':'↗','Astúcia':'✦','Espírito':'⚓︎','Força':'◆','Vigor':'♥','Lutar':'⚔','Atletismo':'↗','Perceber':'◉','Furtividade':'◇','Persuadir':'◌','Navegar':'✥'};
function traits(title,items,cls){
 const c=card(title,cls),ul=node('ul',null,'ej-mini-list');for(const [name,val] of items){let li=node('li'),label=node('span',null,'ej-trait-label');label.append(node('i',ICONS[name]||'·'),document.createTextNode(name));li.append(label,ForjaDadosVisual.decorate(node('strong',val),val));ul.append(li)}if(items.length)c.append(ul);else c.append(node('p','Nenhum item registrado.'));return c;
}
function listDetails(title,items,opened,key){const d=node('details',null,'ej-card ej-fold');d.dataset.group=key||title;d.open=opened.has(d.dataset.group);const sm=node('summary',title);sm.dataset.p4='details-'+d.dataset.group;d.append(sm);if(items.length){const ul=node('ul',null,'ej-simple-list');for(const i of items)ul.append(node('li',i));d.append(ul)}else d.append(node('p','Nenhum item registrado.'));return d}
function table(title,head,rows){const sec=card(title,'ej-table-card'),t=node('table'),thead=node('thead'),thr=node('tr');for(const h of head)thr.append(node('th',h));thead.append(thr);const body=node('tbody');for(const row of rows){const tr=node('tr');row.forEach((v,i)=>tr.append(node(i===0?'th':'td',v)));body.append(tr)}t.append(thead,body);sec.append(rows.length?t:node('p','Nenhum item registrado.'));return sec}
function attackTable(s){return table('Ataques – Consulta rápida',['Ataque','Dano','Alcance / observações'],s.gear.filter(g=>g.damage).map(g=>[g.name,g.damage,g.range||'Corpo a corpo']))}
function inventoryTable(s){const c=table('Inventário – Consulta rápida',['Item','Qtde.','Peso','Observações'],s.gear.map(g=>[g.name,g.qty,g.weight,g.note||g.group.split(' · ')[0]||'—']));if(s.gearNote)c.append(node('p',s.gearNote));return c}
function powerTable(s){return table('Poderes – Consulta rápida',['Poder','Custo (PP)','Alcance','Duração'],s.powers.map(p=>[p.name,p.pp,p.range,p.duration]))}
function draw(s){
 shell.classList.toggle('ej-fantasia',document.body.dataset.tema==='fantasia');shell.classList.toggle('ej-mobile',mobile);
 const previous=document.activeElement,focused=shell.contains(previous)?previous.dataset.p4:null,opened=new Set([...shell.querySelectorAll('details[open]')].map(d=>d.dataset.group));
 const hero=node('div',null,'ej-hero'),identityBox=node('div',null,'ej-identity'),avatar=node('div',null,'ej-avatar'),title=node('div',null,'ej-title');
 if(s.photo){const im=node('img');im.alt='';im.src=s.photo;avatar.append(im)}else{avatar.textContent=s.name.trim().slice(0,1).toUpperCase();avatar.setAttribute('aria-hidden','true')}
 title.append(node('h2',s.name),node('p',[s.rank,s.race].filter(Boolean).join(' · '),'ej-rank'));
 if(s.concept)title.append(node('small',s.concept,'ej-concept'));
 title.append(account);const picture=button(s.photoRef?'Trocar foto':'Adicionar foto',()=>ForjaNaval.pickPortrait(),'photo');picture.classList.add('forja-portrait-button');title.append(picture);if(s.photoStatus){const status=node('p',s.photoStatus,'forja-portrait-status');status.setAttribute('role','status');title.append(status)}identityBox.append(avatar,title);
 const resources=node('div',null,'ej-resources'),flags=s.resources.find(g=>g.buttons.some(b=>b.p!==null))?.buttons||[],rows=s.resources.filter(g=>!g.buttons.some(b=>b.p!==null)),power=rows.find(g=>g.name.startsWith('Pontos de Poder'));
 for(const row of rows.filter(g=>g!==power))resources.append(resourceCard(row,s));resources.append(flagsCard(flags));
 const metrics=node('div',null,'ej-metrics');metrics.append(headingMetric(s,'Movimentação','Deslocamento','↗'),headingMetric(s,'Aparar','Aparar','⚔'),headingMetric(s,'Resistência','Resistência','◇'));
 hero.append(identityBox,resources,metrics);if(power)hero.classList.add('ej-with-pp'),hero.append(resourceCard(power,s));
 const body=node('div',null,'ej-layout'),left=node('div',null,'ej-left'),middle=node('div',null,'ej-middle'),right=node('div',null,'ej-right');
 const actions=node('div',null,'ej-actions');
 actions.append(button(consulta?'Voltar ao resumo':'Consultar ficha',()=>{consulta=!consulta;render()},'consulta'));
 if(s.canRoll)actions.append(button('Rolagens',()=>ForjaModoAcao.open(),'rolagens'));
 if(s.hasLevel){const lvl=button('Level up',()=>window.ForjaLevelUpHost.open(),'level');lvl.className='ej-level';lvl.setAttribute('aria-haspopup','dialog');actions.append(lvl)}
 const send=button('Exportar para Fantasy Grounds',()=>ForjaFicha.exportFG(),'fg-export');send.classList.add('primary');actions.append(send);
 const extraFlags=node('details',null,'ej-card ej-other-conditions');extraFlags.dataset.group='condicoes';extraFlags.open=opened.has('condicoes');const sum=node('summary','Outras condições');extraFlags.append(sum);const flagRow=node('div',null,'ej-flags');for(const d of flags.filter(f=>f.t!=='Abalado'))flagRow.append(nativeButton(d));extraFlags.append(flagRow);
 const additional=listDetails('Outras estatísticas',s.metrics.filter(([n])=>!['Movimentação','Aparar','Resistência'].includes(n)).map(([k,v])=>k+': '+v),opened,'stats');
 if(consulta){const c=card('Consulta da ficha','ej-consulta'),groups=[['Atributos',s.attributes.map(v=>v.join(' '))],['Perícias',s.skills.map(v=>v.join(' '))],['Vantagens',s.edges],['Complicações',s.hinds],['Equipamentos',s.gear.map(g=>g.name+' × '+g.qty)]];
 if(s.powers.length)groups.push(['Poderes',s.powers.map(p=>p.name)]);for(const [k,items] of groups)c.append(listDetails(k,items,opened,k));body.append(c);
 }else{
 left.append(traits('Atributos',s.attributes,'ej-attributes'));if(!mobile)left.append(listDetails('Vantagens',s.edges,opened,'van'),listDetails('Complicações',s.hinds,opened,'comp'));
 if(mobile){if(s.powers.length)left.append(listDetails('Poderes',s.powers.map(p=>p.name),opened,'power-summary'));left.append(listDetails('Vantagens e complicações',[...s.edges.map(v=>'Vantagem: '+v),...s.hinds.map(v=>'Complicação: '+v)],opened,'vanc'));if(s.notes)left.append(listDetails('Notas',[s.notes],opened,'notes-summary'))}
 middle.append(traits('Perícias',s.skills,'ej-skills'));
 const names=mobile?[['resumo','Resumo'],['pericias','Perícias'],...(s.powers.length?[['poderes','Poderes']]:[]),['inventario','Inventário']]:[['ataques','Ataques'],['inventario','Inventário'],...(s.powers.length?[['poderes','Poderes']]:[]),['vantagens','Vantagens'],['notas','Notas']];
 if(!names.some(([k])=>k===tab))tab=chooseDefault();
 const nav=node('nav',null,'ej-tabs');nav.setAttribute('aria-label','Áreas da ficha');for(const [key,name] of names){if(!mobile&&['resumo','pericias'].includes(key))continue;const b=button(name,()=>{tab=key;render()},'aba-'+key);b.setAttribute('aria-pressed',String(tab===key));nav.append(b)}
 const board=node('div',null,'ej-detail');if(tab==='ataques')board.append(attackTable(s),inventoryTable(s));if(tab==='inventario'){if(mobile)board.append(attackTable(s));board.append(inventoryTable(s))}if(tab==='poderes')board.append(powerTable(s),attackTable(s),inventoryTable(s));if(tab==='vantagens')board.append(listDetails('Vantagens',s.edges,opened,'vantagens-tab'),listDetails('Complicações',s.hinds,opened,'comp-tab'));if(tab==='notas'){const n=card('Notas');n.append(node('p',s.notes||'Nenhuma anotação registrada.'));board.append(n,additional)}
 if(mobile){body.append(nav);if(tab==='resumo')body.append(left);else if(tab==='pericias')body.append(middle);else body.append(board)}
 else{right.append(nav,board);body.append(left,middle,right)}
 }
 const bottom=node('div',null,'ej-bottom');bottom.append(extraFlags);if(tab!=='notas'||consulta)bottom.append(additional);bottom.append(actions);
 const advanced=ForjaFicha.advancedFiles();advanced.dataset.group='files';advanced.open=opened.has('files');surface.replaceChildren(hero,body,bottom,advanced);if(focused){const next=[...shell.querySelectorAll('[data-p4]')].find(b=>b.dataset.p4===focused);if(next&&!next.disabled)next.focus({preventScroll:true})}
}
function render(){
 if(!mount())return;const on=S.phase==='play'&&!window.ForjaCriacao?.active()&&!ForjaFicha.viewing();
 const b=document.body;if(b.classList.contains('forja-em-jogo')!==on)b.classList.toggle('forja-em-jogo',on);shell.hidden=!on;
 if(!on){consulta=false;signature='';identity=null;tab=chooseDefault();if(account.children.length||extras.children.length)document.querySelector('#sheetPanel .sheet-heading')?.after(...account.children,...extras.children);return}
 if(identity!==S.characterId){identity=S.characterId;consulta=false;signature='';tab=chooseDefault();surface.replaceChildren()}
 const info=$('fichaConta'),extra=$('fichaExtras');if(info&&info.parentElement!==account)account.append(info);if(extra&&extra.parentElement!==extras)extras.append(extra);
 const s=projection(),sig=JSON.stringify([consulta,tab,mobile,document.body.dataset.tema,s]);if(sig!==signature){draw(s);signature=sig}
}
render();return {render};
})();

