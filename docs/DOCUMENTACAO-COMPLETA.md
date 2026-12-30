# Documentação Completa — Mesa Pirata AGGHHHH

> **Fonte da verdade técnica do repositório** (`mesa-pirata`).
> Última revisão alinhada ao código atual em **30/12/2026**.

---

## 1. Visão Geral

A **Mesa Pirata AGGHHHH** é uma aplicação web SPA (Single Page Application) construída sobre a base da **Forja SWADE** para conduzir campanhas de *Savage Worlds Edição Aventura (SWADE)* com temática náutica/pirata (tema **Histórico 1710** e tema **Fantasia**).

Ela unifica em uma única página (`index.html`, montada por `naval/build.cjs`) quatro frentes:
1. **Criação Guiada** de personagens com validação de regras SWADE e mapa de **Trilhas** de vantagens.
2. **Ficha em Jogo** com HUD de recursos sincronizados em tempo real, rolagem integrada ao Fantasy Grounds e **Level Up** controlado por nível da party com backup/fallback.
3. **Navios & Tripulação** com painel coletivo de embarcação, melhorias navais, tripulação (extras vs. oficiais), reparos e economia.
4. **Painel do Mestre** com controle de cena, ações rápidas com desfazer, liberações da mesa, preparação de NPCs e integração bidirecional com o **Fantasy Grounds Unity** via **Ponte Local (`0.9.4`)**.

### Ambiente, Projeto e Branches

| Item | Valor oficial |
|---|---|
| **URL de produção** | `https://mesa-pirata-agghhhh.web.app` |
| **Projeto Firebase** | `arcane-focus-e6e0c` (target Hosting: `forja`, diretório público: `firebase-public/`) |
| **Endpoint de acesso** | `/api/mesa-pirata/acesso` (rewrite do Hosting para a Cloud Function `mesaPirataProfiles`, `us-central1`) |
| **Branch ativa de desenvolvimento** | `mesa-pirata` |
| **Branch `main`** | Edição pública legada da Forja SWADE (`v0.7.4`), sem Navios, sem login e sem Ponte FG |
| **Versão da Ponte / Extensão FG** | `0.9.4` (`Mesa Pirata - Ponte com a Forja`) |

---

## 2. Autenticação e Perfis

O acesso à Mesa Pirata não utiliza e-mail nem Google Auth na tela de entrada. A autenticação é baseada em **perfis nominais + Custom Tokens do Firebase Auth** (claim `mesaPirataLink: true`), emitidos pela Cloud Function `mesaPirataProfiles` (`functions/mesa-pirata-profiles/`).

### Regras de Credenciais e PIN

- **Mestre:** acessa pela aba **Sou Mestre** com **PIN obrigatório de exatamente 4 dígitos numéricos** (`/^\d{4}$/`). Em telas sensíveis ao toque (`pointer: coarse`, iOS/Android), o app exibe teclado numérico PIN próprio (`room-pin-pad`); no desktop, aceita digitação direta.
- **Jogadores:**
  - **Perfil aberto (padrão ao criar):** qualquer jogador cria seu perfil informando apenas o nome (1–60 caracteres normalizados em NFKC, sem colisões canônicas de nome e sem usar o nome reservado `mestre`). O perfil nasce aberto e já recebe grant `role: "player"` em `forjaNaval/access/<uid>`.
  - **Perfil protegido (opcional):** após entrar, o jogador pode definir um **PIN de 4 dígitos** pelo menu (`PIN do perfil`). A partir daí, novos acessos exigem o PIN.
  - **Esquecimento / Reset:** o Mestre/dono pode remover o PIN de um jogador (`acao: "resetar"`), voltando o perfil ao estado aberto sem jamais expor o PIN anterior.
  - **Alteração do PIN do Mestre:** feita exclusivamente pelo proprietário autenticado (`acao: "alterarSenhaMestre"`), exigindo o PIN atual e o novo PIN (ambos de 4 dígitos), gravado via CAS com ETag em `forjaNaval/profileMasterPassword`.
- **Armazenamento seguro de PINs:** hash `scrypt` (`N=32768, r=8, p=1, keylen=32`, salt aleatório de 16 bytes) no formato `scrypt$v1$<salt_b64url>$<hash_b64url>`, comparado com `timingSafeEqual`.

### Cloud Function `mesaPirataProfiles`

Implementada em `functions/mesa-pirata-profiles/` (`nodejs22`, `region: us-central1`, `concurrency: 20`, `memory: 256MiB`, `maxInstances: 1`):

| Método | `acao` | Autenticação | Função |
|---|---|---|---|
| `GET` | — | Pública (CORS restrito) | Lista perfis ativos (`[{ id: "mestre", name: "Mestre" }, ...jogadores]`) a partir de `forjaNaval/profileAuth/directory`. |
| `POST` | `login` | Pública (throttle por IP+perfil) | Valida PIN (obrigatório para `mestre`, condicional para jogador) e emite Custom Token (`mesaPirataLink: true`). |
| `POST` | `criar` | Pública | Cria perfil atômico (`mp-link-<32hex>`) com CAS em `profileAuth` + finalização de grant `player` em `access/<uid>`, evitando nomes duplicados mesmo sob 15 acessos simultâneos no mesmo IP. |
| `POST` | `proteger` | `Bearer <ID Token>` (próprio jogador) | Define ou altera o PIN de 4 dígitos do próprio perfil via CAS. |
| `POST` | `alterarSenhaMestre` | `Bearer <ID Token>` (dono) | Altera o PIN de 4 dígitos do Mestre via CAS em `profileMasterPassword`. |
| `POST` | `renomear` | `Bearer <ID Token>` (dono) | Renomeia perfil preservando UID e atualizando reserva de nome e grant. |
| `POST` | `resetar` | `Bearer <ID Token>` (dono) | Remove `passwordHash` do jogador, tornando o perfil aberto novamente. |
| `POST` | `apagarPerfil` | `Bearer <ID Token>` (dono) | Exclui definitivamente um perfil cujo acesso já foi revogado em `access/<uid>`, liberando a reserva do nome. |

A escrita no RTDB pela função usa identidades técnicas isoladas (`__mesa_pirata_link_issuer` e `__mesa_pirata_profile_writer`) com validação estrita em `naval/database.rules.json`.

---

## 3. Módulos Funcionais

### 3.1 Criação Guiada (`personagem/criacao.js`, `creation-rules.js`, `trilhas.js`)

Fluxo linear e assistido em até **8 etapas** (a etapa de Poderes aparece dinamicamente apenas quando o personagem possui `Antecedente Arcano`):

1. **Nome e conceito** (ou **Nome e raça**, quando o Mestre libera `unlocks/races`): nome, conceito e upload/troca de retrato pelo componente compartilhado de `naval/panel.js`. Por padrão, personagens iniciam como **Humano**.
2. **Complicações:** escolha opcional (Menor = 1 pt, Maior = 2 pts; até 4 pontos computados para gasto).
3. **Atributos:** cinco atributos começando em `d4` (1 ponto por passo), exibidos em **catálogo de 2 colunas** em telas `>= 900px` (`uikit-criacao.css`) e 1 coluna no celular.
4. **Perícias:** 1 ponto por passo até o atributo vinculado, 2 pontos acima; catálogo responsivo em **2 colunas** no desktop.
5. **Vantagens:** alternância entre modo **Trilhas** (mapa visual de pré-requisitos por estágio em `trilhas.js`) e modo **Lista**; filtro de busca e grupo; respeito automático às liberações da mesa (`liberacao.js` para fontes arcanas).
6. **Poderes** *(condicional)*: seleção de origem arcana e poderes iniciais quando o personagem escolhe `Antecedente Arcano`.
7. **Equipamento:** compra com orçamento inicial; respeita `unlocks/offEraEquipment` (referência histórica de 1710 por padrão).
8. **Revisão:** conferência de pendências pelo `ForjaRegras` (`verificador.js`), botão de finalização para a fase `play` e tela de **Pronto** com atalho de envio ao Fantasy Grounds e retorno direto à Ficha em Jogo.

A criação mantém a posição de rolagem em `.criacao-corpo` e move o status da conta para o cabeçalho principal (`.pirata-fullscreen-toolbar`), evitando faixas duplicadas.

### 3.2 Ficha em Jogo (`personagem/em-jogo.js`, `naval/panel.js`, `naval/nivel.js`, `personagem/level-up*.js`)

Projeção operacional (`#emJogo`) sincronizada com a ficha da conta e com o cartão da mesa:

- **HUD de Combate e Vitais:**
  - Métricas derivadas no topo: **Deslocamento**, **Aparar** e **Resistência (Armadura)**.
  - Cartões de recursos sincronizados via transações delta (`ForjaRecursos.change` / `trade`, nunca sobrescrevendo o total de outro aparelho): **Ferimentos** (`0..maxWounds`), **Fadiga** (`0..2`), **Benes**, **Abalado** e **Pontos de Poder** (quando aplicável).
  - **Benes sem teto artificial na interface:** tanto `em-jogo.js` (`max = NaN`) quanto `panel.js` (`top = 0`) exibem o saldo real sem barra de teto fixa (mostrando até 6 marcadores visuais e o número completo), respeitando apenas o limite estrutural de segurança das regras RTDB (`<= 20`).
  - **Elementos clicáveis:** atributos, perícias e ataques abrem inspeção oficial / envio de rolagem ao Fantasy Grounds (`modo-acao.js` e `dicas-oficiais.js`).
- **Level Up por Nível da Party + Fallback:**
  - Em `naval/nivel.js`, o ícone de Level Up (`✦` / seta ao lado do nome do personagem) fica ativo quando `currentAdvances() < unlocks/partyLevel` (faixa `0..20` definida pelo Mestre) — com compatibilidade de fallback para o booleano legado `unlocks/levelUp` quando `partyLevel` não estiver definido.
  - Em `personagem/level-up-host.js`, antes de cada avanço confirmado (ou manualmente pelo botão **Backup de Nível**), é salvo um snapshot completo no `localStorage` (`forja-levelup-fallback-v1:<characterId>`, retendo até **12 pontos de restauração**), permitindo reverter avanços indevidos com revisão nova (`progressRevision`) e sincronização imediata.

### 3.3 Navios & Tripulação (`naval/model.js`, `naval/regras-navio.js`, `naval/panel.js`)

Painel coletivo compartilhado por toda a mesa conectada (1 navio canônico por sala):

- **Catálogo (`naval/catalog.json`):** 6 modelos de embarcação (`escuna`, `brig`, `navio-pirata`, `fragata`, `galeao`, `nau`), 21 melhorias navais, 13 especialistas e 3 modalidades de reparo (`emergencia`, `porto`, `alto-mar`).
- **Regra oficial de Tripulação (`model.js` e `panel.js`):**
  - **Somente extras (marinheiros comuns — `commonCrew`) entram na contagem da tripulação.**
  - **Oficiais não contam:** jogadores vinculados (`players`) e NPCs nomeados/especialistas (`ship.npcs`) ficam fora da soma de lotação.
  - Faixas oficiais: `0` = sem tripulação (`insuficiente`, CP = 0); `1` até `idealMin - 1` = tripulação reduzida (`reduzido`, CP pela metade); `idealMin` até `maxCrew` = tripulação completa (`ideal`); acima de `maxCrew` = capacidade excedida (`excedido`).
- **Melhorias & Configurações em Modal (`#navalConfigDialog`):**
  - Ações de evolução e configuração da embarcação ficam fora do fluxo principal, concentradas em um modal com duas abas: **Melhorias navais** (EM, CdT, tipo de canhão, catálogo agrupado com explicação de bloqueios) e **Embarcação e tipo** (nome, descrição, imagem do navio e seletor dos 6 modelos).
  - Rascunhos em campos de texto/número são preservados em `pendingDrafts` caso a conexão oscile e sincronizados automaticamente ao reconectar.

### 3.4 Painel do Mestre (`naval/mestre.js`, `mestre-regras.js`, `mestre-grid.js`)

Área restrita a contas com perfil de Mestre (`owner` ou `role === 'manager'`):

- **Auto-open no login:** ao autenticar como Mestre sem rota explícita de navio (`#navios` ou `?navio=`), `panel.js` (`mastering()`) ativa automaticamente a aba **Mestre** (`masterAutoOpened = true`).
- **Liberações da Mesa em Modal (`#mestreLiberacoesDialog`):**
  - **Nível da Party (`0..20`):** incrementa/decrementa `rooms/<sala>/unlocks/partyLevel` (limpando o flag legado `levelUp`), liberando automaticamente o Level Up para jogadores abaixo daquele nível.
  - **Movimento pelo celular (`Modo Turno | Modo Livre`):** controle segmentado que alterna `unlocks/movement` (`null` = Modo Turno; `true` = Modo Livre).
  - **Switches de criação:** liberar fontes arcanas/magia (`arcane`, com confirmação), liberar outras raças (`races`) e liberar equipamentos fora de época (`offEraEquipment`).
- **Aba Mesa:**
  - Faixa de iniciativa (`iniciativa.js`) quando há combate ativo no FG.
  - **Ações rápidas:** Dar bene, Condição, Fim da luta, Descanso 1 h, Nova sessão e **Desfazer** (pilha de até **40 operações reversíveis**, com toast de desfazer imediato).
  - Cartão expansível do **Navio** e grade responsiva de **Personagens** (`mestre-grid.js`), com ajustes diretos de Ferimentos, Fadiga, Benes, PP, condições e aplicação de dano.
  - **Remoção de cartões órfãos:** personagens listados na mesa sem ficha completa vinculada exibem o botão **Remover da mesa** (`removercard`), com confirmação e suporte a desfazer.
  - **Removidos da Mesa:** lista perfis revogados em `profileAuth/directory` com botão **Apagar da lista** (`apagarPerfil`).
- **Ponte Fantasy Grounds `0.9.4`:**
  - Indicador de status em tempo real (`master/<sala>/ponte`) e painel recolhível com passos de instalação e links de download em `/downloads/` (`mesa-pirata-ponte-0.9.4.zip`, `.ext`, `guia-ponte-0.9.4.txt`, `manifesto-ponte-0.9.4.json` com SHA-256).
- **Aba Preparar (Cenas e NPCs):**
  - **Cenas recolhíveis** (`collapsedScenes`) com anotações salvas com debounce (`700ms`).
  - **Novo NPC / Editar NPC:** tipo (Extra ou Carta Selvagem), quantidade (`1..30`), 5 atributos (`d4..d12`) e **seletor múltiplo de perícias em chips** (`#msNpcSkillChips` + `#msNpcSkillName` + `#msNpcSkillDie`), com envio em fila ao Fantasy Grounds e reenvio seguro (`retry`) se a confirmação passar de 30s.

---

## 4. Identidade Visual e Ativos

A direção de arte segue as referências aprovadas por Pedra (**Piratas do Caribe**, **One Piece** e **Sea of Thieves**) e as regras de [`docs/gosto-pedra.md`](gosto-pedra.md):

- **Zero CSS chapado:** toda a interface ativa usa pergaminho granulado, molduras em `border-image`, selos de lacre, placas de latão e fundos temáticos náuticos/mágicos.
- **Tipografia v2 (`naval/identidade-v2.css`):**
  - Hero: `Pirata One`
  - Títulos e cabeçalhos: `Almendra`
  - Corpo textual: `Source Serif 4`
  - UI e números tabulares: `Alegreya Sans` (`font-variant-numeric: tabular-nums`), com piso mínimo de legibilidade `>= 12.5px`.
- **Padrões de interface:** `unslop-ui` (hierarquia clara, sem ruído decorativo gratuito, botões e badges coesos) e `mobile-native` para **iPhone Safari** (scroll único nativo da página sem sub-scroll brigando com o dedo, `100dvh`, teclado PIN dedicado em toque, alvos mínimos de `44px`, proteção contra barra inferior do Safari).
- **Organização de ativos:**
  - `assets-uikit/` (Lotes 1–6): molduras (`panel-frame.png`, `bar-frame.png`, `fantasia-panel-frame.png`, `fantasia-bar-frame.png`, `fantasia-pp-ring.png`), botões e abas (`btn-parchment.png`, `tab-teal-caret.png`, `ribbon-teal.png`, `stage-badge.png`), brasão de login (`login-crest.png`), medalhões de categorias (`medal-*.png`) e navio (`ship-*.png`), cartas de trilha (`card-*.png`) e **130+ ícones de vantagens** em `assets-uikit/edges/`.
  - `assets-uikit/lote7/` (+ `icons/`): selo de lacre (`wax-seal-red.png`), moldura de retrato procurado (`wanted-portrait-frame.png`), rosa dos ventos (`compass-watermark.png`), fundo e moldura mágica (`bg-fantasia-magia.png`, `fantasia-magic-frame.png`) e 11 ícones de atributos/vitais (`agility.png`, `bennies.png`, `fatigue.png`, `pace.png`, `parry.png`, `smarts.png`, `spirit.png`, `strength.png`, `toughness.png`, `vigor.png`, `wounds.png`).
  - `assets-uikit/lote8/`: molduras de cartão de criação (`card-parchment-frame.png`, `card-hindrance-frame.png`), faixa de aviso (`banner-warning-scroll.png`) e ícones de equipamento/pronto (`icon-animais.png`, `icon-armaduras.png`, `icon-armas.png`, `icon-aventura.png`, `icon-fundos.png`, `icon-pronto-selo.png`).
  - `assets-gemini/`: pranchas de textura, fundos de convés/mar (`H01-*`, `H08-*`, `F10-*`, `skin-*`) e peças de dados (`C06-peca-dado-d4..d12.png`).

---

## 5. Build, Testes e Deploy Seguro

### 5.1 Build e Staging

Nunca editar manualmente o conteúdo entre `/* NAVAL:CSS:START */ ... /* NAVAL:CSS:END */` e `/* NAVAL:JS:START */ ... /* NAVAL:JS:END */` em `index.html`.

```bash
# 1. Montar index.html a partir de naval/ e personagem/
node naval/build.cjs

# 2. Conferir se index.html está sincronizado com os fontes
node naval/build.cjs --check

# 3. Preparar firebase-public/ (HTML, SDK compat, assets, prévia do navio e downloads da Ponte 0.9.4)
npm run stage
```

> **Atenção operacional (`naval/stage.cjs`):** o script atual copia `assets-uikit/` e `assets-uikit/edges/`, mas ainda não inclui `assets-uikit/lote7/`, `assets-uikit/lote7/icons/` nem `assets-uikit/lote8/` na lista de cópia automática. Antes de um deploy limpo, garantir que esses subdiretórios estejam atualizados em `firebase-public/assets-uikit/`.

### 5.2 Suítes de Teste

| Comando | Escopo | Referência |
|---|---|---|
| `npm test` | Testes unitários da raiz (`tests/*.test.cjs`, Node 24) | **439** testes na suíte completa da raiz |
| `node --test functions/mesa-pirata-profiles/*.test.cjs` | Contrato, store CAS, HTTP e concorrência da Cloud Function | **14** testes (14/14 aprovados) |
| `npm run test:emulator` | Regras RTDB + Auth + Storage nos emuladores locais (requer Java) | `link-auth.emulator.cjs`, `naval-wounds.emulator.cjs` |
| `npm run test:criacao` / `npm run test:trilhas` | Fluxo de criação guiada e trilhas no navegador | Chromium / Playwright |
| `npm run test:ficha` / `npm run test:e2e` / `npm run test:browser` | Integração ponta a ponta com emuladores | Staging + Firebase Emulators |

### 5.3 Deploy Seguro e Salvaguardas

1. **Autorização obrigatória:** publicar Hosting, Cloud Functions ou regras no Firebase **somente com OK explícito de Pedra**.
2. **Salvaguarda de `naval/firebase-config.js`:** o arquivo real com a configuração web de produção **não entra no Git** (fica em `.gitignore`; o repo mantém apenas `naval/firebase-config.example.js`). Ao gerar `firebase-public/` para produção, conferir que `firebase-public/naval/firebase-config.js` contém a configuração real (e não `window.FORJA_NAVAL_FIREBASE = null;`).
3. **Namespaces RTDB intocáveis:** o projeto `arcane-focus-e6e0c` hospeda outros aplicativos além da Mesa Pirata (ex.: Tabletop Tracker). **Jamais substituir as regras inteiras do RTDB** com `naval/database.rules.json` diretamente: sempre baixar as regras vigentes de produção, guardar backup e **mesclar exclusivamente o nó `/forjaNaval`**, mantendo intactos todos os demais namespaces do projeto.
4. **Hosting e Function:** usar a configuração dedicada de deploy (ex.: `firebase.profiles-candidate.json` / pacote de publicação) apontando apenas para `--only hosting:forja` ou `--only functions:mesa-pirata-profiles`, sem disparar deploy acidental de `database` ou `storage`.
5. **Repositório público:** nunca commitar manual integral de SWADE, fichas reais de jogadores, PINs, links de convite, backups `.firebase-prod/` ou chaves de serviço.
