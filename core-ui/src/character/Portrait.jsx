import React, { useEffect, useId, useRef, useState } from 'react';
import { errorText, useQuery } from './controls.jsx';

const MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX = 10 * 1024 * 1024;
// Não mostrar o arquivo do dispositivo como se já estivesse salvo. O retrato
// só aparece depois de voltar do armazenamento autorizado para este perfil.
function persistedSource(data) {
  if (data?.blob instanceof Blob && data.blob.size > 0 && MIME.includes(data.blob.type)) {
    const url = URL.createObjectURL(data.blob);
    return { url, release: () => URL.revokeObjectURL(url) };
  }
  if (typeof data?.url === 'string') {
    try {
      const u = new URL(data.url, location.href);
      if (u.protocol === 'https:' || (u.protocol === 'http:' && u.origin === location.origin))
        return { url: u.href, release: () => {} };
    } catch {}
  }
  return { url: '', release: () => {} };
}
export default function Portrait({ api, disabled = false }) {
  const [state, reload] = useQuery(api, 'portrait', true);
  const [src, setSrc] = useState(''),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [broken, setBroken] = useState(false);
  const lock = useRef(false),
    id = useId();
  useEffect(() => {
    const next = persistedSource(state?.ok ? state.data : null);
    setSrc(next.url);
    setBroken(false);
    return next.release;
  }, [state]);
  async function upload(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || lock.current || disabled) return;
    if (!MIME.includes(file.type)) {
      setMessage('Formato de imagem não aceito. Escolha JPG, PNG, WEBP ou GIF.');
      return;
    }
    if (!file.size || file.size > MAX) {
      setMessage('Escolha uma imagem de até 10 MB.');
      return;
    }
    lock.current = true;
    setBusy(true);
    setMessage('Enviando retrato…');
    try {
      const r = await api.command('uploadPortrait', { file });
      if (!r.ok || r.pending) {
        setMessage(errorText(r));
        return;
      }
      setMessage('Retrato salvo. Consultando a imagem guardada.');
      reload();
    } catch (e) {
      setMessage(e.message || 'Não foi possível guardar o retrato.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <section className="panel stack" aria-label="Retrato">
      <h3>Retrato</h3>
      {src && !broken ? (
        <img
          alt="Retrato do personagem"
          src={src}
          width="160"
          height="160"
          style={{ maxWidth: '100%', height: 'auto', maxHeight: '220px', objectFit: 'contain' }}
          onError={() => setBroken(true)}
        />
      ) : (
        <p>
          {!state
            ? 'Consultando retrato…'
            : broken
              ? 'O retrato guardado não pôde ser exibido.'
              : state?.ok
                ? 'Nenhum retrato guardado.'
                : errorText(state)}
        </p>
      )}
      <label className="field" htmlFor={id}>
        {src ? 'Trocar retrato' : 'Adicionar retrato'}
        <input
          id={id}
          aria-label="Escolher arquivo para retrato"
          type="file"
          accept={MIME.join(',')}
          disabled={disabled || busy || state?.data?.canUpload === false}
          onChange={upload}
          aria-describedby={id + 'help'}
        />
      </label>
      <small id={id + 'help'}>
        JPG, PNG, WEBP ou GIF, até 10 MB. A imagem será guardada no perfil autorizado e aparecerá
        também em outros aparelhos.
      </small>
      {message && (
        <p role="status" className="status">
          {message}
        </p>
      )}
    </section>
  );
}
