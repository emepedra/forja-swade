// Fronteira arquitetural: as regras puras do navio não podem depender de tela (DOM) nem de Firebase.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

for (const nome of ['model.js', 'regras-navio.js']) {
  const fonte = fs.readFileSync(path.join(__dirname, '..', 'naval', nome), 'utf8');

  // Confere o texto inteiro, comentários inclusive: filtrar comentários por regex deixava código passar.
  test(`${nome} não usa DOM, Firebase nem outros módulos`, () => {
    for (const proibido of [/\bwindow\b/, /\bdocument\b/, /firebase/i, /\brequire\s*\(/, /\bimport\b/]) {
      assert.doesNotMatch(fonte, proibido);
    }
  });

  test(`${nome} carrega sem window, document ou firebase`, () => {
    const module = { exports: {} };
    vm.runInNewContext(fonte, { module }, { filename: nome });
    assert.ok(Object.keys(module.exports).length > 0);
  });
}
