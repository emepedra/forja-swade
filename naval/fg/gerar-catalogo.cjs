'use strict';
const fs = require('node:fs');
const path = require('node:path');
const catalog = require('../catalog.json');
const provis = require('../provisorios.json');
const output = path.join(__dirname, 'extension/scripts/mesa_pirata_catalogo.lua');

// ASCII no arquivo, UTF-8 nos valores. Escapes decimais tem sempre tres digitos.
function literal(v, depth = 0) {
  if (v === null) return 'nil';
  if (typeof v === 'string') return '"' + Array.from(Buffer.from(v), b =>
    b < 32 || b > 126 || b === 34 || b === 92 ? '\\' + String(b).padStart(3, '0') : String.fromCharCode(b)).join('') + '"';
  if (typeof v !== 'object') return String(v);
  const lines = Object.entries(v).map(([k, val]) => ' '.repeat(depth + 1) +
    (Array.isArray(v) ? '' : '[' + literal(k) + '] = ') + literal(val, depth + 1));
  return '{\n' + lines.join(',\n') + '\n' + ' '.repeat(depth) + '}';
}
function generate(check) {
  const data = '-- Gerado por naval/fg/gerar-catalogo.cjs\n' +
    'catalog = ' + literal(catalog) + '\nprovisorios = ' + literal(provis) + '\n';
  if (!check) fs.writeFileSync(output, data);
  else if (!fs.readFileSync(output).equals(Buffer.from(data, 'ascii'))) throw Error('Atualize o catalogo Lua com node naval/build.cjs');
}
module.exports = {generate,literal};
if (require.main === module) generate(process.argv.includes('--check'));
