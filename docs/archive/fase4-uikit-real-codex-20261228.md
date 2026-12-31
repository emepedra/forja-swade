# Fase 4 • Kit pintado e C11

28/12/2026 • Codex, PC Windows, base local 053da3c com faxina prévia. Candidato local, sem publicação.

SHA256 de `index.html` — `987ed24cac543810b6bf24a10bf2227b04a5b757092b016dd0b6982ace076123`

- **T-UIKIT-NODE-20261228** — Node 24.24.0, FG simulado. Após integrar o kit, `node naval/build.cjs` e `node naval/build.cjs --check` passaram. Com `NODE_OPTIONS=--test-isolation=none`, `node --test tests/*.test.cjs` passou em **389/389**, zero falhas, cancelados ou pulados. Nenhum teste alterado. Log local em `node_modules/.check-ui/final.log`.
- **T-UIKIT-BROWSER-20261228** — Criação e Trilhas via Playwright falharam ao iniciar o navegador (spawn EPERM). Reteste parcial em Chromium headless de processo único por CDP, HTML em memória, armazenamento simulado, imagens estáticas do kit embutidas para medição e fontes offline. Captura de tela indisponível. Scripts locais em `node_modules/.check-ui/{snap,verify}.cjs`.
- Em 390/430/686/1440 × 844 simulados, o corpo ficou com 844 px, sem excesso horizontal. Na primeira medição após redimensionar, o menu fechado ocupou 387 px no desktop. Após corrigir, a lista teve 503/503/488/463 px úteis. Com todas as categorias houve 134 cartas. O filtro mostrou só Novato, e com quatro progressos simulados mostrou Novato e Experiente. Combate e abertura de detalhes funcionaram. Observado fallback para medal-antecedentes.png. Lote individual ausente.
- Repetir em navegador com captura ao mudar CSS, arte ou build. Faltam comparação visual antes/depois da ficha e das etapas, celular físico e testes completos de navegador. Sem teste em Firebase ou FG instalado. Aceite visual bloqueado.
