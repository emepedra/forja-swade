import React, { useRef, useState } from 'react';
import { book, choices, die, playMetrics, previewAdvance, rankName } from './model.mjs';
import { errorText, Pairs, Retry, Sections, useQuery } from './controls.jsx';
import Portrait from './Portrait.jsx';

const names = (xs) => new Map(xs.map((x) => [x.id, x]));
const edgeMap = names(book.catalog.edges),
  hindMap = names(book.catalog.hinds),
  gearMap = names(book.gear),
  powerMap = names(book.powers);
function Progression({ s, cap, revision, disabled, run }) {
  const [kind, setKind] = useState('attribute'),
    [id, setId] = useState(''),
    [other, setOther] = useState(''),
    [option, setOption] = useState('');
  if (!cap?.allowed)
    return (
      <p>
        {cap?.reason ||
          'Progresso indisponível. É preciso uma ficha confirmada e uma liberação do mestre.'}
      </p>
    );
  const c = choices(s, cap.unlocks),
    serverOptions = Array.isArray(cap.options);
  const list =
    kind === 'attribute'
      ? book.catalog.attrs.map((n) => [n, n])
      : kind === 'skills'
        ? c.skills.map((k) => [k.name, k.name])
        : kind === 'edge'
          ? c.edges.filter((e) => !s.edges?.[e.id]).map((e) => [e.id, e.name])
          : Object.keys(s.hinds || {}).map((k) => [k, hindMap.get(k)?.name || k]);
  const decision = serverOptions
    ? cap.options[Number(option)]?.choice
    : kind === 'skills'
      ? { kind, ids: [id, ...(other ? [other] : [])] }
      : kind === 'reserve'
        ? { kind }
        : { kind, id };
  const ready = serverOptions ? option !== '' : id !== '' || kind === 'reserve';
  const preview = decision && ready ? previewAdvance(s, decision) : null;
  return (
    <div className="stack">
      <p>Um progresso compra uma melhoria. Confira o efeito antes de confirmar.</p>
      {serverOptions ? (
        <label className="field">
          Melhoria autorizada
          <select value={option} onChange={(e) => setOption(e.target.value)}>
            <option value="">Escolha</option>
            {cap.options.map((o, n) => (
              <option value={n} key={n}>
                {o.label || o.choice?.id || o.choice?.kind}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <>
          <label className="field">
            Tipo de melhoria
            <select
              value={kind}
              onChange={(e) => {
                setKind(e.target.value);
                setId('');
                setOther('');
              }}
            >
              {[
                ['attribute', 'Atributo'],
                ['skills', 'Perícias'],
                ['edge', 'Vantagem'],
                ['hindrance', 'Reduzir complicação'],
                ['reserve', 'Guardar progresso'],
              ].map(([k, t]) => (
                <option key={k} value={k}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          {kind !== 'reserve' && (
            <label className="field">
              Escolha
              <select
                aria-label="Escolha da melhoria"
                value={id}
                onChange={(e) => setId(e.target.value)}
              >
                <option value="">Escolha</option>
                {list.map(([k, n]) => (
                  <option key={k} value={k}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          )}
          {kind === 'skills' && (
            <label className="field">
              Segunda perícia, se aplicável
              <select value={other} onChange={(e) => setOther(e.target.value)}>
                <option value="">Nenhuma</option>
                {list
                  .filter(([k]) => k !== id)
                  .map(([k, n]) => (
                    <option key={k} value={k}>
                      {n}
                    </option>
                  ))}
              </select>
            </label>
          )}
        </>
      )}
      {preview && (
        <div role="status">
          {preview.ok ? (
            <>
              <strong>{preview.entry.title}</strong>
              <p>
                {preview.beforeRank} → {preview.afterRank} · Progresso {preview.from} → {preview.to}
              </p>
              <ul>
                {preview.entry.changes.map((x, n) => (
                  <li key={n}>{x.display}</li>
                ))}
              </ul>
              {preview.notes?.map((n) => (
                <p key={n}>{n}</p>
              ))}
            </>
          ) : (
            <p>{preview.message}</p>
          )}
        </div>
      )}
      <button
        disabled={disabled || revision == null || !preview?.ok}
        onClick={() => run('levelUp', { choice: decision, revision })}
      >
        Confirmar progresso
      </button>
    </div>
  );
}
function receiptText(kind,payload,data) {
  if(kind==='endTurn') return 'Fim do turno confirmado pelo Fantasy Grounds.';
  if(kind!=='action'||!/^([wsapd]):/.test(payload.id)) return 'Alteração confirmada pelo Fantasy Grounds.';
  const roll=data?.roll;
  if(!roll) return 'Ação confirmada. Resultado no Fantasy Grounds.';
  if(roll.damage!=null) return 'Dano: '+roll.damage+'.';
  const labels={failure:'Falha',success:'Sucesso',raise:'Ampliação',unknown:'Resultado no Fantasy Grounds'};
  return 'Total: '+roll.total+' · '+labels[roll.outcome]+'.';
}
function GameAction({ a, disabled, run }) {
  const [target, setTarget] = useState('');
  return (
    <article className="panel">
      <h3>{a.label || a.name || a.id}</h3>
      {a.description && <p>{a.description}</p>}
      {(a.requiresTarget || a.targets?.length > 0) && (
        <label className="field">
          Alvo
          <select value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="">{a.requiresTarget ? 'Escolha um alvo' : 'Sem alvo'}</option>
            {(a.targets || []).map((t) => (
              <option key={t.id} value={t.id}>
                {t.label || t.name || t.id}
              </option>
            ))}
          </select>
        </label>
      )}
      {a.enabled === false && <p>{a.reason || 'Ação indisponível neste momento.'}</p>}
      <button
        disabled={
          disabled ||
          a.enabled === false ||
          !a.id ||
          (a.requiresTarget && (!target || !a.targets?.some((t) => t.id === target)))
        }
        onClick={() =>
          run('action', {
            id: a.id,
            ...(target ? { targetId: target } : {}),
            ...(a.params ? { params: a.params } : {}),
            requestId: crypto.randomUUID(),
          })
        }
      >
        {a.label || a.name || a.id}
      </button>
    </article>
  );
}
function CombatTurn({combat, disabled, run}) {
  const [confirm, setConfirm] = useState(false);
  const [ended, setEnded] = useState(false);
  return <section className="panel">
    <h2>Iniciativa</h2>
    <ol>{combat.initiative.map((name, i) => <li key={i}>{name}</li>)}</ol>
    <p>{combat.myTurn ? 'Sua vez' : combat.active ? 'Vez de ' + combat.active : 'Aguardando combatente revelado'}</p>
    {combat.canEndTurn && !ended && (confirm ? <div className="row">
      <button disabled={disabled} onClick={async () => {
        setConfirm(false);
        const ok = await run('endTurn', {sessionId:combat.sessionId,turnId:combat.turnId,requestId:crypto.randomUUID()});
        if (ok) setEnded(true);
      }}>Confirmar fim do turno</button>
      <button onClick={() => setConfirm(false)}>Cancelar</button>
    </div> : <button disabled={disabled} onClick={() => setConfirm(true)}>Encerrar turno</button>)}
  </section>;
}
function DetailList({ ids, lookup, extra = () => '' }) {
  return ids.length ? (
    <ul>
      {ids.map((id) => {
        const i = lookup.get(id);
        return (
          <li key={id}>
            <details>
              <summary>
                {i?.name || id} {extra(id)}
              </summary>
              {i?.effect || i?.req || 'Sem descrição adicional.'}
            </details>
          </li>
        );
      })}
    </ul>
  ) : (
    <p>Nenhum.</p>
  );
}
export default function Sheet({ api, session, onNavigate }) {
  const [state, reload] = useQuery(api, 'sheet', true),
    [bridge] = useQuery(api, 'bridge', true),
    [combat] = useQuery(api, 'combat', true);
  const [busy, setBusy] = useState(false),
    [pending, setPending] = useState(null),
    [status, setStatus] = useState(''),
    lock = useRef(false);
  if (!state?.ok) return <Retry state={state} reload={reload} />;
  const data = state.data,
    s = data?.sheet;
  if (!s)
    return (
      <section className="panel">
        <h1>Ficha</h1>
        <p>O perfil ainda não tem ficha confirmada.</p>
        <button onClick={() => onNavigate('creation')}>Abrir criação</button>
      </section>
    );
  const connected = bridge?.ok === true && bridge.data?.connected === true,
    disabled =
      busy || pending || !connected || data.readOnly === true || Boolean(data.pendingRevision);
  async function run(kind, payload) {
    if (lock.current || disabled) return;
    lock.current = true;
    setBusy(true);
    try {
      const r = await api.command(kind, payload);
      if (r.pending) {
        setPending({kind,payload,sessionId:bridge.data.sessionId});
        setStatus(errorText(r));
      } else if (!r.ok) setStatus(errorText(r));
      else {
        setStatus(receiptText(kind,payload,r.data));
        reload();
        return true;
      }
    } catch (e) {
      setStatus(e.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function checkPending() {
    if (!pending || lock.current || !connected) return;
    if (pending.sessionId !== bridge.data.sessionId) {
      setPending(null);
      setStatus('A sessão anterior terminou sem recibo. Confira no FG antes de fazer outra ação.');
      reload();
      return;
    }
    if (!pending.payload.requestId) {
      // Sem identificador não há recibo a consultar: relê a ficha e devolve a decisão ao jogador.
      setPending(null);
      setStatus('Ficha consultada. Confira os valores antes de repetir.');
      reload();
      return;
    }
    lock.current=true;
    setBusy(true);
    try {
      const r=await api.command(pending.kind,pending.payload);
      if (!r.pending) setPending(null);
      setStatus(r.ok ? receiptText(pending.kind,pending.payload,r.data) : errorText(r));
      reload();
    } finally {
      lock.current=false;
      setBusy(false);
    }
  }
  async function checkRevision() {
    if (lock.current || !data.pendingRevision?.id || !connected) return;
    lock.current = true;
    setBusy(true);
    try {
      const r = await api.command('recheckSheet', { requestId: data.pendingRevision.id });
      setStatus(
        r.ok && !r.pending ? 'Rechecagem recebida. Consultando a revisão da mesa.' : errorText(r),
      );
      reload();
    } catch (e) {
      setStatus(e.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const metrics = playMetrics(s);
  const res = Array.isArray(data.resources) ? data.resources : [],
    actions = Array.isArray(data.actions) ? data.actions : [],
    race = book.races[s.race] || {};
  const gearRows = Object.entries(s.inventory || {}).filter(([, q]) => q > 0),
    hinds = { ...race.hinds, ...s.hinds },
    edges = [
      ...new Set([
        ...(race.edges || []),
        ...Object.keys(s.edges || {}).filter((id) => s.edges[id]),
      ]),
    ];
  const text = s.concept || s.background || '';
  const sections = [
    [
      'summary',
      'Resumo',
      <>
        <p>{text}</p>
        <h3>Valores da ficha</h3>
        <Pairs
          rows={[
            ['Movimentação', metrics.pace],
            ['Aparar', metrics.parry],
            [
              'Resistência',
              metrics.toughness + (metrics.armor ? ' (' + metrics.armor + ' de armadura)' : ''),
            ],
          ]}
        />
        <h3>Recursos</h3>
        {res.length ? (
          <div className="grid">
            {res.map((r) => (
              <article className="panel" key={r.kind}>
                <h4>{r.label || r.kind}</h4>
                <p>
                  {r.value ?? 'Não informado'}
                  {r.max != null ? ' / ' + r.max : ''}
                </p>
                {r.editable === true && Number.isFinite(r.value) && (
                  <div className="row">
                    {[-1, 1].map((delta) => (
                      <button
                        key={delta}
                        aria-label={(delta < 0 ? 'Reduzir ' : 'Aumentar ') + (r.label || r.kind)}
                        disabled={
                          disabled ||
                          (delta < 0 && r.value <= (r.min ?? 0)) ||
                          (delta > 0 && r.max != null && r.value >= r.max)
                        }
                        onClick={() => run('resource', { kind: r.kind, delta })}
                      >
                        {delta < 0 ? '−1' : '+1'}
                      </button>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <p>A mesa ainda não forneceu valores confirmados.</p>
        )}
        <h3>Atributos</h3>
        <Pairs rows={Object.entries(s.attrs || {}).map(([k, v]) => [k, die(v)])} />
        <h3>Perícias treinadas</h3>
        <Pairs
          rows={Object.entries(s.skills || {})
            .filter(([, v]) => v > 0)
            .map(([k, v]) => [k, die(v)])}
        />
      </>,
    ],
    [
      'actions',
      'Ações',
      actions.length ? (
        <div className="grid">
          {actions.map((a) => (
            <GameAction key={a.id} a={a} disabled={disabled} run={run} />
          ))}
        </div>
      ) : (
        <p>A ponte ainda não forneceu ações executáveis para esta ficha.</p>
      ),
    ],
    [
      'gear',
      'Equipamento',
      <>
        {gearRows.length ? (
          <ul>
            {gearRows.map(([id, q]) => {
              const item = gearMap.get(id);
              return (
                <li key={id}>
                  <details>
                    <summary>
                      {item?.name || id} × {q}
                    </summary>
                    <p>{item?.group}</p>
                    <Pairs
                      rows={Object.entries(item?.stats || {})}
                      empty="Sem estatísticas adicionais."
                    />
                  </details>
                </li>
              );
            })}
          </ul>
        ) : (
          <p>Sem equipamento registrado.</p>
        )}
        {s.gear && <p>{s.gear}</p>}
      </>,
    ],
    [
      'traits',
      'Vantagens e complicações',
      <>
        <h3>Vantagens</h3>
        <DetailList ids={edges} lookup={edgeMap} />
        <h3>Complicações</h3>
        <DetailList
          ids={Object.keys(hinds)}
          lookup={hindMap}
          extra={(id) => (hinds[id] === 2 ? '(Maior)' : '(Menor)')}
        />
      </>,
    ],
  ];
  if (s.arcane || s.selectedPowers?.length)
    sections.push([
      'powers',
      'Poderes',
      <>
        <p>{s.arcane}</p>
        <Pairs
          rows={(s.selectedPowers || []).map((id) => {
            const p = powerMap.get(id);
            return [
              p?.name || id,
              p ? p.pp + ' PP · ' + p.range + ' · ' + p.duration : 'Detalhes indisponíveis',
            ];
          })}
        />
      </>,
    ]);
  sections.push([
    'progress',
    'Progresso',
    <Progression
      key={data.id + ':' + data.revision}
      s={s}
      cap={data.levelUp}
      revision={data.revision}
      disabled={disabled}
      run={run}
    />,
  ]);
  return (
    <main className="stack player-sheet">
      <header>
        <h1>{s.name || 'Ficha em jogo'}</h1>
        <Portrait
          api={api}
          disabled={busy || pending || data.readOnly === true || !!data.pendingRevision}
        />
        <p>
          {race.name || s.race} · {rankName(s)} · {s.advances || 0} progresso(s)
        </p>
        <div className="row">
          <button
            disabled={busy || pending || data.readOnly === true || !!data.pendingRevision}
            onClick={() => onNavigate('creation')}
          >
            Editar ficha
          </button>
          <button onClick={() => onNavigate('map')}>Mapa e turno</button>
          <button onClick={() => onNavigate('ship')}>{data.shipId ? 'Meu navio' : 'Navios'}</button>
        </div>
      </header>
      <p className="status" role="status">
        {status ||
          (!connected
            ? 'Fantasy Grounds desconectado. A ficha está disponível para consulta.'
            : 'Fantasy Grounds conectado.')}
      </p>
      {(data.pendingRevision || data.readOnly) && (
        <section className="panel" role="status">
          <p>
            A versão anterior está em consulta. A nova revisão ainda aguarda confirmação no Fantasy
            Grounds.
          </p>
          {data.pendingRevision?.id && (
            <button disabled={busy || !connected} onClick={checkRevision}>
              Conferir revisão no FG
            </button>
          )}
        </section>
      )}
      {pending && (
        <div className="panel">
          <p>Confira a ficha confirmada antes de repetir uma operação.</p>
          <button disabled={!connected || busy} onClick={checkPending}>Consultar novamente</button>
        </div>
      )}
      {combat?.ok && combat.data?.initiative?.length > 0 && <CombatTurn
        key={combat.data.sessionId + '/' + combat.data.turnId} combat={combat.data} disabled={disabled} run={run} />}
      <Sections items={sections} />
    </main>
  );
}
