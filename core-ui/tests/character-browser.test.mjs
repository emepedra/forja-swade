import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';

// Exercita os componentes reais. Só o transporte é substituído, com dados fictícios:
// nenhum SDK, perfil privado, banco de produção ou janela do FG é aberto.
const root = fileURLToPath(new URL('..', import.meta.url));
const entry = resolve(root, 'character-smoke-entry.jsx').replaceAll('\\', '/');
const script = `
import React from 'react';import {createRoot} from 'react-dom/client';
import Creation from '/src/character/Creation.jsx';import Sheet from '/src/character/Sheet.jsx';
import {openDraft} from '/src/character/model.mjs';import '/src/styles.css';
const s=openDraft({sheet:null,editing:false});Object.assign(s,{name:'Marinheira fictícia',attrs:{...s.attrs,Agilidade:8,Astúcia:6,Espírito:6,Vigor:6},skills:{...s.skills,Lutar:8,Atirar:8,Navegar:8,Furtividade:6,Perceber:6,Persuadir:6},edges:{ambidestro:'free'}});
const params=new URLSearchParams(location.search);window.calls=[];const online=params.has('online'),edit=params.has('edit');const meta={id:edit?'s-ficticia':null,revision:edit?'revisao-A':null,editing:edit,sheet:edit?{...s,phase:'play',characterId:'s-ficticia',wounds:2,advances:0}:s};
const initialRequest={id:'primeiro-pedido',characterId:'primeira-ficha',digest:'primeiro-digest',sessionId:'sessao-anterior'};let confirmed=false;
const queryFirst=k=>k==='draft'?{ok:true,data:confirmed?{id:initialRequest.characterId,revision:initialRequest.digest,sheet:{...s,phase:'play'},editing:true,confirmedSubmission:{...initialRequest,sessionId:'sessao-nova'}}:{sheet:null,editing:false,submitted:initialRequest}}:k==='sheet'?confirmed?{ok:true,data:{id:initialRequest.characterId,revision:initialRequest.digest,sheet:{...s,phase:'play'},confirmedSubmission:{...initialRequest,sessionId:'sessao-nova'}}}:{ok:false,pending:true}:null;
const api={async query(k){if(k==='portrait'){const r=await fetch('/__portrait',{cache:'no-store'});const stored=await r.json();return {ok:true,data:stored?{ref:stored.url,blob:await (await fetch(stored.url,{cache:'no-store'})).blob()}:null}}const first=params.has('first-pending')&&queryFirst(k);if(first)return first;return {ok:true,data:k==='draft'?params.has('read-only')?{...meta,readOnly:true}:meta:k==='combat'&&online?{initiative:['PJ'],active:'PJ',myTurn:true,canEndTurn:true,sessionId:'s',turnId:'1:pc'}:k==='bridge'?{connected:online}:k==='sheet'?{id:'s-ficticia',revision:'revisao-A',readOnly:params.has('pending'),pendingRevision:params.has('pending')?{id:'pedido-ficticio'}:null,sheet:{...s,phase:'play'},levelUp:{allowed:online},resources:[{kind:'wounds',label:'Ferimentos',value:2,max:3}],actions:[{id:'s:Lutar',label:'Lutar',enabled:true}]}:null}},subscribe(k,p,cb){if(k==='draft')window.pushDraft=patch=>cb({ok:true,data:{...meta,...patch}});return ()=>{}},async command(k,p){if(k==='uploadPortrait'){window.calls.push({k,type:p.file?.type,size:p.file?.size});if(params.has('portrait-fail'))return {ok:false,error:'Falha sintética de armazenamento'};const r=await fetch('/__portrait',{method:'POST',body:p.file});return {ok:r.ok}}window.calls.push({k,p});if(k==='saveDraft'&&!online)return {ok:true,localOnly:true};if(params.has('first-pending')&&k==='recheckSheet'){confirmed=true;return {ok:true}}return k==='submitSheet'&&edit?{ok:false,pending:true}:{ok:true}}};
const Component=params.has('sheet')?Sheet:Creation;createRoot(document.getElementById('root')).render(React.createElement(Component,{api,session:{uid:'sintetico',role:'player',profileId:'teste'},onNavigate:route=>window.dest=route}));
`;
test(
  'navegador: criação, edição com ACK pendente, nível bloqueado e prévia real',
  { timeout: 120000 },
  async (t) => {
    let savedPortrait = null,
      portraitRevision = 0;
    const server = await createServer({
      root,
      configFile: false,
      cacheDir: resolve(root, 'node_modules/.vite-character-test'),
      esbuild: { jsx: 'automatic' },
      resolve: { dedupe: ['react', 'react-dom'] },
      optimizeDeps: {
        noDiscovery: true,
        include: ['react', 'react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
      },
      logLevel: 'error',
      server: {
        host: '127.0.0.1',
        port: 0,
        strictPort: false,
        fs: { allow: [resolve(root, '..')] },
      },
      plugins: [
        {
          name: 'tela-sintetica',
          resolveId(id) {
            return id === '/character-smoke-entry.jsx' ? entry : null;
          },
          load(id) {
            return id === entry ? script : null;
          },
          configureServer(server) {
            server.middlewares.use((req, res, next) => {
              const route = req.url?.split('?')[0];
              if (route === '/__portrait') {
                if (req.method === 'POST') {
                  const chunks = [];
                  req.on('data', (chunk) => chunks.push(chunk));
                  req.on('end', () => {
                    savedPortrait = Buffer.concat(chunks);
                    portraitRevision++;
                    res.end('ok');
                  });
                  return;
                }
                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify(
                    savedPortrait
                      ? {
                          url:
                            'http://127.0.0.1:' +
                            req.socket.localPort +
                            '/__portrait.png?v=' +
                            portraitRevision,
                        }
                      : null,
                  ),
                );
                return;
              }
              if (route === '/__portrait.png' && savedPortrait) {
                res.setHeader('Content-Type', 'image/png');
                res.end(savedPortrait);
                return;
              }
              if (route !== '/__character') return next();
              res.setHeader('Content-Type', 'text/html');
              res.end(
                '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/character-smoke-entry.jsx"></script>',
              );
            });
          },
        },
      ],
    });
    t.after(() => server.close());
    await server.listen();
    const opts = { headless: true };
    if (!existsSync(chromium.executablePath())) {
      const exe = [
        process.env.PROGRAMFILES + '/Google/Chrome/Application/chrome.exe',
        '/usr/bin/chromium',
        '/usr/bin/google-chrome',
      ].find(existsSync);
      if (exe) opts.executablePath = exe;
    }
    const browser = await chromium.launch(opts);
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }),
      errors = [];
    page.on('pageerror', (e) => {
      errors.push(e.message);
      console.error('Erro na tela sintética:', e.message);
    });
    page.setDefaultTimeout(12000);
    const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/__character';
    await page.goto(url);
    await page.getByRole('tab', { name: 'Vantagens', exact: true }).click();
    await page.getByLabel('Buscar em vantagens').fill('arcano');
    assert.equal(
      await page.getByRole('heading', { name: 'Antecedente Arcano', exact: true }).count(),
      0,
    );
    assert.ok(await page.getByRole('button', { name: 'Concluir no FG' }).isDisabled());
    await page.getByRole('button', { name: 'Salvar rascunho' }).click();
    await page.waitForFunction(() => window.calls.some((c) => c.k === 'saveDraft'));
    await page.getByText(/só neste aparelho/i).waitFor();
    assert.equal(await page.evaluate(() => window.dest), undefined);
    await page.goto(url + '?online');
    await page.getByLabel('Nome do personagem').fill('Nome local não salvo');
    await page.evaluate(() => window.pushDraft?.({ unlocks: { arcane: true } }));
    await page.getByRole('tab', { name: 'Poderes', exact: true }).waitFor();
    assert.equal(await page.getByLabel('Nome do personagem').inputValue(), 'Nome local não salvo');
    await page.evaluate(() => window.pushDraft?.({ unlocks: { arcane: false } }));
    await page.getByRole('tab', { name: 'Poderes', exact: true }).waitFor({ state: 'detached' });
    await page.getByRole('button', { name: 'Concluir no FG' }).click();
    await page.waitForFunction(() => window.dest === 'sheet');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(url + '?online&edit');
    await page.getByLabel('Nome do personagem').fill('Novo nome fictício');
    await page.getByRole('button', { name: 'Confirmar edição no FG' }).click();
    await page.getByText(/Aguardando confirmação/).waitFor();
    assert.deepEqual(
      await page.evaluate(() => [
        window.dest ?? null,
        window.calls[0].p.id,
        window.calls[0].p.revision,
        window.calls[0].p.sheet.wounds,
      ]),
      [null, 's-ficticia', 'revisao-A', 2],
    );
    assert.ok(await page.getByRole('button', { name: 'Confirmar edição no FG' }).isDisabled());
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.equal(await page.getByRole('tab').count(), 0);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(url + '?sheet');
    await page.getByRole('tab', { name: 'Progresso' }).click();
    await page.getByText(/Progresso indisponível/).waitFor();
    await page.getByRole('button', { name: 'Editar ficha' }).click();
    await page.waitForFunction(() => window.dest === 'creation');
    await page.goto(url + '?sheet&online&pending');
    await page.getByText(/A versão anterior está em consulta/).waitFor();
    assert.ok(await page.getByRole('button', { name: 'Editar ficha' }).isDisabled());
    await page.getByRole('tab', { name: 'Ações', exact: true }).click();
    assert.ok(await page.getByRole('button', { name: 'Lutar', exact: true }).isDisabled());
    await page.getByRole('button', { name: 'Conferir revisão no FG' }).click();
    await page.waitForFunction(() =>
      window.calls.some((c) => c.k === 'recheckSheet' && c.p.requestId === 'pedido-ficticio'),
    );
    await page.goto(url + '?sheet&online');
    await page.getByRole('tab', { name: 'Progresso' }).click();
    await page.getByLabel('Escolha da melhoria', { exact: true }).selectOption('Força');
    await page.getByText('Aumentar Força').waitFor();
    assert.equal(await page.evaluate(() => window.calls.length), 0);
    await page.getByRole('button', { name: 'Confirmar progresso' }).click();
    await page.waitForFunction(() =>
      window.calls.some(
        (c) => c.k === 'levelUp' && c.p.choice.id === 'Força' && c.p.revision === 'revisao-A',
      ),
    );
    await page.setViewportSize({width:390,height:844});
    const end = page.getByRole('button',{name:'Encerrar turno'});
    assert.ok((await end.boundingBox()).height >= 44);
    await end.click();
    assert.equal(await page.evaluate(()=>window.calls.some(c=>c.k==='endTurn')),false);
    await page.getByRole('button',{name:'Confirmar fim do turno'}).click();
    await page.getByText('Fim do turno confirmado pelo Fantasy Grounds.').waitFor();
    const turn=await page.evaluate(()=>window.calls.find(c=>c.k==='endTurn').p);
    assert.ok(turn.requestId && turn.turnId==='1:pc' && turn.sessionId==='s');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.goto(url + '?online&first-pending');
    await page.getByRole('heading', { name: 'Criação aguardando confirmação' }).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Concluir no FG' }).count(), 0);
    assert.equal(await page.getByRole('button', { name: 'Salvar rascunho' }).count(), 0);
    await page.reload();
    await page.getByRole('button', { name: 'Conferir confirmação' }).click();
    await page.waitForFunction(() => window.dest === 'sheet');
    assert.deepEqual(await page.evaluate(() => window.calls), [
      { k: 'recheckSheet', p: { requestId: 'primeiro-pedido' } },
    ]);
    await page.goto(url + '?online&edit&read-only');
    await page.getByText(/somente para consulta/).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Confirmar edição no FG' }).count(), 0);
    assert.equal(await page.getByRole('button', { name: 'Salvar rascunho' }).count(), 0);
    await page.goto(url + '?online&portrait-fail');
    const input = page.getByLabel('Escolher arquivo para retrato');
    const svg = {
      name: 'sintetico.svg',
      mimeType: 'image/svg+xml',
      buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
    };
    const png = {
      name: 'sintetico.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jANsAAAAASUVORK5CYII=',
        'base64',
      ),
    };
    await input.setInputFiles(svg);
    await page.getByText(/Formato de imagem não aceito/).waitFor();
    assert.equal(await page.evaluate(() => window.calls.length), 0);
    await input.setInputFiles(png);
    await page.getByText('Falha sintética de armazenamento').waitFor();
    assert.equal(await page.getByRole('img', { name: 'Retrato do personagem' }).count(), 0);
    await page.goto(url + '?online');
    await page.getByLabel('Escolher arquivo para retrato').setInputFiles(png);
    await page.getByRole('img', { name: 'Retrato do personagem' }).waitFor();
    assert.equal(portraitRevision, 1);
    const other = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await other.goto(url + '?online&sheet');
    await other.getByRole('img', { name: 'Retrato do personagem' }).waitFor();
    const oldImage = await other
      .getByRole('img', { name: 'Retrato do personagem' })
      .getAttribute('src');
    assert.match(oldImage, /^blob:/);
    await other.getByLabel('Escolher arquivo para retrato').setInputFiles(png);
    await other.waitForFunction((old) => {
      const src = document.querySelector('img[alt="Retrato do personagem"]')?.src;
      return src?.startsWith('blob:') && src !== old;
    }, oldImage);
    await other.reload();
    await other.getByRole('img', { name: 'Retrato do personagem' }).waitFor();
    assert.equal(portraitRevision, 2);
    assert.deepEqual(errors, []);
  },
);
