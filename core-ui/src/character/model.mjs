// Os módulos antigos abaixo só calculam regras ou traduzem dados: nenhum monta telas ou grava dados.
// No navegador os módulos UMD registram o motor global; em Node são CommonJS.
import * as numbersModule from '../../../personagem/ficha-fg.js';
import * as codecModule from '../../../naval/sheet.js';
import * as creationModule from '../../../personagem/creation-rules.js';
import * as progressModule from '../../../personagem/progresso.js';
import * as releaseModule from '../../../personagem/liberacao.js';
import catalog from '../../../catalogo.json' with { type: 'json' };
import races from '../../../racas.json' with { type: 'json' };
import powers from '../../../poderes.json' with { type: 'json' };
import gear from '../../../equipamentos.json' with { type: 'json' };

const unwrap = (m, name) => Reflect.get(m, 'default') || globalThis[name];
const creation = unwrap(creationModule, 'ForjaCreationRules');
const advancement = unwrap(progressModule, 'ForjaProgress');
const release = unwrap(releaseModule, 'ForjaLiberacao');
const rules = creation.createRules({ catalog, races, powers, gear });
const progress = advancement.createProgress({ catalog, rules });
const visibility = release.createVisibility(catalog, rules);
export const book = { catalog, races, powers, gear, ranks: creation.RANKS };
const numbers = unwrap(numbersModule, 'ForjaFichaFG').createFG({
  catalog,
  races,
  powers,
  gear,
}).numbers;
const codec = unwrap(codecModule, 'ForjaSheet');
export const playMetrics = (sheet) => numbers(codec.flatten(sheet));
export const die = advancement.die;
export const rankName = (s) => creation.RANKS[advancement.rankOf(s.advances || 0)];
export const previewAdvance = (s, d) => progress.preview(s, d);
export const funds = (s) => rules.funds(s);
export const requirements = (id) => rules.requirements(id) || [];
export const openDraft = (meta) => {
  if (meta?.editing && !meta?.sheet)
    throw Error('A ficha de origem não foi carregada. Reabra a ficha antes de editar.');
  const initial = rules.initialSheet(),
    s = meta?.sheet || {};
  return {
    ...initial,
    ...s,
    attrs: { ...initial.attrs, ...s.attrs },
    skills: { ...initial.skills, ...s.skills },
    name: s.name || '',
    concept: s.concept || '',
  };
};
const denied = (message) => ({ legal: false, sheet: null, reasons: [{ message }] });
const historyKey = (d) =>
  ({
    attribute: ['attrs', d.name],
    skill: ['skills', d.name],
    edge: ['edges', d.id],
    hindrance: ['hinds', d.id],
  })[d.type];
// A base da criação é separada das melhorias já ganhas, para não cobrá-las duas vezes.
function basis(s) {
  if (s.phase !== 'play') return s;
  if ((s.advances || 0) !== (s.advanceLog?.length || 0))
    throw Error(
      'Parte dos progressos não tem histórico. As escolhas de criação precisam ser conferidas pelo mestre.',
    );
  return { ...progress.creationBasis(s), phase: 'creation' };
}
export function choices(s, unlocks = {}) {
  const v = visibility.view(s, { online: true, unlocks });
  const allowedGear = release.availableGear(gear, {
    offEraEquipment: () => unlocks.offEraEquipment === true,
  });
  return {
    attrs: catalog.attrs,
    skills: catalog.skills.filter((k) => v.skill(k.name)),
    hinds: catalog.hinds,
    edges: catalog.edges.filter((e) => v.edge(e.id)),
    powers: powers.filter((p) => v.power(p.id)),
    showPowers: v.showPowers,
    released: v.released,
    gear: allowedGear,
    races: unlocks.races === true ? Object.entries(races) : [],
    origin: v.origin,
  };
}
export function review(s) {
  const named = Boolean(s.name?.trim()),
    issues = [];
  if (!named) issues.push({ severity: 'pending', message: 'Dê um nome ao personagem.' });
  let b;
  try {
    b = basis(s);
  } catch (e) {
    return {
      complete: false,
      budget: null,
      issues: [{ severity: 'error', message: e.message }, ...issues],
    };
  }
  const r = rules.check(b);
  // Confere também a ficha em jogo: retirar uma exigência não pode invalidar um avanço.
  if (s.phase === 'play') {
    for (const i of rules
      .check(s, { rank: advancement.rankOf(s.advances || 0) })
      .issues.filter((i) => i.severity === 'error'))
      if (!r.issues.some((j) => i.code === j.code && i.target === j.target)) issues.push(i);
  }
  return { ...r, complete: r.complete && !issues.length, issues: [...issues, ...r.issues] };
}
export function choose(s, d, u = {}) {
  const v = visibility.view(s, { online: true, unlocks: u });
  if (
    (d.type === 'race' && u.races !== true) ||
    (d.type === 'arcane' && !v.released) ||
    (d.type === 'power' && !d.remove && !v.released) ||
    (d.type === 'skill' &&
      !v.released &&
      d.value > (s.skills[d.name] || 0) &&
      !visibility.view({}, {}).skill(d.name)) ||
    (d.type === 'edge' && !d.remove && !v.edge(d.id))
  )
    return denied('Esta escolha ainda não foi liberada pelo mestre.');
  if (d.type === 'gear' && d.quantity > (s.inventory[d.id] || 0)) {
    const item = gear.find((x) => x.id === d.id);
    if (!item || !release.gearAllowed(item, { offEraEquipment: () => u.offEraEquipment === true }))
      return denied('Equipamento fora da época da campanha.');
  }
  const key = historyKey(d),
    log = s.advanceLog || [];
  if (
    s.phase === 'play' &&
    key &&
    log.some((e) => e.changes?.some((p) => p.field === key[0] && p.key === key[1]))
  )
    return denied(
      'Este valor já foi alterado por um progresso. A edição não sobrescreve o histórico.',
    );
  let base;
  try {
    base = basis(s);
  } catch (e) {
    return denied(e.message);
  }
  const r = rules.decide(base, d);
  if (!r.legal || s.phase !== 'play') return r;
  // Reaplica os valores históricos exatamente como estavam, preservando identidade e recursos.
  const next = { ...s, ...r.sheet, phase: s.phase };
  for (const e of log)
    for (const p of e.changes) {
      next[p.field] = { ...next[p.field] };
      if (!Object.hasOwn(s[p.field] || {}, p.key)) delete next[p.field][p.key];
      else next[p.field][p.key] = s[p.field][p.key];
    }
  const errors = rules.newErrors(s, next, { rank: advancement.rankOf(s.advances || 0) });
  return errors.length
    ? { legal: false, reasons: errors, sheet: null }
    : { legal: true, reasons: [], sheet: next };
}
export function draftPayload(meta, sheet) {
  return {
    sheet,
    ...(meta.id != null ? { id: meta.id } : {}),
    ...(meta.revision != null ? { revision: meta.revision } : {}),
    ...(Object.hasOwn(meta, 'draftRevision') ? { draftRevision: meta.draftRevision } : {}),
  };
}
export async function persist(api, kind, meta, sheet, connected) {
  if (kind === 'submitSheet') {
    if (!connected)
      return {
        ok: false,
        error: 'O Fantasy Grounds está desconectado. Você ainda pode salvar o rascunho.',
      };
    if (!review(sheet).complete)
      return { ok: false, error: 'Resolva as pendências antes de confirmar.' };
    if (meta.editing && (meta.id == null || meta.revision == null))
      return { ok: false, error: 'A identificação ou revisão da ficha não foi confirmada.' };
  }
  const r = await api.command(kind, draftPayload(meta, sheet));
  return r?.pending ? { ...r, ok: false } : r;
}

// Observar um recibo tardio nunca reenvia o comando: evita duplicar a ficha ou sua revisão.
export async function verifySubmission(api, known, { recheck = false } = {}) {
  let q = known;
  if (!q) {
    const d = await api.query('draft');
    if (!d.ok) return d;
    q = d.data?.submitted || d.data?.confirmedSubmission;
  }
  let r = await api.query('sheet');
  let renewed = false;
  const pending = r.data?.pendingRevision;
  // A rechecagem só identifica o recibo anterior; nunca manda uma ficha nem pede importação.
  if (
    recheck &&
    q?.id &&
    ((r.pending && !r.data) ||
      (pending?.id === q.id &&
        pending.digest === q.digest &&
        pending.characterId === q.characterId))
  ) {
    const result = await api.command('recheckSheet', { requestId: q.id });
    if (!result.ok || result.pending) return { ...result, ok: false };
    renewed = true;
    r = await api.query('sheet');
  }
  if (!r.ok) return r;
  const receipt = r.data?.confirmedSubmission;
  // O servidor só expõe confirmedSubmission quando o recibo e o conteúdo casam.
  // Uma segunda consulta autentica a substituição da sessão por outro aparelho.
  if (
    !renewed &&
    q?.id &&
    q.id === receipt?.id &&
    q?.digest === receipt?.digest &&
    q?.characterId === receipt?.characterId &&
    q?.sessionId !== receipt?.sessionId
  ) {
    const d = await api.query('draft');
    const current = d.data?.confirmedSubmission;
    if (
      d.ok &&
      current?.id === q.id &&
      current.digest === q.digest &&
      current.characterId === q.characterId &&
      current.sessionId === receipt.sessionId
    )
      renewed = true;
  }
  if (
    !q?.id ||
    !q.digest ||
    !q.characterId ||
    r.data?.id !== q.characterId ||
    r.data?.revision !== q.digest ||
    receipt?.id !== q.id ||
    receipt?.digest !== q.digest ||
    receipt?.characterId !== q.characterId ||
    (!renewed && receipt?.sessionId !== q.sessionId)
  )
    return { ok: false, pending: true };
  return { ok: true, data: r.data };
}

// Produz uma proposta local; somente o adaptador, depois da aprovação da mesa,
// pode efetivar esta mudança e apresentar a ficha como atualizada.
export const confirmAdvance = (s, choice) => progress.confirm(s, choice);

// Compara saldos calculados pelo motor. A interface não repete a fórmula de custo:
// subir um atributo, por exemplo, pode devolver pontos de uma perícia já comprada.
export function consequences(before, after) {
  const snapshot = (s) => {
    const b = rules.budget(basis(s));
    return {
      'Pontos de atributo': b.attributes.left,
      'Pontos de perícia': b.skills.left,
      'Pontos de complicação': b.hindrances.left,
      'Vantagens gratuitas': b.edges.free - b.edges.usedFree,
      'Dinheiro disponível': rules.funds(s).left,
    };
  };
  const a = snapshot(before),
    b = snapshot(after);
  return Object.keys(a)
    .filter((k) => a[k] !== b[k])
    .map((k) => k + ': ' + a[k] + ' → ' + b[k]);
}
