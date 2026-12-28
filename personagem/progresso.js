/* P2: uma decisão por avanço. Mantém as escolhas de criação e o histórico separados. */
(function(root,factory){const m=factory();if(typeof module==='object'&&module.exports)module.exports=m;else root.ForjaProgress=m;})(globalThis,function(){
'use strict';
const RANKS=['Novato','Experiente','Veterano','Heroico','Lendário'];
const rankOf=n=>Math.min(4,Math.floor(Math.max(0,n)/4));
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
const bad=message=>({ok:false,message}),die=v=>v===0?'sem dado':v<=12?'d'+v:'d12+'+((v-12)/2);
const label=v=>v===null?'ausente':String(v),equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function createProgress({catalog,rules,boundaryRank='before'}){
 if(!['before','after'].includes(boundaryRank)||!rules?.newErrors)throw new Error('Configuração de progresso inválida.');
 const attrs=new Set(catalog.attrs),skills=new Map(catalog.skills.map(x=>[x.name,x])),edges=new Map(catalog.edges.map(x=>[x.id,x])),hinds=new Map(catalog.hinds.map(x=>[x.id,x]));
 const allowed={attrs,skills,edges,hinds};
 function safePatch(p){return !!(p&&own(allowed,p.field)&&allowed[p.field].has(p.key)&&own(p,'before')&&own(p,'after')&&[p.before,p.after].every(x=>x===null||typeof x==='string'||Number.isFinite(x)));}
 function history(s){
  if(s.phase!=='play')throw Error('Finalize a criação antes de ganhar um progresso.');
  if(Object.keys(s.advanceLogForeign||{}).length)throw Error('Existe um histórico de outro formato. Confira a ficha antes de ganhar progresso.');
  const n=s.advances??0, log=s.advanceLog??[];
  if(!Number.isSafeInteger(n)||n<0||!Array.isArray(log)||log.length>n||log.some((e,i)=>!e||e.version!==1||e.number!==n-log.length+i+1||!Array.isArray(e.changes)||e.changes.some(p=>!safePatch(p))))throw Error('O histórico importado precisa ser conferido antes de alterar a ficha.');
  return {n,log};
 }
 function set(s,p,v){const m={...s[p.field]};if(v===null)delete m[p.key];else m[p.key]=v;return {...s,[p.field]:m};}
 function propose(s,d){
  const {n,log}=history(s),rank=rankOf(n+(boundaryRank==='after'?1:0)),changes=[];
  if(!d||n>=Number.MAX_SAFE_INTEGER)throw Error('Escolha uma melhoria válida.');
  const add=(field,key,after,display)=>{const before=own(s[field],key)?s[field][key]:null;changes.push({field,key,before,after,display});};
  const step=v=>{if(!Number.isInteger(v)||v<0||v===2||v%2)throw Error('Dado atual inválido.');return v===0?4:v+2;};
  let title,usedReserve=null;
  switch(d.kind){
   case 'attribute':{
    if(!attrs.has(d.id))throw Error('Escolha um atributo do catálogo.');
    if(log.some(e=>e.kind==='attribute'&&(rank===4?e.number>=n:e.rank===rank)))throw Error(rank===4?'Só cabe outro aumento de atributo após um progresso intermediário.':'Você já aumentou um atributo neste estágio.');
    const before=s.attrs?.[d.id]??4,after=step(before);title='Aumentar '+d.id;add('attrs',d.id,after,d.id+': '+die(before)+' → '+die(after));break;
   }
   case 'skills':{
    if(!Array.isArray(d.ids)||![1,2].includes(d.ids.length)||new Set(d.ids).size!==d.ids.length)throw Error('Escolha uma perícia, ou duas diferentes.');
    for(const id of d.ids){const skill=skills.get(id);if(!skill)throw Error('Perícia não reconhecida.');
     const attr=id==='Atletismo'&&s.edges?.brutamontes?'Força':skill.attr, v=s.skills?.[id]??skill.base??0,link=s.attrs?.[attr]??4;
     if((d.ids.length===2)!==(v<link))throw Error(id+': '+(v<link?'combine com outra perícia abaixo do atributo.':'aumente sozinha, pois já alcançou o atributo.'));
     const after=step(v);add('skills',id,after,id+': '+die(v)+' → '+die(after));
    }title='Treinar '+d.ids.join(' e ');break;
   }
   case 'edge':{
    const e=edges.get(d.id);if(!e||own(s.edges,d.id))throw Error('Esta vantagem não está disponível.');
    add('edges',d.id,'advance',e.name+' · nova vantagem');title='Aprender '+e.name;break;
   }
   case 'reserve': title='Guardar um progresso';break;
   case 'hindrance':{
    const h=hinds.get(d.id),v=s.hinds?.[d.id];if(!h||![1,2].includes(v))throw Error('Escolha uma complicação pessoal da ficha.');
    if(d.removeMajor){if(v!==2||d.gmApproved!==true)throw Error('A remoção de uma Maior exige autorização do mestre.');
     const spent=new Set(log.map(e=>e.usedReserve));const saved=log.find(e=>e.kind==='reserve'&&!spent.has(e.number));if(!saved)throw Error('É preciso um progresso guardado além do atual.');usedReserve=saved.number;
    }else if(v===2&&!h.levels.includes(1))throw Error('Esta complicação não possui forma Menor. Guarde um progresso para removê-la com o mestre.');
    const after=v===2&&!d.removeMajor?1:null;title=(after?'Reduzir ':'Remover ')+h.name;add('hinds',d.id,after,h.name+': '+(v===2?'Maior':'Menor')+' → '+(after?'Menor':'removida'));break;
   }
   default: throw Error('Escolha um tipo de progresso.');
  }
  let next=s;for(const p of changes)next=set(next,p,p.after);
  const errs=rules.newErrors(s,next,{rank});if(errs.length)throw Error(errs.map(e=>e.message).join(' '));
  if(d.kind==='edge'){
   const pending=state=>rules.check(state,{rank}).issues.filter(i=>i.severity==='pending');
   const prior=new Set(pending(s).map(i=>i.code+'|'+i.target));const extra=pending(next).filter(i=>!prior.has(i.code+'|'+i.target));
   if(extra.length)throw Error('Esta vantagem precisa de escolhas complementares: '+extra.map(i=>i.message).join(' '));
  }
  const entry={version:1,number:n+1,rank,kind:d.kind,title,changes,usedReserve};
  const notes=[];if(n>log.length&&d.kind==='attribute')notes.push('O histórico anterior à importação não registra aumentos: confira o limite com o mestre.');
  return {ok:true,entry,notes,from:n,to:n+1,beforeRank:RANKS[rankOf(n)],afterRank:RANKS[rankOf(n+1)],next};
 }
 function preview(s,d){try{const {next,...p}=propose(s,d);return p;}catch(e){return bad(e.message);}}
 function confirm(s,d){try{const {next,entry,...p}=propose(s,d);return {...p,entry,sheet:{...next,advances:entry.number,advanceLog:[...(s.advanceLog||[]),entry]}};}catch(e){return bad(e.message);}}
 function undo(s){try{const {n,log}=history(s),e=log.at(-1);if(!e)throw Error('Nenhum progresso registrado aqui para desfazer.');let next={...s};
  for(const p of e.changes){const cur=own(next[p.field],p.key)?next[p.field][p.key]:null;if(!equal(cur,p.after))throw Error('O valor de '+p.key+' mudou depois da confirmação. Nenhuma alteração desfeita.');next=set(next,p,p.before);}
  return {ok:true,sheet:{...next,advances:n-1,advanceLog:log.slice(0,-1)}};
 }catch(e){return bad(e.message);}}
 function creationBasis(s){let next=s;for(const e of [...history(s).log].reverse())for(const p of e.changes)next=set(next,p,p.before);return next;}
 return {preview,confirm,undo,creationBasis,rankOf,boundaryRank};
}
return {createProgress,rankOf,RANKS,die};
});