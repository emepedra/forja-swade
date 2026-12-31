import React,{useState} from 'react';
import {useRecord,useCommand,Sections,Portrait,PlayerPortrait,Health,Loading,Notice,ActionForm,RequestList} from './Surface.jsx';
import {list,has,pendingRequest,navalVersion,decisionCommand,profileCommand,tableCommand} from './domain.mjs';
import Connect from './Connect.jsx';
import Detail from './Detail.jsx';
import GlobalReleases from './GlobalReleases.jsx';
const nameOf = p => p.characterName||p.sheet?.name||p.name||'Sem nome informado';
const profileKey = p => p.profileId || p.id;
function Roster({api,room,select}){
 const ships=list(room.ships),players=list(room.players);
 return <><h2>Personagens na mesa</h2>{!players.length&&<p>Nenhum personagem registrado.</p>}<div className="grid">{players.map(p=>{const linked=ships.find(s=>s.id===p.shipId);return <article className="panel" key={p.id}><div className="row"><PlayerPortrait api={api} profileId={profileKey(p)} name={nameOf(p)}/><h3>{nameOf(p)}</h3></div>{p.name && nameOf(p)!==p.name&&<p>Jogador: {p.name}</p>}<Health label="Ferimentos" value={p.wounds} max={p.maxWounds}/><p>Navio: {linked?.name||p.shipName||'sem vínculo confirmado'}</p>{linked&&<Health label="Casco" value={linked.hull} max={linked.maxHull}/>}<button type="button" onClick={()=>select({kind:'character',id:p.id})}>Abrir ficha de {nameOf(p)}</button></article>;})}</div><h2>Navios da mesa</h2>{!ships.length&&<p>Nenhum navio registrado.</p>}<div className="grid">{ships.map(s=><article className="panel" key={s.id}><div className="row"><Portrait name={s.name}/><h3>{s.name||'Navio sem nome'}</h3></div><Health label="Casco" value={s.hull} max={s.maxHull}/><button type="button" onClick={()=>select({kind:'ship',id:s.id})}>Abrir detalhes de {s.name||'navio'}</button></article>)}</div></>;
}
function Access({room,session,run}){
 const profiles=Array.from(new Map([...list(room.players),...list(room.profiles)].filter(p=>profileKey(p)).map(p=>[profileKey(p),p])).values());
 return <><h2>Acesso dos jogadores</h2><p>Confira o nome antes de confirmar. Revogar acesso é diferente de apagar um perfil já revogado.</p>{profiles.length===0&&<p>Nenhum perfil disponível para administração.</p>}{profiles.map(p=><section className="panel stack" key={profileKey(p)}><h3>{p.name||'Perfil sem nome'}</h3>{p.active===false && <p>Acesso revogado</p>}{!list(p.profileOperations).length&&<p>Sem operações disponíveis.</p>}{list(p.profileOperations).map(a=><ActionForm key={a.id} action={a} enabled={has(room,'manageProfile')} busy={run.busy} send={values=>run.send(()=>profileCommand(room,profileKey(p),a.id,values,session))} submitLabel={(a.label||'Confirmar')+' · '+(p.name||'perfil selecionado')}/>)}</section>)}</>;
}
function Combat({room,session,run}){
 const order=list(room.initiative),commands=list(room.commands);
 return <><h2>Ordem de iniciativa</h2>{order.length?<ol>{order.map((p,i)=><li key={p.id||i}><strong>{p.name||p.label||'Combatente'}</strong>{(p.active===true || p.turn===true)?' · turno atual':''}{p.card?' · '+p.card:''}</li>)}</ol>:<p>Sem ordem de iniciativa confirmada.</p>}<h3>Controles do mapa e do turno</h3>{commands.length?commands.map(a=><ActionForm key={a.id} action={a} enabled={a.enabled===true} busy={run.busy} send={values=>run.send(()=>tableCommand(room,a.id,values,session))}/>):<p>Intervenção no turno, bloqueio de exploração e controles do mapa não estão disponíveis pela ponte desta sessão. Use o Fantasy Grounds.</p>}</>;
}
function MasterRoom({api,session}){
 const [record,refresh]=useRecord(api,'master'),[selection,select]=useState(null);
 const run=useCommand(api,refresh,record.data),room=record.data,requests=list(room?.requests);
 return <main className="stack"><header><h1>Mestre</h1><p>Acompanhe a tripulação e conduza a sessão.</p></header><Notice notice={run.notice} recheck={run.recheck}/>{record.state!=='ready'?<><Loading record={record} refresh={refresh}/>{record.state==='error'&&<details className="panel"><summary>Guia e downloads da ponte</summary><Connect/></details>}</>:!room?<p>Dados da mesa indisponíveis.</p>:<>{selection?<Detail key={selection.kind+selection.id} selection={selection} close={()=>select(null)} api={api} session={session} room={room} run={run}/>:<><p className="status">Fantasy Grounds: {room.bridge?.connected===true?'conectado':'sem conexão confirmada'}.</p><Sections title="Área do mestre" sections={[
 {id:'roster',label:'Tripulação',body:<Roster api={api} room={room} select={select}/>},
 {id:'combat',label:'Combate e mapa',body:<Combat room={room} session={session} run={run}/>},
 {id:'requests',label:'Embarques',body:<><h2>Pedidos de embarque e troca</h2><p>Aprovar transfere para o navio pedido; recusar mantém o vínculo atual.</p><RequestList items={requests} render={r=>pendingRequest(r)&&<div className="row">{[true,false].map(approve=><ActionForm key={String(approve)+room.sessionId+':'+room.revision} action={{id:String(approve),label:approve?'Aprovar pedido':'Recusar pedido'}} enabled={has(room,'decideShipRequest')&&navalVersion(room)} busy={run.busy} send={()=>run.send(()=>decisionCommand(room,r.id,approve,session))}/>)}</div>}/>{(!has(room,'decideShipRequest')||!navalVersion(room))&&<p>A aprovação de embarques não está disponível nesta mesa.</p>}</>},
 {id:'releases',label:'Liberações da mesa',body:<GlobalReleases room={room} session={session} run={run}/>},
 {id:'access',label:'Acessos',body:<Access room={room} session={session} run={run}/>},
 {id:'bridge',label:'Ponte FG',body:<Connect bridge={room.bridge}/>}
 ]}/></>}</>}</main>;
}
export default function Master(props){
 if(props.session?.role!=='master')return <p role="alert">Somente o mestre pode abrir esta área.</p>;
 return <MasterRoom key={props.session.uid||props.session.profileId} {...props}/>;
}
