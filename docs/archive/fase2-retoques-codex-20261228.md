# Mesa Pirata | Retoques de 28/12/2026

D-20261228-RET — Pedido de Pedra via Agy, implementado localmente por Codex. Menu único do Mestre preservado. Em personagem/fase2.css, Consultar ficha ganhou fundo pergaminho, borda de 1 px e altura mínima de 44 px. As métricas reservam a largura do ícone e do título sem quebra.

Em tests/naval-fg-e2e.cjs:66, a expectativa estava desatualizada. Com iniciativa, naval/modo-acao.js usa naval/iniciativa.js no lugar do aviso “Sua vez”. O teste exige o cartão ativo de Ana com “Você” e “Agora”. A lógica de turno permanece intacta.

SHA256 de index.html — `17fe4ac7058e4e6e32e20d534d97f4064bd8405feb1280819db7d5b036224f9f`

Testes de regressão de 28/12/2026 por Codex, PC Windows, Node 26.15.1, artefato acima. Repetir ao mudar as fontes ou resolver os bloqueios.

- T-RET-01 — PASS em `node naval/build.cjs`, `node naval/build.cjs --check` e `node --check tests/naval-fg-e2e.cjs`.
- T-RET-02 — PASS com NODE_OPTIONS=--test-isolation=none e `node --test tests/*.test.cjs`. 345/345, zero ignorados, incluindo ficha-fg e nivel. Evidência em .fase2/unit-ret.log.
- T-RET-03 — A falha anterior na etapa 14 consta em fase2-visual-codex-claude-20261228.md. Reteste com `npm run test:e2e` bloqueado no stage por ausência de node_modules/firebase/firebase-app-compat.js (.fase2/e2eret.log). Repetir com Firebase, Java e FG simulado.
- T-RET-04 — Conferência em 390, 430, 686 e 1440 pendente. Playwright recebeu EPERM (.fase2/launch.log) e o Chromium direto encerrou com acesso negado no canal Mojo. Conferir alinhamento, overflow e botões em navegador liberado.
