# Fase 5 • Kit pintado da plataforma

29/12/2026 • Codex • Windows, base 053da3c com alterações locais prévias. Candidato local sem publicação.

SHA256 de `index.html` — `21621729549cc205d508b28e00f8493a67831d58fe96a1248ac804370448bc10`

- **D-UIKIT5-20261229** — Pedido de Pedra via agy. Aplicado o kit à ficha, ao Mestre sem feed, a Navios, Login e Menu. A perícia exibida no ataque é uma indicação pelo grupo e nome da arma, sem alterar a rolagem. O modelo não fornece suprimentos. Restaurar acesso continua pendente, pois a escrita do Mestre exige concessão existente (`naval/database.rules.json`, linha 247).
- **T-UIKIT5-NODE-20261229** — Node 24.24.0, FG simulado. Build e `node naval/build.cjs --check` passaram. Com `NODE_OPTIONS=--test-isolation=none`, `node --test tests/*.test.cjs` passou em 389/389 antes e depois do ajuste de tabelas. Evidência local em `node_modules/.check-ui/phase5-final.log`. Repetir se mudar o candidato.
- **T-UIKIT5-DOM-20261229** — Chromium headless via CDP, ficha sintética, armazenamento em memória, fontes offline e animação por temporizador. Primeiras medições mostraram excesso horizontal a 960 px e rodapé alto no celular. Após ajuste, área da ficha sem excesso externo em 390/430/686/960/1440 × 844. Em 686 a lista do resumo excedeu em 2 px. Ataques e Inventário lado a lado a 960 e 1440. Menu a 390 com três grupos, fechar, consultar e enviar com 44 px. Logs locais `node_modules/.check-ui/{9354,9355,9356}.log`, considerar apenas larguras da mesma faixa inicial, pois mudanças de media query não dispararam de forma confiável.
- **Aceite visual pendente.** Chrome falhou por acesso negado e a captura no Chromium expirou. Repetir em navegador com captura antes/depois e referências do Penpot, incluindo Mestre, Login, Navios, F10, telas baixas e celular físico. Firebase CLI indisponível para ficha/e2e. Sem FG real.
