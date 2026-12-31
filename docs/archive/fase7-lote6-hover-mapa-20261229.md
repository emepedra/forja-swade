# Fase 7 · Lote 6, dicas e mapa

29/12/2026 · Codex · base local `9721373` da branch `agy/faxina-css-js-20261228`. Candidato local, sem publicação. Fonte das decisões D-F7 abaixo é o pedido de Pedra via agy nesta data. Detalhes de implementação escolhidos por Codex.

## D-F7-01 · Mapa

No painel local do Mestre, selecione o mapa e confira se a imagem inteira pode ser vista. **A imagem do FG não traz névoa de guerra — ligue só quando não houver salas secretas.** Para leitura automática, a ponte usa MP_MAP_DATA (diretório de dados) e MP_MAP_CAMPAIGN (nome da campanha). Para o Vault ou sem configuração, escolha antes um PNG, JPEG ou WebP local. Ative “Enviar imagem do mapa”. Limite mantido de 700.000 bytes, inclusive na leitura automática, para caber no campo da sala após base64.

Inicia desligado. GET /movimento/mapa-imagem?map=... exige painel ativo, cabeçalho X-MP-Painel e mapa autorizado. POST local com origem conferida permite action=on, upload ou off. Apenas um bitmap fica autorizado por vez. Para trocar, desligue e ligue novamente. A grade recebe mapImageUrl embutido pelo canal de movimento do jogador, sem depender de acesso ao localhost do Mestre. Desligar retira a imagem da grade, inclusive com movimento pendente. Não recolhe cópias já recebidas. Valem os limites de camadas da [Fase 6](fase6-mapa-imagem-auto-20261229.md).

## D-F7-02 · Arte

Molduras em nove fatias nos painéis e barras de Fantasia, anel de PP, fundo F10 preservado, brasão no login e cinco medalhões na ordem de shipSummary. Sem conversão de imagens ou revisão de desempenho.

## D-F7-03 · Dicas

Ficha em jogo e grade usam o catálogo local, glossário e resumos de regras em português. Os resumos complementares são paráfrases, sem conferência independente com o livro. Carisma é identificado como fora do padrão SWADE. POWERS fornece custo, alcance e duração quando falta descrição. Mouse ou foco de teclado mostram o texto. No toque use o termo ou o botão de ajuda separado da rolagem. Toque fora ou Escape fecha. Sem desfoque.

## Evidência de 29/12/2026

Codex, PC Windows, base acima com alterações identificadas pelos hashes abaixo. Repetir após alterações nas respectivas fontes.

- T-F7-01 · Node 24.24.0, FG simulado. `node naval/build.cjs`, `node naval/build.cjs --check` e `node naval/stage.cjs` passaram. Índice, nove PNG e F10 idênticos por SHA256 no stage local. Nenhum deploy.
- T-F7-02 · Mesmo ambiente. Com NODE_OPTIONS=--test-isolation=none, executar `node --test tests/*.test.cjs`. Primeira integração 416/416. Após incluir simulação C10, ampliar verificação da grade e ajustar o stage, 417/417, zero falhas, cancelamentos ou pulados. São 411 anteriores, dois novos de mapa e quatro de dicas. Saída local em node_modules/validacao7/final.log. A tentativa inicial isolada das dicas no Node 26 falhou ao criar processo (EPERM). Sem isolamento, 3/3 naquela revisão.
- T-F7-03 · Aceite visual bloqueado. Playwright em tests/criacao-guiada.cjs e tests/trilhas.cjs falhou com spawn EPERM. Chrome headless direto também recebeu acesso negado. AV01–AV13 e demais critérios visuais pendentes, sem capturas. Java e Firebase CLI indisponíveis no PATH para test:ficha e test:e2e. Repetir com navegador e emuladores disponíveis, comparar antes/depois em 390/430/686/1440 conforme critérios, conferir toque e rolagem no aparelho. Sem FG real ou celular físico. Não liberar para merge ou deploy.

## SHA256 dos arquivos locais


    dd83a55e93af4e9f77f5f69129195bd27c3454f654e762c496059030657fd118  index.html
    0f3004f90a3c5b5b056f9c90a6e9295c352ae9239c0a858e76e823a37ee1defc  naval/build.cjs
    e2be308570febd3f650a19d1b6f057a3566105c0f451bb49faa9e239986addcb  naval/stage.cjs
    d113868749d8b93ba625291d0c196526b008717d876f46a24a225f4fed716972  naval/lote6.css
    42d9816519758db106733a083a3b2ece0afcd233bdab10cf06198b176ec8ace8  naval/dicas-oficiais.js
    e2d1624bb18b6115603b5b0bcb4708f576daa93f2376967d2dad7f572f168d0a  naval/dicas-oficiais.css
    1438c7802ade14b1d73895ed16387f107588a634f20ccfe8b3de2fab5bd4f454  naval/fg-movimento-ui.js
    6dc5ec99a633b23721eaaf4670bd5d7e9daaa75a9512ffd5f899fc56f3a52c3a  naval/fg/celular.js
    db09415cfd89ae8ad6e2eee4505466ac16036a806738c2caea691889d8970f2d  naval/fg/mapa-imagem.cjs
    ef4b08074be18b2ba452008332e3c6e64e6144b48ad50a5cb2bf935cdeabd8c6  naval/fg/movimento.cjs
    cd5f031496ac05223e73b134323a4291d5b4ca268acb1c89574d4327a658183d  naval/fg/ponte.cjs
    249a5c5cde20ff26d75603d30e805c79edc471de87dd74b58828ca2aeef21d6d  tests/celular.test.cjs
    b014659b9630553befda5a8225da21b5731153397f4f00db682d56d07de42c80  tests/codex-fg-ponte.test.cjs
    5aa677a8b35519f27ec1aa07058416f361dbdccaa933a5ce1f14b87a59e8f5db  tests/mapa-imagem.test.cjs
    9eee7c5d0d152b2374774481bfbee5bd313f77b2861b7aedb3f0bbcc1781eb91  tests/movimento-grid.test.cjs
    19c68b0e2b53da5ec6417f0db0ab6f5e1ede0dd300cb09b245bd08823abf8033  tests/dicas-oficiais.test.cjs
