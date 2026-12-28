/* Fluxo P4: o hospedeiro fornece a ficha atual, a persistência e os catálogos. */
globalThis.ForjaLevelUp=(function(){
'use strict';
const make=(tag,text)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
const CT={attribute:'Atributo',skills:'Perícias',edge:'Vantagem',hindrance:'Complicação',reserve:'Guardar progresso'};
const HELP={attribute:'Suba um atributo em um dado. Há um limite por estágio.',skills:'Suba uma perícia que já alcançou seu atributo, ou duas diferentes abaixo dele.',edge:'Escolha uma vantagem. O verificador confere os requisitos da ficha.',hindrance:'Remova uma Menor ou reduza uma Maior. Remover uma Maior de uma vez exige um progresso guardado e o aval do mestre.',reserve:'Guarde este progresso para, com o próximo, remover uma complicação Maior.'};
let opened=null;
function open({sheet,save,catalog,rules,boundaryRank='before',engine=ForjaProgress.createProgress({catalog,rules,boundaryRank})}){
 if(opened){opened.focus();return opened;}
 const start=sheet();if(start.phase!=='play')return null;
 const dlg=make('dialog');dlg.className='forja-level-up';dlg.setAttribute('aria-label','Evolução do personagem');document.body.append(dlg);opened=dlg;
 let stage=0,choice=null,seen=null,lastMessage='',busy=false;
 const anchor=document.activeElement;
 dlg.addEventListener('close',()=>{dlg.remove();opened=null;anchor?.focus?.()},{once:true});
 const btn=(t,fn,primary=false)=>{const b=make('button',t);b.type='button';b.onclick=fn;if(primary)b.className='primary';return b;};
 const changeStage=(n)=>{stage=n;render();};
 function render(){
  const s=sheet(),n=s.advances??0;dlg.replaceChildren();
  const head=make('div');head.className='lu-head';const tag=make('small','PERSONAGEM · LEVEL UP');const close=btn('Fechar',()=>dlg.close());head.append(tag,close);
  const title=make('h2',s.name||'Evolução do personagem');const sub=make('p',ForjaProgress.RANKS[ForjaProgress.rankOf(n)]+' · '+n+(n===1?' progresso confirmado':' progressos confirmados'));
  const steps=make('ol');steps.setAttribute('aria-label','Etapas');['Melhoria','Escolha','Revisão'].forEach((t,i)=>{const li=make('li',(i+1)+'. '+t);if(i===stage)li.setAttribute('aria-current','step');steps.append(li)});
  const body=make('section'),h=make('h3',['O que vai evoluir?','Faça sua escolha','Revise antes de confirmar'][stage]);h.tabIndex=-1;body.append(h);
  const notice=make('p',lastMessage);notice.setAttribute('role','status');notice.className='lu-status';
  if(stage===0){
   const grid=make('div');grid.className='lu-grid';Object.entries(CT).forEach(([kind,name])=>{const b=btn(name,()=>{choice={kind};lastMessage='';changeStage(1)});b.append(make('small',HELP[kind]));grid.append(b)});body.append(grid);
   const last=s.advanceLog?.at(-1);
   if(last){const undo=btn('Rever último progresso',()=>{choice={kind:'undo'};seen=JSON.stringify([last,s.progressRevision||null]);lastMessage='';changeStage(2)});body.append(undo);}
  }else if(stage===1){
   const kind=choice.kind;body.append(make('p',HELP[kind]));
   const feedback=make('p');feedback.setAttribute('role','status');const next=btn('Revisar progresso',()=>{const r=engine.preview(sheet(),choice);if(!r.ok){feedback.textContent=r.message;return;}seen=JSON.stringify([r.entry,r.notes,sheet().progressRevision||null]);lastMessage='';changeStage(2)},true);
   function refresh(){const r=engine.preview(s,choice);feedback.textContent=r.ok?(r.entry.changes.map(c=>c.display).join(' · ')||r.entry.title):r.message;next.disabled=!r.ok;}
   function select(text,opts,val,fn){const lab=make('label',text);const el=make('select');el.setAttribute('aria-label',text);for(const [id,name] of [['','Selecione…'],...opts]){const opt=make('option',name);opt.value=id;el.append(opt);}el.value=val||'';el.onchange=()=>{fn(el.value);refresh()};lab.append(el);body.append(lab);return el;}
   const traits=items=>items.map(([id,name,value])=>[id,name+' ('+ForjaProgress.die(value)+')']);
   if(kind==='attribute')select('Atributo',traits(catalog.attrs.map(id=>[id,id,s.attrs?.[id]??4])),choice.id,id=>choice.id=id);
   if(kind==='edge')select('Vantagem',catalog.edges.filter(x=>!s.edges?.[x.id]).map(x=>[x.id,x.name+' · '+x.req]),choice.id,id=>choice.id=id);
   if(kind==='hindrance'){
    select('Complicação',catalog.hinds.filter(x=>s.hinds?.[x.id]).map(x=>[x.id,x.name+(s.hinds[x.id]===2?' (Maior)':' (Menor)')]),choice.id,id=>{choice.id=id;choice.removeMajor=false;choice.gmApproved=false;render();});
    if(s.hinds?.[choice.id]===2){const lab=make('label');const c=make('input');c.type='checkbox';c.checked=!!choice.removeMajor;c.onchange=()=>{choice.removeMajor=c.checked;choice.gmApproved=false;render()};lab.append(c,document.createTextNode('Usar progresso guardado para remover a Maior'));body.append(lab);
     if(c.checked){const ack=make('label'),v=make('input');v.type='checkbox';v.checked=!!choice.gmApproved;v.onchange=()=>{choice.gmApproved=v.checked;refresh();};ack.append(v,document.createTextNode('O mestre autorizou essa remoção'));body.append(ack);}
    }
   }
   if(kind==='skills'){const opts=traits(catalog.skills.map(x=>[x.name,x.name,s.skills?.[x.name]??x.base??0]));choice.ids||=[];select('Primeira perícia',opts,choice.ids[0],id=>{choice.ids=id?[id]:[];render();});
    const k=catalog.skills.find(k=>k.name===choice.ids[0]);if(k){const linked=k.name==='Atletismo'&&s.edges?.brutamontes?'Força':k.attr;if((s.skills?.[k.name]??k.base??0)<(s.attrs?.[linked]??4))select('Segunda perícia',opts.filter(([id])=>id!==k.name),choice.ids[1],id=>{choice.ids=id?[k.name,id]:[k.name]})}
   }
   body.append(feedback,btn('Voltar',()=>changeStage(0)),next);refresh();
  }else{
   const undo=choice.kind==='undo',r=undo?engine.undo(s):engine.preview(s,choice),entry=undo?s.advanceLog?.at(-1):r.entry;
   if(entry){body.append(make('p',undo?'Desfazer: '+entry.title:entry.title));
    for(const c of entry.changes){body.append(make('p',c.display));}if(undo)body.append(make('p','A ficha voltará aos valores anteriores desta escolha. Recursos de jogo não são revertidos.'));else{body.append(make('p','Progresso '+r.from+' → '+r.to+' · '+r.beforeRank+' → '+r.afterRank));for(const t of r.notes)body.append(make('p',t));}
   }
   if(!r.ok)body.append(make('p',r.message));
   const confirm=btn(undo?'Desfazer último progresso':'Confirmar progresso',async()=>{
    if(busy)return;const live=sheet(),fresh=undo?engine.undo(live):engine.preview(live,choice);
    if(!fresh.ok){lastMessage=fresh.message;render();return;}
    const actual=undo?JSON.stringify([live.advanceLog.at(-1),live.progressRevision||null]):JSON.stringify([fresh.entry,fresh.notes,live.progressRevision||null]);if(actual!==seen){seen=actual;lastMessage='A ficha mudou. Confira a nova prévia antes de confirmar.';render();return;}
    busy=true;confirm.disabled=true;
    try{const applied=undo?fresh:engine.confirm(live,choice);if(!applied.ok)throw Error(applied.message);await save(applied.sheet,live);lastMessage=undo?'Último progresso desfeito.':'Progresso confirmado na ficha.';choice=null;changeStage(0);}
    catch(e){busy=false;lastMessage='Não foi possível salvar: '+e.message;render();}finally{busy=false;}
   },true);confirm.disabled=!r.ok||busy;body.append(btn('Voltar',()=>changeStage(undo?0:1)),confirm);
  }
  dlg.append(head,title,sub,steps,body,notice);if(dlg.open)h.focus();
 }
 render();dlg.showModal();return dlg;
}
return {open};
})();