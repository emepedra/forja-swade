import { useEffect, useState } from 'react';
import { safeProfileList } from './navigation.js';
import { Panel, Status } from './ui.jsx';

export default function Login({ api, onSession, onNotice }) {
  const [profiles, setProfiles] = useState([]);
  const [selected, setSelected] = useState(null);
  const [create, setCreate] = useState(false);
  const [pin, setPin] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadProfiles() {
    setLoading(true); setMessage('');
    try {
      const result = await api.query('profiles');
      if (result.ok) setProfiles(safeProfileList(result.data?.profiles).map(profile=>profile.role==='master' && typeof globalThis.FORJA_CORE_MASTER_LABEL==='string' ? {...profile,name:globalThis.FORJA_CORE_MASTER_LABEL}:profile));
      else { setProfiles([]); setMessage(result.error || 'Não foi possível carregar os perfis.'); }
    } catch { setMessage('Não foi possível conectar à mesa.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadProfiles(); }, [api]);
  const reset = () => { setSelected(null); setPin(''); setName(''); setCreate(false); setMessage(''); };

  async function enter(event) {
    event.preventDefault();
    if (busy || (!selected && !create)) return;
    setBusy(true); setMessage('');
    try {
      const result = create
        ? await api.command('createProfile', { name: name.trim(), ...(pin ? {pin} : {}) })
        : await api.command('login', { profileId: selected.id, ...(pin ? {pin} : {}) });
      if (result.code === 'profile_created_unprotected' && result.data?.uid) {
        onNotice?.(result.error || 'Perfil criado sem PIN. Defina o PIN no painel.'); return;
      }
      if (!result.ok) {
        setMessage(result.error || 'Entrada não confirmada. Tente novamente.');
        return;
      }
      // A sessão vem do serviço autenticado, nunca do papel exibido no cartão.
      const auth = await api.query('session');
      if (!auth.ok || !auth.data?.uid) setMessage('Aguardando confirmação de sessão.');
    } catch { setMessage('A entrada não pôde ser concluída.'); }
    finally { setPin(''); setBusy(false); }
  }
  return <main className="usable-width login stack">
    <h1>Mesa Pirata</h1>
    <Panel title={create ? 'Novo jogador' : selected ? selected.name : 'Escolha seu perfil'}>
      {!selected && !create ? <>
        <p>Entre com seu perfil para criar, retomar ou jogar com seu personagem.</p>
        {loading ? <Status>Carregando perfis…</Status> : <>
          <div className="profile-grid">{profiles.map(profile => <button key={profile.id} onClick={() => {setSelected(profile);setMessage('');}}>
            <strong>{profile.name}</strong><small>{profile.role === 'master' ? 'Mestre' : 'Jogador'}</small>
          </button>)}</div>
          {!profiles.length && <button onClick={loadProfiles}>Tentar carregar novamente</button>}
          <button className="secondary" onClick={() => {setCreate(true);setMessage('');}}>Adicionar jogador</button>
        </>}
      </> : <form className="stack" onSubmit={enter}>
        {create && <label className="field">Seu nome<input autoComplete="nickname" required maxLength={80} value={name} onChange={e=>setName(e.target.value)} /></label>}
        <label className="field">{selected?.requiresPin ? 'PIN obrigatório (4 dígitos)' : 'PIN (se tiver definido)'}
          <input type="password" autoComplete={create?'new-password':'current-password'} inputMode="numeric" pattern="[0-9]{4}" maxLength={4} required={Boolean(selected?.requiresPin)} value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,'').slice(0,4))}/>
        </label>
        <button className="primary" disabled={busy}>{busy ? 'Verificando…' : create ? 'Criar perfil' : 'Entrar'}</button>
        <button type="button" onClick={reset} disabled={busy}>Voltar aos perfis</button>
      </form>}
      <Status error={Boolean(message)}>{message}</Status>
    </Panel>
  </main>;
}