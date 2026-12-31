import React,{useEffect,useReducer,useRef,useState} from 'react';
import {list,verdict,navalProjectionChanged} from './domain.mjs';
const EMPTY={state:'loading'};
// O primeiro evento ao vivo prevalece sobre consultas antigas, inclusive quando revoga o acesso.
export function useRecord(api,kind,id=null){
 const [version,refresh]=useReducer(x=>x+1,0),[snapshot,setSnapshot]=useState(null);
 useEffect(()=>{
  let alive=true,live=false,stop;
  const args=id==null?{}:{id};
  const receive=r=>{if(alive)setSnapshot({api,kind,id,version,...(r?.ok && !r.pending ? {state:'ready',data:r.data}:{state:'error',error:r?.error||'Informação indisponível agora.'})});};
  Promise.resolve().then(()=>api.query(kind,args)).then(r=>{if(!live)receive(r);},()=>{if(!live)receive(null);});
  try{stop=api.subscribe?.(kind,args,r=>{live=true;receive(r);});}catch{/* A leitura pontual continua válida, sem anunciar conexão ao vivo. */}
  return ()=>{alive=false;if(typeof stop==='function')stop();};
 },[api,kind,id,version]);
 return [snapshot?.api===api && snapshot.kind===kind && snapshot.id===id && snapshot.version===version?snapshot:EMPTY,refresh];
}
export function useCommand(api,onRead,data){
 const waiting=useRef(null);
 const busy=useRef(false),alive=useRef(true),[state,setState]=useState(null);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 async function send(build){
  if(busy.current || waiting.current)return;
  busy.current=true;setState({state:'busy',text:'Enviando…'});
  try{
   const {kind,payload}=build(),r=await api.command(kind,payload);
   if(!alive.current)return;const result=verdict(r);setState(result);
   // Atualizamos exclusivamente por nova leitura; fila não é confirmação.
   if(result.state==='pending')waiting.current={kind,payload};
   if(result.state==='done')onRead();
   return result;
  }catch(e){if(alive.current)setState({state:'error',text:e?.message||'Não foi possível enviar.'});}
  finally{busy.current=false;}
 }
 useEffect(()=>{
  const op=waiting.current;if(!op || !data)return;
  // O snapshot pode refletir outro pedido (ou outra campanha). Só o recibo correlacionado confirma o nosso.
  if(['requestShip','selectRole','decideShipRequest','navalAction'].includes(op.kind)&&navalProjectionChanged(op.payload,data)){
   waiting.current=null;setState({state:'review',text:'A mesa mudou após o envio. Confira o registro atual: isso não confirma seu pedido.'});
  }
 },[data,state?.state]);
 return {send,notice:state,recheck:onRead,busy:state?.state==='busy'||state?.state==='pending'};
}
export function Notice({notice,recheck}){
 if(!notice)return null;
 return <div className="stack"><p className="status" role={notice.state==='error'?'alert':'status'}>{notice.text}</p>{['pending','error','review'].includes(notice.state)&&recheck&&<button type="button" className="secondary" onClick={recheck}>Atualizar dados da mesa</button>}</div>;
}
export function Loading({record,refresh}){
 return record.state==='error'?<div className="panel"><p role="alert">{record.error}</p><button type="button" onClick={refresh}>Tentar novamente</button></div>:<p role="status">Consultando a mesa…</p>;
}
export function Sections({title,sections}){
 const [selected,setSelected]=useState(sections[0].id);
 const media='(max-width: 700px)',[compact,setCompact]=useState(()=>globalThis.matchMedia?.(media)?.matches ?? false);
 useEffect(()=>{const mq=globalThis.matchMedia?.(media);if(!mq)return;const change=()=>setCompact(mq.matches);change();mq.addEventListener('change',change);return()=>mq.removeEventListener('change',change);},[]);
 if(compact)return <div className="stack">{sections.map(s=><details key={s.id} className="panel" open={selected===s.id} onToggle={e=>{if(e.currentTarget.open)setSelected(s.id);}}><summary><strong>{s.label}</strong></summary>{s.body}</details>)}</div>;
 return <div className="stack"><nav className="tabs" aria-label={title}>{sections.map(s=><button type="button" key={s.id} aria-current={s.id===selected?'page':undefined} className={s.id===selected?'primary':'secondary'} onClick={()=>setSelected(s.id)}>{s.label}</button>)}</nav><section className="panel stack" aria-label={sections.find(s=>s.id===selected)?.label}>{sections.find(s=>s.id===selected)?.body}</section></div>;
}
// Sem endpoint autorizado para a imagem de uma entidade, mostramos apenas a inicial.
export function Portrait({name}){
 return <span aria-hidden="true" className="muted">{String(name||'?').trim().slice(0,1).toLocaleUpperCase('pt-BR')}</span>;
}
function PrivatePortrait({api,profileId,name}){
 const [record]=useRecord(api,'portrait',profileId);
 const blob=record.state==='ready'?record.data?.blob:null;
 const valid=blob instanceof Blob && blob.size>0 && /^image\/(png|jpeg|webp|gif)$/.test(blob.type);
 const [image,setImage]=useState(null),[failed,setFailed]=useState(null);
 useEffect(()=>{
  // O adaptador autoriza e fornece os bytes; nunca usamos o caminho ou URL gravado na ficha.
  if(!valid)return;
  const url=URL.createObjectURL(blob);setImage({blob,url});
  return ()=>URL.revokeObjectURL(url);
 },[blob,valid]);
 const src=valid && image?.blob===blob ? image.url : null;
 return src && failed!==src?<img src={src} alt={'Retrato de '+(name||'personagem')} referrerPolicy="no-referrer" loading="lazy" width="52" height="52" style={{objectFit:'cover',borderRadius:6}} onError={()=>setFailed(src)}/>:<Portrait name={name}/>;
}
export function PlayerPortrait({api,profileId,name}){
 // Sem ID comprovado, não consulta o retrato padrão de quem está conectado.
 if(!api || typeof profileId!=='string'||!profileId.trim())return <Portrait name={name}/>;
 return <PrivatePortrait key={profileId} api={api} profileId={profileId} name={name}/>;
}
export function Health({label,value,max}){
 const n=Number.isFinite(value),m=Number.isFinite(max);
 return <p><strong>{label}:</strong> {n?value:'não informado'}{m?' / '+max:''}</p>;
}
const terms={background:'Histórico',manual:'Ajustes manuais',extras:'Outros registros',advanceLog:'Histórico de progressos',wealthDie:'Dado de riqueza',wealthBaseline:'Riqueza inicial',baseFunds:'Recursos iniciais',spentFunds:'Recursos gastos',creationBalance:'Saldo de criação',enemyRace:'Povo inimigo',arcane:'Origem arcana',campaignRules:'Regras da campanha',powers:'Poderes',crewState:'Condição da tripulação',repairNotes:'Anotações de reparo',repairType:'Reparo',cannon:'Canhões',rate:'Cadência',move:'Deslocamento',cpMax:'Pontos máximos de tripulação',name:'Nome',type:'Tipo',concept:'Conceito',race:'Povo',phase:'Etapa',attrs:'Atributos',skills:'Perícias',edges:'Vantagens',edgeOptions:'Opções de vantagem',hinds:'Complicações',inventory:'Equipamento',selectedPowers:'Poderes',advances:'Progressos',gear:'Equipamento',resources:'Recursos',wounds:'Ferimentos',maxWounds:'Limite de ferimentos',fatigue:'Fadiga',bennies:'Benes',pp:'Pontos de poder',pace:'Movimentação',parry:'Aparar',toughness:'Resistência',hull:'Casco',maxHull:'Casco máximo',currentWounds:'Ferimentos atuais',woundsMax:'Limite de ferimentos',morale:'Moral',cp:'Pontos de tripulação',commonCrew:'Tripulação comum',roles:'Funções',crew:'Tripulantes',upgrades:'Melhorias',cargo:'Carga',agility:'Agilidade',smarts:'Astúcia',spirit:'Espírito',strength:'Força',vigor:'Vigor',status:'Estado',characterName:'Personagem',shipName:'Navio',npcs:'NPCs',specialty:'Especialidade',count:'Quantidade',quantity:'Quantidade',value:'Valor',label:'Nome',die:'Dado',rank:'Patamar',notes:'Anotações',equipped:'Equipado',allowance:'Saldo',max:'Limite',current:'Atual',active:'Ativo',kind:'Tipo',common:'Comum',wild:'Carta selvagem',money:'Dinheiro',emOverride:'Espaço de melhorias',baseValue:'Valor base',description:'Descrição',heritage:'Herança',edgeChoices:'Escolhas de vantagem',xp:'Experiência',actions:'Ações',conditions:'Condições',armor:'Armadura',weapons:'Armas'};
const blocked=/^(id|.*(?:uid|token|pin|password|secret|senha|email|url)|revision|owner|portrait|profileId|shipId|session|auth|capabilities|editableFields|releases|profileOperations)$/i;
export function ReadValue({value,depth=0}){
 if(value==null)return 'Não informado';
 if(typeof value==='boolean')return value?'Sim':'Não';
 if(typeof value!=='object')return String(value);
 if(depth>6)return 'Detalhe aninhado';
 const entries=Object.entries(value).filter(([k])=>!blocked.test(k));
 if(!entries.length)return 'Nenhum registro';
 return <ul>{entries.map(([k,v])=><li key={k}>{!Array.isArray(value) && <strong>{terms[k]||k}: </strong>}<ReadValue value={v} depth={depth+1}/></li>)}</ul>;
}
export function RecordData({object}){
 const entries=Object.entries(object||{}).filter(([k])=>Object.hasOwn(terms,k) && !['actions'].includes(k));
 return entries.length?<dl>{entries.map(([k,v])=><React.Fragment key={k}><dt><strong>{terms[k]}</strong></dt><dd><ReadValue value={v}/></dd></React.Fragment>)}</dl>:<p>Sem outros dados confirmados.</p>;
}
export function ParamField({field:f,value,onChange}){
 const common={required:!!f.required,value:value??'',onChange:e=>onChange(e.target.value)};
 return <label className="field">{f.label||f.id}{f.type==='select'||f.type==='boolean'?<select {...common}><option value="">Escolher…</option>{(f.type==='boolean'?[{value:'true',label:'Sim'},{value:'false',label:'Não'}]:list(f.options)).map(o=><option key={o?.value??o} value={o?.value??o}>{o?.label??o}</option>)}</select>:<input {...common} type={f.type==='number'?'number':'text'} min={f.min} max={f.max} maxLength={f.maxLength} step={f.integer?1:'any'}/>}</label>;
}
export function ActionForm({action,busy,enabled=true,send,submitLabel='Confirmar'}){
 const [opened,setOpened]=useState(false),[values,setValues]=useState({});
 const can=enabled && action.enabled!==false;
 if(!opened)return <div><button disabled={!can||busy} onClick={()=>setOpened(true)}>{action.label||action.name||action.id}</button>{action.reason && <p className="muted">{action.reason}</p>}</div>;
 return <form className="stack" onSubmit={async e=>{e.preventDefault();if(!can||busy)return;const r=await send(values);if(r?.state==='done'||r?.state==='pending'){setValues({});setOpened(false);}}}><strong>{action.label||action.name||action.id}</strong>{action.description && <p>{action.description}</p>}{list(action.fields).map(f=><ParamField key={f.id} field={f} value={values[f.id]} onChange={v=>setValues(prev=>({...prev,[f.id]:v}))}/>)}<div className="row"><button className="primary" disabled={!can||busy}>{submitLabel}</button><button type="button" disabled={busy} onClick={()=>{setValues({});setOpened(false);}}>Cancelar</button></div></form>;
}
export function RequestList({items,render}){
 const labels={pending:'Pendente',pendente:'Pendente',approved:'Aprovado',rejected:'Recusado',denied:'Recusado',cancelled:'Cancelado'};
 return items.length?<ul className="stack">{items.map(r=><li key={r.id}><strong>{r.name||r.profileName||'Tripulante'}</strong> → {r.shipName||'Navio solicitado'} · {labels[r.status]||'Estado não informado'}{render?.(r)}</li>)}</ul>:<p>Nenhum pedido registrado.</p>;
}
