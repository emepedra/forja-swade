import { test } from 'node:test';
import assert from 'node:assert/strict';
const engine = await import('../src/character/model.mjs').catch((e) =>
  e.code === 'ERR_MODULE_NOT_FOUND' ? {} : Promise.reject(e),
);
function begin() {
  assert.equal(typeof engine.openDraft, 'function', 'falta o adaptador canônico');
  return engine.openDraft({ sheet: null, editing: false });
}
function change(s, d, unlocks) {
  const r = engine.choose(s, d, unlocks);
  assert.ok(r.legal, r.reasons?.[0]?.message);
  return r.sheet;
}
function full() {
  let s = begin();
  for (const [name, value] of Object.entries({ Agilidade: 8, Astúcia: 6, Espírito: 6, Vigor: 6 }))
    s = change(s, { type: 'attribute', name, value });
  for (const [name, value] of Object.entries({
    Lutar: 8,
    Atirar: 8,
    Navegar: 8,
    Furtividade: 6,
    Perceber: 6,
    Persuadir: 6,
  }))
    s = change(s, { type: 'skill', name, value });
  return { ...change(s, { type: 'edge', id: 'ambidestro' }), name: 'Marinheira de teste' };
}
test('catálogo e regras canônicas: personagem sintético completo', () => {
  const s = full();
  assert.equal(engine.review(s).complete, true);
  assert.equal(engine.review({ ...s, name: ' ' }).complete, false);
  assert.equal(engine.review(s).budget.skills.left, 0);
});
test('explica requisito sem gastar pontos e não oferece magia nem itens fora de época', () => {
  const s = begin();
  const bad = engine.choose(s, { type: 'edge', id: 'ambidestro' });
  assert.equal(bad.legal, false);
  assert.match(bad.reasons[0].message, /Agilidade/);
  assert.deepEqual(s.edges, {});
  for (const d of [
    { type: 'edge', id: 'antecedente-arcano' },
    { type: 'skill', name: 'Conjurar', value: 4 },
    { type: 'power', id: 'raio' },
    { type: 'race', race: 'elf' },
  ])
    assert.equal(engine.choose(s, d).legal, false);
  assert.ok(!engine.choices(s).gear.some((g) => g.name === 'Isqueiro'));
  assert.ok(engine.choices(s).skills.some((x) => x.name === 'Curar'));
  assert.ok(engine.choices(s, { arcane: true }).skills.some((x) => x.name === 'Conjurar'));
});
test('edição conserva id, recursos, revisões e histórico sem gastar progresso', () => {
  const s = {
    ...full(),
    phase: 'play',
    characterId: 'id-1',
    wounds: 2,
    advances: 1,
    advanceLog: [
      {
        version: 1,
        number: 1,
        rank: 0,
        kind: 'attribute',
        title: 'Aumentar Força',
        changes: [{ field: 'attrs', key: 'Força', before: 4, after: 6 }],
      },
    ],
  };
  s.attrs.Força = 6;
  const meta = { editing: true, id: 'id-1', revision: 'rev-2', sheet: s };
  const next = engine.openDraft(meta);
  assert.equal(engine.review(next).budget.attributes.left, 0);
  assert.equal(engine.choose(next, { type: 'attribute', name: 'Força', value: 8 }).legal, false);
  const payload = engine.draftPayload(meta, { ...next, name: 'Outro nome' });
  assert.equal(payload.id, 'id-1');
  assert.equal(payload.revision, 'rev-2');
  assert.equal(payload.sheet.advances, 1);
  assert.deepEqual(payload.sheet.advanceLog, s.advanceLog);
  assert.equal(payload.sheet.wounds, 2);
  assert.equal(payload.sheet.characterId, 'id-1');
  assert.equal(payload.sheet.phase, 'play');
});
test('prévia de avanço não altera a ficha e usa motor real', () => {
  const s = { ...full(), phase: 'play', advances: 0 };
  assert.equal(engine.previewAdvance(s, { kind: 'attribute', id: 'Força' }).entry.number, 1);
  assert.equal(s.advances, 0);
  assert.equal(engine.previewAdvance(s, { kind: 'skills', ids: ['Lutar', 'Lutar'] }).ok, false);
});
test('rascunho pode ser guardado offline, finalizar depende de ACK e da ponte', async () => {
  const sheet = full(),
    meta = { editing: false };
  const calls = [];
  const api = {
    command: async (k, p) => {
      calls.push([k, p]);
      return k === 'saveDraft' ? { ok: true } : { ok: false, pending: true };
    },
  };
  assert.equal((await engine.persist(api, 'saveDraft', meta, sheet, false)).ok, true);
  assert.equal((await engine.persist(api, 'submitSheet', meta, sheet, false)).ok, false);
  assert.equal(calls.length, 1);
  assert.equal((await engine.persist(api, 'submitSheet', meta, sheet, true)).pending, true);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[1][1].sheet.name, sheet.name);
  assert.equal(
    (
      await engine.persist(
        { command: async () => ({ ok: true, pending: true }) },
        'submitSheet',
        meta,
        sheet,
        true,
      )
    ).ok,
    false,
  );
});

test('uma edição não apaga correções da mesa feitas depois de um avanço', () => {
  const s = {
    ...full(),
    phase: 'play',
    advances: 1,
    advanceLog: [
      {
        version: 1,
        number: 1,
        rank: 0,
        kind: 'attribute',
        changes: [{ field: 'attrs', key: 'Força', before: 4, after: 6 }],
      },
    ],
  };
  s.attrs.Força = 8;
  const n = change(s, { type: 'hindrance', id: 'pobreza', level: 1 });
  assert.equal(n.attrs.Força, 8);
  assert.deepEqual(n.advanceLog, s.advanceLog);
});
test('confere ACK tardio pela identidade e pelo conteúdo exatos, sem repetir o envio', async () => {
  const q = { id: 'pedido', characterId: 'ficha', digest: 'revisao' },
    api = {
      query: async (k) => ({
        ok: true,
        data:
          k === 'draft'
            ? { submitted: q }
            : { id: 'ficha', revision: 'revisao', confirmedSubmission: q },
      }),
    };
  assert.equal((await engine.verifySubmission(api, q)).ok, true);
  assert.equal(
    (
      await engine.verifySubmission(
        { ...api, query: async () => ({ ok: true, data: { id: 'ficha', revision: 'outra' } }) },
        q,
      )
    ).ok,
    false,
  );
  assert.equal(
    (await engine.verifySubmission({ query: async () => ({ ok: true, data: {} }) }, null)).ok,
    false,
  );
});

test('confirmação canônica prepara o novo progresso sem sobrescrever a ficha em jogo', () => {
  const s = { ...full(), phase: 'play', advances: 0, wounds: 2 };
  assert.equal(typeof engine.confirmAdvance, 'function');
  const r = engine.confirmAdvance(s, { kind: 'attribute', id: 'Força' });
  assert.equal(r.ok, true);
  assert.equal(r.sheet.attrs.Força, 6);
  assert.equal(r.sheet.wounds, 2);
  assert.equal(r.sheet.advances, 1);
  assert.equal(r.sheet.advanceLog[0].number, 1);
  assert.equal(s.attrs.Força, 4);
  assert.equal(s.advances, 0);
});

test('explica a consequência em saldos reais e a relação atributo-perícia', () => {
  const s = begin(),
    n = change(s, { type: 'skill', name: 'Lutar', value: 6 });
  assert.equal(typeof engine.consequences, 'function');
  assert.deepEqual(engine.consequences(s, n), ['Pontos de perícia: 12 → 9']);
  const up = change(n, { type: 'attribute', name: 'Agilidade', value: 6 });
  assert.deepEqual(engine.consequences(n, up), [
    'Pontos de atributo: 5 → 4',
    'Pontos de perícia: 9 → 10',
  ]);
});

test('a pedido da pessoa, revalida o MESMO recibo após troca de sessão, sem reenviar a ficha', async () => {
  const q = {
    id: 'mesmo-pedido',
    characterId: 'mesma-ficha',
    digest: 'mesmos-campos',
    sessionId: 'sessão-1',
  };
  const calls = [];
  let checked = false;
  const api = {
    query: async () =>
      checked
        ? {
            ok: true,
            data: {
              id: q.characterId,
              revision: q.digest,
              confirmedSubmission: { ...q, sessionId: 'sessão-2' },
            },
          }
        : { ok: true, data: { readOnly: true, pendingRevision: q } },
    command: async (k, p) => {
      calls.push([k, p]);
      checked = true;
      return { ok: true };
    },
  };
  assert.equal((await engine.verifySubmission(api, q, { recheck: true })).ok, true);
  assert.deepEqual(calls, [['recheckSheet', { requestId: q.id }]]);
});
test('ficha mostra números derivados do mesmo motor usado no Fantasy Grounds', () => {
  const s = full();
  assert.equal(typeof engine.playMetrics, 'function');
  const n = engine.playMetrics(s);
  assert.equal(n.parry, 6);
  assert.equal(n.toughness, 5);
  assert.equal(n.pace, 6);
});

test('recibo renovado em outro dispositivo libera o mesmo pedido sem reenvio', async () => {
  const original = { id: 'pedido', characterId: 'ficha', digest: 'campos', sessionId: 'sessao-1' };
  const latest = { ...original, sessionId: 'sessao-2' },
    calls = [];
  const api = {
    query: async (k) => ({
      ok: true,
      data:
        k === 'draft'
          ? { confirmedSubmission: latest }
          : { id: latest.characterId, revision: latest.digest, confirmedSubmission: latest },
    }),
    command: async (k, p) => {
      calls.push([k, p]);
      throw Error('Não deve rechecagem nem reenvio');
    },
  };
  assert.equal((await engine.verifySubmission(api, original)).ok, true);
  assert.deepEqual(calls, []);
  const wrong = { ...latest, digest: 'outros-campos' };
  assert.equal(
    (
      await engine.verifySubmission(
        {
          query: async (k) => ({
            ok: true,
            data:
              k === 'draft'
                ? { confirmedSubmission: wrong }
                : { id: latest.characterId, revision: wrong.digest, confirmedSubmission: wrong },
          }),
        },
        original,
      )
    ).ok,
    false,
  );
});

test('rascunho carrega a revisão de concorrência própria, inclusive null para primeira gravação', () => {
  const s = begin();
  assert.equal(
    engine.draftPayload({ draftRevision: 123, revision: 'ficha' }, s).draftRevision,
    123,
  );
  assert.equal(engine.draftPayload({ draftRevision: null }, s).draftRevision, null);
  assert.equal(Object.hasOwn(engine.draftPayload({}, s), 'draftRevision'), false);
});
