import { copyFileSync, existsSync, mkdirSync, readFileSync, symlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';

// DesignLang 13 procura o padrão *-design-tokens.json ao iniciar.
const outputDir = join(import.meta.dirname, 'node_modules', '.cache', 'forja');
mkdirSync(outputDir, { recursive: true });
copyFileSync(join(import.meta.dirname, 'design-tokens.json'), join(outputDir, 'atlas-design-tokens.json'));

// O MCP não aceita executablePath. No Linux da nuvem, use o Chromium
// disponível em um cache próprio do projeto, sem baixar outro navegador.
if (!process.env.PLAYWRIGHT_BROWSERS_PATH && process.arch === 'x64' && existsSync('/usr/bin/chromium')) {
  const { browsers } = JSON.parse(readFileSync(new URL('./node_modules/playwright-core/browsers.json', import.meta.url)));
  const { revision } = browsers.find(b => b.name === 'chromium-headless-shell');
  const shell = join(outputDir, 'chromium_headless_shell-' + revision, 'chrome-headless-shell-linux64', 'chrome-headless-shell');
  mkdirSync(dirname(shell), { recursive: true });
  if (!existsSync(shell)) symlinkSync('/usr/bin/chromium', shell);
  process.env.PLAYWRIGHT_BROWSERS_PATH = outputDir;
}

const { run } = await import('designlang/mcp');
await run({ outputDir });
