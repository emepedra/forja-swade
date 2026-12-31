import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { allowedRoute, resolveInitialRoute } from './navigation.js';
import Login from './Login.jsx';
import PinPanel from './PinPanel.jsx';





import { Panel, Status, BuildLabel } from './ui.jsx';
const screens = {
 creation: lazy(()=>import('./character/Creation.jsx')),
 sheet: lazy(()=>import('./character/Sheet.jsx')),
 map: lazy(()=>import('./gameplay/MapTurn.jsx')),
 master: lazy(()=>import('./master/Master.jsx')),
 ship: lazy(()=>import('./ship/Ship.jsx'))
};

export default function App({api}) {
  const [session, setSession] = useState(null);
  const [route,setRoute] = useState('login');
  const [checking,setChecking] = useState(false);
  const [bridge,setBridge] = useState(null);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState(''); const [showPin,setShowPin] = useState(false);
  const identity = useRef('');
  const generation = useRef(0);
  const onSession = useCallback(async next => {
    const key = next?.uid && ['player','master'].includes(next.role) ? `${next.uid}/${next.role}` : '';
    if (identity.current === key) return;
    identity.current = key;
    const ticket = ++generation.current;
    // Revogação, logout ou troca de identidade limpam a tela antes de qualquer consulta.
    setSession(key ? next : null); setRoute('login');setBridge(null);setError('');setNotice('');setShowPin(false);
    if (!key) {setChecking(false);return;}
    if (next.role === 'master') {setRoute('master');setChecking(false);return;}
    setChecking(true);
    let result;
    try {result = await api.query('sheet');} catch {result={ok:false,error:'Não foi possível consultar a ficha.'};}
    if (generation.current !== ticket) return;
    setRoute(resolveInitialRoute(next,result));setError(result.ok?'':result.error || 'Ficha indisponível.');setChecking(false);
  },[api]);
  useEffect(()=>{
    let active=true, receivedLive=false;
    const onUpdate = result=>{if(active && result?.ok) onSession(result.data); else if(active && result?.error){onSession(null);setError(result.error);}};
    const off = api.subscribe('session',{},result=>{if(!active)return;receivedLive=true;onUpdate(result);});
    Promise.resolve(api.query('session')).then(result=>{if(active&&!receivedLive)onUpdate(result);}).catch(()=>{if(active&&!receivedLive)setError('Serviço de sessão indisponível.');});
    return()=>{active=false;off?.();generation.current++;identity.current='';};
  },[api,onSession]);
  useEffect(()=>{
    if(!session) return;
    let active=true, receivedLive=false;
    const update=r=>{if(active) setBridge(r?.ok?r.data:{connected:false,status:r?.error||'Ponte indisponível'});};
    const off=api.subscribe('bridge',{},result=>{if(!active)return;receivedLive=true;update(result);});
    Promise.resolve(api.query('bridge')).then(result=>{if(active&&!receivedLive)update(result);}).catch(()=>{if(active&&!receivedLive)update({ok:false});});
    return()=>{active=false;off?.();};
  },[api,session]);
  const onNavigate=useCallback(next=>setRoute(allowedRoute(session,next)),[session]);
  async function logout() {
    setError('');
    try { const r=await api.command('logout'); if(r.ok) onSession(null);else setError(r.error || 'Não foi possível sair.'); } catch {setError('Não foi possível trocar de perfil.');}
  }
  const retry=async()=>{
    if(!session)return; identity.current=''; await onSession(session);
  };
  if(checking) return <main className="usable-width"><Status>Consultando sua ficha…</Status></main>;
  if(!session || route==='login') return <><Login api={api} onSession={onSession} onNotice={setNotice}/>{error&&<div className="usable-width login"><Status error>{error}</Status></div>}<BuildLabel/></>;
  const Screen=screens[route];
  return <>
    <header className="app-header"><div className="header-inner">
      <span className="brand">Mesa Pirata · {session.role==='master'?'Mestre':session.name || 'Jogador'}</span>
      <span className="status-line" role="status">{bridge?.connected?'FG conectado':bridge?.status||'FG não confirmado'}</span>
      <button onClick={()=>setShowPin(v=>!v)} aria-expanded={showPin}>PIN do perfil</button><button onClick={logout}>Trocar perfil</button>
      {session.role==='player' && route!=='creation' && route!=='unavailable' && <nav aria-label="Áreas do jogador">
        {[['sheet','Ficha'],['map','Mapa'],['ship','Meu navio']].map(([key,label])=><button key={key} aria-current={route===key?'page':undefined} onClick={()=>onNavigate(key)}>{label}</button>)}
      </nav>}
    </div></header>
    <main className="usable-width stack">
      {error&&<Status error>{error}</Status>}
      {notice&&<Status error>{notice}</Status>}
      {showPin&&<PinPanel key={session.uid} api={api} session={session} onClose={()=>setShowPin(false)}/>}
      {route==='unavailable'?<Panel title="Não foi possível consultar sua ficha"><p>Não iniciaremos outra ficha enquanto o estado da anterior for desconhecido.</p><button onClick={retry}>Tentar novamente</button></Panel>:Screen?<Suspense fallback={<Status>Carregando tela…</Status>}><Screen key={session.uid+':'+route} api={api} session={session} onNavigate={onNavigate}/></Suspense>:<Status error>Tela indisponível.</Status>}
    </main>
    <BuildLabel/>
  </>;
}
