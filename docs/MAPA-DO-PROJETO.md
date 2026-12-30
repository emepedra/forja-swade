# Mapa do Projeto — Mesa Pirata AGGHHHH

> Referência estrutural de diretórios, módulos, pipeline de build, esquema do Firebase RTDB e arquitetura de ponta a ponta.
> Alinhado ao código atual da branch `mesa-pirata` em **30/12/2026**.

---

## 1. Árvore Comentada de Diretórios e Módulos

```text
mesa-pirata-faxina-20261228/
├── index.html                        # SPA final gerada por naval/build.cjs (NÃO editar blocos NAVAL:CSS / NAVAL:JS à mão)
├── package.json                      # Scripts de build, staging, ponte FG e testes (Firebase SDK 13.4.0, firebase-tools 14.27.0)
├── firebase.local.json               # Configuração dos emuladores locais (Auth 9099, RTDB 9000, Storage 9199, Hosting 5000)
├── firebase.profiles-candidate.json  # Configuração de deploy Hosting (target forja) + Cloud Function mesaPirataProfiles
├── firebase.profiles-emulator.json   # Configuração de emulador com rewrite para mesaPirataProfiles
├── Abrir-Ponte-Mesa-Pirata.cmd       # Atalho Windows que inicia a Ponte Local do FG no PC do Mestre
├── catalogo.json / racas.json / poderes.json / equipamentos.json  # Bases estruturadas SWADE (sem texto do manual)
├── AGENTS.md / CLAUDE.md / README.md # Instruções de trabalho para agentes e histórico inicial da Forja
│
├── naval/                            # Núcleo da Mesa Pirata: sync, auth, navios, mestre, combate, tema e Ponte FG
│   ├── build.cjs                     # Empacotador que injeta 22 CSS + 2 JSON + 38 JS em index.html (--check valida sincronia)
│   ├── stage.cjs                     # Prepara firebase-public/ (index, SDK vendor, assets, preview do navio, ZIP da Ponte)
│   ├── preview.cjs                   # Gera navio-preview.html e miniatura Open Graph a partir de .firebase-prod/ship-preview/
│   ├── sync-catalog.cjs              # Sincroniza snapshot do Google Doc de navios para naval/catalog.json
│   ├── catalog.json                  # Catálogo naval (6 modelos, 21 melhorias, 13 especialistas, canhões e reparos)
│   ├── provisorios.json              # Parâmetros provisórios P5a (N1..N8) das regras navais
│   ├── database.rules.json           # Regras de segurança do namespace /forjaNaval no RTDB
│   ├── storage.rules                 # Regras do Cloud Storage (/forjaNaval/{room}/{image}.jpg, máx. 1 MB JPEG)
│   ├── firebase-config.example.js    # Modelo de configuração web pública (o real naval/firebase-config.js é ignorado pelo Git)
│   ├── *.js / *.css                  # Módulos de runtime e folhas de estilo (detalhados na Seção 2)
│   └── fg/                           # Ponte Local + Extensão Lua do Fantasy Grounds Unity (v0.9.4)
│       ├── ponte.cjs                 # Servidor HTTP/SSE local (127.0.0.1:47841) que media FG <-> Painel Local <-> RTDB
│       ├── painel.html / painel.js   # Painel web local do Mestre (login PIN, vínculo de fichas, fila, movimento)
│       ├── campanha.cjs              # Handshake de segurança da campanha aberta no FG (código temporário de 8 dígitos)
│       ├── movimento.cjs             # Protocolo de movimento/medição de tokens no mapa do FG
│       ├── mapa-imagem.cjs           # Leitura e recorte de imagem do mapa ativo no FG
│       ├── celular.js / cena.js / fichas.js / npcs.js  # Adaptadores de sincronia bidirecional no painel local
│       ├── pacote.cjs                # Empacotador determinístico do ZIP, .ext, guia e manifesto SHA-256 em downloads/
│       ├── ensaio.cjs                # Modo de ensaio local da Ponte sem tocar na campanha publicada
│       ├── atualizar-extensao-unificada.ps1 / LEIA-ME.md
│       ├── movimento-poc/            # Prova de conceito histórica de movimento (desativada em produção)
│       └── extension/                # Código-fonte da extensão Fantasy Grounds (.ext)
│           ├── extension.xml         # Manifesto v0.9.4 (ruleset SavageWorlds, 10 scripts Lua)
│           └── scripts/              # mesa_pirata_{acao,benes,defesa,equipamento,ficha,movimento,npc,ponte,pp,turno}.lua
│
├── personagem/                       # Módulos da Ficha de Personagem, Criação Guiada, Trilhas e Level Up
│   ├── criacao.js / creation-rules.js / verificador.js / liberacao.js
│   ├── trilhas.js / dados-visuais.js / ficha-fg.js
│   ├── em-jogo.js / progresso.js / level-up.js / level-up-host.js
│   └── *.css                         # Estilos de criação, ficha em jogo, vitais, trilhas, level-up e UI Kit
│
├── functions/                        # Cloud Functions v2 (Firebase)
│   ├── mesa-pirata-profiles/         # Função ativa: mesaPirataProfiles (PIN 4 dígitos, perfis, CAS no RTDB)
│   │   ├── index.cjs                 # Entrypoint onRequest (us-central1, nodejs22, concurrency 20)
│   │   ├── http.cjs / http-utils.cjs # Roteamento GET/POST, CORS, headers no-store e rate limiting
│   │   ├── contract.cjs              # Regras de negócio, hash scrypt de PIN 4 dígitos e emissão de custom token
│   │   ├── store.cjs / db-rest.cjs   # Transações CAS via ETag na REST API do RTDB
│   │   ├── provision-master.cjs / patch-rules.cjs
│   │   └── contract.test.cjs / store-http.test.cjs  # Suíte de 14 testes da Cloud Function
│   └── mesa-pirata-links/            # Emissor legado de links de convite (mantido para compatibilidade/histórico)
│
├── assets-uikit/                     # Ativos visuais do UI Kit (Lotes 1–8)
│   ├── *.png                         # Lotes 1–6: molduras Histórico/Fantasia, botões, abas, medalhões de categoria e navio, brasão
│   ├── edges/                        # 130+ ícones individuais de vantagens SWADE
│   ├── lote7/                        # Selo de lacre, moldura de retrato, rosa dos ventos, tema Fantasia mágico
│   │   └── icons/                    # 11 ícones de atributos e recursos vitais (agility..wounds)
│   └── lote8/                        # Molduras de cartas da criação, faixa de aviso e ícones de equipamento/pronto
│
├── assets-gemini/                    # Pranchas, texturas de convés/papel/latão, mares 16:9/9:16 e dados d4–d12
├── downloads/                        # Artefatos gerados da Ponte FG 0.9.4 (.zip, .ext, guia .txt, manifesto .json)
├── firebase-public/                  # Diretório de saída do staging (servido pelo Firebase Hosting)
├── design/                           # Tokens e auditoria de design (DESIGN.md, design-tokens.json, audit.cjs)
├── tests/                            # Suítes unitárias (*.test.cjs), emulador (*.emulator.cjs) e browser/E2E (*.cjs)
└── docs/                             # Documentação, decisões, registros de teste, mockups, protótipos e evidências
```

---

## 2. Como `naval/build.cjs` Monta `index.html` e Tabela de Responsabilidades

`naval/build.cjs` injeta os módulos diretamente no `index.html` entre dois pares de marcadores:
1. `/* NAVAL:CSS:START */ ... /* NAVAL:CSS:END */`: concatena **22 folhas CSS** na ordem exata de cascata.
2. `/* NAVAL:JS:START */ ... /* NAVAL:JS:END */`: serializa `FORJA_NAVAL_CATALOG` (`naval/catalog.json`) e `FORJA_NAVAL_PROVISORIOS` (`naval/provisorios.json`) e concatena **38 scripts JS** separados por `;`.

### 2.1 Scripts de Build, Staging e Utilitários (`.cjs`)

| Arquivo | Responsabilidade |
|---|---|
| `naval/build.cjs` | Injeta HTML das abas/painel naval, 22 CSS, 2 JSON e 38 JS em `index.html`. Com `--check`, valida se `index.html` está atualizado. |
| `naval/stage.cjs` | Monta `firebase-public/` (copia `index.html`, Firebase SDK compat, `firebase-config.js`, `assets-gemini/`, `assets-uikit/`, `assets-uikit/edges/`, prévia do navio e pacote da Ponte FG). |
| `naval/preview.cjs` | Gera `navio-preview.html` e miniatura JPEG com hash para prévia Open Graph da rota `/navios/<slug>`. |
| `naval/sync-catalog.cjs` | Converte snapshot JSON do Google Doc de navios em `naval/catalog.json`. |
| `naval/fg/ponte.cjs` | Servidor HTTP/SSE local (`127.0.0.1:47841`) que faz polling com o FG, aplica diffs de recursos/fichas/ações e roteia login de Mestre. |
| `naval/fg/pacote.cjs` | Empacota de forma determinística `mesa-pirata-ponte-0.9.4.{zip,ext}`, guia e manifesto SHA-256 em `downloads/`. |
| `naval/fg/campanha.cjs` | Gera e valida código temporário de sessão (8 dígitos) para vincular a campanha certa no FG. |
| `naval/fg/movimento.cjs` / `mapa-imagem.cjs` | Controle de posição/medição de tokens e leitura de dimensões/imagem do mapa ativo no FG. |

### 2.2 Scripts JS de Runtime (na ordem exata de injeção do `build.cjs`)

| # | Módulo | Responsabilidade |
|---|---|---|
| 1 | `naval/model.js` | Modelo puro do navio: `derive()`, regra de tripulação (só `commonCrew`/extras), limites de EM/CdT/CP e validações de melhorias. |
| 2 | `naval/regras-navio.js` | Motor puro P5a (CP, traços de embarcação, baixas, moral, viagem, saque, recarga, comando e undo). |
| 3 | `naval/acoes-navio.js` | Adaptador injetável de confirmação de ações navais (sem DOM/Firebase). |
| 4 | `naval/recursos.js` | Tabela canônica dos 11 recursos de jogo (`wounds`, `fatigue`, `bennies`, `pp`, 7 condições) e transações delta (`trade`/`change`). |
| 5 | `naval/acao.js` | Contrato de ações de combate e codificação de pedidos entre site, Ponte e FG. |
| 6 | `naval/sync.js` | Abstração de persistência (`localStore` e `firebaseStore`), auth custom token, upload/leitura autenticada de retratos no Storage. |
| 7 | `naval/sheet.js` | Serialização/desserialização em árvore (`toTree`/`fromTree`) da ficha para o RTDB e diálogos de confirmação. |
| 8 | `personagem/ficha-fg.js` | Conversão e diff bidirecional entre ficha da Forja e estrutura SavageWorlds do Fantasy Grounds (`SKILLS`, `numbers`). |
| 9 | `personagem/creation-rules.js` | Regras puras de criação SWADE (orçamentos, pré-requisitos AND/OR, incompatibilidades, raças). |
| 10 | `personagem/liberacao.js` | Filtros puros de visibilidade de conteúdo condicionado às liberações da mesa (ex.: arcano). |
| 11 | `naval/room-access.js` | Cliente HTTP de `/api/mesa-pirata/acesso`, tela de perfis, teclado PIN 4 dígitos (toque/desktop) e diálogos de PIN/reset. |
| 12 | `naval/access.js` | Orquestração de sessão (`ForjaAccess`), gate de login, gestão de permissões (`#pirateAdmin`) e observação de perfis revogados. |
| 13 | `naval/ficha.js` | Sincronização completa da ficha na conta (`forjaNaval/sheets/<room>/<uid>`), histórico de versões, visualização pelo Mestre e exclusão. |
| 14 | `personagem/verificador.js` | Interface do verificador de regras (`ForjaRegras`) que traduz pendências e bloqueios para a UI. |
| 15 | `naval/equipamento-acao.js` | Ações de equipamento/inventário integradas ao modo de combate. |
| 16 | `naval/iniciativa.js` | Renderização da faixa de iniciativa de combate compartilhada (cartas, turno ativo, retratos e status). |
| 17 | `naval/modo-acao.js` | Modo Ação em combate: seleção de alvo, rolagem de ataque/perícia/dano/bene e envio para `actions/<room>/<uid>/ask`. |
| 18 | `naval/mestre-regras.js` | Regras puras do Painel do Mestre (status do jogador, penalidades, dano, descanso, parsing de perícias de NPC). |
| 19 | `naval/mestre-grid.js` | Layout responsivo e animação da grade de cartões de tripulação no Painel do Mestre. |
| 20 | `naval/movimento-regras.js` | Regras puras da grade de movimento tático (alcance, células, coordenadas). |
| 21 | `naval/movimento-grid.js` | Interface do diálogo de movimento pelo celular (`#mg`, grade 13×13, envio para `actions/<room>/<uid>/moveAsk`). |
| 22 | `naval/nivel.js` | Controlador de liberações da sala (`partyLevel`, fallback `levelUp`, `races`, `offEraEquipment`, `movement`) e botão de Level Up. |
| 23 | `naval/mestre.js` | Painel do Mestre completo: abas Mesa e Preparar, modal Liberações da Mesa, ações rápidas com undo, cenas recolhíveis e NPCs com chips de perícias. |
| 24 | `naval/manual-mesa.js` | Compartilhamento autenticado do manual privado da campanha em `forjaNaval/manual`. |
| 25 | `naval/panel.js` | Controlador principal da aba Navios, modal `#navalConfigDialog`, sincronização de perfil/recursos pessoais, auto-open do Mestre e upload de retratos. |
| 26 | `personagem/dados-visuais.js` | Decoração visual de dados (`d4`–`d12`) na ficha e criação. |
| 27 | `personagem/trilhas.js` | Mapa interativo de Trilhas de vantagens na etapa Vantagens da criação guiada. |
| 28 | `personagem/criacao.js` | Fluxo da Criação Guiada em 8 etapas, persistência de etapa por personagem e transição para tela Pronto / Ficha em Jogo. |
| 29 | `personagem/progresso.js` | Motor puro P2 de avanços/estágios (Novato a Lendário), mantendo criação e `advanceLog` separados. |
| 30 | `personagem/level-up.js` | Diálogo guiado de escolha de avanço (atributo, perícia, vantagem, reduzir complicação). |
| 31 | `personagem/level-up-host.js` | Adaptador local de Level Up + sistema de **Fallback/Backup de Nível** (`forja-levelup-fallback-v1:*`, até 12 snapshots). |
| 32 | `personagem/em-jogo.js` | Projeção da Ficha em Jogo (`#emJogo`): HUD, vitais, Benes sem teto artificial, ataques, inventário, poderes e notas. |
| 33 | `naval/fullscreen.js` | Barra superior de ferramentas (`.pirata-fullscreen-toolbar`) e modo tela cheia progressivo. |
| 34 | `naval/tema-mesa.js` | Alternância automática entre tema **Histórico** (`data-tema-mesa=true`) e tema **Fantasia** (`data-tema=fantasia`, quando `unlocks/arcane === true`). |
| 35 | `naval/ui-modal.js` | Aprimoramentos de foco, fechamento e acessibilidade para diálogos nativos `<dialog>`. |
| 36 | `naval/mobile-header.js` | Adaptação reversível do cabeçalho e menu Arquivos para telas estreitas (iPhone Safari / mobile). |
| 37 | `naval/app-update.js` | Verificação de atualização sob demanda sem apagar dados locais. |
| 38 | `naval/dicas-oficiais.js` | Popover de consulta rápida de regras oficiais SWADE na ficha e no movimento (`#dicaSwade`). |

### 2.3 Folhas CSS (na ordem exata de cascata do `build.cjs`)

1. `naval/movimento-grid.css` — Grade tática 13×13 de movimento.
2. `naval/panel.css` — Layout do painel de Navios e modal de Melhorias/Configurações.
3. `naval/room-access.css` — Tela de login, cartões de perfil e teclado PIN 4 dígitos.
4. `personagem/trilhas.css` — Base do modo Trilhas de vantagens.
5. `naval/acoes.css` — Grade de ações e equipamentos em combate.
6. `personagem/level-up.css` — Diálogos de Level Up e Fallback de Nível.
7. `naval/mesa.css` — Layout do Painel do Mestre (Mesa, Preparar, cenas, NPCs).
8. `personagem/ficha-criacao.css` — Estrutura da Criação Guiada.
9. `naval/interface.css` — Direção náutica base (fundos, tábuas, superfícies).
10. `personagem/mapa-trilhas.css` — Estilização náutica das rotas e nós das Trilhas.
11. `naval/controles.css` — Faixa de iniciativa e controles táticos.
12. `personagem/ficha.css` — Layout estrutural da Ficha em Jogo (`#emJogo`).
13. `naval/menu.css` — Menu de ações, destaque de Level Up pronto e controles de cabeçalho.
14. `personagem/ficha-vitais.css` — Cartões de vitais, ferimentos, fadiga, benes e PP.
15. `personagem/navegacao.css` — Pílula de status da conta e navegação da ficha.
16. `personagem/uikit-ficha.css` — Molduras e texturas UI Kit da Ficha em Jogo (Histórico).
17. `personagem/uikit-criacao.css` — UI Kit da Criação Guiada (incluindo catálogo 2 colunas `>= 900px`).
18. `personagem/uikit-trilhas.css` — UI Kit do layout naval das Trilhas.
19. `naval/lote6.css` — Assets do Lote 6 (Fantasia, brasão de login, medalhões de navio, anel de PP).
20. `naval/dicas-oficiais.css` — Popover `#dicaSwade` de dicas oficiais.
21. `naval/uikit-dialogs.css` — Molduras e controles de diálogos nativos `<dialog>`.
22. `naval/identidade-v2.css` — Camada final de identidade visual v2 (tipografia, Lotes 7–8, polimento `unslop-ui` + `mobile-native`).

---

## 3. Mapa de Dados do Firebase RTDB

Todos os dados da Mesa Pirata vivem exclusivamente sob `/forjaNaval` (definido em `naval/database.rules.json`):

```text
/forjaNaval
├── campaignRoom                   # ID (32 hex) da sala canônica da campanha (leitura autenticada, escrita bloqueada)
├── mediaKey                       # Chave (32 hex) usada como prefixo de pasta no Cloud Storage
├── ownerLinkUid                   # UID do Mestre/proprietário (lido apenas por __mesa_pirata_link_issuer)
├── ownerReady                     # true — permite ao cliente verificar se a sessão atual é o proprietário
├── profileMasterPassword          # Hash scrypt$v1$... do PIN de 4 dígitos do Mestre (lido/escrito só pela Function)
│
├── profileAuth/                   # Gestão de perfis (escrita exclusiva __mesa_pirata_profile_writer; deleção de revogado pelo Mestre em directory)
│   ├── directory/<mp-link-uid>    # { name, active } — lista pública de perfis lida pelo endpoint GET
│   ├── records/<mp-link-uid>      # { uid, role: "player", active, pendingGrant?, passwordHash? }
│   └── names/<sha256_canon>       # Reserva atômica de nome normalizado -> <mp-link-uid>
│
├── access/                        # Grants ativos da mesa
│   └── <uid>                      # { name, email: "", role: "player" | "manager" }
│
├── manual/                        # Manual privado compartilhado da mesa { schema: 1, room, by, at, book }
│
├── rooms/<roomId>/                # Estado compartilhado da sala (leitura: todos autorizados)
│   ├── ship/                      # Ficha do navio (schema: 1, type, name, commonCrew, wounds, cp, morale, upgrades, npcs, ...)
│   ├── players/<uid>/             # Cartão público na mesa: { name, wealth, wounds, maxWounds, portrait, play: { fatigue, bennies, pp, 7 flags }, fg: { link, n, seen } }
│   ├── scene/                     # Ordem de iniciativa publicada pela Ponte: { at, round, list: [{ id, name, pc, side, turn, uid? }] }
│   └── unlocks/                   # Liberações do Mestre: { partyLevel (0..20), levelUp?, races?, movement?, offEraEquipment?, arcane? }
│
├── sheets/<roomId>/<uid>/         # Ficha completa do personagem (leitura/escrita: dono da ficha ou Mestre)
│   ├── fields/                    # Árvore da ficha (characterId, name, attrs, skills, portrait, ...)
│   ├── meta/                      # { at, by, active }
│   ├── history/<id>/              # Versões anteriores restauráveis { at, by, reason, characterId, name, json }
│   └── fg/                        # Fila de exportação ao FG { asked, go, made, requestedCharacterId, error }
│
├── actions/<roomId>/<uid>/        # Canal de combate e movimento por jogador (jogador + Mestre)
│   ├── ask/                       # Pedido de rolagem/ação do jogador { id, at, target, kind, item }
│   ├── state/                     # Estado de alvos, ações disponíveis, acertos e confirmação { at, targets, acts, hits, done }
│   ├── moveAsk/                   # Pedido de movimento no grid { revision, gx, gy, at } (requer unlocks/movement === true)
│   └── movement/                  # Retorno de mapa/posição/medição publicado pela Ponte
│
└── master/<roomId>/               # Área privada exclusiva do Mestre/gerente
    ├── ponte/                     # Heartbeat da Ponte conectada { at }
    └── scenes/<sceneId>/          # Cenas preparadas { name, notes, at, npcs/<npcId>: { name, wild, count, attrs, skills, at, go?, made? } }
```

### Namespaces Preservados (Fora de Escopo)

O projeto Firebase `arcane-focus-e6e0c` é compartilhado com outros aplicativos de Pedra (como o **Tabletop Tracker** e demais nós irmãos de `/forjaNaval` na raiz do RTDB).
- **Regra absoluta:** nenhum deploy da Mesa Pirata pode sobrescrever a raiz do RTDB. Apenas o nó `/forjaNaval` pertence a este repositório; todos os outros namespaces do projeto são intocáveis.

---

## 4. Arquitetura Completa (Mermaid)

```mermaid
flowchart LR
  subgraph Client["Frontend SPA (mesa-pirata-agghhhh.web.app)"]
    UI["index.html\n(Criação Guiada, Ficha em Jogo,\nNavios, Painel do Mestre)"]
    AuthUI["room-access.js + access.js\n(Perfis & PIN 4 dígitos)"]
  end

  subgraph Firebase["Firebase (arcane-focus-e6e0c)"]
    CF["Cloud Function\nmesaPirataProfiles\n(/api/mesa-pirata/acesso)"]
    FBAuth["Firebase Auth\n(Custom Token mesaPirataLink)"]
    RTDB["Realtime Database\n(/forjaNaval/*)"]
    Storage["Cloud Storage\n(/forjaNaval/{mediaKey}/*.jpg)"]
  end

  subgraph LocalPC["PC Windows do Mestre (127.0.0.1:47841)"]
    PanelLocal["Painel Local da Ponte\n(naval/fg/painel.html + painel.js)"]
    Bridge["Servidor Ponte Local\n(naval/fg/ponte.cjs + movimento.cjs)"]
  end

  subgraph FGU["Fantasy Grounds Unity (SavageWorlds)"]
    Ext["Extensão Lua v0.9.4\n(Mesa Pirata - Ponte com a Forja\n10 scripts mesa_pirata_*.lua)"]
  end

  AuthUI -->|"GET perfis / POST login, criar, PIN"| CF
  CF -->|"CAS ETag + scrypt"| RTDB
  CF -->|"Emite Custom Token"| FBAuth
  FBAuth -->|"Sessão autenticada"| UI

  UI <-->|"Transações delta, fichas,\nnavio, liberações, ações"| RTDB
  UI <-->|"Upload/Leitura JPEG\n(Bearer Firebase Token)"| Storage

  PanelLocal -->|"Login PIN Mestre"| Bridge
  Bridge -->|"Proxy restrito de login"| CF
  PanelLocal <-->|"Sync bidirecional:\nrooms, sheets, actions, master"| RTDB
  PanelLocal <-->|"SSE + HTTP local\n(127.0.0.1:47841)"| Bridge
  Bridge <-->|"Polling HTTP ~1s\n(/ponte on + código 8 dígitos)"| Ext
```
