const { chromium } = require('playwright');
const { existsSync } = require('node:fs');
const { join } = require('node:path');

async function audit() {
  const executablePath = process.env.CHROMIUM_PATH ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  const browser = await chromium.launch({ executablePath });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error));

    // Use o HTML do checkout em uma origem isolada, sem credenciais ou rede.
    const url = 'http://127.0.0.1/';
    await page.route('**/*', route => {
      switch (route.request().url()) {
        case url:
          return route.fulfill({ path: join(__dirname, '..', 'index.html'), contentType: 'text/html; charset=utf-8' });
        case url + 'naval/firebase-config.js':
          return route.fulfill({ body: 'window.FORJA_NAVAL_FIREBASE = null;', contentType: 'text/javascript' });
        default:
          return route.abort();
      }
    });

    await page.goto(url);
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
    for (const [screen, selector] of [['Personagens', '#attrs .wealth-attr'], ['Navios', '#navalPanel']]) {
      if (screen === 'Navios') {
        await page.click('#tabNavios');
        await page.getByText('Navio da tripulação', { exact: true }).first().waitFor({ timeout: 5000 });
      }
      await page.locator(selector).waitFor({ state: 'visible', timeout: 5000 });
      const { passes, violations, incomplete } = await page.evaluate(() => axe.run());
      if (!passes.length) throw new Error('Axe sem resultados em ' + screen);
      console.log(screen, '— regras aprovadas', passes.length, '| com falhas', violations.length,
        '| para revisão', incomplete.length);
      for (const { id, impact, nodes } of violations) {
        console.log(' ', id, impact, '— ocorrências', nodes.length, '| exemplo', nodes[0].target.join(' '));
      }
      if (violations.length && process.argv.includes('--strict')) process.exitCode = 1;
    }
    if (errors.length) throw new AggregateError(errors, 'Erros na aplicação');
  } finally {
    await browser.close();
  }
}

audit().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
