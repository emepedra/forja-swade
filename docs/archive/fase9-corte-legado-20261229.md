# Fase 9 — Corte das rotas legadas

D-F9-20261229 • 29/12/2026 • Pedra, pedido encaminhado por agy. Aprovado e implementado localmente sobre f77af5b.

- Menu sem manual, regras, consulta e finalização. A revisão mantém a finalização. Os três controles estáticos permanecem no DOM por compatibilidade.
- Envio ao FG (#exportFG) e PDF diretos. Backup fechado com XML (botão sem ID) e JSON de entrada e saída.
- Retrato clicável na primeira etapa pelo componente compartilhado de naval/panel.js.
- Pronto chama a renderização de #emJogo após sair da criação. Guia oculto na fase play.

## T-F9-20261229 • Codex, PC Windows, Node 26.15.1

Regressão por mudança de código. Node 24 não foi usado.

- A e B — node naval/build.cjs seguido de node naval/build.cjs --check, saída 0. Com NODE_OPTIONS=--test-isolation=none, node --test tests/*.test.cjs passou 417/417 nas duas execuções. B após corrigir o agrupamento e ajustar testes de navegador. Logs locais node_modules/fase9-inicial.log e node_modules/fase9-final.log.
- C — npm run test:criacao e test:trilhas bloqueados por EPERM no Chromium. Tentativa direta sem janela falhou no canal Mojo e na navegação. npm run test:ficha e test:e2e interrompidos no stage por ausência de firebase-app-compat.js. Logs locais node_modules/f9{c,t,f,e}.log.
- Sintaxe dos JS e dos quatro testes editados conferida. Os testes de navegador não foram validados pela suíte unitária.

Próximo passo antes de aceitar a ficha — repetir C com dependências e Chromium funcionais, testar export-advanced, header-mobile-browser e ux-player-access-browser, comparar referências e antes/depois em 390, 430, 686 e 1440. Assets, legibilidade, controles, funções e erros em execução pendentes. Sem aceite visual ou publicação.

## SHA256 dos arquivos locais

- index.html — c5a90693e567c9873565d3f69a842219cf619515f300fc39685c9ab9796813de
- naval/ficha.js — 13232939b74fa2d401fbdc9cb33931408484fc2e85553675ee796c67f80a6ddf
- naval/mobile-header.js — 3cdaf18b05674a7e4b47b8d4679bdedf38a25e054c81e7ace079de901fc6fd63
- naval/menu.css — bce027443c01656838a42492f63cfe63be0efbaef96446ab3e87985b0f7fd58b
- naval/panel.js — fb6c9578c3e66f0d58723cbc29d0690e450371fca30c4b418dd3965f9bd8afd2
- personagem/criacao.js — ad163f3ea34e03823b924451e3bd2f9032e98e884f9e9f9c53daadf4a988ada7
- personagem/em-jogo.js — f9f634b3e12b768d1396583ab8d0d2fe3750b399d11adc348b784bf941ab04f5
- personagem/uikit-criacao.css — 1ac082adde04b8d3e7ce5b38230387d5770189d2fccbbdd900cb177cbb5425a3
- tests/criacao-guiada.cjs — 85342f0824d6ea320c6430d6f4b0ce57da9f0d76b36484c002dcc13f746209ed
- tests/export-advanced.cjs — e878b6471c5882a2115c9db2ead23a9b3dbf25b162aaa170dfdb0c21986060d1
- tests/header-mobile-browser.cjs — 109bbf7ff8449fc253858652e00d5041af4eece4f19245200c8d2ed65ecebacd
- tests/ux-player-access-browser.cjs — e0c4ad751d4c5ff8728ea3ffd60ca494ad696f3e37802fa415baa45fc280dde0
