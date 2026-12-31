import React, { useEffect, useId, useRef, useState } from 'react';

export const errorText = (r) =>
  r?.pending
    ? 'Aguardando confirmação do Fantasy Grounds. Nenhuma mudança foi confirmada.'
    : r?.error || 'Não foi possível consultar a mesa.';
export function useQuery(api, kind, live = false) {
  const [version, setVersion] = useState(0),
    [state, setState] = useState(null);
  useEffect(() => {
    let active = true,
      received = false,
      stop;
    setState(null);
    Promise.resolve()
      .then(() => api.query(kind))
      .then(
        (r) => {
          if (active && !received) setState(r);
        },
        (e) => {
          if (active && !received) setState({ ok: false, error: e.message });
        },
      );
    if (live && api.subscribe) {
      try {
        stop = api.subscribe(kind, {}, (r) => {
          if (active) {
            received = true;
            setState(r);
          }
        });
      } catch (e) {
        if (active) setState({ ok: false, error: e.message });
      }
    }
    return () => {
      active = false;
      stop?.();
    };
  }, [api, kind, live, version]);
  return [state, () => setVersion((v) => v + 1)];
}
export function Retry({ state, reload }) {
  return (
    <section className="panel" role="status">
      <p>{state ? errorText(state) : 'Carregando…'}</p>
      {state && <button onClick={reload}>Tentar novamente</button>}
    </section>
  );
}
export function Sections({ items }) {
  const [active, setActive] = useState(items[0]?.[0]),
    [mobile, setMobile] = useState(
      () => globalThis.matchMedia?.('(max-width: 700px)').matches ?? false,
    );
  const prefix = useId(),
    refs = useRef({});
  useEffect(() => {
    const q = globalThis.matchMedia?.('(max-width: 700px)');
    if (!q) return;
    const update = () => setMobile(q.matches);
    q.addEventListener('change', update);
    return () => q.removeEventListener('change', update);
  }, []);
  const selected = items.some((i) => i[0] === active) ? active : items[0]?.[0];
  if (mobile)
    return (
      <div className="stack">
        {items.map(([key, title, content], i) => (
          <details key={key} className="panel" open={i === 0 ? true : undefined}>
            <summary>{title}</summary>
            {content}
          </details>
        ))}
      </div>
    );
  function keyNav(e, index) {
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
    if (!keys.includes(e.key)) return;
    e.preventDefault();
    const n = items.length,
      i =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? n - 1
            : (index + (e.key === 'ArrowLeft' ? -1 : 1) + n) % n;
    setActive(items[i][0]);
    refs.current[items[i][0]]?.focus();
  }
  return (
    <>
      <div className="tabs" role="tablist" aria-label="Categorias">
        {items.map(([key, title], i) => (
          <button
            key={key}
            role="tab"
            id={prefix + 't' + key}
            aria-selected={key === selected}
            tabIndex={selected === key ? 0 : -1}
            ref={(el) => {
              refs.current[key] = el;
            }}
            aria-controls={prefix + 'p' + key}
            onKeyDown={(e) => keyNav(e, i)}
            onClick={() => setActive(key)}
          >
            {title}
          </button>
        ))}
      </div>
      {items.map(([key, title, content]) => (
        <section
          key={key}
          role="tabpanel"
          className="panel"
          id={prefix + 'p' + key}
          hidden={selected !== key}
          aria-labelledby={prefix + 't' + key}
        >
          {selected === key && content}
        </section>
      ))}
    </>
  );
}
const fold = (s) =>
  String(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR');
export function SearchList({ name, items, render, selected = () => false }) {
  const [search, setSearch] = useState(''),
    [owned, setOwned] = useState(false),
    [limit, setLimit] = useState(12);
  const rows = items.filter(
    (x) =>
      (!owned || selected(x)) &&
      fold([x.name, x.group, x.req, x.cat, x.attr].filter(Boolean).join(' ')).includes(
        fold(search),
      ),
  );
  return (
    <div className="stack">
      <label className="field">
        Buscar em {name}
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setLimit(12);
          }}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={owned}
          onChange={(e) => {
            setOwned(e.target.checked);
            setLimit(12);
          }}
        />{' '}
        Só os que tenho
      </label>
      <small>{rows.length} resultado(s)</small>
      {rows.slice(0, limit).map((x) => (
        <article className="panel" key={x.id || x.name}>
          {render(x)}
        </article>
      ))}
      {rows.length > limit && <button onClick={() => setLimit((l) => l + 12)}>Mostrar mais</button>}
    </div>
  );
}
export function Pairs({ rows, empty = 'Nenhum registro.' }) {
  return rows.length ? (
    <dl>
      {rows.map(([k, v]) => (
        <div className="row" key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  ) : (
    <p>{empty}</p>
  );
}
