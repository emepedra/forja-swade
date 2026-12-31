import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
// Garantia de fronteira: telas novas não podem reabrir os renderizadores nem escrever no Firebase.
for (const f of ['Creation', 'Sheet'])
  test(f + ' usa a API da mesa e não chama renderizador antigo ou banco direto', async () => {
    const url = new URL('../src/character/' + f + '.jsx', import.meta.url);
    const s = await readFile(url, 'utf8').catch(() => '');
    assert.match(s, /export default function/);
    assert.doesNotMatch(
      s,
      /firebase\/database|dangerouslySetInnerHTML|window\.Forja|index\.html|personagem\/criacao\.js/,
    );
    assert.match(s, /onNavigate/);
  });
