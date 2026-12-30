# Mapa de Fluxos (UX & Navegação) — Mesa Pirata

> Documento auditado diretamente nos arquivos reais de interface e navegação do projeto (`naval/room-access.js`, `naval/access.js`, `naval/mobile-header.js`, `naval/panel.js`, `naval/mestre.js`, `naval/ficha.js`, `naval/modo-acao.js`, `naval/nivel.js`, `naval/movimento-grid.js`, `naval/identidade-v2.css`, `personagem/criacao.js`, `personagem/em-jogo.js`, `personagem/level-up.js`, `personagem/level-up-host.js`, `personagem/liberacao.js` e `index.html`).

---

## Visão Geral dos 5 Fluxos

1. **Flow 1 — Entrada e Autenticação:** seleção de perfil, criação de novo jogador, acesso do Mestre com PIN de 4 dígitos e redirecionamento automático por papel e estado da ficha.
2. **Flow 2 — Barra Superior & Menu (Desktop vs Mobile):** visibilidade dinâmica de abas, utilitários contextuais e gaveta de menu por perfil e largura de tela.
3. **Flow 3 — Jornada do Jogador:** Criação Guiada (8 etapas) → Tela "Personagem pronto" → Ficha em Jogo → Level Up (com Fallback) → Modo Ação & Movimento Tático.
4. **Flow 4 — Jornada de Navios:** Resumo, Controles de Bordo, Tripulação (oficiais vs extras), Reparos, Economia e Modal `Melhorias & Configurações`.
5. **Flow 5 — Jornada do Mestre:** Cabeçalho (`Liberações da Mesa`, `Permissões`, abas `Mesa` | `Preparar`), Ponte Fantasy Grounds 0.9.4, ações rápidas com `Desfazer`, cartões de Navio e Jogadores, e preparação de Cenas/NPCs com fila e retry.

---

## Flow 1 — Entrada e Autenticação

**Arquivos-fonte:** `naval/room-access.js`, `naval/access.js`, `naval/panel.js`, `naval/ficha.js`, `naval/identidade-v2.css`.

### Regras de comportamento
- **Bloqueio inicial (`body.pirate-auth-locked`):** oculta visualmente todo o conteúdo atrás de `#pirateLogin` (`z-index: 950`), evitando vazamento de botões ou tooltips durante o login.
- **Troca de papel (`Sou Jogador` | `Sou Mestre`):**
  - **Perfil existente (Jogador):** clique tenta login sem senha. Se o perfil tiver PIN configurado (`password_required`), abre a tela de PIN de 4 dígitos.
  - **Novo jogador:** formulário com `Nome do jogador` (1 a 80 caracteres). O perfil nasce aberto (sem senha) e o jogador pode protegê-lo depois em `Menu › PIN do perfil`. Se o nome já existir (`profile_exists`), exibe o botão `Escolher o perfil existente`.
  - **Sou Mestre:** vai direto para a tela de PIN de 4 dígitos do Mestre.
- **Teclado PIN nativo (`room-pin-pad`):**
  - Em dispositivos touch (`(pointer: coarse)` — iOS/Android), o campo entra em modo `readOnly` com `inputmode="none"` e exibe o teclado nativo (`1–9`, `Limpar`, `0`, `⌫`), compactando o cartão de login (`#pirateLogin.room-pin-open`) para o botão `Entrar` caber sem corte.
  - No Desktop, o teclado numérico fica oculto e o campo aceita digitação direta de 4 dígitos (`inputmode="numeric"`).
- **Autenticação e redirecionamento automático:**
  - O endpoint `/api/mesa-pirata/acesso` devolve um Custom Token autenticado via `signInWithCustomToken`.
  - `ForjaAccess` verifica `forjaNaval/access/{uid}` e `forjaNaval/ownerReady`. Se o perfil não tiver autorização ou for revogado, retorna ao portão com aviso.
  - **Mestre (`owner` ou `role === 'manager'`):** `mastering()` abre automaticamente no **Painel do Mestre**, exceto quando a URL aponta para `#navios` ou `/navios`.
  - **Jogador sem ficha finalizada:** se o navegador tinha ficha de outro UID, arquiva a anterior localmente (`forja-fichas-guardadas-v1`) e abre a **Criação Guiada** limpa.
  - **Jogador com ficha finalizada (`S.phase === 'play'`):** abre direto na **Ficha em Jogo**. Se houver divergência entre a ficha local e a da conta, abre o modal `#fichaDialog` (`Qual ficha vale?`).

```mermaid
flowchart TD
    A["Abertura do app (#pirateLogin)"] --> B["Carrega perfis via /api/mesa-pirata/acesso"]
    B --> C{"Escolha do usuário"}
    C -->|"Perfil existente"| D{"Perfil exige PIN?"}
    D -->|"Não"| G["Autentica Custom Token no Firebase"]
    D -->|"Sim (password_required)"| E["Tela PIN 4 dígitos"]
    C -->|"Novo jogador"| F["Formulário: Nome do jogador"]
    F -->|"Nome livre"| G
    F -->|"Nome já existe"| F2["Aviso + botão Escolher o perfil existente"]
    F2 --> B
    C -->|"Sou Mestre"| E
    E -->|"Touch: teclado PIN nativo / Desktop: digitação"| G
    G --> H{"Verificação de acesso no RTDB"}
    H -->|"Revogado / sem permissão"| H2["Retorna ao login com aviso"]
    H -->|"Mestre (owner ou manager)"| I["Redireciona direto para Painel do Mestre"]
    H -->|"Jogador autorizado"| J{"Estado da ficha na conta"}
    J -->|"Conflito local vs conta"| K["Modal: Qual ficha vale? (#fichaDialog)"]
    K --> L{"Ficha finalizada?"}
    J -->|"Sem ficha ou phase = creation"| M["Abre Criação Guiada (#criacao)"]
    J -->|"Ficha finalizada (phase = play)"| N["Abre Ficha em Jogo (#emJogo)"]
    L -->|"Não"| M
    L -->|"Sim"| N
```

---

## Flow 2 — Barra Superior & Menu (Desktop vs Mobile)

**Arquivos-fonte:** `naval/mobile-header.js`, `naval/ficha.js`, `naval/mestre.js`, `naval/modo-acao.js`, `naval/panel.js`, `naval/access.js`, `naval/identidade-v2.css`.

### Elementos da barra superior (`.pirata-fullscreen-toolbar` / `.app-tabs`)
- **`Personagem` (`#tabPersonagem`):** sempre visível para todos os papéis autenticados.
- **`Navios` (`#tabNavios`):** **oculto** durante a Criação Guiada (`body.criando:not(.naval-active) #tabNavios { display: none }`); **visível** na Ficha em Jogo, na própria aba Navios e no Painel do Mestre.
- **`Modo ação` (`#abrirModoAcao`):** visível apenas quando o personagem está em cena de combate ativa no Fantasy Grounds; recebe destaque `.vez` quando é o turno do jogador.
- **`Fichas da mesa` (`#fichasDaMesa`):** visível apenas no header do **Mestre** conectado; abre o modal `#fichaDialog` com a lista de fichas da sala, importação para o FG e exclusão.
- **`Mestre` (`#tabMestre`):** visível apenas para **Mestre/Admin** conectado (`ForjaMestre.allowed()`).
- **Utilitários contextuais à direita (antes de `Menu`):**
  - Na Criação Guiada: `#criacaoHeaderConta` exibe status da conta e botão `Guardar na conta` (no mobile `<=720px`, o texto de status é ocultado para economizar espaço).
  - Na aba Navios: `#navalHeaderTools` exibe indicador visual de sincronização/rascunho e botão copiar link da página do navio.
- **`Menu` (`#toggleFiles`):** abre a gaveta `#fileActions` com backdrop `.menu-shade`, fechamento via `× Fechar`, clique externo ou `Esc`, e retenção de foco via `Tab`.

### Estrutura da gaveta `Menu` (`#fileActions`)
1. **Referência:** `Glossário` (`#glossaryButton`), `Guia` (`#toggleGuide`, oculto quando `S.phase === 'play'`).
2. **Ficha e Arquivos:** `Enviar ao Fantasy Grounds` / `Acompanhar no Fantasy Grounds` (`#exportFG`), `Salvar PDF` (`#pdfSheet`), accordion `Backup (JSON / XML)` (`#menuBackup`: `Baixar XML`, `Baixar JSON`, `Importar JSON`), `Criação guiada` (`#abrirCriacao`, só na criação fora do modo guiado), `Level up` (`#forjaLevelUp`, só em modo local em jogo), `Backup de Nível` (`#forjaLevelUpFallback`, só em jogo).
3. **Conta:** `Tela cheia` (`#pirataFullscreen`), `Atualizar app` (`#appUpdateButton`), `PIN do perfil` / `Alterar PIN` (`#piratePasswordButton`), `Permissões` (`#pirateAccessButton`, só Mestre), `Nova ficha` (`#reset`), `Apagar ficha` (`#apagarFicha`, oculto quando o Mestre visualiza ficha de terceiro), `Trocar de usuário` (`#pirateSignOut`).

### Diferenças Desktop vs Mobile
| Aspecto | Desktop (`> 600px` / `> 900px`) | Mobile (`<= 600px` / `<= 900px`) |
| --- | --- | --- |
| Atributo no `<body>` | `data-player-header="true"` | `data-mobile-header="true"` |
| Comportamento da barra | Largura enquadrada até `1480px` (`1680px` no Mestre) | `position: sticky; top: 0` com `env(safe-area-inset-top)` |
| Rolagem | Containers estruturados por coluna/painel | **1 único scroll nativo** no viewport (sem sub-scroll preso) |
| Status de conta na Criação | Texto + ação no header (`#criacaoHeaderConta`) | Texto oculto em `<=720px`, mantém ação compacta |
| Botões críticos no Menu | Grade compacta na gaveta | Largura total (`grid-column: 1 / -1`) para `Glossário`, `Guia`, `PIN`, `Backup de Nível`, `Nova ficha`, `Apagar ficha` e `Trocar de usuário` |

```mermaid
flowchart LR
    H["Barra Superior (.pirata-fullscreen-toolbar)"] --> T1["Personagem (#tabPersonagem)"]
    H --> T2{"Navios (#tabNavios)"}
    T2 -->|"Em Criação Guiada"| T2H["Oculto via CSS"]
    T2 -->|"Em Jogo / Navios / Mestre"| T2V["Visível"]
    H --> T3{"Em combate no FG?"}
    T3 -->|"Sim"| T3V["Modo ação (#abrirModoAcao)"]
    H --> T4{"Papel = Mestre?"}
    T4 -->|"Sim"| T4A["Fichas da mesa (#fichasDaMesa)"]
    T4 -->|"Sim"| T4B["Mestre (#tabMestre)"]
    H --> U["Utilitário contextual: Conta (Criação) ou Sync/Link (Navios)"]
    H --> M["Menu (#toggleFiles) -> Gaveta #fileActions"]
    M --> S1["Referência: Glossário, Guia"]
    M --> S2["Ficha e Arquivos: FG, PDF, Backup JSON/XML, Level up, Backup de Nível"]
    M --> S3["Conta: Tela cheia, Atualizar, PIN, Permissões, Nova/Apagar ficha, Sair"]
```

---

## Flow 3 — Jornada do Jogador (Criação Guiada → Ficha em Jogo → Level Up & Modo Ação)

**Arquivos-fonte:** `personagem/criacao.js`, `personagem/em-jogo.js`, `personagem/level-up.js`, `personagem/level-up-host.js`, `personagem/liberacao.js`, `naval/ficha.js`, `naval/modo-acao.js`, `naval/nivel.js`, `naval/movimento-grid.js`, `naval/identidade-v2.css`.

### 3.1 Criação Guiada (8 etapas)
A navegação ocorre pelo stepper superior (`.criacao-passos`, com marcadores `1..8`, `•` pendente, `✓` pronta, `!` fora das regras) e pelo rodapé fixo (`Voltar` | `X de N` | `Próximo: ...` ou `Finalizar criação`). O saldo da etapa atual fica sempre visível em `.criacao-saldo`.

1. **Etapa 1 — Nome e conceito** *(ou **Nome e raça** quando o Mestre ativa `Liberar outras raças`)*:
   - Retrato circular (`ForjaNaval.portraitControl`): `+ Foto` abre `#navalFile`; quando já existe foto, exibe botões `Trocar foto` e `Remover foto` lado a lado.
   - Campos `Nome do personagem` (obrigatório para finalizar/vincular) e `Conceito` (opcional).
   - Se raças liberadas: lista de cartões de raça (`Escolher`/`Escolhida`), sub-opções de Meio-Elfo (`Vantagem gratuita` | `Agilidade d6`) e campo `Raça inimiga` para Rakashan.
2. **Etapa 2 — Complicações:**
   - Busca instantânea, faixa superior de chips escolhidos (4 por linha no desktop, 2 no mobile; tocar no chip abre `#criacaoRuleDialog` com efeito, `Remover complicação` e `Ler no manual`).
   - Ícone `!` vermelho ao lado do título quando ultrapassa 4 pontos (abre `#criacaoRuleDialog` com explicação da regra).
   - Cartões com botões `Menor +1` / `Maior +2` (ou `Tirar`) e `Ler no manual`.
3. **Etapa 3 — Atributos:**
   - 5 atributos (`Agilidade`, `Astúcia`, `Espírito`, `Força`, `Vigor`) com ícones pintados, botões `−`/`+` e dado visual.
   - Ao atingir `d12`, exibe a pílula clicável `Máximo (d12) ?` (abre `#criacaoRuleDialog`).
4. **Etapa 4 — Perícias:**
   - Agrupadas por atributo ligado, botões `−`/`+`, custo dinâmico (`1` até o atributo, `2` acima) e `Ler no manual`.
5. **Etapa 5 — Vantagens:**
   - Alternância `Trilhas` | `Lista` (via `ForjaTrilhas`), busca, resumo/saldo integrado, seletor de `Arma predileta` (nome + perícia) quando escolhida.
6. **Etapa 6 — Poderes** *(etapa condicional — exibida somente se possuir `Antecedente Arcano`)*:
   - Seleção de `Origem arcana` e busca/seleção de poderes de Novato dentro do limite inicial.
7. **Etapa 7 — Equipamento:**
   - Botão `Abrir catálogo de equipamentos` abre `#catalogDialog` (respeita filtro histórico de 1710 salvo liberação do Mestre; no mobile `<=680px` usa **grade de 2 colunas**, expande o cartão selecionado em largura total com stepper de quantidade e confirmação).
   - Lista de itens comprados com `−`/`+` e card `Fundos extras` (troca 1 ponto de complicação por `+2×` fundos base).
8. **Etapa 8 — Revisão:**
   - Resumo de pendências, cartões de cada etapa com botão `Mudar`, grade de `Números de jogo` clicáveis (explicação de cada derivado) e botão `Finalizar criação` (abre `#finalizeDialog`).
   - Após confirmar em `#finalizeDialog`, exibe a tela **Personagem pronto** com botões `Enviar ao Fantasy Grounds` (abre `#fichaDialog`) e `Abrir a ficha`.

### 3.2 Ficha em Jogo (`#emJogo`)
- **Cabeçalho (Hero):**
  - Retrato em moldura "Procurado" (clique abre seletor de foto).
  - Nome do personagem: quando conectado e `avanços < partyLevel` (ou `levelUp` legado), ganha brilho dourado e botão de ícone para abrir **Level Up**.
  - Linha `Estágio · Raça` + botão `Mover` (abre o modal de Movimento Tático `#mg`).
  - Botão `Rolagens` com indicador colorido de sincronização (`Sincronizado`, `Guardando…`, `Sem conexão`, `Só neste aparelho`) que abre `#modoAcao`.
  - 4 cards de recursos com controles `−`/`+` (ou checkbox): `Ferimentos`, `Fadiga`, `Benes`, `Abalado`, mais `Pontos de Poder` (quando arcano ou tema Fantasia) e 3 métricas (`Deslocamento`, `Aparar`, `Resistência`).
- **Corpo:**
  - **Desktop (3 colunas):** Esquerda (`Atributos`, `Vantagens`, `Complicações`), Centro (`Perícias`), Direita (abas `Ataques`, `Inventário`, `Vantagens`, `Poderes` se houver, `Notas`).
  - **Mobile (`<=790px`):** abas `Resumo`, `Perícias`, `Poderes` (se houver) e `Inventário`.
  - **Rodapé:** accordions `Outras condições` e `Outras estatísticas`.
- **Inspeção e Rolagens rápidas:** clicar em um Atributo, Perícia ou Ataque tenta pré-selecionar a ação direto no `#modoAcao` (`ForjaModoAcao.selectAction`); se indisponível, abre o modal `.ej-inspect` com detalhes e atalho `Ver rolagens no FG`.

### 3.3 Level Up & Fallback
- **Level Up (`.forja-level-up`):** fluxo guiado em 3 passos (`1. Melhoria` → `2. Escolha` → `3. Revisão`) para `Atributo`, `Perícias`, `Vantagem`, `Complicação`, `Guardar progresso` ou `Rever último progresso`. Antes de confirmar cada avanço, salva automaticamente um snapshot local e grava na conta via `commitProgress`.
- **Fallback de Level Up (`#levelUpFallbackDialog`):** acessível em `Menu › Backup de Nível`. Mantém até 12 pontos de restauração locais por personagem, permite criar snapshot manual (`Salvar backup do nível atual`) e restaurar qualquer versão anterior.

### 3.4 Modo Ação (`#modoAcao`) & Movimento Tático (`#mg`)
- **Modo Ação:** abre automaticamente quando o personagem entra em combate no FG (se for a própria ficha e o jogador não tiver fechado o modal na sessão) ou sob demanda via botão `Rolagens` / aba `Modo ação`.
  - Em combate: faixa de Iniciativa, lista de Alvos, controles de Turno (`pass`/`hold`), seções de PP, Defesa, Benes e Equipamento, e grupos de rolagens (`Acertou: role o dano`, `Armas`, `Poderes`, `Perícias`, `Atributos`).
  - Fora de combate: exibe `Perícias` e `Atributos` recebidos do FG ou estado informativo com botão `Enviar ao Fantasy Grounds`.
- **Movimento Tático (`#mg`):** grade 13×13 ao redor do personagem com planejamento de rota multi-ponto, `Correr`, `Terreno difícil (2×)`, `Rastejar`/`Levantar`, `Desfazer passo` e `Mover agora` (ou simulação local quando fora do turno/ponte).

```mermaid
flowchart TD
    subgraph Criacao["Criação Guiada (#criacao)"]
        S1["1. Nome e conceito / raça + Foto (Trocar / Remover)"] --> S2["2. Complicações (chips + alerta !)"]
        S2 --> S3["3. Atributos (máximo d12 ?)"]
        S3 --> S4["4. Perícias"]
        S4 --> S5["5. Vantagens (Trilhas | Lista)"]
        S5 -->|"Com Antecedente Arcano"| S6["6. Poderes"]
        S5 -->|"Sem magia"| S7["7. Equipamento + Catálogo 2 cols (#catalogDialog)"]
        S6 --> S7
        S7 --> S8["8. Revisão + Números de jogo"]
        S8 --> FIN["Modal Finalizar criação (#finalizeDialog)"]
        FIN --> PRONTO["Tela Personagem pronto"]
        PRONTO -->|"Opcional"| EXPFG["Modal Enviar ao FG (#fichaDialog)"]
    end

    PRONTO -->|"Abrir a ficha"| EJ["Ficha em Jogo (#emJogo)"]

    subgraph EmJogo["Operação em Jogo"]
        EJ -->|"Ícone Level Up (Party Nv > atual)"| LU["Modal Level Up (3 etapas)"]
        LU -->|"Snapshot automático"| FB["Fallback de Level Up (#levelUpFallbackDialog)"]
        EJ -->|"Menu > Backup de Nível"| FB
        EJ -->|"Botão Rolagens / clique em teste"| MA["Modal Modo Ação (#modoAcao)"]
        EJ -->|"Clique sem vínculo FG"| INSP["Modal Inspeção (.ej-inspect)"]
        INSP -->|"Ver rolagens no FG"| MA
        EJ -->|"Botão Mover"| MG["Modal Movimento Tático (#mg)"]
        EJ -->|"Clique no retrato"| PIC["Trocar foto (#navalFile)"]
    end
```

---

## Flow 4 — Jornada de Navios

**Arquivos-fonte:** `naval/panel.js`, `naval/identidade-v2.css`.

### Estrutura da tela (`#navalPanel`)
- **Banner no topo:** nome da embarcação, modelo atual, aviso ao vivo (`.naval-notice` para modo offline/reconexão ou rascunhos pendentes) e dois botões principais: `Melhorias` (primário) e `Configurar navio` — ambos abrem `#navalConfigDialog` na respectiva aba.
- **Resumo (`Estado e recursos`):** quadro rápido com `Casco` (ferimentos), `Velocidade`, `Canhões`, `Tripulação` e `Suprimentos`.
- **Controles de Bordo (`#naval-estado`):**
  - Contadores `−`/`+` para **Ferimentos**, **CP (Pontos de Tripulação)** e **Moral** (`0 Amotinados`, `1 Descontentes`, `2 Confiáveis`, `3 Leais`), além do indicador de **Tripulação (extras)** com atalho `Editar tripulação`.
  - Trilha visual de ferimentos e alertas automáticos quando CP, Ferimentos ou lotação ultrapassam os limites (sem apagar valores automaticamente).
  - Grade estrutural: `Resistência (Armadura)`, `Deslocamento`, `Carga`, `CdT`, `EM`, `Riqueza coletiva` e contador `Penalidades ignoradas`.
  - Atalhos de salto rápido: `Tripulação`, `Melhorias`, `Embarcação`, `Reparos`, `Economia`.
- **Tripulação (`#naval-tripulacao`):**
  - Faixa visual `Reduzida` vs `Completa`, contador de **Tripulação (extras)** (somente marinheiros comuns entram na contagem), contadores separados de **Oficiais nomeados** e **Jogadores (oficiais)** (não contam na lotação de extras).
  - Ações: `+ Oficial / nomeado`, `Vincular minha ficha` / `Desvincular minha ficha` (com confirmação via `#navalDialog`).
  - Cartões dos Jogadores (retrato, nome, Riqueza, trilha de Ferimentos) e dos Oficiais/Especialistas nomeados (retrato, nome, função, seletor de especialidade com custo, `%` do saque, accordion `Benefício da especialidade` e botão `Remover`).
- **Reparos (`#naval-reparos`):** seletor `Modalidade`, modificador de `Consertar`, `Tempo`, `Materiais` e textarea `Registro de reparos e avarias` (com preservação de rascunho).
- **Economia (`#naval-economia`):** `Riqueza coletiva`, seletor `Modo de economia` (`Soma dos dados dos jogadores` vs `Dado manual`), `Valor base do navio`, `Custo das melhorias` e `Parte do saque NPCs`.
- **Modal `Melhorias & Configurações` (`#navalConfigDialog`):**
  - **Aba `Melhorias navais`:** resumo de `EM`, `CdT` e `Custo estimado`; campo `Limite de EM personalizado`; seletor `Tipo de canhão`; lista agrupada por categoria com `−`/`+`, mensagens de bloqueio em tempo real (EM insuficiente, exclusividade, CdT, modelo) e accordion `Efeito e requisitos`.
  - **Aba `Embarcação e tipo`:** foto do navio (`Enviar imagem` / `Trocar imagem`), `Nome do navio`, `Descrição` e grade de modelos de embarcação (trocar um modelo já definido pede confirmação em `#navalDialog`, preservando nome, descrição e tripulação).

```mermaid
flowchart TD
    NAV["Aba Navios (#navalPanel)"] --> BAN["Banner: Nome + Modelo + Aviso ao vivo"]
    BAN -->|"Botão Melhorias"| MOD1["Modal #navalConfigDialog - Aba Melhorias navais"]
    BAN -->|"Botão Configurar navio"| MOD2["Modal #navalConfigDialog - Aba Embarcação e tipo"]
    MOD1 <-->|"Troca de aba no modal"| MOD2
    MOD2 -->|"Trocar modelo já escolhido"| CONF["Modal Confirmação (#navalDialog)"]

    NAV --> RES["Card Resumo: Casco, Velocidade, Canhões, Tripulação, Suprimentos"]
    NAV --> EST["Card Controles de Bordo: Ferimentos, CP, Moral, Extras, Estrutura"]
    EST -->|"Atalhos rápidos"| TRIP["Card Tripulação"]
    EST -->|"Atalho Melhorias / Embarcação"| MOD1

    NAV --> TRIP
    TRIP --> T1["Extras (marinheiros comuns): contam na lotação"]
    TRIP --> T2["Oficiais (Jogadores + Nomeados): não contam como extras"]
    TRIP -->|"Vincular / Desvincular ficha / Remover NPC"| CONF

    NAV --> REP["Card Reparos: Modalidade, Consertar, Tempo, Materiais, Registro"]
    NAV --> ECO["Card Economia: Riqueza coletiva, Modo soma/manual, Valor base, Saque NPCs"]
```

---

## Flow 5 — Jornada do Mestre

**Arquivos-fonte:** `naval/mestre.js`, `naval/access.js`, `naval/ficha.js`, `naval/identidade-v2.css`.

### 5.1 Topo do Painel (`header.ms-cabeca`)
- **`Liberações da Mesa` → Modal `#mestreLiberacoesDialog`:**
  - **`Nível da Party`** (`−` / `0..20` / `+`): define o teto de avanços liberados para Level Up dos jogadores.
  - **`Movimento pelo celular`**: controle segmentado **`Modo Turno` | `Modo Livre`**.
  - **Switches (`Sim` / `Não`):**
    - `Liberar fontes arcanas / magia` *(pede confirmação em `#mestreJanela` ao ligar; também muda o tema da sala para Fantasia)*.
    - `Liberar outras raças` *(padrão: criação humana)*.
    - `Liberar equipamentos fora de época` *(referência histórica de 1710)*.
- **`Permissões` → Modal `#pirateAdmin`:**
  - Lista perfis de jogadores com ações `Revogar` e `Remover senha` (abre confirmação `#roomAccessDialog`).
  - Lista perfis com `Acesso revogado` e ação `Apagar da lista`.
- **Abas `Mesa` | `Preparar`** (`role="tablist"`).

### 5.2 Ponte Fantasy Grounds 0.9.4 (na aba `Mesa`)
- Indicador de status em tempo real (`Ponte Fantasy Grounds conectada`, `Ponte não conectada nesta sala`, `Verificando ponte…`, `Sem conexão`, `Não foi possível verificar`).
- Accordion `Conectar Fantasy Grounds · versão 0.9.4`:
  - **Passo a passo (4 etapas):** (1) baixar e extrair o ZIP no PC Windows do mestre → (2) abrir `Abrir-Ponte-Mesa-Pirata.cmd` e entrar como Mestre na mesma sala → (3) digitar `/ponte on` no FG e confirmar a campanha aberta → (4) digitar código temporário no chat do mestre, se solicitado.
  - **4 Downloads diretos:**
    1. `Baixar pacote completo (ZIP)` (`/downloads/mesa-pirata-ponte-0.9.4.zip`)
    2. `Baixar só extensão (.ext)` (`/downloads/mesa-pirata-ponte-0.9.4.ext`)
    3. `Baixar guia de instalação` (`/downloads/guia-ponte-0.9.4.txt`)
    4. `Conferir versão e SHA-256` (`/downloads/manifesto-ponte-0.9.4.json`)

### 5.3 Aba `Mesa`
- **Faixa de Iniciativa (`.ms-init-slot`):** exibida automaticamente quando há cena de combate ativa no FG.
- **6 Ações Rápidas + Desfazer:** `Dar bene`, `Condição`, `Fim da luta`, `Descanso 1 h`, `Nova sessão` (todas abrem seleção de personagens em `#mestreJanela`) e **`Desfazer`** (desfaz até 40 ações da pilha `history`; também disponível no toast `#mestreAviso`).
- **Cartão do Navio:** resumo expansível (`Ferimentos`, `CP`, `Moral`, `Tripulação`) com steppers `−`/`+`, estatísticas, listas de Especialistas e Melhorias, e botões `Fim de viagem` (moral −1), `Tripulação descansou` (restaura CP) e `Abrir ficha do navio`.
- **Cartões dos Jogadores:** resumo com avatar/iniciais, nome, conceito, selo de estado, pips de ferimentos, benes, fadiga e condições.
  - **Expandido:** steppers (`Ferimentos`, `Fadiga`, `Benes`, `PP`), chips de condições, penalidade/Movimentação/Aparar/Resistência calculados e botão `Aplicar dano` (modal com faixas 0–3, 4–7, 8–11, 12–15 acima da Resistência).
  - **Ações de rodapé:**
    - Com ficha na conta: `Abrir ficha` (navega para a ficha com barra contextual `Voltar ao painel do mestre` `#mestreRetorno`) e `Apagar ficha`.
    - Sem ficha vinculada: `Remover da mesa` (confirmação em `#mestreJanela`).
- **Seção `Removidos da Mesa`:** lista perfis revogados com `Apagar da lista`.

### 5.4 Aba `Preparar` (área privada do Mestre)
- **`Nova cena` / `Editar cena` / `Excluir cena`** (em `#mestreJanela`).
- **Cenas recolhíveis** (`Recolher` / `Expandir (N)`):
  - **Anotações com auto-save:** grava automaticamente em `forjaNaval/master/{room}/scenes/{id}/notes` após 700 ms sem digitar, ao sair do campo (`focusout`) ou fechar a aba (`pagehide`).
  - **NPCs da cena:** checkbox para incluir/excluir do lote de envio, botão `Novo NPC` (ou `Editar`/`Ver`) abrindo `#mestreJanela` com Nome, Tipo (`Extra` | `Carta Selvagem`), Quantidade (`1–30`), 5 Atributos (`d4–d12`) e **seletor múltiplo de perícias** (chips removíveis + selects de perícia e dado + `+ Adicionar`).
  - **Fila de envio e Retry para o FG:** botão `Enviar N ao Fantasy Grounds` coloca NPCs marcados na fila com status em tempo real (`Pronto para enviar`, `Na fila`, `Aguardando ponte`, `Sem confirmação do FG`, `No FG`). Se passar **30 segundos** na fila com a ponte ativa sem confirmação, exibe **`Tentar novamente`** (reenvio idempotente com a mesma chave original via transação).

```mermaid
flowchart TD
    TOP["Painel do Mestre (#mestrePanel)"] --> LIB["Botão Liberações da Mesa -> #mestreLiberacoesDialog"]
    LIB --> LIB1["Nível da Party (0 a 20)"]
    LIB --> LIB2["Movimento: Modo Turno | Modo Livre"]
    LIB --> LIB3["Switches: Magia, Raças, Equipamentos fora de época"]

    TOP --> PERM["Botão Permissões -> #pirateAdmin"]
    PERM --> PERM1["Revogar acesso / Remover senha / Apagar da lista"]

    TOP --> TAB{"Abas do Painel"}
    TAB -->|"Mesa"| MESA["Aba Mesa"]
    MESA --> FG["Ponte FG 0.9.4: status + 4 passos + 4 downloads"]
    MESA --> QA["6 Ações Rápidas + Desfazer (pilha de 40)"]
    MESA --> SHIP["Cartão do Navio: expandir, steppers, Fim de viagem, CP cheio, Abrir Navios"]
    MESA --> PCS["Cartões dos Jogadores: expandir, steppers, condições, Aplicar dano"]
    PCS -->|"Com ficha"| VIEW["Abrir ficha + barra Voltar ao painel do mestre"]
    PCS -->|"Sem ficha"| REM["Remover da mesa"]

    TAB -->|"Preparar"| PREP["Aba Preparar (privada do Mestre)"]
    PREP --> CENA["Cenas recolhíveis (Expandir / Recolher)"]
    CENA --> NOTA["Anotações com auto-save (700 ms / blur / pagehide)"]
    CENA --> NPC["Novo / Editar NPC: atributos + seletor múltiplo de perícias"]
    CENA --> FILA["Enviar N ao FG -> Fila em tempo real"]
    FILA -->|"30s sem confirmação com ponte on"| RETRY["Botão Tentar novamente (reenvio idempotente)"]
```

---

## Tabela Consolidada de Rotas, Modais e Restrições Atuais

### 1. Rotas e Endpoints
| Rota / URL | Destino / Função |
| --- | --- |
| `/` | Entrada principal (Login se deslogado; redirecionamento automático se logado) |
| `/#mestre` | Abre diretamente o Painel do Mestre (somente se autenticado como Mestre/Admin) |
| `/#navios` ou `/navios` | Abre diretamente a aba Navios |
| `/?navio=<roomId>` | Abre/conecta a uma sala específica de navio |
| `/api/mesa-pirata/acesso` | API de listagem de perfis, login com/sem PIN, criação de perfil, alteração/remoção de PIN e exclusão de perfil revogado |
| `/downloads/mesa-pirata-ponte-0.9.4.{zip,ext}` | Pacote completo (ZIP) e extensão (`.ext`) da Ponte Fantasy Grounds 0.9.4 |
| `/downloads/guia-ponte-0.9.4.txt` e `/downloads/manifesto-ponte-0.9.4.json` | Guia de instalação e manifesto com versão e SHA-256 da Ponte 0.9.4 |

### 2. Inventário de Modais (`<dialog>`) — 21 modais mapeados
| ID / Classe do Modal | Origem (Arquivo) | Quem abre / Gatilho | Finalidade |
| --- | --- | --- | --- |
| `#roomAccessDialog` | `naval/room-access.js` | Menu › `PIN do perfil` / `Alterar PIN` ou `Permissões › Remover senha` | Definir/alterar PIN de 4 dígitos ou remover senha de um jogador |
| `#pirateAdmin` | `naval/access.js` | Mestre: botão `Permissões` (topo do Mestre ou Menu) | Gerenciar perfis autorizados (revogar, remover senha) e perfis revogados |
| `#fichaDialog` | `naval/ficha.js` | `Enviar ao FG`, `Fichas da mesa`, conflito `Qual ficha vale?`, `Versões da ficha`, avisos de exclusão | Fluxos de conta da ficha, lista de fichas do Mestre e exportação para o FG |
| `#criacaoRuleDialog` | `personagem/criacao.js` | Chips de Complicações, alerta `!` de teto, pílula `Máximo (d12) ?` | Explicação rápida de regras e remoção/leitura no manual de complicação |
| `#catalogDialog` | `index.html` + `criacao.js` | Etapa Equipamento › `Abrir catálogo de equipamentos` | Catálogo de equipamentos (2 colunas no mobile) com filtro, busca e compra |
| `#finalizeDialog` | `index.html` + `criacao.js` | Etapa Revisão › `Finalizar criação` | Validação final e transição da ficha de `creation` para `play` |
| `#budgetDialog` | `index.html` | Detalhamento de orçamento na ficha completa | Explicação detalhada dos pontos gastos e disponíveis |
| `#raceDialog` | `index.html` | Seleção de raça na ficha completa (quando raças liberadas) | Escolha e prévia de raças |
| `#glossaryDialog` | `index.html` | Menu › `Glossário` | Consulta pesquisável de termos e regras |
| `#manualStorageDialog` | `index.html` + `naval/panel.js` | Botão de manual local / compartilhado da mesa | Importar, compartilhar ou remover manual Markdown da mesa |
| `#newSheetDialog` | `index.html` | Menu › `Nova ficha` | Confirmação de reinício para criação de nova ficha |
| `#campaignRulesDialog` | `index.html` | Configurações de regras da campanha | Consulta/ajuste de regras de campanha |
| `.ej-inspect` | `personagem/em-jogo.js` | Clique em Atributo, Perícia ou Ataque sem ação direta no FG | Detalhes do teste/arma, status da ponte e atalho `Ver rolagens no FG` |
| `.forja-level-up` | `personagem/level-up.js` | Ícone de Level Up no nome do personagem ou Menu › `Level up` (local) | Assistente de evolução em 3 etapas (Melhoria → Escolha → Revisão) |
| `#levelUpFallbackDialog` | `personagem/level-up-host.js` | Menu › `Backup de Nível` | Salvar snapshot manual ou restaurar backup anterior de Level Up (até 12) |
| `#modoAcao` | `naval/modo-acao.js` | Automático ao entrar em combate, botão `Rolagens` ou aba `Modo ação` | Marcação de alvo, iniciativa, ações de turno e rolagens no Fantasy Grounds |
| `#mg` | `naval/movimento-grid.js` | Ficha em Jogo › botão `Mover` | Movimento tático em grade 13×13 (com simulação local ou envio ao FG) |
| `#navalConfigDialog` | `naval/panel.js` | Aba Navios › `Melhorias` ou `Configurar navio` | Modal com 2 abas: `Melhorias navais` e `Embarcação e tipo` |
| `#navalDialog` | `index.html` + `naval/panel.js` | Aba Navios: trocar modelo, vincular/desvincular ficha, remover NPC, convite | Confirmações navais e entrada/cópia de link da sala |
| `#mestreLiberacoesDialog` | `naval/mestre.js` | Painel do Mestre › `Liberações da Mesa` | Controle de `Nível da Party`, `Modo Turno | Modo Livre` e switches de liberação |
| `#mestreJanela` | `naval/mestre.js` | Painel do Mestre: ações rápidas, dano, cena, NPC, retry, confirmar magia | Formulários operacionais e confirmações do Mestre |

*(Total auditado: 21 modais `<dialog>` distintos entre estáticos no `index.html` e dinâmicos nos módulos JS.)*

### 3. Visibilidade por Perfil
| Área / Recurso | Visitante (Deslogado) | Jogador em Criação | Jogador em Jogo | Mestre / Admin |
| --- | --- | --- | --- | --- |
| Portão `#pirateLogin` | Visível (bloqueia app) | Oculto | Oculto | Oculto |
| Aba `Personagem` | — | Visível (Criação Guiada) | Visível (Ficha em Jogo) | Visível (própria ou visualizando jogador) |
| Aba `Navios` | — | **Oculta** | Visível | Visível |
| Aba `Modo ação` | — | Oculta | Visível em combate no FG | Visível em combate (se aplicável) |
| Botão `Fichas da mesa` | — | Oculto | Oculto | **Visível** |
| Aba `Mestre` | — | Oculta | Oculta | **Visível** (abre por padrão) |
| `Liberações da Mesa` & `Permissões` | — | Oculto | Oculto | **Visível** |
| `Level Up` & `Backup de Nível` | — | Oculto | Visível (`Level Up` conforme `partyLevel` ou local) | Visível na própria ficha |

### 4. Restrições Atuais e Itens Planejados para o Futuro
- **Uma ficha ativa por perfil/jogador:** atualmente cada `uid` de jogador mantém uma única ficha ativa sincronizada em `forjaNaval/sheets/{room}/{uid}`. O suporte a **múltiplas fichas por jogador** ficou planejado para uma versão futura.
- **Raça padrão humana na criação:** por padrão, a etapa 1 é `Nome e conceito` com raça humana automática; outras raças só aparecem quando o Mestre ativa `Liberar outras raças`.
- **Equipamentos restritos à era de 1710:** o catálogo filtra itens fora de época até o Mestre ativar `Liberar equipamentos fora de época`.
- **Magia e Tema Fantasia condicionados ao Mestre:** fontes arcanas, poderes e a estética visual Fantasia só são liberados na sala quando o Mestre ativa `Liberar fontes arcanas / magia`.
- **Aba `Navios` oculta durante a Criação Guiada:** decisão intencional de foco para evitar saída acidental antes de finalizar a ficha.
- **Exclusão de ficha não remove histórico externo:** apagar uma ficha remove o registro da sala/aparelho, mas preserva cópias arquivadas locais, o acesso do perfil e personagens já importados no Fantasy Grounds.
