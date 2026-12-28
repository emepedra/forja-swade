# Implementação dos Ajustes do Parecer Visual — Gemini Neon 4 (Candidata Local Reversível)

**Data:** 28/12/2026  
**Autor da implementação:** Gemini Neon 4 (médio) via Antigravity CLI  
**Escopo:** Ajustes visuais modulares e reversíveis exclusivamente na cópia local `mesa-pirata-neon4-correcoes-20261228`, sem alterar dados, cálculos, permissões, eventos, IDs de controles, deploy, Firebase ou módulos de frentes concorrentes.

> **Estado de verificação:** **NÃO EXECUTADO NESTA SESSÃO.** Conforme instrução operacional da sessão, nenhum comando shell/terminal, build (`node naval/build.cjs`), teste automatizado (`node --test`, Playwright) ou captura de tela foi rodado por este agente; toda a validação de build, suítes automatizadas e screenshots ANTES/DEPOIS em 390/430/686/1440 será executada de forma independente por Stella.

---

## 1. Crédito ao que já veio corrigido nesta base (preservado sem desfazimento)

A base recebida já incorpora melhorias relevantes sobre a 0.10.4 publicada, que foram **mantidas intactas**:
- **Cabeçalho compacto mobile (`naval/mobile-header.css`, `naval/mobile-header.js`):** faixa única em `≤ 600px` com marca curta `"Mesa Pirata"`, abas roláveis horizontalmente, menu `Arquivos` em grade e ocultação de `.ficha-arquivos-avancados` no celular.
- **Trilhas em patamares (`personagem/tema-trilhas-neon.css`):** remoção do glow neon, contorno sólido de meta/pré-requisito, redução de peso fora da rota, sinais de estado/cadeado, botão `"Ver rota"` e patamares empilhados no celular.
- **Dados visuais reais (`personagem/dados-visuais.*`):** renderização dedicada dos dados na ficha e criação.
- **Level Up revisado (`personagem/level-up.*`):** fluxo e estilo próprios preservados.
- **Iniciativa estilo BG3 (`naval/iniciativa.css`, `naval/iniciativa.js`):** faixa de turno no Mestre (`.ms-init-slot`) e no Modo Ação preservada integralmente.
- **Modais legados (`naval/ui-modal.css`, `naval/ui-modal.js`):** fechamento seguro por Esc/backdrop (bloqueado quando há edição não salva), transição de `100ms` e suporte a `prefers-reduced-motion`.
- **Expansão ancorada da Tripulação (`naval/mestre-grid.js`, `naval/mestre-grid.css`):** slots explícitos, sem abertura automática, 1 cartão expandido por vez e transição de `250ms` respeitando `prefers-reduced-motion`.

---

## 2. Matriz de Mudanças Implementadas (Parecer × R1–R27 × Arquivos)

| Prioridade / Item | Regras (R1–R27 / Decisões) | Problema atacado | Mudança implementada | Arquivo(s) | Critério verificável para Stella |
|---|---|---|---|---|---|
| **P1** Contenção da grade da Tripulação e Navio | R3, R21, R23 | Durante a transição `250ms` de `ForjaMestreGrid` ao fechar um personagem e abrir o navio, o cartão `.ms-pc` podia pintar sobre `.ms-navio` e vazar a caixa `.ms-mesa`. | Aplicados `position: relative; isolation: isolate; overflow: clip; overflow-clip-margin: 4px;` em `#mestrePanel .ms-mesa`, `z-index: 0/1` em `.ms-pc`/`.ms-pc.aberto` e `position: relative; z-index: 2;` em `#mestrePanel .ms-navio`. Expansão ancorada (`250ms` + `reduced-motion`) mantida intacta. | [naval/tema-ajustes-neon.css](file:///C:/Users/Mateus/Documents/mesa-pirata-neon4-correcoes-20261228/naval/tema-ajustes-neon.css#L140-L171) | Em 390, 430, 686 e 1440: abrir `Ada da Costa` e clicar no card do navio `Vento Sul` → nenhum `.ms-pc` sobrepõe `.ms-navio` (`boundingBox` overlap = 0 após settle e contenção visual durante a transição). |
| **P2** Dupla aba ativa e densidade do topo do Mestre | R8, R9, R15, R21 | Abas inativas podiam parecer ativas em paralelo (`Personagens` e `Mestre`); texto técnico da ponte (`/ponte on`) ocupava altura fixa no primeiro plano em 390/430/686/1440. | Regras explícitas para `[role="tab"][aria-selected="false"]` (pergaminho AA) vs `[aria-selected="true"]` (azul-petróleo AA); ajuste de espaçamento da toolbar em tablet `601–820px`; `.ms-fg-ajuda` convertida em `<details>` recolhível (`Como conectar a ponte`) preservando a instrução e a classe. | [naval/tema-ajustes-neon.css](file:///C:/Users/Mateus/Documents/mesa-pirata-neon4-correcoes-20261228/naval/tema-ajustes-neon.css#L5-L31), [naval/tema-ajustes-neon.css](file:///C:/Users/Mateus/Documents/mesa-pirata-neon4-correcoes-20261228/naval/tema-ajustes-neon.css#L67-L108), [naval/mestre.js](file:///C:/Users/Mateus/Documents/mesa-pirata-neon4-correcoes-20261228/naval/mestre.js#L59) | Apenas 1 aba tem fundo `#15575a` (contraste ≥ 7:1); ajuda da ponte abre sob demanda sem roubar altura no primeiro plano em 390/430/686/1440. |
| **P3** Modais centrais (`#mestreJanela` e `.room-access-dialog`) | R3, R21, R25 | `dialog.room-access-dialog[open]` tinha `animation: none !important` em `tema-base.css`; `#mestreJanela` precisava de contraste AA mais firme, largura segura em 390/430 e animação `≥ 100ms` com `reduced-motion`. | Adicionadas animações `uiModalIn 120ms` e fechamento `110ms` (desabilitadas sob `prefers-reduced-motion: reduce`), `max-width: min(560px, calc(100vw - 20px))`, safe-area inferior em `≤ 620px`, inputs/labels/alertas em alto contraste AA. | [naval/tema-ajustes-neon.css](file:///C:/Users/Mateus/Documents/mesa-pirata-neon4-correcoes-20261228/naval/tema-ajustes-neon.css#L283-L335), [naval/tema-ajustes-neon.css](file:///C:/Users/Mateus/Documents/mesa-pirata-neon4-correcoes-20261228/naval/tema-ajustes-neon.css#L371-L386) | Abrir `Novo NPC` / `Editar` (`#mestreJanela`) e `Proteger senha` (`.room-access-dialog`) em 390/430/686/1440: zero corte horizontal, contraste ≥ 4.5:1, animação ≥ 100ms (e `none` com `reduced-motion`). |
| **P4** 1 único CTA primário na Ficha em Jogo | D-035, R6, R15 | `Consultar ficha`, `Level up` e `Exportar para Fantasy Grounds` competiam com o mesmo azul-petróleo sólido e tamanhos de fonte diferentes. | Somente `#emJogo.ej-fiel .ej-actions button.primary` (`Exportar para Fantasy Grounds`) mantém azul-petróleo preenchido; demais botões (incluindo `.ej-level`) rebaixados para pergaminho secundário com tipografia uniforme (`15px Georgia`), `min-height: 44px` e contraste AA. | [naval/tema-ajustes-neon.css](file:///C:/Users/Mateus/Documents/mesa-pirata-neon4-correcoes-20261228/naval/tema-ajustes-neon.css#L211-L237) | Na Ficha em Jogo (390/430/686/1440), apenas `Exportar para Fantasy Grounds` tem fundo azul-petróleo sólido; irmãos têm altura ≥ 44px e contraste ≥ 7:1. |
| **P5** `Opções avançadas` em card de pergaminho + folga inferior | D-035, R21 | Em 1440, `.ficha-arquivos-avancados` ficava solto direto sobre as tábuas de madeira; em 390, podia encostar/cortar no rodapé. | Estilizado `#emJogo.ej-fiel .ficha-arquivos-avancados` como card de pergaminho opaco com botões de `44px`; adicionado `padding-bottom: max(56px, env(safe-area-inset-bottom))` em `#emJogo.ej-fiel`. | [naval/tema-ajustes-neon.css](file:///C:/Users/Mateus/Documents/mesa-pirata-neon4-correcoes-20261228/naval/tema-ajustes-neon.css#L202-L204), [naval/tema-ajustes-neon.css](file:///C:/Users/Mateus/Documents/mesa-pirata-neon4-correcoes-20261228/naval/tema-ajustes-neon.css#L239-L265) | Em 1440, `Opções avançadas` tem fundo `#f4e5c8` com contraste ≥ 7:1; em 390/430, nenhum conteúdo inferior é cortado pelo rodapé. |
| **P6** Accordions unificados e substituição de `✥` na Ficha em Jogo | R4, R10, R12, R16 | Mistura de `⌄` à direita com `▶`/`▼` à esquerda nos accordions; glifo decorativo `✥` nos títulos `Atributos`/`Perícias`; ausência de `tabular-nums`. | Todos os `<details>` em `#emJogo.ej-fiel` usam o mesmo componente de `<summary>` com chevron SVG à direita que rotaciona ao abrir; `✥` trocado por SVG náutico limpo; `font-variant-numeric: tabular-nums` aplicado a contadores e tabelas. | [naval/tema-ajustes-neon.css](file:///C:/Users/Mateus/Documents/mesa-pirata-neon4-correcoes-20261228/naval/tema-ajustes-neon.css#L267-L300) | Zero `✥` nos cabeçalhos de Atributos/Perícias; todos os accordions da Ficha em Jogo exibem o mesmo chevron SVG à direita. |
| **P7** Placa `Painel do mestre`, 6 botões rápidos, R1, R14, R18 | R1, R2, R3, R8, R12, R14, R15, R18 | Placa `H09` apertava `"Painel do mestre"`; 6 botões rápidos esticavam sprite `H09` e tinham `Desfazer` apagado; selo verde `"Bem"` e bolinha da ponte desconectada geravam ruído; faixa lateral em `.ms-libera`; botão genérico `"Liberar"`. | Placa `h1` limpa com padding `8px 22px`; 6 botões rápidos em superfície pergaminho sem sprite distorcido + `:disabled` AA (`#4e3d2a` em `#e2d2b3`); `.ms-pc.ok .ms-selo` rebaixado a texto neutro discreto (mantendo `"Bem"` no DOM); bolinha `.ms-fg::before` oculta quando desconectado; removida faixa `5px` de `.ms-libera`; `.ms-nota` compactada; `unlockCard()` atualizado para `"Liberar magia"` / `"Fechar magia"`. | [naval/tema-ajustes-neon.css](file:///C:/Users/Mateus/Documents/mesa-pirata-neon4-correcoes-20261228/naval/tema-ajustes-neon.css#L33-L200), [naval/mestre.js](file:///C:/Users/Mateus/Documents/mesa-pirata-neon4-correcoes-20261228/naval/mestre.js#L56) | Título com folga ≥ 20px; 6 botões sem distorção em 390/430/686/1440; `Desfazer` legível quando desabilitado; apenas personagens com condição/ferimento exibem selo colorido. |
| **P9** Login: hierarquia de `Mestre` e destaque no erro de senha | R3, R15, R20 | Botão `Mestre` gritava mais que perfis de jogadores; em erro de senha, o campo `Senha` não ganhava destaque visual. | `.room-profile-master` rebaixado para estilo pergaminho-latão diferenciado; raios concêntricos ajustados; destaque vermelho automático no input `password` quando `#pirateLoginStatus` não está vazio (`:has()`). | [naval/tema-ajustes-neon.css](file:///C:/Users/Mateus/Documents/mesa-pirata-neon4-correcoes-20261228/naval/tema-ajustes-neon.css#L337-L349) | Em erro de senha, o campo `Senha` exibe borda `#8f241c` visível; na tela de perfis, `Mestre` não domina visualmente os jogadores. |
| **R17** Hover seguro em touch | R17 | Regras `:hover` sem media query podem grudar após toque em celular. | Anulação de hover visual em `@media (hover: none)` e aplicação restrita a `@media (hover: hover)`. | [naval/tema-ajustes-neon.css](file:///C:/Users/Mateus/Documents/mesa-pirata-neon4-correcoes-20261228/naval/tema-ajustes-neon.css#L351-L370) | Toque em celular não deixa botão preso em estado hover; desktop mantém feedback ao passar o ponteiro. |

---

## 3. Arquivos Criados e Alterados (Hunks)

1. **[naval/tema-ajustes-neon.css](file:///C:/Users/Mateus/Documents/mesa-pirata-neon4-correcoes-20261228/naval/tema-ajustes-neon.css)** *(novo)* — 386 linhas de CSS modular carregado por último, cobrindo barra superior/abas, Painel do Mestre, Ficha em Jogo, modais centrais, Login/erro de senha, hover seguro e `prefers-reduced-motion`.
2. **[naval/build.cjs](file:///C:/Users/Mateus/Documents/mesa-pirata-neon4-correcoes-20261228/naval/build.cjs#L5)** *(1 linha)* — incluído `'tema-ajustes-neon.css'` ao final da lista de folhas CSS de `NAVAL:CSS`.
3. **[naval/mestre.js](file:///C:/Users/Mateus/Documents/mesa-pirata-neon4-correcoes-20261228/naval/mestre.js#L56-L59)** *(2 linhas)*:
   - `unlockCard()`: texto do botão `"Fechar"`/`"Liberar"` → `"Fechar magia"`/`"Liberar magia"` (mantendo `data-ms="libera"`).
   - `body()`: ajuda de ponte `.ms-fg-ajuda` convertida de `<p>` fixo para `<details class="ms-sub ms-fg-ajuda"><summary>Como conectar a ponte</summary><p>...</p></details>` (mantendo a classe e o conteúdo).
4. **[docs/parecer-neon4-implementacao.md](file:///C:/Users/Mateus/Documents/mesa-pirata-neon4-correcoes-20261228/docs/parecer-neon4-implementacao.md)** *(novo)* — este registro.

> **Nota sobre `index.html`:** Como o build não foi executado nesta sessão, `index.html` ainda precisa ser regerado por Stella com `node naval/build.cjs` (sem `--local`).

---

## 4. Pendências Não Resolvidas / Problemas Detectados em Módulos Protegidos (Sem Alteração)

Itens detectados que **não foram alterados** por pertencerem a frentes concorrentes ou arquivos protegidos pelo escopo:
1. **Emoji `🏴‍☠️` em `.pirate-brand` no desktop (`index.html` / `naval/build.cjs`):** no celular (`≤ 600px`), `naval/mobile-header.css` já substitui por `"Mesa Pirata"`. No desktop (`> 600px`), o texto original de `index.html` ainda contém o emoji `🏴‍☠️` (R4). Não alterado para evitar edição direta de `index.html`.
2. **Ícones Unicode em atributos/perícias da Ficha em Jogo (`personagem/em-jogo.js`):** o mapa `ICONS` (`↗`, `✦`, `⚓︎`, `◆`, `♥`, `⚔`, `◉`, `◇`, `◌`, `✥`) e os títulos com meia-risca `"Ataques – Consulta rápida"` / `"Inventário – Consulta rápida"` ficam em `personagem/em-jogo.js` (protegido contra edição nesta frente). Registrado para futura troca por SVGs inline de família única (R4, R10).
3. **Texto redundante `"Quem vai jogar?"` e orientação de recuperação na senha (`naval/room-access.js`):** mantido sem alteração para não interferir na frente de login/acesso; o destaque visual do campo `Senha` em erro foi resolvido apenas por CSS (`:has()`).
4. **Causa-raiz de distorção por `scale(sx, sy)` em `naval/mestre-grid.js`:** `ForjaMestreGrid.animate()` aplica `scale(sx, sy)` durante `250ms` ao alternar entre um `.ms-pc` expandido e `.ms-navio`. Como a expansão ancorada de `250ms` é aprovada e pode ter testes unitários próprios, `mestre-grid.js` não foi alterado; a contenção visual contra sobreposição em `.ms-navio` foi aplicada por CSS (`overflow: clip` + `isolation: isolate` + `z-index: 2`). Recomenda-se que o teste de browser do Mestre aguarde o término da animação (`≥ 300ms`) ou valide `boundingBox` overlap = 0 após settle.

---

## 5. Status de Build, Testes e Capturas (Pendente de Execução por Stella)

| Verificação | Status nesta sessão | Observação |
|---|---|---|
| `node naval/build.cjs` (sem `--local`) | **NÃO EXECUTADO** | Pendente de execução por Stella para embutir `tema-ajustes-neon.css` e o patch de `mestre.js` no `index.html`. |
| `node naval/build.cjs --check` | **NÃO EXECUTADO** | Pendente após o build. |
| `node --test tests/*.test.cjs` | **NÃO EXECUTADO** | Pendente de execução por Stella. |
| Browser tests (mestre, criação, modal, turno, iniciativa, ficha em jogo) | **NÃO EXECUTADO** | Pendente de execução por Stella (Playwright headless/offline). |
| Screenshots ANTES/DEPOIS (390 / 430 / 686 / 1440) | **NÃO EXECUTADO** | Pendente de captura por Stella. Capturas em `neon-referencias/capturas-base` são referência histórica da 0.10.4, não baseline do build intermediário. |

---

## 6. Como Reverter

Para reverter 100% desta candidata local sem afetar nenhum outro módulo:
1. Remover `'tema-ajustes-neon.css'` da lista de CSS na linha 5 de [naval/build.cjs](file:///C:/Users/Mateus/Documents/mesa-pirata-neon4-correcoes-20261228/naval/build.cjs#L5).
2. Excluir [naval/tema-ajustes-neon.css](file:///C:/Users/Mateus/Documents/mesa-pirata-neon4-correcoes-20261228/naval/tema-ajustes-neon.css).
3. Reverter as 2 linhas editadas em [naval/mestre.js](file:///C:/Users/Mateus/Documents/mesa-pirata-neon4-correcoes-20261228/naval/mestre.js#L56-L59) (`'Fechar magia'/'Liberar magia'` → `'Fechar'/'Liberar'`, e `<details class="ms-sub ms-fg-ajuda">...</details>` → `<p class="ms-sub ms-fg-ajuda">Abra o painel local da ponte, entre como mestre e use a mesma sala deste site. No FG, execute /ponte on.</p>`).
4. Rodar `node naval/build.cjs` para restaurar `index.html`.
