# Faxina local de CSS e JS • 28/12/2026

Base `053da3c`, branch `agy/faxina-css-js-20261228`. Pedido de Pedra via Agy. Candidato local, sem publicação.

| Medida | Antes | Depois |
|---|---:|---:|
| index.html em bytes | 940.887 | 913.876 |
| Bytes com quebras LF | 936.759 | 913.876 |
| Folhas do build | 33 | 14 |
| Regras CSS | 1.894 | 1.784 |
| Seletores | 2.180 | 2.055 |
| Declarações com !important | 205 | 185 |

SHA256 do index.html gerado em LF — `211baa5fa9abaaa7cdc757188976e7bf9e1c2a79d85f55ba7df20586f1aa75ec`.

O PostCSS 8.5.35 contou regras e itens das listas de seletores no bloco NAVAL:CSS. Saíram 110 regras, 125 seletores e 20 declarações com prioridade, incluindo a grade antiga de Trilhas e `.ej-actions`, `.ej-grid` e `.ej-overview`. A estimativa de 63% de CSS morto não foi confirmada. A revisão preservou seletores dinâmicos e a ordem da cascata. Sete tokens de cor em `:root` substituem tons repetidos ou próximos. Não restam ocorrências de `#0c171f` ou `#101b23`.

## Consolidação

Nomes sem a extensão CSS. Os caminhos de destino estão em `naval/build.cjs`.

| Destino | Folhas incorporadas |
|---|---|
| acoes | equipamento-acao, modo-acao |
| mesa | mestre, em-jogo, fullscreen, tema-navio, tema-mestre |
| ficha-criacao | tema-criacao, tema-em-jogo, tema-criacao-fiel, tema-ficha-fiel |
| interface | tema-base, mestre-grid, ui-modal, mobile-header, dados-visuais |
| mapa-trilhas | tema-trilhas-neon |
| controles | iniciativa, tema-ajustes-neon, tema-fidelidade-mockup, tema-ux-modal, app-update |
| ficha | fase2 |
| menu | nivel, menu |
| ficha-vitais | fase25, fase25-vitais |
| navegacao | fase25-menu, fase25-trilhas |

Continuam separadas panel, room-access, trilhas e level-up. O teste agy-ui-browser usa o CSS montado no HTML. Em personagem/trilhas.js saíram os renderizadores antigos, o cálculo de colunas e o observador dos fios antigos. O caminho ativo usa graphNaval e detailNaval. Mantidos os controles de evolução, foto e exclusão.

## Evidência e limites

T-FAXINA-20261228 • Codex, PC Windows, Node 24.24.0, FG simulado. Regressão solicitada sobre o HTML acima. Passaram `node naval/build.cjs`, `node naval/build.cjs --check`, a análise de sintaxe dos dois scripts alterados e `git diff --check`. Com `NODE_OPTIONS=--test-isolation=none`, `node --test tests/*.test.cjs` passou em 389/389, zero pulados. Repetir ao mudar as fontes ou o build.

V-FAXINA-20261228 • Chrome headless falhou com spawn EPERM antes da captura original e na nova tentativa. Edge headless falhou com acesso negado ao canal Mojo. Sem comparação em 390, 430, 686 e 1440, o aceite visual permanece bloqueado. Repetir em ambiente com navegador disponível, incluindo C1–C10, Fase 2.5, contraste dos controles, criação, Trilhas e exclusão. Suítes de navegador e emulador não executadas. Sem teste no FG instalado.
