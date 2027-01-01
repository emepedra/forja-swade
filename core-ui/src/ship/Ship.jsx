import React,{useState} from 'react';
import {ships as shipTypes} from '../../../naval/catalog.json';
import {list,has,navalVersion} from '../master/domain.mjs';
import {useRecord,useCommand,Sections,Portrait,Health,Loading,Notice,ActionForm,RequestList,RecordData} from '../master/Surface.jsx';
import {roleOption,roleCommand,canRequest,boardingCommand,navalCommand} from './domain.mjs';
function Boarding({ship,session,run}){
 const options=list(ship.eligibleShips).filter(s=>s.id && s.id!==ship.id);
 const pending=list(ship.requests).filter(r=>!r.profileId || r.profileId===session.profileId);
 const [id,setId]=useState('');const label=ship.id && ship.membershipKnown!==false?'Solicitar troca de navio':'Solicitar embarque';
 return <><h2>Embarque e troca de navio</h2><p>{ship.id && ship.membershipKnown!==false?'O navio atual não muda até o mestre aprovar a troca.':'O mestre precisa aprovar o embarque antes que você assuma uma função.'}</p>
 {ship.membershipKnown===true&&navalVersion(ship)&&has(ship,'requestShip')&&options.length>0?<form className="stack" onSubmit={e=>{e.preventDefault();run.send(()=>boardingCommand(ship,id,session));}}><label className="field">Navio de destino<select value={id} onChange={e=>setId(e.target.value)}><option value="">Escolher navio…</option>{options.map(s=><option key={s.id} value={s.id}>{s.name||'Navio sem nome'}</option>)}</select></label><button className="primary" disabled={run.busy||!canRequest(ship,session)||!options.some(s=>s.id===id)}>{label}</button></form>:<p>{ship.membershipKnown===true&&navalVersion(ship)&&has(ship,'requestShip')?'Não há outro navio elegível.':'A mesa não aceita solicitações de embarque pelo site no momento.'}</p>}
 <h3>Meus pedidos</h3><RequestList items={pending}/></>;
}
function Stations({ship,session,run}){
 return <><h2>Funções a bordo</h2><p>Escolha uma vaga livre ou assuma o posto de um NPC. O NPC continua a bordo. Não é possível tomar o lugar de outro jogador.</p>{!list(ship.roles).length&&<p>Nenhuma função informada pela mesa.</p>}
 <div className="grid">{list(ship.roles).map(r=>{const opt=roleOption(ship,r,session);return <article className="panel" key={r.id}><h3>{r.name||'Função sem nome'}</h3><p>{opt.label}</p>{r.description&&<p>{r.description}</p>}{!opt.mine&&<ActionForm action={{id:r.id,label:'Assumir '+(r.name||'função'),description:r.occupant?.kind==='npc'?'O NPC fica na tripulação, sem este posto. Seu posto anterior será liberado.':'Seu posto anterior será liberado.'}} enabled={opt.enabled} busy={run.busy} send={()=>run.send(()=>roleCommand(ship,r.id,session))}/>}</article>;})}</div>
 {!has(ship,'selectRole')&&<p>A escolha de função não está disponível nesta mesa.</p>}</>;
}
function Crew({ship}){
 return <><h2>Tripulação</h2>{Number.isFinite(ship.commonCrew)&&<p>Tripulantes comuns: {ship.commonCrew}</p>}{list(ship.crew).length?<ul>{ship.crew.map(n=><li key={n.id}><strong>{n.name||'Tripulante'}</strong>{n.kind==='npc'?' · NPC':n.kind==='player'?' · jogador':''}{n.role?' · '+n.role:''}</li>)}</ul>:<p>Sem tripulantes identificados.</p>}</>;
}
function NativeShip({ship}){
 if(!ship.id)return <p>Nenhum navio vinculado a este personagem no Fantasy Grounds.</p>;
 const morale=['Amotinados','Descontentes','Confiáveis','Leais'][ship.morale];
 return <article className="panel">
  <h2>{ship.name||'Navio sem nome'}</h2>
  <p>O mestre edita esta ficha no Fantasy Grounds.</p>
  <dl>
   <dt>Tipo</dt><dd>{shipTypes.find(type=>type.id===ship.type)?.name??'Não definido'}</dd>
   <dt>Ferimentos</dt><dd>{ship.wounds??'—'} / {ship.woundsMax??'—'}</dd>
   <dt>CP registrados / limite disponível</dt><dd>{ship.cp??'—'} / {ship.cpLimit??'—'}</dd>
   <dt>Moral</dt><dd>{morale?`${ship.morale} · ${morale}`:'Não definida'}</dd>
   <dt>Marinheiros comuns</dt><dd>{ship.commonCrew??'—'}</dd>
  </dl>
  <h3>Postos a bordo</h3>
  {ship.roles.length?<ul>{ship.roles.map(r=><li key={r.id}>{r.name||r.id} · {r.occupant?.name||(r.occupant?'Ocupado':'Livre')}</li>)}</ul>:<p>Nenhum posto cadastrado.</p>}
 </article>;
}
function ShipRoom({api,session,onNavigate}){
 const [record,refresh]=useRecord(api,'ship'),run=useCommand(api,refresh,record.data),ship=record.data;
 return <main className="stack"><header><h1>Navio</h1></header><Notice notice={run.notice} recheck={run.recheck}/>{record.state!=='ready'?<Loading record={record} refresh={refresh}/>:!ship?<p>Nenhum navio disponível.</p>:ship.hostOnly?<NativeShip ship={ship}/>:<><article className="panel"><div className="row"><Portrait src={ship.portrait} name={ship.name}/><h2>{ship.id?ship.name||'Navio sem nome':'Sem navio confirmado'}</h2></div>{ship.membershipKnown===false && <p>Navio da mesa. Seu embarque não foi confirmado.</p>}{ship.id&&<Health label="Casco" value={ship.hull} max={ship.maxHull}/>}</article><Sections title="Seções do navio" sections={[
 ...(ship.id?[{id:'overview',label:'Resumo',body:<><Crew ship={ship}/><details><summary>Dados do navio</summary><RecordData object={ship}/></details></>}]:[]),
 {id:'boarding',label:'Embarque',body:<Boarding key={ship.sessionId+':'+ship.revision} ship={ship} session={session} run={run}/>},
 ...(ship.id?[{id:'roles',label:'Funções',body:<Stations key={ship.sessionId+':'+ship.revision} ship={ship} session={session} run={run}/>},{id:'actions',label:'Manobras',body:<><h2>Ações da sua função</h2>{list(ship.actions).map(a=><ActionForm key={a.id} action={a} enabled={ship.membershipKnown===true&&navalVersion(ship)&&has(ship,'navalAction')&&a.enabled===true} busy={run.busy} send={values=>run.send(()=>navalCommand(ship,a.id,values,session,globalThis.crypto.randomUUID()))}/>)}{!list(ship.actions).length||!has(ship,'navalAction')?<p>A mesa não liberou manobras executáveis para sua função. Resolva no Fantasy Grounds com o mestre.</p>:null}</>}]:[])
 ]}/></>}<button type="button" className="secondary" onClick={()=>onNavigate(session.role==='master'?'master':'sheet')}>{session.role==='master'?'Voltar ao mestre':'Voltar à minha ficha'}</button></main>;
}
export default function Ship(props){
 if(!['player','master'].includes(props.session?.role))return <p role="alert">Entre em um perfil para consultar o navio.</p>;
 return <ShipRoom key={props.session.uid||props.session.profileId} {...props}/>;
}
