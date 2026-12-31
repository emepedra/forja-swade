import React, { useEffect, useRef, useState } from 'react';
import {
  book,
  choices,
  consequences,
  choose,
  die,
  funds,
  openDraft,
  persist,
  requirements,
  review,
  verifySubmission,
} from './model.mjs';
import { errorText, Pairs, Retry, SearchList, Sections, useQuery } from './controls.jsx';
import Portrait from './Portrait.jsx';

function Trait({ name, value, description, onChange, attr, minimum = 0 }) {
  const options = [...new Set([0, 4, 6, 8, 10, 12, 14, 16, value])]
    .filter((x) => x >= minimum)
    .sort((a, b) => a - b);
  return (
    <>
      <label className="field">
        {name}
        <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
          {options.map((n) => (
            <option key={n} value={n}>
              {n ? die(n) : 'Sem treino'}
            </option>
          ))}
        </select>
      </label>
      {attr && <small>Ligada a {attr}</small>}
      <p>{description}</p>
    </>
  );
}
function Edge({ item, s, onPick }) {
  const [weapon, setWeapon] = useState(''),
    [skill, setSkill] = useState('Lutar'),
    [trait, setTrait] = useState('');
  const req = requirements(item.id),
    owned = Boolean(s.edges[item.id]),
    weaponReq = req.some((r) => r.type === 'weaponSkill'),
    traitReq = req.some((r) => ['traitAtMax', 'sameTrait'].includes(r.type));
  return (
    <>
      <h3>{item.name}</h3>
      <p>{item.effect}</p>
      <small>Requisitos: {item.req}</small>
      {!owned && weaponReq && (
        <>
          <label className="field">
            Arma escolhida
            <input value={weapon} onChange={(e) => setWeapon(e.target.value)} />
          </label>
          <label className="field">
            Perícia da arma
            <select value={skill} onChange={(e) => setSkill(e.target.value)}>
              {['Lutar', 'Atirar', 'Atletismo'].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
        </>
      )}
      {!owned && traitReq && (
        <label className="field">
          Característica
          <select value={trait} onChange={(e) => setTrait(e.target.value)}>
            <option value="">Selecione</option>
            {['attrs', 'skills'].flatMap((k) =>
              Object.keys(s[k]).map((n) => (
                <option key={k + '|' + n} value={k + '|' + n}>
                  {n}
                </option>
              )),
            )}
          </select>
        </label>
      )}
      <div>
        <button
          onClick={() =>
            onPick({
              type: 'edge',
              id: item.id,
              remove: owned,
              options: weaponReq
                ? { weaponName: weapon, weaponSkill: skill }
                : traitReq
                  ? { trait }
                  : undefined,
            })
          }
        >
          {owned ? 'Retirar' : 'Escolher'} {item.name}
        </button>
      </div>
    </>
  );
}
function Workshop({ api, meta, connected, onNavigate }) {
  const [s, setSheet] = useState(() => openDraft(meta)),
    [note, setNote] = useState(''),
    [busy, setBusy] = useState(false),
    [waiting, setWaiting] = useState(Boolean(meta.submitted)),
    guard = useRef(false);
  const u = connected ? meta.unlocks || {} : {},
    c = choices(s, u),
    report = review(s),
    budget = report.budget,
    f = funds(s);
  // O rascunho mantém a revisão pela qual começou; uma atualização ao vivo não substitui as escolhas locais.
  const revision = useRef(meta.revision).current;
  const draftRevision = useRef(meta.draftRevision);
  const changed = meta.revision !== revision;
  useEffect(() => {
    setNote('');
  }, [meta.id]);
  function pick(d) {
    const next = choose(s, d, u);
    if (!next.legal) {
      setNote(next.reasons.map((i) => i.message).join(' '));
      return;
    }
    setSheet(next.sheet);
    setNote(['Escolha alterada no rascunho.', ...consequences(s, next.sheet)].join(' '));
  }
  function field(k, v) {
    setSheet((prev) => ({ ...prev, [k]: v }));
    setNote('Alteração ainda não enviada.');
  }
  async function send(kind) {
    if (guard.current || waiting || (changed && kind !== 'cancelEdit')) return;
    guard.current = true;
    setBusy(true);
    try {
      const r =
        kind === 'cancelEdit'
          ? await api.command(kind, {
              id: meta.id,
              ...(draftRevision.current !== undefined
                ? { draftRevision: draftRevision.current }
                : {}),
            })
          : await persist(
              api,
              kind,
              {
                id: meta.id,
                editing: meta.editing,
                revision,
                ...(draftRevision.current !== undefined
                  ? { draftRevision: draftRevision.current }
                  : {}),
              },
              s,
              connected,
            );
      if (!r?.ok || r.pending) {
        if (r?.pending && kind === 'submitSheet') setWaiting(true);
        setNote(errorText(r));
        return;
      }
      if (kind === 'saveDraft') {
        // Somente o retorno da minha própria gravação autoriza trocar o token.
        // Atualizações de outros aparelhos não passam a valer para as edições locais.
        if (r.data && Object.hasOwn(r.data, 'draftRevision'))
          draftRevision.current = r.data.draftRevision;
        setNote(
          r.localOnly
            ? 'Rascunho salvo só neste aparelho. Conecte-se à mesa e salve novamente para guardar no servidor.'
            : 'Rascunho salvo. A ficha em jogo não mudou.',
        );
        return;
      }
      onNavigate('sheet');
    } catch (e) {
      setNote(e.message);
    } finally {
      guard.current = false;
      setBusy(false);
    }
  }
  async function verify() {
    if (guard.current) return;
    guard.current = true;
    setBusy(true);
    try {
      const r = await verifySubmission(api, meta.submitted, { recheck: connected });
      if (r.ok) {
        onNavigate('sheet');
        return;
      }
      setNote(errorText(r));
    } catch (e) {
      setNote(e.message);
    } finally {
      guard.current = false;
      setBusy(false);
    }
  }
  const publicGearIds = new Set(c.gear.map((x) => x.id)),
    gear = [
      ...c.gear,
      ...book.gear.filter((x) => !publicGearIds.has(x.id) && s.inventory[x.id] > 0),
    ];
  const id = (
    <div className="stack">
      <Portrait api={api} disabled={busy || waiting || changed} />
      <label className="field">
        Nome do personagem
        <input maxLength={80} value={s.name} onChange={(e) => field('name', e.target.value)} />
      </label>
      <label className="field">
        Conceito
        <textarea
          maxLength={500}
          value={s.concept || ''}
          onChange={(e) => field('concept', e.target.value)}
        />
      </label>
      {c.races.length ? (
        <label className="field">
          Ancestralidade
          <select value={s.race} onChange={(e) => pick({ type: 'race', race: e.target.value })}>
            {c.races.map(([k, r]) => (
              <option value={k} key={k}>
                {r.name}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p>Ancestralidade: {book.races[s.race]?.name || s.race}</p>
      )}
      {c.races.length > 0 && s.race === 'halfelf' && (
        <label>
          Herança
          <select
            value={s.heritage}
            onChange={(e) => pick({ type: 'race', race: s.race, heritage: e.target.value })}
          >
            <option value="human">Humana</option>
            <option value="elf">Élfica</option>
          </select>
        </label>
      )}
      {c.races.length > 0 && s.race === 'rakashan' && (
        <label>
          Raça inimiga
          <input
            value={s.enemyRace || ''}
            onChange={(e) => pick({ type: 'race', race: s.race, enemyRace: e.target.value })}
          />
        </label>
      )}
    </div>
  );
  const items = [
    ['identity', 'Identidade', id],
    [
      'attributes',
      'Atributos',
      <div className="grid">
        {c.attrs.map((n) => (
          <article key={n} className="panel">
            <Trait
              name={n}
              value={s.attrs[n]}
              minimum={4}
              description={book.catalog.attrDescriptions[n]}
              onChange={(value) => pick({ type: 'attribute', name: n, value })}
            />
          </article>
        ))}
      </div>,
    ],
    [
      'skills',
      'Perícias',
      <SearchList
        name="perícias"
        items={c.skills}
        selected={(k) => s.skills[k.name] > 0}
        render={(k) => (
          <Trait
            name={k.name}
            value={s.skills[k.name]}
            attr={k.attr}
            minimum={k.base}
            description={k.effect}
            onChange={(value) => pick({ type: 'skill', name: k.name, value })}
          />
        )}
      />,
    ],
    [
      'hindrances',
      'Complicações',
      <SearchList
        name="complicações"
        items={c.hinds}
        selected={(h) => s.hinds[h.id] > 0}
        render={(h) => (
          <>
            <label className="field">
              {h.name}
              <select
                value={s.hinds[h.id] || 0}
                onChange={(e) =>
                  pick({ type: 'hindrance', id: h.id, level: Number(e.target.value) })
                }
              >
                <option value={0}>Não escolhida</option>
                {h.levels.map((l) => (
                  <option key={l} value={l}>
                    {l === 2 ? 'Maior' : 'Menor'} (+{l})
                  </option>
                ))}
              </select>
            </label>
            <p>{h.effect}</p>
          </>
        )}
      />,
    ],
    [
      'edges',
      'Vantagens',
      <>
        <p>
          A escolha usa primeiro uma vantagem gratuita. Sem vaga gratuita, custa 2 pontos de
          complicação.
        </p>
        <SearchList
          name="vantagens"
          items={c.edges}
          selected={(e) => !!s.edges[e.id]}
          render={(e) => <Edge item={e} s={s} onPick={pick} />}
        />
      </>,
    ],
    [
      'gear',
      'Equipamento',
      <>
        <p>
          Saldo: ${f.left}. Total inicial: ${f.total}. Gasto: ${f.spent}.
        </p>
        <label className="field">
          Pontos de complicação usados para recursos extras
          <input
            type="number"
            min="0"
            max="4"
            value={s.money || 0}
            onChange={(e) => pick({ type: 'money', points: Number(e.target.value) })}
          />
        </label>
        <SearchList
          name="equipamento"
          items={gear}
          selected={(g) => s.inventory[g.id] > 0}
          render={(g) => (
            <>
              <h3>{g.name}</h3>
              <p>
                {g.group} · ${g.price} por unidade
              </p>
              <Pairs rows={Object.entries(g.stats || {})} empty="" />
              <label className="field">
                Quantidade de {g.name}
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={s.inventory[g.id] || 0}
                  onChange={(e) =>
                    pick({ type: 'gear', id: g.id, quantity: Number(e.target.value) })
                  }
                />
              </label>
            </>
          )}
        />
      </>,
    ],
  ];
  if (c.showPowers)
    items.push([
      'powers',
      'Poderes',
      <>
        <label className="field">
          Origem arcana
          <select
            disabled={!s.edges['antecedente-arcano'] || !c.released}
            value={s.arcane || ''}
            onChange={(e) => pick({ type: 'arcane', origin: e.target.value })}
          >
            <option value="">Sem origem</option>
            {['Magia', 'Milagres', 'Psiônicos', 'Ciência Estranha', 'Dom']
              .filter(c.origin)
              .map((k) => (
                <option key={k}>{k}</option>
              ))}
          </select>
        </label>
        <SearchList
          name="poderes"
          items={c.powers}
          selected={(p) => s.selectedPowers.includes(p.id)}
          render={(p) => (
            <>
              <h3>{p.name}</h3>
              <p>
                {p.pp} PP · Alcance: {p.range} · Duração: {p.duration}
              </p>
              <button
                onClick={() =>
                  pick({ type: 'power', id: p.id, remove: s.selectedPowers.includes(p.id) })
                }
              >
                {s.selectedPowers.includes(p.id) ? 'Retirar' : 'Escolher'} {p.name}
              </button>
            </>
          )}
        />
      </>,
    ]);
  return (
    <main className="stack">
      <header>
        <h1>{meta.editing ? 'Editar ficha' : 'Criar personagem'}</h1>
        <p>
          {meta.editing
            ? 'Editar não gasta progresso. A ficha em jogo só muda após confirmação.'
            : 'Comece pela categoria que quiser. As escolhas já feitas aparecem no saldo.'}
        </p>
      </header>
      <section className="panel">
        <h2>Saldo de criação</h2>
        {budget && (
          <p>
            Atributos: {budget.attributes.left} · Perícias: {budget.skills.left} · Pontos de
            complicação: {budget.hindrances.left} · Vantagens gratuitas:{' '}
            {budget.edges.free - budget.edges.usedFree} · Dinheiro: ${f.left}
          </p>
        )}
        {report.issues.length ? (
          <details>
            <summary>Ver pendências e avisos ({report.issues.length})</summary>
            <ul>
              {report.issues.map((i, n) => (
                <li key={n}>{i.message}</li>
              ))}
            </ul>
          </details>
        ) : (
          <p>Escolhas completas.</p>
        )}
      </section>
      <p className="status" role="status">
        {note ||
          (waiting
            ? 'Revisão pendente. Confira a confirmação antes de continuar.'
            : 'Edite uma escolha para ver o efeito aqui.')}
      </p>
      <fieldset
        disabled={busy || waiting || changed}
        style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}
      >
        <legend className="muted">Escolhas do personagem</legend>
        <Sections items={items} />
      </fieldset>
      <section className="panel stack">
        <p>
          {connected
            ? 'Fantasy Grounds conectado.'
            : 'Fantasy Grounds desconectado. O rascunho pode ser salvo.'}
        </p>
        {changed && (
          <p role="alert">
            A ficha mudou em outro aparelho. Consulte a ficha atual antes de editar novamente.
          </p>
        )}
        <div className="row">
          <button disabled={busy || waiting || changed} onClick={() => send('saveDraft')}>
            Salvar rascunho
          </button>
          <button
            className="primary"
            disabled={busy || waiting || changed || !connected || !report.complete}
            onClick={() => send('submitSheet')}
          >
            {meta.editing ? 'Confirmar edição no FG' : 'Concluir no FG'}
          </button>
          {meta.editing && (
            <button disabled={busy || waiting} onClick={() => send('cancelEdit')}>
              Descartar edição
            </button>
          )}
          {waiting && (
            <button disabled={busy} onClick={verify}>
              Conferir confirmação
            </button>
          )}
          {waiting && <button onClick={() => onNavigate('sheet')}>Consultar ficha em jogo</button>}
        </div>
      </section>
    </main>
  );
}
// Uma primeira importação sem recibo não é uma ficha nova. Mesmo depois de fechar
// o navegador ou entrar em outro aparelho, o pedido vindo da mesa deve ser conferido.
function PendingCreation({ api, request, connected, editing, onNavigate }) {
  const [busy, setBusy] = useState(false),
    [status, setStatus] = useState('');
  const lock = useRef(false);
  async function check() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const r = await verifySubmission(api, request, { recheck: connected });
      if (r.ok) {
        onNavigate('sheet');
        return;
      }
      setStatus(r.error || errorText(r));
    } catch (e) {
      setStatus(e.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <main className="stack">
      <h1>{editing ? 'Edição aguardando confirmação' : 'Criação aguardando confirmação'}</h1>
      <section className="panel stack">
        <p>
          Já existe um envio para este personagem. Ele não pode ser repetido enquanto não houver
          confirmação do Fantasy Grounds.
        </p>
        <p>
          {connected
            ? 'A ponte está conectada. Confira o pedido existente.'
            : 'A ponte está desconectada. O recibo pode ser consultado, mas a rechecagem exige conexão.'}
        </p>
        {status && (
          <p role="status" className="status">
            {status}
          </p>
        )}
        <div className="row">
          <button className="primary" disabled={busy} onClick={check}>
            Conferir confirmação
          </button>
          {editing && (
            <button disabled={busy} onClick={() => onNavigate('sheet')}>
              Consultar ficha em jogo
            </button>
          )}
        </div>
        <p>
          Se a rechecagem permanecer pendente, peça ao mestre para conferir o personagem na ponte.
        </p>
      </section>
    </main>
  );
}
const sameRequest = (a, b) =>
  Boolean(a?.id && a.id === b?.id && a.digest === b?.digest && a.characterId === b?.characterId);
export default function Creation({ api, session, onNavigate }) {
  const [draft, reload] = useQuery(api, 'draft', true),
    [bridge] = useQuery(api, 'bridge', true);
  const pending = useRef(null);
  const raw = draft?.data;
  const submitted = raw?.submitted || raw?.pendingRevision;
  if (submitted?.id)
    pending.current = {
      request: submitted,
      editing: raw.editing === true || pending.current?.editing === true,
    };
  // Se a outra sessão já confirmou o mesmo pedido, adota o novo recibo, mas não
  // muda a identidade nem o conteúdo conferidos. Nenhuma nova escrita é enviada.
  if (pending.current && sameRequest(pending.current.request, raw?.confirmedSubmission)) {
    pending.current = { ...pending.current, request: raw.confirmedSubmission };
  }
  if (pending.current)
    return (
      <PendingCreation
        key={pending.current.request.id}
        api={api}
        request={pending.current.request}
        editing={pending.current.editing}
        connected={bridge?.ok && bridge.data?.connected === true}
        onNavigate={onNavigate}
      />
    );
  if (!draft?.ok || !draft.data) return <Retry state={draft} reload={reload} />;
  if (draft.data.readOnly === true)
    return (
      <section className="panel stack">
        <h1>Edição indisponível</h1>
        <p>
          A versão publicada está disponível somente para consulta. A ponte ainda não liberou uma
          revisão editável.
        </p>
        <button onClick={() => onNavigate('sheet')}>Consultar ficha em jogo</button>
      </section>
    );
  if (draft.data.editing && !draft.data.sheet)
    return (
      <Retry
        state={{ error: 'A ficha original não carregou. Nenhuma alteração foi feita.' }}
        reload={reload}
      />
    );
  return (
    <Workshop
      key={session.uid + ':' + (draft.data.id || 'nova')}
      api={api}
      meta={draft.data}
      connected={bridge?.ok && bridge.data?.connected === true}
      onNavigate={onNavigate}
    />
  );
}
