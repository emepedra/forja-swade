import React,{useState} from 'react';
import {editCommand,releaseCommand,list,has} from './domain.mjs';
import {Loading,ParamField,Portrait,RecordData,useRecord,ActionForm} from './Surface.jsx';
function Edition({room,detail,kind,session,send,busy}){
 const fields=list(detail.editableFields),[id,setId]=useState(''),[value,setValue]=useState('');
 const field=fields.find(f=>f.id===id);
 return <section><h3>Editar {kind==='ship'?'navio':'personagem'}</h3>{!has(room,'masterEdit') || !fields.length?<p>Não há campos com edição confirmada pela ponte.</p>:<form className="stack" onSubmit={e=>{e.preventDefault();send(()=>editCommand(room,kind,detail,id,value,session));}}><label className="field">Campo a editar<select value={id} onChange={e=>{const k=e.target.value;setId(k);setValue(fields.find(f=>f.id===k)?.value??detail.sheet?.[k]??detail[k]??'');}}><option value="">Escolher campo…</option>{fields.map(f=><option key={f.id} value={f.id}>{f.label||f.id}</option>)}</select></label>{field&&<><ParamField field={field} value={value} onChange={setValue}/><button className="primary" disabled={busy}>Confirmar edição na ponte</button></>}</form>}</section>;
}
export default function Detail({api,session,room,selection,close,run}){
 const {kind,id}=selection,[record,refresh]=useRecord(api,kind==='ship'?'shipDetail':'characterDetail',id);
 const d=record.data,detail=d && (d.id===id || (kind==='character' && d.profile?.id===id))?d:null;
 return <section aria-label="Detalhes selecionados" className="panel stack"><div className="row"><h2>{kind==='ship'?'Detalhes do navio':'Ficha do personagem'}</h2><button type="button" onClick={close}>Voltar ao resumo</button></div>{record.state!=='ready'?<Loading record={record} refresh={refresh}/>:!detail?<p role="alert">Não foi possível identificar este registro.</p>:<><div className="row"><Portrait src={detail.portrait||detail.sheet?.portrait} name={detail.name||detail.sheet?.name}/><h3>{detail.sheet?.name||detail.name||'Sem nome informado'}</h3></div><RecordData object={detail}/>{detail.sheet&&<RecordData object={detail.sheet}/>}
 <Edition room={room} detail={detail} kind={kind} session={session} send={run.send} busy={run.busy}/>
 {kind==='character'&&<section><h3>Liberações do mestre</h3>{Object.entries({levelUp:'Evolução',arcane:'Magia',races:'Povos',offEraEquipment:'Equipamento fora de época'}).filter(([key])=>typeof detail.unlocks?.[key]==='boolean').map(([key,label])=><p key={key}>{label}: {(key==='races'?['bloqueados','liberados']:key==='offEraEquipment'?['bloqueado','liberado']:['bloqueada','liberada'])[Number(detail.unlocks[key])]}</p>)}{!list(detail.releases).length?<p>Não há controles de liberação individual disponíveis para esta ficha.</p>:list(detail.releases).map(f=><ActionForm key={f.id} action={{...f,label:(f.value?'Bloquear ':'Liberar ')+(f.label||f.id)}} enabled={has(room,'masterRelease')} busy={run.busy} send={()=>run.send(()=>releaseCommand(room,detail,f.id,!f.value,session))}/>)}</section>}</>}</section>;
}
