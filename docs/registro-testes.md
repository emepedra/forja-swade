# Registro canônico de testes — Mesa Pirata

Consolidado em **28/12/2026 (Brasília)**, leitura do candidato integrado `c38ed55536df877b6c0d041091b46da8ab8852f8`. Este é um diário de evidências, não uma lista de promessas. Complemente com o [registro de decisões](registro-decisoes.md), [plano](plano-mesa-pirata.md) e [roteiro do ensaio](checklist-ensaio-mesa.md).

**Classificação:** REAL = interação com ferramenta/aparelho/Firebase reais (informar o que o executor observou); SIM = teste automatizado, emulador ou FG simulado, mesmo que Chromium real seja usado; ESTÁTICA = inspeção de código/regra/documento, sem execução; RELATO = resultado atribuído a pessoa/documento, sem logs primários completos disponíveis; PENDENTE = conclusão não demonstrada. Rótulos complementares são permitidos (ex.: REAL/RELATO). Não usar “passou” a partir de um mero roteiro. Não atribuir um teste anterior a commit ou equipamento não registrado.

## 1. Ensaios reais já documentados — preservar evidências

| ID/data | Artefato, executor, ambiente e versão | Procedimento e resultado observado | Evidência | Lacuna / repetir quando |
|---|---|---|---|---|
| T-001 · 27/12 | POC local FG, Pedra com orientação Stella; desktop Windows e FG/SWADE real; número exato da versão não recuperado. **REAL/RELATO** | Habilitou extensão em campanha vazia (descrição de ruleset corrigida de CoreRPG para SavageWorlds), iniciou ponte, vinculou ficha fictícia e aumentou/reduziu ferimentos no FG. Contador do navegador mudou nos dois movimentos. | [Histórico, prova local](historico-mesa-pirata.md) | Prova de mão única, não confundir ferir/curar com bidirecional. Repetir se mudar extensão/ponte/identificação de ficha. |
| T-002 · 27/12 | POC contador, Pedra iPhone físico e Stella/PC, FG real, Firebase e rede local. Versões exatas não registradas. **REAL/RELATO** | Muda ferimentos no FG, painel grava e relê Firebase, leitor no iPhone acompanha 0→1→2→1. | Histórico, segunda prova | Telefone recebeu página de teste na rede local; não demonstra sessão independente na internet nem site completo. Repetir apenas se mudar fluxo relevante ou validar instalação/login real. |
| T-003 · 27/12 | POC de contador pelo Tailscale, notebook remoto de Pedra. **REAL/RELATO**; versões exatas não disponíveis | Pedra confirmou que acesso funcionou; histórico registra prova no notebook. | Histórico, prova Tailscale e introdução | Recuperar logs caso seja necessário comprovar sequência, latência e dispositivos exatos. Não confundir Tailscale com internet pública direta. |
| T-004 · 27/12, 22h08 | Canal temporário HTTPS Firebase, Pedra confirmou, Stella e Olimpo conferiram; artefato contador fictício (não site final). **REAL/RELATO** | Leitor passou a consultar banco diretamente; usuário confirmou funcionamento pela internet. Verificação técnica relata revisão 33→39; nas leituras finais FG e Firebase ambos 0. Entrada temporária do Auth retirada e demais domínios preservados; painel de envio desligado. | Histórico, prova internet e encerramento | Sequência remota inteira não observada independentemente; não declarar integração definitiva. Repetir só se houver novo candidato/novo fluxo de internet. |
| T-005 · 28/12 08h14, Brasília | Site v0.9.0 commit `9fa00b8` com regras publicadas; Pedra e Stella relataram FG real/campanha fictícia. Extensão, FG/SWADE e aparelho exatos do ensaio não completamente registrados. **REAL/RELATO** | Alteração de ferimento nos dois sentidos; alvo oculto revelado no FG apareceu no site. Ataque que errou não gerou dano; acerto 7 contra Aparar 6; dano 6 contra Resistência 7 sem ferimento. O mesmo fluxo foi confirmado por Pedra. | [checklist-ensaio-mesa.md](checklist-ensaio-mesa.md), ponto de partida; [rodada-integracao-20261228.md](archive/rodada-integracao-20261228.md); plano P0/P10 | **Não** vale como absorção, dano que efetivamente causa ferimento, incapacidade, poderes ou execução dos PRs seguintes. Repetir quando o caminho nativo ou o protocolo mudar ou para aceitar novo pacote completo. |
| T-006 · 28/12 | FG real / P1, P6, conforme plano; versão e executor não recuperados nesta consolidação. **REAL/RELATO** | Plano marca ficha inteira sincronizada e importação direta como testadas. Não há nesta entrada passos/campos exatos além da anotação do plano. | Plano P1/P6 e [ficha-sincronizada.md](ficha-sincronizada.md) | Recuperar relatório primário; para novo candidato, importar personagem de teste e verificar campos e vínculo, sem duplicata. |
| T-007 · data/artefato a recuperar | Pedra informou já ter realizado um teste no ambiente **Cloud** e ter precisado repeti-lo no PC com o Codex. Executor detalhado, versão, hash, procedimento e logs não recuperados. **RELATO / PENDENTE** | Registra a existência do relato, não conclui quais testes passaram. Não é o ensaio Firebase temporário T-004 nem se deve supor correspondência com T-005. | Pedido direto de Pedra de registrar testes no PR, 28/12 | Recuperar conversa/logs/artefato e reconciliar os dois ambientes. Antes de mandar repetir, verificar se a mesma evidência já existe. Se repetir porque não se recuperou, anotar explicitamente motivo e diferença de ambiente. |

## 2. Automação e simulação registradas

| ID/data | Artefato, executor, ambiente e versão | Procedimento e resultado observado | Evidência | Lacuna / repetir quando |
|---|---|---|---|---|
| T-010 · 27/12 | POC local; Codex, Lua real com API FG simulada, HTTP e Chromium em 390×844. Versão do FG não se aplica; número Node não registrado. **SIM/RELATO** | Cinco testes passaram: sequência de ferimentos 0,1,2,1,0 e recarga após ferimento preservou valor. | Histórico, prova local | Não é iPhone físico ou FG real; repetir se alterar POC ou fluxo de ferimentos. |
| T-011 · 27/12 | POC Firebase/contador; automação local, executor não especificado, Firebase simulado em dois testes. **SIM/RELATO** | Sete testes passaram; cobrem atualização do jogador e recusa de sala ocupada. | Histórico, segunda prova | Firebase real e dispositivo externo têm provas separadas T-002/T-004. Repetir no artefato sucessor se fluxo de auth/sala mudar. |
| T-012 · 27/12 | POC internet; painel leitor/envio, simulação; executor não identificado. **SIM/RELATO** | Testou dano e cura sem duplicar, recusa de sala ou jogador divergente, concorrência, sequência 0→1→2→1, ocultação do total na perda de conexão. | Histórico, prova internet | Não atribuir como observação remota completa. Repetir ao mudar leitor ou persistência. |
| T-013 · 28/12 | PR21 candidato (02912ba), Claude/Codex conforme PR; Node 24, emulador e Chromium, viewport 390×844 e 1440×900. **SIM/RELATO** | Plano registra 98 testes Node e 6 emulador, mais test:ficha/test:e2e; `tests/mestre-browser.cjs` cobre aba e botão de liberação; correções de sobreposição e corte tipo NPC. | Plano P4, PR #21 | Não é NPC/FG 0.7 real. Repetir com pacote 0.7 e alterações de painel. Contagens de test:ficha/e2e não recuperadas dessa etapa. |
| T-014 · 28/12 | Snapshot de integração base `9fa00b8`, checkpoint anterior `d750310`, relatório `a1c60a1`; Stella/equipe, Windows local, emulador demo-forja-naval. **SIM/RELATO** | `npm test` 128/128; `npm run test:emulator` 6/6 (primeira rodada); `npm run test:ficha` 14/14 e `npm run test:e2e` 18/18 (rodada final), incl. alvo, ataque, dano, modo ação, sincronização sem eco, export/import. | [rodada-integracao-20261228.md](archive/rodada-integracao-20261228.md) | As contagens de fases distintas não somam uma única bateria. Logs primários não anexados ao registro original; estas contagens não abrangem commits posteriores, nem FG real, nem produção. Repetir na composição nova ou ao mudar regras. |
| T-015 · 28/12 | PR24/25/27 e snapshot anterior `a1c60a1`, Stella/equipe, navegador desktop/celular; versões exactas do navegador não consignadas. **SIM/RELATO** | Seis criações distintas concluídas e exportadas, seis larguras verificadas. Criação, Level Up, ficha em jogo e painel mestre revisados; Level Up com recarga e XML. | Rodada integrada; [level-up.md](level-up.md), PR24/25/27 | XML roundtrip não demonstra FG ao vivo. Repetir com mudanças de interface/verificador, dispositivo/viewport diferente, avanço sincronizado ou conflito entre abas. |
| T-016 · 28/12 | Motor naval puro PR28 commit `0f5e7a2`; Stella/equipe, Node (24 é versão prescrita). **SIM/RELATO** | 18 testes de regras relatados; `node --test tests/regras-navio.test.cjs`: prévia, confirmação, reversão, revisão, diário e valores provisórios. | [p5a-contrato-navio.md](p5a-contrato-navio.md), rodada integrada | Não testou persistência de diário, UI ou FG naval; repetir se mudar catálogo/regras e em integração transacional. |
| T-017 · 28/12 | Teste sem perícia `1db6b18`, extensão Lua em FG simulado, Chromium 390 e 1440; executor Stella/equipe. **SIM/RELATO** | Documentação descreve verificar entrada nativa, uma rolagem, preservação de dados, rejeição de entrada inexistente; roteiro `node --test tests/modo-acao.test.cjs`, build e `node tests/sem-pericia-browser.cjs`. | [teste-sem-pericia.md](teste-sem-pericia.md) | Contagem/resultados brutos dos ensaios originais não anexados; os 9 testes antigos do modo ação foram rerodados no candidato de defesa T-020, o teste browser específico não. FG real pendente. |
| T-018 · 28/12 | Tela cheia `685924b`; Chromium desktop 1440×900/mobile 390×844; Safari sem API e standalone simulados; executor Stella/equipe. **Roteiro SIM documentado, logs a recuperar** | `fullscreen.test.cjs`, `fullscreen-browser.cjs`, `criacao-guiada.cjs` cobrem entrada/saída, alteração externa, API ausente, erro, abas e largura. | [tela-cheia.md](tela-cheia.md) | Não é Safari WebKit nem iPhone físico. Recuperar saída antes de declarar contagem; ensaio físico ainda necessário. Repetir se Fullscreen/API ou layout mudar. |
| T-019 · 28/12 | Rolagens livres `bcce013`; extensão Lua em FG simulado, Chromium 390/1440; executor Stella/equipe. **Roteiro SIM documentado, logs a recuperar** | `node naval/build.cjs`, `node --test tests/modo-acao.test.cjs tests/rolagens-cena.test.cjs`, `node tests/rolagens-livres-browser.cjs`: três testes sem alvo, rejeições, vínculo, consumo único, ponte desconectada e retorno à ficha. | [rolagens-fora-combate.md](rolagens-fora-combate.md) | Sem placar ou logs primários nesta documentação; validar ficha fora do CT no FG real, inclusive modificadores. Não marcar teste vivo. Repetir candidato se protocolo/ponte mudar. |
| T-020 · 28/12 | Frente defesa isolada, base `07901a2`, módulo `mesa_pirata_defesa.lua` + `tests/modo-acao-defesa.test.cjs` e diferencial de integração. Stella/subagente, Windows, Node 24.24, Fengari (FG simulado). **SIM observado pelo executor** | Executou `node --test tests/modo-acao-defesa.test.cjs tests/modo-acao.test.cjs`: 13/13, sem skip (4 novos + 9 existentes). | Saída registrada no trabalho da frente: 13 pass, 0 fail, 0 skipped, 3816,5184 ms; arquivos de teste acima. | Depois foi acrescentado teste do ACK T-021. Artefato isolado sem confirmação de merge, mudança posterior exige rodada no candidato final. Não é absorção real. |
| T-021 · 28/12 | Mesmo candidato defesa, novo teste ACK; Stella/subagente, Windows, Node 24.24/Fengari. **SIM observado pelo executor** | `node --test tests/modo-acao-defesa.test.cjs`: 5/5, sem skip. Own pending, recusa de terceiros, atraso de resultado sem consumo duplicado, recuperação, Incapacitação, idempotência ACK. | Saída 5 pass, 0 fail, 0 skipped, 469,5591 ms; novo arquivo `tests/modo-acao-defesa.test.cjs`. | Validação FG real com auto-roll on/off, desafios pendentes, absorção parcial/total e aplicação de dano pelo mestre. Repetir após integração; ACK confirma despacho e não o resultado da rolagem. |

| T-022 · 28/12 | Candidato release site v0.10.0, commit `4a06ea9`; Stella/root, Windows PC, Node 24, verificações Chromium. **SIM/RELATO DIRETO DO EXECUTOR** | Bateria release 137/137; criação guiada 24 verificações; trilhas unificadas em 4 larguras; metas em 390/1440. Na primeira rodada de rolagens fora do CT `test:ficha` 14/14 e `test:e2e` 18/18. | Relato direto do responsável pela integração, com identificação do artefato abaixo. | Contagens das rodadas são distintas, não somar. Candidato de site preparado não prova deploy; extensão 0.8 ainda não instalada/ensaiada ao vivo. Repetir só se hash, regras, funcionalidade ou ambiente relevante mudar. |

**Artefatos T-022 (SHA-256):**  
- Pacote v0.10.0: `442D437AB92B1551CA0F3F5DABD8F5649C27EC3F138E2823630D2CADA760E51E`.
- Extensão 0.8: `AB76C31D74394B9431E3013C986772C6B45663A3218E44DBFA8C9DEFB0F8804D` — preparado, não instalado nem ensaiado no FG real quando relatado.
- Código release: `4a06ea9`. Não confundir pacote gerado com pacote efetivamente servido; registrar deploy e verificação separadamente.


## 3. Inspeções que não contam como teste em execução

| ID/data | Artefato / executor | Evidência e resultado | Lacuna / quando repetir |
|---|---|---|---|
| T-030 · 28/12 | `a1c60a1`, auditoria paridade jogador FG; Stella/equipe, leitura de código e SWADE instalado. **ESTÁTICA** | [auditoria-paridade-jogador-fg.md](auditoria-paridade-jogador-fg.md): lista o que existia e faltava; referência de regraset nativo. | Auditoria não comprova comportamento ao vivo. Atualizar depois da integração nova, não substituir ensaios. |
| T-031 · 28/12 | Pacote publicado do histórico / documento de publicação; execução de build não inferida apenas por documentação. **ESTÁTICA/RELATO** | [publicacao.md](archive/publicacao.md) registra pacote e rollback; alguns dados são anteriores à publicação relatada T-005. | Comparar destino e hash do novo deploy apenas se autorizado; atualizar documentação divergente, não inferir produção pelo HEAD local. |
| T-032 · 28/12 | Frente defesa em `07901a2`; subagente, inspeção de `SavageWorlds.pak` instalado. **ESTÁTICA** | APIs nativas de BennyManager, CombatManager2 e DamageTypeManager confirmadas no fonte instalado; aplicação final de dano no rastreador engloba também desafios. | Não prova execução ao vivo, nem dá suporte a reimplementar efeitos. Reinspecionar se atualização do ruleset mudar API. |

## 4. Próximos ensaios que não devem ser convertidos em resultados

- **P-001** · novo candidato integrado: build/check, `npm test`, emulador de regras, `test:ficha`, `test:e2e` em Node 24, com hash final e logs. Justificativa: commits posteriores a T-014, protocolo/UI alterados. Não repetir só para “ter um número”.
- **P-002** · FG real com extensão correspondente, sala fictícia: ataque, dano que realmente provoca ferimento, absorção parcial/total, recuperação Abalado e Incapacitação. Diferenciar escolha do jogador, ACK, rolagem e resultado do FG; evitar dupla aplicação.
- **P-003** · NPCs com extensão 0.7: quantidades, facção, atalhos, vínculo, duplicação, fila offline/online. PR21 simulado não fecha esse ensaio.
- **P-004** · duas contas/dispositivos físicos, concorrência e reconexão; criação humana/Level Up no site e campos no FG; export/import via ponte explícita, não XML isolado.
- **P-005** · navio e persistência, dois clientes realmente operando o mesmo navio, transação do diário, veículo/FG; motor puro não é teste de ponta a ponta.
- **P-006** · iPhone físico/Safari e Android físico, desktop/tablet; abertura direta/instalação/atualização, orientação de tela cheia, toque, legibilidade. Chromium mobile é outra classe.
- **P-007** · pacote mestre em equipamento sem Node previamente instalado; FG e extensões correspondentes, sem credenciais ou configurações reais no Git.
- **P-008** · recuperar evidências T-007 do Cloud/PC; se houver novo pedido para repetir, anotar por quê. Se os artefatos diferirem, guardar entradas distintas ligadas por IDs.
- **P-009** · modo ação expandido: demais frentes de rolagem/benes/turnos/equipamento serão acrescentadas quando os respectivos responsáveis entregarem logs/commit; não antecipar o resultado.

## 5. Modelo de entrada e critérios de repetição

```
ID: T-___ | data/hora com fuso: ___ | tipo: REAL / SIM / ESTÁTICA / RELATO
Decisões e PR: D-___ / PR #___
Artefato: commit/hash, branch, módulo/versão e estado (local/candidato/publicado)
Executor e ambiente: humano/IA; PC/Cloud, SO, Node, navegador, aparelho;
  FG, SWADE, versão/hash da extensão; Firebase real de teste / emulador
Pré-condições e dados fictícios: ___
Procedimento: comandos ou passos reproduzíveis (sem segredos)
Esperado: ___
Observado: ___ | placar ou falha específica: ___
Evidência: link/log/arquivo/captura sanitizada verificável; se faltante, diga
Limitações: ___
Repetir somente se: ___ | motivo desta repetição e IDs anteriores: ___
Próximo responsável/pendência: ___
```

**Handoff:** Antes de testar, confira decisões, artefato, ambiente e evidências existentes. Para mesmo artefato/ambiente e mesma finalidade, um teste válido basta. Repetir é útil em regressão, diferenças comprovadas de ambiente, novo commit/integração/versão, evidência não recuperada, falha investigada ou solicitação expressa. Em todo PR, acrescentar IDs e entradas de testes, com links a logs ou evidências sanitizadas. Nunca marcar uma tarefa só porque o roteiro existe. Se teste falhar, preservar a falha e adicionar novo relato de correção, sem reescrever o passado.

Este registro não concede autorização de deploy nem de usar campanhas reais. Modelos e registros devem permanecer no Git sem credenciais, material privado, fichas reais ou dados da campanha.

## T-023 — Candidato único 0.10.0, adaptadores combinados (28/12/2026)

- **Artefato de código:** commit `3db6f45b2fd357aa7b563212fa1e02220c392461`, branch de ensaio; app 0.10.0, extensão FG 0.8.
- **Executor/ambiente:** Stella e frentes especializadas; PC Windows, Node 24.24, Chromium desktop/móvel, Lua do FG simulado; Firebase CLI 14.27, emuladores Auth/RTDB com projeto demo. Não é teste físico do FG.
- **Procedimento:** build; Node `--test --test-concurrency=2 tests/*.test.cjs`; `test:emulator`, `test:ficha`, `test:e2e`; testes de navegador específicos dos adaptadores e `trilhas-metas.cjs`. Questões de identidade, alvo, repetição, permissões, compra e sincronização exercitadas.
- **Resultado:** 165/165 testes da composição pelo executor de integração em Node24; emulador 7/7; ficha E2E 14/14; FG E2E 18/18; rerun do checkout final saiu código 0, incluindo realce de meta desktop/celular. Logs selecionados, sem credenciais: [unitários](evidencias/2026-12-28-adaptadores/suite-adapters-node24.txt), [Firebase](evidencias/2026-12-28-adaptadores/suite-adapters-emulator.txt), [ficha](evidencias/2026-12-28-adaptadores/suite-adapters-ficha-chrome.txt), [FG](evidencias/2026-12-28-adaptadores/suite-adapters-e2e-chrome.txt). Os logs são da composição de módulos, repetida no candidato final; não correspondem a FG aberto de verdade.
- **SHA-256:** HTML final `93BC48DF3AE9B9EE8F5CCD05B96969B42BF2CF7059AB99B1B8382FC9A7512B23`; extensão `6C0785203F50D771E10931DD6DA3FB1ADCF4B3A283F646516AC827CC85AEAC76`; regras mescladas `DD3E3543F88E4A2EC1E28BC782B87F2ACF7C33DBF9E3D9FAE77A36A291009622`. Candidato T-022 anterior não foi publicado separadamente. A etapa de comparação descobriu somente duas diferenças em validadores do escopo forjaNaval, preservando as demais regras.
- **Limites e próximo teste:** ativar extensão correspondente em campanha fictícia, confirmar rolagem sem perícia e fora do CT, gasto/repetição de Benes, absorção, Abalado, incapacidade, equipe/munição, ações de turno, PP e retorno do estado. Não tratar aceite do comando como resultado do dado; não afirmar recarga genérica, rerrolagem de ataque/dano ou consumo automático de PP. Repetir somente se mudar o código, o artefato ou o ambiente de teste. Teste físico de iPhone ainda pendente.

## T-024 — publicação e preparação de ensaio 0.10.0 (28/12/2026, cerca de 10h BRT)

**Tipo REAL (publicação/HTTP), não resultado de rolagem no FG.** Executor: Stella, PC Windows, CLI Firebase 14.27.0; [PR #29](https://github.com/emepedra/forja-swade/pull/29) criado e posteriormente mesclado. Candidato de código 3db6f45, hash HTML `93BC48DF3AE9B9EE8F5CCD05B96969B42BF2CF7059AB99B1B8382FC9A7512B23`.

- Conferiu versão anterior publicada, guardou backup dos arquivos e das regras do banco.
- Comparou as regras vigentes com o pacote: somente `.validate` de pedido e tipo de ação no escopo da Mesa Pirata diferiam; as demais chaves permaneceram iguais. A CLI validou a sintaxe e publicou; releitura estrutural confirmou as regras novas e demais apps preservados.
- Publicou Hosting exclusivamente da Mesa Pirata. Baixou `index.html` do endereço final e confirmou SHA-256 idêntico ao candidato. Site: https://mesa-pirata-agghhhh.web.app/ .
- Extensão 0.8 instalada no PC com hash `6C0785203F50D771E10931DD6DA3FB1ADCF4B3A283F646516AC827CC85AEAC76`; extensão anterior preservada para rollback. Ponte de ensaio reiniciada só na sala fictícia existente e responde HTTP 200; site de ensaio 0.10.0 responde HTTP 200 no PC e por acesso Tailscale restrito à rede privada (endereço fora do Git). Nenhum login de jogador/rolagem física foi validado nesta etapa.
- Próximo: Pedra abre campanha fictícia, ativa extensão/recarrega, conecta painel do mestre e executa roteiro de novos adaptadores. Registrar cada ação observada e resultado nativo. Não repetir deploy, teste de hashes ou a mesma bateria a menos que artefato/ambiente mude.

## T-025 — Acesso por link, 0.10.1 (28/12/2026)

- **Motivo:** mudança do método de autenticação, ainda sem fichas/jogadores reais segundo Pedra.
- **SIM, base 1518f2b e composição em 462cf82:** 4/4 testes unitários de parser/JWT/convite; 8/8 Auth/RTDB/Storage Emulator em Node24, execução sequencial para não colidir seeds. Rejeitou Google antigo, claim ausente, outsider e jogador no painel mestre; permitiu mestre/dono/jogador conforme função; revogação RTDB validada; browser em seis contextos, fragmento retirado, regra de sala fictícia preservada. E2Es de sincronização da ficha e do FG simulado aprovados na cópia da frente. Após correções do texto da sala e callbacks fora de ordem, browser e FG E2E retestados. A composição local final também passou 12/12 testes (4 auth + 8 contrato do emissor futuro) e build --check.
- **REAL, emissão de credencial:** provedor password não habilitado; nenhuma alteração global de providers. Permissão IAM mínima temporária foi concedida mediante aceite explícito, o JWT foi gerado, binding e role retirados, revogação confirmada após propagação: 0 permissões de signJwt/signBlob, 0 bindings, 0 chaves permanentes; signer técnico mantido sem papéis/chaves até validade. Duas trocas pelo endpoint oficial Identity Toolkit em produção retornaram exatamente o mesmo UID técnico, provider custom e claim mesaPirataLink=true. Nenhum token de sessão foi mantido para esses testes; link privado fora do Git.
- **Limite:** isto comprova o login token real e as regras simuladas, não autoriza afirmar o fluxo publicado, que será registrado após deploy e verificação. O emissor persistente em functions/mesa-pirata-links passou testes de contrato, mas não está implantado. Retestar apenas quando versão, regra, emissor ou ambiente mudar. Não publicar o fragmento, credencial ou UID em histórico Git.

## T-026 — Publicação 0.10.1 e acesso mestre por link (28/12/2026, 10h24 BRT)

**REAL (Firebase Auth, RTDB, Hosting).** Candidato 05ecdd6; PR #31. Provedor global intocado; UID técnico registrado apenas em forjaNaval/ownerLinkUid. Antes de publicar, a emissão IAM temporária tinha sido revogada e a mesma credencial foi trocada duas vezes pelo endpoint oficial do Firebase Auth, com claim dedicada e provider custom confirmados. Depois da troca das regras, o teste de produção leu ownerReady=true e a autorização da sala com o token emitido; não escreveu fichas e não registrou credenciais. CLI compilou e publicou o RTDB e Storage, alterando apenas a autorização da Mesa Pirata. Hosting exclusivo publicou a versão 0.10.1; hash SHA-256 de index.html publicado e baixado igual a `2776D787718E62A0DEA249A82E20BB03487CE898DAC112C04C70CD4CDDDD6EFF`. Backups do site 0.10.0, das regras RTDB e Storage anteriores preservados. Ponte da sala fictícia reiniciada com 0.10.1; HTTP 200 verificado na ponte/site. Link privado entregue a Pedra, expiração de abertura em 1 hora, sessão Firebase persistente. Emissor de convites reutilizáveis permanece candidato não publicado; nenhuma função adicional ou novo custo foi ativado. **Pendente:** validar ações no FG real com painel autenticado na mesma sala, renovar ou revogar convites quando necessário. Não confundir conexão do FG em sala de teste com sinal da sala publicada.

## T-028 - Integração provisória de qualidade de vida (28/12/2026, 10h45 BRT)

Base de integração f8ef27e (0.10.1), módulos de manual compartilhado, indicação de conexão e retorno à criação combinados em checkout dedicado. Windows, Node 24, Playwright Chromium 390 e desktop. Repetição justificada por integração de módulos. `node naval/build.cjs`, `npm test` = **170/170**, 0 falhas, 0 skips; `node tests/voltar-ficha.cjs` = PASS desktop e mobile (retorno, edição, etapa e ID preservados, reload, navios e fase em jogo protegidos). SHA-256 index candidato `7189F9B8BA4B53DCC7893DE4CED65B7E90AA9BA0199DC47214131E49A4B30F88`. Evidências específicas anteriores: [manual](manual-compartilhado-mesa.md), [status da ponte](status-ponte-fg.md), [retorno](voltar-ficha.md). Manual passou em Auth/RTDB/Storage emulado com três contextos; o indicador foi conferido por presença booleana de heartbeat de ensaio e ausência na campanha. Nenhum teste desta rodada constitui ensaio FG físico ou deploy. Regressão final quando integrar exportação direta e emissor persistente.
## T-029 - Integração QOL completa e exportação automática (28/12/2026, 10h58 BRT)

Base f8ef27e (0.10.1), checkout QOL integrado por Stella, Windows/Node 24/Chromium local, Auth/RTDB/Storage Emulator e extensão Lua em FG simulado. Motivo: combinação dos módulos de manual compartilhado, status da ponte, retorno à criação e exportação direta com opções avançadas; repetição justificada para regressão cruzada. Resolvidos quatro conflitos de implementação e um conflito restante do teste E2E. SHA-256 do index integrado: BB9D258E98A747E76BE3A0439554F5445E2B454570B03FA9C5A49E88A0052B53. Build regenerado; diff sem marcadores de conflito.

- Node: **172/172**, zero falhas e zero skips.
- Chromium: exportação/opções avançadas, voltar à criação (etapa, ID e escolhas preservadas), criação guiada completa e painel do mestre/heartbeat passaram em 390 e 1440 px; nenhum download automático.
- Emulador: **9/9** testes Auth, RTDB, Storage, permissões de fichas/ACK e manual compartilhado; execução sequencial para evitar concorrência entre seeds. Browser do manual compartilhado também passou.
- E2E de ficha passou completo. Primeira tentativa de E2E FG não executou por conflito residual no próprio arquivo de teste; resolvido com a versão de importação automática e repetido. Reteste completo passou: jogador envia e FG importa sem confirmação manual do mestre; sincronização, deduplicação, troca de ficha, modo ação, compatibilidade com regras antigas e recusa da sala da campanha.
- Limites: emuladores não comprovam integração de produção, iPhone físico ou FG real. Nenhum deploy/push nem alteração da campanha real durante a integração. Repetir no ensaio real autorizado e quando regras/ponte forem alteradas.


## T-F1-20261228

Codex, PC Windows, 0.10.5 integrada, 28/12/2026. Evidências, falhas, retestes, comandos, hash, limitações e critérios de repetição dos testes T-F1 no relatório vinculado. Ver [handoff da Fase 1](archive/fase1-merge-codex-20261228.md).

## T-F2-20261228

Claude Code, PC Windows, Node 26.15.1 (projeto pede 24), Chromium local, sem FG nem emulador. **SIM.** `index.html` SHA256 `a68c352a…7637fe`. Build/check PASS; Node 345/345; ficha-fg 12/12; navegador 24/26 sem emulador (`fullscreen-browser` falha igual na base; `mestre-ux-browser` exige emulador). Com emulador (JRE 17, firebase-tools de `forja-p4`): regras 8/8, `test:ficha` 14 PASS, `mestre-ux-browser` e `tema-mesa-browser` PASS, `test:e2e` FAIL após 13 PASS em `naval-fg-e2e.cjs:66`, igual na base. iPhone e FG real PENDENTES. Repetir ao mudar regras, `naval/` ou `personagem/`. Detalhe: [fase2-visual-codex-claude-20261228.md](archive/fase2-visual-codex-claude-20261228.md).


## Fase 2.5 | 28/12/2026 | T-CRAFT-25

Codex, PC Windows, Node 26.15.1, versão local 0.10.5. Regressão por mudança de UI. SHA256 final no [handoff](archive/fase25-craft-codex-20261228.md).

- T-CRAFT-25-A. Build e --check passaram. NODE_OPTIONS=--test-isolation=none node --test tests/*.test.cjs passou 345/345 antes e depois do ajuste de cabeçalho móvel. Evidências em .fase25/unit.log e final.log. Repetir se o HTML mudar ou em Node 24.
- T-CRAFT-25-B. Playwright e npm run test:criacao e test:trilhas bloqueados por spawn EPERM. Chromium direto falhou no canal Mojo, acesso negado. npm run test:ficha e test:e2e pararam na preparação por ausência de firebase-app-compat.js em node_modules/firebase. Logs locais em .fase25/{chrome,criacao,trilhas,ficha,e2e}.log. Repetir com navegador e dependências disponíveis. Sem evidência visual final, celular físico ou FG real.


28/12/2026 · T26-01 e T26-02 · Codex · Windows, Node 26.15.1 · 355/355, emulador e navegador bloqueados. [Escopo, SHA256, evidências e condições de repetição](archive/fase26-apagar-codex-20261228.md)

- T-FAXINA-20261228 e V-FAXINA-20261228 • Codex no PC, Node 24.24.0, 389/389. Chrome e Edge bloqueados. [Escopo e evidências](faxina-css-js-20261228.md)


T-UIKIT-NODE-20261228 e T-UIKIT-BROWSER-20261228 • Codex, 28/12/2026. 389/389 em Node. Falha de abertura Playwright e reteste parcial por CDP. Aceite visual pendente. [Escopo, hash e evidências](archive/fase4-uikit-real-codex-20261228.md).


## Fase 5 • 29/12/2026 • Codex • [Candidato e evidências](archive/fase5-plataforma-uikit-20261228.md)

- **T-UIKIT5-NODE-20261229** — Node 24.24.0, FG simulado. Build e `node naval/build.cjs --check` passaram. Com `NODE_OPTIONS=--test-isolation=none`, `node --test tests/*.test.cjs` passou em 389/389 antes e depois do ajuste de tabelas. Evidência local em `node_modules/.check-ui/phase5-final.log`. Repetir se mudar o candidato.
- **T-UIKIT5-DOM-20261229** — Chromium headless via CDP, ficha sintética, armazenamento em memória, fontes offline e animação por temporizador. Primeiras medições mostraram excesso horizontal a 960 px e rodapé alto no celular. Após ajuste, área da ficha sem excesso externo em 390/430/686/960/1440 × 844. Em 686 a lista do resumo excedeu em 2 px. Ataques e Inventário lado a lado a 960 e 1440. Menu a 390 com três grupos, fechar, consultar e enviar com 44 px. Logs locais `node_modules/.check-ui/{9354,9355,9356}.log`, considerar apenas larguras da mesma faixa inicial, pois mudanças de media query não dispararam de forma confiável.

- 29/12/2026 · T-MOV-20261229 · Codex no PC, 411/411 em simulação, aceite visual pendente. [Escopo e evidências](archive/fase6-movimento-mewgenics-20261229.md).

29/12/2026 · T-F7-01 a T-F7-03 · Codex, PC, 9721373 com alterações locais · [Procedimentos, falhas, reteste e hashes](archive/fase7-lote6-hover-mapa-20261229.md). Node 24.24.0, 417/417 com FG simulado. Aceite visual e emuladores pendentes.


- T-F9-20261229 • 29/12/2026 • [Fase 9 — corte aprovado por Pedra, execução local por Codex e limites de validação](archive/fase9-corte-legado-20261229.md).

## 29/12/2026 • T-F10-BUILD, T-F10-NODE, T-F10-VIS e T-F10-GRADE

[Auditoria visual da fase 10](archive/fase10-fix-auditoria-visual-20261229.md) • Pedra via Agy, Codex no PC, base 06091bb. Candidato local com aceite visual pendente. Escopo, SHA256, procedimentos, falhas, reteste e limites no relatório.

## 31/12/2026 • T-FASE2-01 a T-FASE2-04

Claude Code, commit `396c8a8`, PR 44. **SIM.** Sem FG, emulador, Firebase real nem aparelho; não é aceite visual (nenhuma tela mudou).

- **T-FASE2-01** (PC Windows, Node 26.15.1, base `834b938` sem alterações): `build.cjs --check` **FAIL** e `npm test` 416/417, falha em `build.test.cjs`. Na exportação da mesma base com LF, `--check` PASS: a falha é do CRLF no Windows.
- **T-FASE2-02** (PC Windows, Node 24.24.0): reteste com a correção, `npm run verify` PASS, sintaxe 194/194, fronteira 4/4, `npm test` 421/421.
- **T-FASE2-03** (PC Windows): `document.title` injetado numa cópia de `model.js`; o teste de fronteira falhou nos 2 casos desse arquivo, como esperado.
- **T-FASE2-04** (GitHub Actions, Ubuntu, Node 24): `npm run verify` PASS, [execução 52973540599](https://github.com/emepedra/forja-swade/actions/runs/52973540599).

Repetir se mudar `build.cjs`, os módulos puros, os testes ou o workflow. Os 2 links relativos que já estavam quebrados na base continuam quebrados.

31/12/2026 • **T-FASE2-05** (Claude Code e verificador independente, PC Windows, PR 44). **FAIL** em `396c8a8`: um `document` entre `"/*"` e `*/` passava no teste de fronteira, porque os comentários eram removidos por regex. Correção: conferir o texto inteiro. Reteste no commit seguinte: o caso injetado falha como esperado e `npm run verify` passa com Node 24.24.0.

## Core funcional — evidências de 31/12/2026

Branch isolada `mesa-pirata-core-rebuild`, base `01e57e2`, primeiro commit de front-end `96132a5`. As provas abaixo referem-se à árvore candidata da sessão de trabalho de 31/12; alterações posteriores exigem reteste no artefato correspondente. Executores: Stella e agentes de implementação/revisão independentes. PC Windows, Node 24.24.0, Chromium, Java 21, Firebase Emulator, Lua/Fengari. Nenhum acesso a banco/campanha de produção.

| ID/data | Procedimento e resultado | Evidência | Limite |
|---|---|---|---|
| T-CORE-01 · 31/12 | Base imutável: Node 24 com dependências do projeto; 417/417. Primeira tentativa sem NODE_PATH falhou por ausência de Fengari, corrigida por ambiente, não por mudar teste. | Runner `node --test tests/*.test.cjs` | Base não comprova o novo front-end. |
| T-CORE-02 · 31/12 | Build Vite; Chromium desktop/mobile, login/sessão/revogação, criação livre, edição sem avanço, recuperação de recibo, navegação, nomes longos, D-pad/turno, painel, cargos em dados sintéticos. Rodada de 83 testes: 82 passaram, 1 opt-in de emulador pulado; falhas intermediárias de overflow, corrida e ACK mal-correlacionado reproduzidas e corrigidas. | `core-ui/tests/*.test.mjs`; revisão independente | Não comprova visão nativa/FG físico. Retestar após mudanças de foto e serviços. |
| T-CORE-03 · 31/12 | Suite anterior + ponte candidata: 428/431 aprovados, 3 opt-ins de emulador pulados, nenhuma falha nessa fotografia; o índice legado exigiu regeneração normal (só newline), sem entrada visual nova. | `node naval/build.cjs --check`, `node --test tests/*.test.cjs` | Evidência pontual; repetir após novos módulos. |
| T-CORE-04 · 31/12 | Prova combinada independente: 1/1 em Chromium 390 px. App/Login/Creation/API reais → Auth/RTDB emulados → painel HTTP real → Lua efetivo em Fengari → recibo do mesmo pedido. Concluiu, editou com mesmo ID/único personagem e rolou atributo. Nenhum erro JS final; primeira tentativa sem modo campanha foi corretamente recusada; segunda teve erro React do harness, corrigido antes do run verde. | core-ui/tests/full-integration.emulator.mjs (candidata), opt-in `MESA_CORE_FULL_DEMO=1` | Emissão de identidade é fixture sintética; FG simulado e Firebase emulado, não Cloud Function publicada/FG físico. |
| T-CORE-05 · 31/12 | Chromium Auth, RTDB e Storage Emulator: rascunho remoto, CAS de revisão, recuperação após limpar armazenamento local; upload JPEG normalizado antes da criação sem cartão, promoção após ACK e confirmação de foto substituída em novo navegador; revogação e isolamento do caminho privado. | core-ui/src/services/LEIA-ME.md (candidata), core-ui/tests/services-emulator.test.mjs (candidata), Rules focal | Storage final legado tem acesso por claim de mesa; API restringe dono/mestre. Regras não publicadas. |
| T-CORE-06 · 31/12 | Empacotamento com configuração sintética e canal Core RC: arquivo EXT com XML 0.9.5, ZIP/guia/manifesto com versão candidata e SHA256; build sem configuração restaurado sem downloads de teste. | [Ponte e provas](superpowers/relatorios/core-rebuild-capacidades.md), tests/core-rebuild-fg-package.test.cjs, core-ui/tests/bridge-package.test.mjs | Não instalado, não publicado; repetir com configuração autorizada e código final. |
| T-CORE-07 · 31/12 | Domínio naval simulado, Lua host-only persistente, comando através de HTTP pareado e Fengari, seleção exclusiva e preservação de NPC, setup explícito, leitura mínima. Testes focais aprovados. | [Relatório naval](superpowers/relatorios/core-rebuild-navios.md), tests/core-rebuild-fg-navios.test.cjs | Projeção remota e ações mecânicas em execução separada; não declarar usuário real habilitado. |
| T-CORE-08 · 31/12 | Revisão técnica de mapa: documentação oficial e rulesets instalados confirmam altura/lock nativos, não visibilidade per player. Helper Lua isolado 9/9. | tests/core-rebuild-fg-mapa.test.cjs; decisão D-CORE-09 | Mapa bloqueado por decisão de Pedra até integração nativa comprovada. |

**Repetição obrigatória:** suíte atualizada, integração em ambiente de teste e ensaio físico com o pacote candidato na campanha autorizada. Não promover a interface neutra a versão publicada sem aceite expresso.

**T-CORE-09 (31/12):** regressão sequencial backend 447 aprovados / 454, 7 opt-ins pulados, 0 falhas; build legado verificado. Regressão UI Core após correções finais: 95 aprovados / 96, 1 opt-in pulado, 0 falhas; build Vite e smoke do artefato passaram. Em provas separadas, dois fluxos integrados UI + Firebase Emulator + Lua/Fengari passaram; serviços focais 21/21 com prova Chromium emulada de liberações globais e edição descritiva mestre, recibos sintéticos. Pendentes ensaio FG físico e integração nativa de mapa/ações navais; nenhuma publicação.

**T-CORE-10 (31/12):** Fantasy Grounds físico 5.1.20, SWADE 5.20.5, RC 0.9.5, campanha descartável existente com backup e emuladores locais. Pareamento; criação e edição da mesma ficha; rolagem de Agilidade; edição mestre; avanço Força d4→d6; vínculo naval rev 0→3 e oficial NPC preservado na lista nativa; FG→Core ferimentos 0→1 confirmados por consulta autenticada. Nenhum erro Lua no console observado; nenhum deploy. Mapa/mecânicas navais ainda bloqueados.

**T-CORE-11 (31/12):** mapa PNG sintético importado no FG e persistido pelo comando /save: formato real campaign/images; bug corrigido e 22 testes focais verdes, mais 1 teste de ACL/facção emulador. Endpoint autenticado recuperou 14.206 bytes SHA-256 07df84c626f5121773b8416824e8575ac9bf30dba65f6197c93508c7927abd8a, byte a byte; GET sem autorização/revogação recusado. HTTPS privado exibiu mesma imagem a 390px. Quatro NPCs nativos importados por SDK mestre, 2 aliados + 2 adversários; quatro colocações, medição 2 e movimento ACK ok. Inspeção visual identificou origem centrada e dois tokens fora do bitmap, reposicionados nativamente; quatro pontos reconfirmados pela ponte e imagem (dois à esquerda, dois à direita). Ocultação: FG mestre ainda vê o quarto translúcido; wire legado e painel mestre web omitem o oculto; consulta autenticada jogador não recebeu nome/ID/posição e mapa continua bloqueado. Não constitui fog individual nem aprovação da geometria geral. Nenhuma produção alterada.

**T-CORE-12 (31/12):** monitor de observação mestre DEMO contínuo, sessão autenticada e mapa sintético confirmado; escritor somente leitura a cada ~0,5s, rejeita sessão/mapa/atores/transform inconsistentes e captura velha. Dois Chromium iPhone 390 px abertos antes da mudança, polling 0,5 e 5 s, sem reload. No FG mover aliado de pixel (175,175) para (175,275) atualizou marcador top 35%→55%; revelar adversário 3→4 e ocultar novamente 4→3, posição do oculto ausente. Este ensaio confirma atualização de observação do FG à prévia HTTPS, não integra mapa do jogador nem garante coordenadas gerais/posição web mestre de ocultos. Durante divergência o overlay é invalidado; sessões antigas não reutilizam captura. Sem publicação.

**T-CORE-13 (31/12):** parede vertical sintética desenhada no mapa FG pelo modo Line of Sight, LoS e Player Vision Preview ligados, área atrás da parede preta na apresentação nativa. O token inimigo globalmente visível no CT continuou na cena global e no wire mestre. SDK PJ autenticado: 84 verificações somente leitura (78 anteriores/contínuas + 6 no estado nativo de visão), mapa Core unrevealed/tokens vazios/me-grid nulos, percurso legado ausente/desativado, cena e estado sem dados espaciais ou bitmap; leitura cross-UID e master negada. Isso comprova bloqueio do mapa jogador, NÃO exportação de Fog/LoS individual. Nenhuma publicação.

### Índice de proveniência e critérios para reutilizar os resultados

Este é um PR apenas documental. A branch candidata local mesa-pirata-core-rebuild não foi integrada nem publicada por este PR; os hashes abaixo identificam as fotografias locais testadas, não a versão de produção. A primeira rodada sobre a interface legada está em [ensaio Core de 31/12](https://github.com/emepedra/forja-swade/blob/01e57e272128cc38b5bb9ca4403d0235efe0c283/docs/ensaio-core-3112.md), na branch Core original, e não deve ser duplicada aqui.

| Evidência | Fotografia/registro local | Escopo |
|---|---|---|
| T-CORE-01 a 09 | 96132a5, e5dd30a, 9299609 | Testes automatizados, Chromium, Firebase Emulator e Lua/Fengari; suíte final 447/454 backend (7 skips), 95/96 UI (1 skip). |
| T-CORE-10 | 4df4954 | FG físico 5.1.20/SWADE 5.20.5, RC interno 0.9.5, serviços emulados; criação/edição, Agilidade, avanço, vínculo naval, ferimentos. |
| T-CORE-11 | 3c27795 | FG físico: imagem e quatro NPCs, ACKs; falha real de geometria e limite da ocultação mestre. |
| T-CORE-12 | 7097f03, e9e120c | Observação mestre DEMO em Chromium 390px, sem recarregar; não prova mapa jogador. |
| T-CORE-13 | 0e0c72d | FG LoS real e bloqueio integral do mapa PJ; não é FoW individual. |
| P0 mapa | cf06b67 | Fail-closed pós-fog, 4/4 focal + 6/6 naval vertical em emulador, pacote 6/6; não instalado no FG físico. |
| FoW API/Parser | 631abb4, 50ba917 | Prova de API real em NPCs fictícios; parser conservador 7/7 separado, sem rasterização autorizada. |

Relatórios: [capacidades e provas da ponte](superpowers/relatorios/core-rebuild-capacidades.md), [entrega e ensaio físico](superpowers/relatorios/core-rebuild-entrega.md), [domínio naval](superpowers/relatorios/core-rebuild-navios.md), [pesquisa/prova FoW](superpowers/relatorios/core-fog-of-war-pesquisa.md), [parser experimental](prototypes/fow-parser.md).

Os logs brutos ficam no workspace de ensaio; não foram copiados para o GitHub. As evidências aqui são descrições e referências aos testes registrados, não novos runs. Não somar execuções repetidas nem contar skips como aprovações. Não reexecutar apenas por falta de registro se a operação, artefato, sessão, contrato e ambiente relevantes forem equivalentes. Repetir regressão focal quando mudarem.

**Ainda não aprovado no Core reconstruído:** mapa PJ com FoW/LoS individual, geometria genérica, D-pad real, altura e trajetória, combate completo (ataque/dano/cura/poderes/PP/iniciativa), ações mecânicas navais, prova simultânea de sete jogadores + mestre, desconexão/reconexão física, UI iPhone real e integração de produção. Pesquisa de catálogos, itens, NPCs e regras de ações não é evidência de execução.
