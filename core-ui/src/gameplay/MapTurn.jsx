import React, { useEffect, useMemo, useRef, useState } from 'react';
import MapBoard, { place } from './MapBoard.jsx';
import { context, directions, marker, permission, samePoint, step } from './map.mjs';
import { createTurnRunner } from './turn.mjs';
import useMap from './useMap.js';

const phases={sending:'Aguardando confirmação do Fantasy Grounds…',interval:'Passo confirmado. Aguardando o próximo…',
  ack:'Comando confirmado.',confirm:'Execução pausada para confirmar a ação.',checking:'Verificando autorização…'};
const initial={state:'idle'};
function label(m,item){
  if(item.kind==='move')return directions[item.direction][3]+' até '+place(item.to);
  const name=m.actions.find(a=>a.id===item.id)?.name??'Ação indisponível';
  const target=m.tokens.find(t=>t.id===item.targetId);
  return name+(item.targetId?' → '+(target?.name??'alvo indisponível'):'');
}
export default function MapTurn({api,session,onNavigate}){
  if(!session?.uid||!session?.profileId||session.role!=='player')return <p role="status">Entre com um perfil de jogador para acessar o mapa.</p>;
  const scope=JSON.stringify([session.uid,session.profileId]);
  // Trocar de identidade descarta o rascunho, a seleção e os callbacks do jogador anterior.
  return <MapPlayer key={scope} api={api} scope={scope} onNavigate={onNavigate}/>;
}
function MapPlayer({api,scope,onNavigate}){
  const latest=useRef(null),busy=useRef(false),mounted=useRef(false);
  const [phase,setPhase]=useState(initial),[busyUI,setBusyUI]=useState(false);
  const [notice,setNotice]=useState(''),[mode,setMode]=useState('plan'),[draft,setDraft]=useState(null);
  const [choice,setChoice]=useState(''),[target,setTarget]=useState('');
  const [ending,setEnding]=useState(false);
  const runner=useMemo(()=>createTurnRunner({api,scope,getLatest:()=>latest.current,
    event:e=>{if(mounted.current)setPhase(e);}}),[api,scope]);
  const {map,error,loading,refresh}=useMap(api,runner,latest);
  useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;runner.cancel();};},[runner]);
  const fresh=map&&draft&&draft.scope===context(map)&&samePoint(draft.origin,map.me);
  const items=fresh?draft.items:[];
  useEffect(()=>{
    if(draft&&!fresh){setDraft(null);if(!busy.current)setNotice('O estado da mesa mudou. Planeje novamente.');}
    if(!map){setEnding(false);setChoice('');setTarget('');}
  },[draft,fresh,map]);
  async function execute(m,items){
    if(busy.current||!items.length)return;
    busy.current=true;setBusyUI(true);setPhase({state:'checking'});setEnding(false);setNotice('');setDraft(null);
    try{
      const out=await runner.run(m,items);
      if(mounted.current){setNotice(out.ok?(items[0].kind==='endTurn'?'Fim do turno confirmado.':'Execução confirmada pelo Fantasy Grounds.'):out.error);refresh();}
    }finally{busy.current=false;if(mounted.current){setBusyUI(false);setPhase(initial);}}
  }
  function add(build){
    if(!map||busy.current)return;
    try {
      const origin=items.filter(s=>s.kind==='move').at(-1)?.to??map.me;
      const item=build(mode==='plan'?origin:map.me);
      if(mode==='act'){void execute(map,[item]);return;}
      setDraft({scope:context(map),origin:map.me,items:[...items,item]});
      setNotice('');setEnding(false);
    }catch(e){setNotice(e.message);}
  }
  const finishPermission=map?permission(map,'endTurn'):'';
  const reason=map?permission(map,'move'):'';
  const available=map?.actions.filter(a=>a.allowed)??[];
  const selected=available.find(a=>a.id===choice)??available[0];
  const validTargets=selected&&map?map.tokens.filter(t=>!selected.targetIds||selected.targetIds.includes(t.id)):[];
  const liveTargets=validTargets.some(t=>t.id===target)?target:'';
  const dpadButton=(key,gridArea)=>{
    const [,,,name,symbol]=directions[key];
    const origin=mode==='plan'?(items.filter(s=>s.kind==='move').at(-1)?.to??map.me):map.me;
    let locked=busyUI||(mode==='act'&&!!reason);
    if(!locked){try{step(map,origin,key);}catch{locked=true;}}
    return <button type="button" aria-label={name} title={name} disabled={locked} style={{gridArea,minHeight:44}}
      onClick={()=>add(p=>step(map,p,key))}><span aria-hidden="true">{symbol}</span> {name}</button>;
  };
  return <section className="stack" aria-label="Mapa e turno">
    <header><h1>Mapa e turno</h1></header>
    {!map?<div className="panel stack"><p className="status" role="status">{loading?'Consultando a projeção da mesa…':error}</p>
      <div className="row"><button type="button" onClick={refresh}>Atualizar mapa</button>
      {onNavigate&&<button type="button" onClick={()=>onNavigate('sheet')}>Voltar à ficha</button>}</div></div>:<>
      <section className="panel stack" aria-label="Situação da mesa">
        <h2>{map.combat===true?(map.myTurn?'Seu turno':'Turno de outra peça'):map.combat===false?'Exploração':'Situação não confirmada'}</h2>
        <p>Movimento usado: {map.movement.used??'não informado'} · Disponível: {map.movement.available??'não informado'}</p>
        <MapBoard map={map} plan={items}/>
      </section>
      <section className="panel stack" aria-label="Controles de movimento">
        <h2>Movimento e ações</h2>
        <div className="row" role="group" aria-label="Modo de movimento">
          <button type="button" aria-pressed={mode==='plan'} disabled={busyUI} onClick={()=>{setMode('plan');setEnding(false);}}>Planejar</button>
          <button type="button" aria-pressed={mode==='act'} disabled={busyUI||!!reason||items.length>0}
            onClick={()=>{setMode('act');setEnding(false);}}>Agir!</button>
        </div>
        <p>{mode==='plan'?'Planejar: os comandos ficam só neste dispositivo até você executar o plano.':'Agir!: cada direção envia um passo à mesa. Ações pedem confirmação.'}</p>
        {reason&&<p className="status">{reason}</p>}
        <div role="group" aria-label="Direções no mapa" style={{display:'grid',gap:4,width:'100%',maxWidth:340,
          gridTemplateColumns:'repeat(3,minmax(0,1fr))',gridTemplateAreas:'". norte ." "oeste . leste" ". sul ."'}}>
          {dpadButton('north','norte')}{dpadButton('west','oeste')}{dpadButton('east','leste')}{dpadButton('south','sul')}
        </div>
        {map.capabilities.height?<div className="row" role="group" aria-label="Altitude">
          {dpadButton('up','auto')}{dpadButton('down','auto')}</div>:<p className="muted">Alterar altura indisponível nesta ponte.</p>}
        {selected?<div className="stack">
          <label className="field">Ação <select disabled={busyUI} value={selected.id} onChange={e=>{setChoice(e.target.value);setTarget('');}}>
            {available.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
          {(selected.requiresTarget||selected.targetIds)&&<label className="field">Alvo <select disabled={busyUI} value={liveTargets} onChange={e=>setTarget(e.target.value)}>
            <option value="">{selected.requiresTarget?'Escolha um alvo':'Sem alvo'}</option>
            {validTargets.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>}
          <button type="button" disabled={busyUI||(mode==='act'&&!!permission(map,'action'))||(selected.requiresTarget&&!liveTargets)}
            onClick={()=>add(()=>marker(map,selected.id,liveTargets||undefined))}>{mode==='plan'?'Marcar ação':'Preparar ação'}</button>
        </div>:<p className="muted">Nenhuma ação disponível no mapa.</p>}
      </section>
      {mode==='plan'&&!busyUI&&<section className="panel stack" aria-label="Plano local"><h2>Plano local</h2>
        {items.length?<><ol>{items.map((it,i)=><li key={i}>{label(map,it)}</li>)}</ol>
          <div className="row"><button type="button" onClick={()=>setDraft({...draft,items:items.slice(0,-1)})}>Desfazer último</button>
          <button type="button" onClick={()=>setDraft(null)}>Limpar plano</button>
          <button type="button" className="primary" disabled={items.some(it=>!!permission(map,it.kind))}
            onClick={()=>execute(map,items)}>Executar plano</button></div></>:<p>Nenhum passo ou ação marcado.</p>}
      </section>}
      {busyUI&&<div className="panel stack"><p role="status">{phases[phase.state]}</p>
        {phase.state==='confirm'&&<><strong>{label(map,phase.action)}</strong>
          <button type="button" className="primary" onClick={()=>runner.confirm()}>Confirmar ação</button></>}
        <button type="button" onClick={()=>runner.cancel()}>Interromper execução</button></div>}
      {map.combat===true&&<div className="panel stack">
        <button type="button" disabled={busyUI||!!finishPermission||ending} onClick={()=>setEnding(true)}>Encerrar meu turno</button>
        {ending&&!finishPermission&&<div className="row"><button type="button" disabled={busyUI}
          onClick={()=>execute(map,[{kind:'endTurn'}])}>Confirmar fim do turno</button>
          <button type="button" onClick={()=>setEnding(false)}>Continuar no turno</button></div>}
        {finishPermission&&<small>{finishPermission}</small>}</div>}
      {notice&&<p className="status" role="status">{notice}</p>}
    </>}
  </section>;
}
