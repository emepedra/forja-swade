import { useState } from 'react';
import { Panel,Status } from './ui.jsx';

// O PIN não é consultável. Só enviamos os valores digitados ao serviço de acesso.
export default function PinPanel({api,session,onClose}){
 const [current,setCurrent]=useState(''),[next,setNext]=useState(''),[repeat,setRepeat]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState(false);
 const normalize=v=>v.replace(/\D/g,'').slice(0,4);
 async function submit(event){
  event.preventDefault();setError(false);setMessage('');
  if(next!==repeat){setError(true);setMessage('Os novos PINs não coincidem.');return;}
  setBusy(true);
  try{
   const result=await api.command('protectProfile',{pin:next,...(current?{currentPin:current}:{})});
   setError(!result.ok);setMessage(result.ok?'PIN salvo.':result.error||'Não foi possível salvar o PIN.');
  }catch{setError(true);setMessage('Não foi possível salvar o PIN.');}
  finally{setCurrent('');setNext('');setRepeat('');setBusy(false);}
 }
 return <Panel title="PIN do perfil"><p>O mestre exige PIN. Para jogadores, a proteção é opcional.</p><form className="stack" onSubmit={submit}>
   <label className="field">PIN atual, se houver<input type="password" autoComplete="current-password" inputMode="numeric" maxLength={4} required={session.role==='master'} pattern="[0-9]{4}" value={current} onChange={e=>setCurrent(normalize(e.target.value))}/></label>
   <label className="field">Novo PIN (4 dígitos)<input type="password" autoComplete="new-password" inputMode="numeric" maxLength={4} required pattern="[0-9]{4}" value={next} onChange={e=>setNext(normalize(e.target.value))}/></label>
   <label className="field">Confirme o novo PIN<input type="password" autoComplete="new-password" inputMode="numeric" maxLength={4} required pattern="[0-9]{4}" value={repeat} onChange={e=>setRepeat(normalize(e.target.value))}/></label>
   <div className="row"><button className="primary" disabled={busy}>Salvar PIN</button><button type="button" onClick={onClose} disabled={busy}>Fechar</button></div>
   <Status error={error}>{message}</Status>
 </form></Panel>;
}
