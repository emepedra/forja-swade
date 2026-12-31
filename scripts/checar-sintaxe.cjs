// Confere só a sintaxe (node --check) dos arquivos JavaScript versionados. Não altera nada.
const { execFileSync, spawnSync } = require('node:child_process');
const path = require('node:path');

const raiz = path.resolve(__dirname, '..');
const arquivos = execFileSync('git', ['ls-files', '-z', '*.js', '*.cjs', '*.mjs'], { cwd: raiz, encoding: 'utf8' })
  .split('\0')
  .filter(Boolean);

if (!arquivos.length) {
  console.error('Nenhum arquivo JavaScript encontrado.');
  process.exit(1);
}

const falhas = arquivos.filter(
  (arquivo) => spawnSync(process.execPath, ['--check', arquivo], { cwd: raiz, stdio: 'inherit' }).status !== 0
);

console.log(`Sintaxe: ${arquivos.length - falhas.length}/${arquivos.length} arquivos sem erro.`);
if (falhas.length) process.exit(1);
