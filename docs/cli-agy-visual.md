# Relatório da frente `agy-visual` — Acabamento UI/UX pré-aprovado (0.10.4)

- **Data:** 28/12/2026 (Brasília)
- **Base:** `mesa-pirata` commit `7edbb65` (v0.10.3 publicada, PR #35)
- **Executor:** Antigravity (`agy`) — worktree exclusivo `agy-visual`
- **Decisões relacionadas:** `D-001`, `D-016`, `D-036`, `D-041` (nenhuma regra canônica ou dado publicado alterado)

## 1. Alterações executadas (somente escopo pré-aprovado)

### 1.1 Login AA centralizado e legibilidade pontual
- **Origem reaproveitada:** delta já testado em `mesa-pirata-login-0.10.4-delta-20261228` (`login-aa.css` e `contraste-app-pontual.css`) e staging `mesa-pirata-password-production-0104-20261228`.
- **Implementado em:**
  - `naval/tema-base.css`: gate `#pirateLogin` fixo em `100dvh` centralizado no desktop/tablet/mobile sem efeitos de gaveta inferior (`transform: none`, `animation: none`), paleta opaca AA (`#f5e6c7` / `#302414` / `#164c4d` / `#81231e` sobre `#fff1e1`), diálogo `dialog.room-access-dialog[open]` centralizado AA, e contraste AA para `.foot` / `footer`, `#criacaoConta`, `.ficha-conta`, labels, `::placeholder` (`#5c4a36`, `opacity: 1`), marcador de etapa ativa (`aria-current`) e `.trilha-ribbon`.
  - `naval/room-access.css`: contraste de `::placeholder` preservado também fora do tema náutico.
  - `naval/tema-navio.css`: placeholder escurecido de `#79674d` para `#5c4a36` com `opacity: 1`.
  - `personagem/tema-criacao.css`, `personagem/tema-criacao-fiel.css`, `personagem/tema-ficha-fiel.css`: `background-color` opaco de fallback nos botões primários/ribbon, placeholder `#5c4a36`, `.trilha-mapa-sub` `#3f2d1b` e `footer` `#3a2b1d` sobre `#eee1c5`.

### 1.2 Grid ancorado da tripulação no painel do Mestre
- **Origem reaproveitada:** `mesa-pirata-real-grid-20261228` (`naval/mestre-grid.js` e `naval/mestre-grid.css`).
- **Implementado em:**
  - `naval/mestre-grid.js` (novo): cálculo determinístico de slots por breakpoint (`1440 → 3 cols`, `686 → 2 cols`, `390 → 1 col`), ancoragem da linha visual do cartão expandido (`Vítor` / `Lia`), empurrando cartões sobrepostos para a linha abaixo sem sobreposição nem linhas fantasma, e animação FLIP de **250 ms** (`cubic-bezier(.22,.72,.24,1)`) respeitando `prefers-reduced-motion: reduce`.
  - `naval/mestre-grid.css` (novo): grid explícito por `--ms-grid-cols`, `--ms-grid-column`, `--ms-grid-row`, reserva de linha 1 para `::before` ("Tripulação") e modo compacto `<= 520px`.
  - `naval/mestre.js`: integrado ao `ForjaMestreGrid` (somente exibição do grid), **iniciando fechado** (removida a abertura automática do primeiro personagem em `>= 1100px`) e **preservando o retrato** via `window.ForjaNaval?.imageURL?.(u)`.
  - `naval/tema-mestre.css`: removido `grid-column: 1/-1` forçado em `.ms-pc.aberto` para respeitar o `span` calculado pelo grid, e ajustado layout interno do cabeçalho expandido para `min-width: 521px`.

### 1.3 Modais legados (paleta náutica, 100 ms, Escape/backdrop seguros, reduced-motion)
- **Implementado em:**
  - `naval/ui-modal.css` (novo): paleta náutica opaca AA (`#f5e6c7` fundo, `#ecd6af` `.dialog-top`, `#302414` texto, `#4b3a27` auxiliar, `#fff9eb` inputs, `#5c4a36` placeholder, `#164c4d` botão primário, `#81231e` sobre `#fff1e1` em `.warning`/`[role=alert]`), abertura e fechamento em **100 ms**, desativação total sob `prefers-reduced-motion: reduce`, e preservação integral de `.room-access-dialog` e `#modoAcao`.
  - `naval/ui-modal.js` (novo): anexa automaticamente todos os `<dialog>` (estáticos e dinâmicos via `HTMLDialogElement.prototype.showModal`), permite fechamento suave em 100 ms por `Escape` ou clique no backdrop (com verificação de `pointerdown` + `click` fora do rect) **somente quando seguro** (nenhum campo editável alterado; filtros de consulta `#catalogSearch`, `#catalogFilter`, `#catalogSort`, `#glossarySearch`, `#glossaryCategory`, `input[type="search"]` e `[data-modal-filter]` continuam seguros). Quando há edição em andamento, bloqueia `Escape` e clique fora, preserva o texto digitado e sinaliza com `.ui-modal-blocked`.

## 2. Lista de arquivos desta frente

**Alterados:**
- `naval/mestre.js`
- `naval/room-access.css`
- `naval/tema-base.css`
- `naval/tema-mestre.css`
- `naval/tema-navio.css`
- `personagem/tema-criacao.css`
- `personagem/tema-criacao-fiel.css`
- `personagem/tema-ficha-fiel.css`

**Criados:**
- `naval/mestre-grid.css`
- `naval/mestre-grid.js`
- `naval/ui-modal.css`
- `naval/ui-modal.js`
- `tests/agy-ui-unit.test.cjs`
- `tests/agy-ui-browser.cjs`
- `docs/cli-agy-visual.md`

**Arquivos compartilhados NÃO tocados neste commit:** `index.html`, `naval/build.cjs`, `package.json`, `AGENTS.md`, `docs/registro-decisoes.md`, `docs/registro-testes.md`, `docs/plano-mesa-pirata.md`, `naval/access.js`, `naval/room-access.js`, `naval/sync.js`, regras Firebase e lógica de personagem.

## 3. Passo de integração para Stella

Para integrar esta frente na composição final, adicionar os 4 novos arquivos em `naval/build.cjs` e regenerar `index.html`:

1. **Em `naval/build.cjs` — cadeia `css`:**
   - Inserir `read('mestre-grid.css')` logo após `read('mestre.css')`.
   - Inserir `'ui-modal.css'` no final do array de temas, logo após `'tema-base.css'` (para garantir precedência da paleta náutica nos modais legados preservando `.room-access-dialog`).
2. **Em `naval/build.cjs` — cadeia `js`:**
   - Inserir `'mestre-grid.js'` imediatamente antes de `'mestre.js'`.
   - Inserir `'ui-modal.js'` no final da lista (após `'tema-mesa.js'`).
3. **Regenerar e validar:**
   - `node naval/build.cjs`
   - `node naval/build.cjs --check`
   - `node --test tests/agy-ui-unit.test.cjs`
   - `node tests/agy-ui-browser.cjs`
   - Executar bateria cruzada de regressão (`npm test`, `tests/mestre-browser.cjs`, `tests/room-access-browser.cjs`).
   - **Nota sobre `tests/mestre-browser.cjs`:** como o painel do Mestre agora inicia fechado também em desktop (`1440×900`), a linha `if(mobile)await click('.ms-pc [data-id=p0]');` em `tests/mestre-browser.cjs` precisará clicar em `.ms-pc .ms-topo[data-id=p0]` tanto em desktop quanto em mobile durante a integração da Stella.

## 4. Registro de testes executados

```
ID: AGY-UI-01 | data/hora: 2026-12-28 12:03 BRT | tipo: SIM (observado pelo executor)
Decisões: D-001, D-016, D-036, D-041
Artefato: worktree agy-visual sobre 7edbb65 (commit local da frente)
Executor e ambiente: agy; PC Windows, Node v24.24.0, node:test (sem rede)
Pré-condições: fixtures sintéticas em memória (Nara, Vítor, Lia, Duarte, Eva, Flora)
Procedimento: node --test tests/agy-ui-unit.test.cjs tests/mestre.test.cjs
Esperado: 7/7 testes novos + testes não-Fengari de mestre.test.cjs passando
Observado: 14 pass, 0 fail, 3 skipped (Fengari não instalado no worktree; regra de NPCs não foi alterada)
Evidência: tests/agy-ui-unit.test.cjs (7/7 pass, 0 fail)
Limitações: teste unitário sem navegador; cobertura visual validada em AGY-UI-02.
Repetir somente se: alterar mestre-grid.js, mestre.js ou ui-modal.js.
```

```
ID: AGY-UI-02 | data/hora: 2026-12-28 12:04 BRT | tipo: SIM (observado pelo executor)
Decisões: D-001, D-016, D-036, D-041
Artefato: worktree agy-visual sobre 7edbb65, HTML composto em memória com os arquivos da frente + assets-gemini locais
Executor e ambiente: agy; PC Windows, Node v24.24.0, Playwright Chromium headless (390×844, 686×900, 1440×900), HTTP local em porta efêmera 127.0.0.1
Pré-condições: dados fictícios (perfis Ana de Teste / Bruno de Teste; tripulação Aline, Lia, Vítor, Xico, Yara, Zeca; retrato SVG sintético local; sem Firebase real)
Procedimento: node tests/agy-ui-browser.cjs
Esperado:
  - Login centralizado sem gaveta inferior, sem overflow, contraste AA >= 4.5 (opacity 1) em perfis, erro e dialog de senha
  - Painel Mestre inicia fechado (0 abertos), preserva retrato via ForjaNaval.imageURL, ancora Vítor/Lia, empurra sobrepostos, FLIP 250ms, zero sobreposição/overflow
  - Modais legados com paleta náutica #f5e6c7, AA >= 4.5, abertura 100ms, Escape/clique exterior fecham modal limpo/com filtro e bloqueiam modal com edição preservando texto; reduced-motion zera duração/animação
  - Footer (.foot/footer) e menu #fileActions com contraste AA >= 4.5
Observado:
  - PASS login 390x844 | min AA perfis=7.12 erro=8.63 dialog=8.91
  - PASS mestre+modais+footer 390x844 | footer min AA=10.51 | modal min AA=8.04
  - PASS login 686x900 | min AA perfis=7.12 erro=8.63 dialog=8.91
  - PASS mestre+modais+footer 686x900 | footer min AA=10.51 | modal min AA=8.04
  - PASS login 1440x900 | min AA perfis=7.12 erro=8.63 dialog=8.91
  - PASS mestre+modais+footer 1440x900 | footer min AA=10.51 | modal min AA=8.04
  - Zero pageerrors em todas as 6 execuções (3 larguras × 2 suítes).
Evidência: tests/agy-ui-browser.cjs (código de saída 0)
Limitações: Chromium headless simulado; não substitui conferência em Safari/iPhone físico ou após integração no build final por Stella.
Repetir somente se: alterar CSS/JS da frente ou após Stella integrar em naval/build.cjs.
```

## 5. Revisão visual ampla — Relatório e propostas (NÃO implementado; aguarda aprovação de Pedra)

Os itens abaixo foram observados durante a inspeção de código e contraste, mas **não foram implementados** por estarem fora da lista explicitamente pré-aprovada:

1. **Barra superior (`pirata-fullscreen-toolbar`) em 390 px com conta de Mestre:** quando todas as abas (`Personagens`, `Navios`, `Mestre`) + `Arquivos` + `Tela cheia` + `Acessos` + `Sair` ficam visíveis juntas, a barra quebra em 3 linhas no celular e consome espaço vertical útil. *Proposta:* agrupar ações secundárias de conta (`Acessos`, `Senha`, `Sair`) dentro de um único menu compacto de conta no mobile, mantendo todas as ações acessíveis sem remover controles (somente após aprovação de Pedra).
2. **Feedback textual explícito no bloqueio de modal sujo:** atualmente `naval/ui-modal.js` sinaliza o bloqueio de `Escape`/backdrop via contorno visual `.ui-modal-blocked` (220 ms). *Proposta:* acrescentar uma mensagem `role="status"` discreta ("Há edição em andamento. Salve ou clique em Cancelar/Fechar.") para leitores de tela e clareza imediata.
3. **Unificação de tokens visuais de modais:** `#mestreJanela` (`naval/tema-mestre.css`) e `.forja-level-up` (`personagem/tema-criacao.css`) mantêm estilos próprios separados de `naval/ui-modal.css`. *Proposta:* extrair variáveis compartilhadas de superfície/borda/sombra em `naval/tema-base.css` numa rodada futura de P9.
4. **Contraste de selos/badges sobre texturas de papel com zoom alto:** em `naval/tema-mestre.css` e `naval/tema-navio.css`, alguns textos secundários (`--muted: #664f37` / `#5a432d`) sobre regiões mais escuras da textura `H02-papel-caderno-couro-kit.png` ficam perto do limite AA (4.5–5.2:1). *Proposta:* escurecer `--muted` do tema náutico para `#4b3a27` em uma rodada aprovada.
