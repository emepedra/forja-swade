# Registro canônico de decisões — Mesa Pirata

Data de consolidação: **28/12/2026 (Brasília)**. Fotografia de leitura: `c38ed55536df877b6c0d041091b46da8ab8852f8` na integração local. Este arquivo é a referência de **decisões**, não um checklist de funções entregues. Uma decisão aprovada não demonstra que sua implementação passou no teste. Consulte também [registro-testes.md](registro-testes.md) para evidências e [plano-mesa-pirata.md](plano-mesa-pirata.md) para dependências e próxima etapa.

Não inserir dados de jogadores reais, credenciais, material privado, identificadores de sala, endereços privados ou detalhes narrativos da campanha. As referências ao histórico deliberadamente não reproduzem a surpresa mencionada nele. Se uma decisão não tiver fonte identificável, registre a dúvida em vez de atribuir uma escolha a Pedra.

## Índice de decisões vigentes

Estado: **Decidida** (requisito aprovado, não necessariamente implementado); **Candidato** (solução técnica isolada ou integrada, ainda não promovida/validada em todos os ambientes); **Proposta** (não aprovada); **Substituída** (mantida para auditoria). PR mergeado não equivale a deploy.

| ID | Data | Autoridade / decisão | Escopo | Estado | Fonte |
|---|---|---|---|---|---|
| D-001 | 27/12 | Pedra: dois ambientes claros, personagens com materiais de bordo e navios com presença do mar; referência de época e sinais de uso. | P9, visual | Decidida; arte definitiva pendente | [Histórico, 01](historico-mesa-pirata.md) |
| D-002 | 27/12 | Pedra: direção ilustrada que combina realidade histórica e pintura de RPG. Componentes específicos ainda são experimentos. | P9 | Decidida; componentes não aprovados | Histórico, 02 |
| D-003 | 27/12 | Pedra: preparar duas variantes visuais; mestre controla a transição, preservando os dados da ficha. Detalhes narrativos fora deste registro. | P9 | Decidida, não declarada implementada | Histórico, 03–05 |
| D-004 | 27/12 | Pedra: transição visual sincronizada, também apresentada na primeira abertura posterior para quem não acompanhou. Implementação técnica, acessibilidade e reconexão ainda a definir. | P9 | Decidida | Histórico, 04–05 |
| D-005 | 27/12 | Pedra: painel de aventureiro com composição de materiais, organização vertical no celular e controles legíveis. Mockup é referência de estrutura, não aprovação de cada textura ou asset. | P9 | Decidida | Histórico, 06; [plano-modos-da-ficha.md](plano-modos-da-ficha.md) |
| D-006 | 27/12 | Pedra: resumo em jogo, separado da criação. A proposta de apenas consultar sem rolar no celular foi substituída por D-007. | P4/P10 | Parcialmente substituída | Histórico, 07–08 |
| D-007 | 28/12 | Pedra: nome **Modo Ação**; selecionar alvo e solicitar rolagens pelo site, executadas no Fantasy Grounds. Fonte dos cálculos e resultados é o FG. O site não deve reimplementar o motor. | P0/P10 | Decidida; núcleo publicado e testado; paridade ampliada pendente | Histórico, atualização 07–09; [auditoria-paridade-jogador-fg.md](auditoria-paridade-jogador-fg.md) |
| D-008 | 27/12 | Pedra: priorizar integração de ferimentos antes de remodelar. Vínculo explícito, ferir/curar e sincronizar nos dois sentidos; preservar versões, sem sobrescrever ficha antiga. | P0/P1 | Decidida; teste real anterior | Histórico, 09; [ficha-sincronizada.md](ficha-sincronizada.md) |
| D-009 | 27/12 | Pedra: links de teste local acessíveis de notebook/telefone via Tailscale, sem obrigar a permanecer no PC. Prova externa por Firebase foi separada e seus acessos temporários encerrados. | P0/P7 | Decidida; não é autorização permanente de publicar/acesso irrestrito | Histórico, provas local, Tailscale e internet |
| D-010 | 27–28/12 | Pedra: ficha com três modos, Criação, Em jogo e Level Up, com finalização explícita e avanço separado. | P2–P4 | Decidida; candidatos PR25/27 | Plano; [plano-modos-da-ficha.md](plano-modos-da-ficha.md); [level-up.md](level-up.md) |
| D-011 | 28/12 | Pedra: primeira versão só Humanos. Não exibir etapa, seletor, busca ou botão de raça durante criação; não apagar fichas antigas. | P3 | Decidida; PR24 integrado | [regras-criacao.md](regras-criacao.md); PR #24; commits ca045af, 21ff51a, d9febab |
| D-012 | 28/12 | Pedra: interface de criação desktop semelhante à do celular e reaproveitar padrão para Level Up. | P2/P3 | Decidida; candidatos PR24/25 | Rodada integrada; PR #24/#25 |
| D-013 | 27–28/12 | Pedra: conteúdo dependente de liberação do mestre não deve aparecer na criação inicial; decisão de ocultação foi retirada como bloqueador imediato de uma publicação de teste, sem revogar o requisito futuro. Curar não é Cura; poder Cura fica em Experiente nesta mesa. | P3/P4 | Decidida; PR15 registra; PR23 regra isolada, não declarar ocultação nas telas pronta | [liberacao-mestre.md](liberacao-mestre.md); PR #15/#21/#23; plano; pedido de Pedra na conversa |
| D-014 | 28/12 | Solução registrada pela equipe: botão de liberação grava estado compartilhado; ausente significa fechado. Mestre e dono escrevem; aprovados leem. Bloqueio de visibilidade é etapa distinta, preserva escolhas previamente existentes. | P3/P4 | Candidato; PR21/23 | [liberacao-mestre.md](liberacao-mestre.md); fbf200c, 02912ba |
| D-015 | 28/12 | Solução adotada: um progresso por vez, prévia antes de confirmar, desfazer sem apagar recursos de combate; elegibilidade na fronteira de graduação pendente do mestre (motor provisório configurável). | P2/P4 | Candidato; política da fronteira ainda não decidida | [level-up.md](level-up.md), PR25, 5b0d552 |
| D-016 | 28/12 | Pedra: painel mestre também no celular/segundo monitor, resumo, cards expansíveis, preparar NPCs fora do PC e importar posteriormente; informações do mestre privadas. | P4/P6 | Decidida; integração e ensaio real de NPC pendentes | Plano P4, PR21, rodada integrada |
| D-017 | 28/12 | Pedra: foco nos recursos relevantes da ficha; Pontos de Poder só para personagem que os possua. Verificar modos em computador, tablet e celular antes de produzir assets definitivos. | P4/P9 | Decidida | PR27; rodada integrada; conversa de mockup |
| D-018 | 27–28/12 | Regras navais: navio sem nível próprio; melhorias por espaço/custo, especialista e tripulação conforme a fonte. Riqueza coletiva é teste, não desconto automático de fichas. Dados não definidos ficam provisórios/explicitamente arbitrados. | P5a | Decidida quanto ao modelo; motor puro candidato, integração persistente pendente | [ficha-navio.md](ficha-navio.md); [p5a-contrato-navio.md](p5a-contrato-navio.md); PR28 |
| D-019 | 28/12 | Solução da equipe: prévia, confirmação, reversão com nova entrada no diário, sem apagar histórico; persistência futura numa transação; sem repetir IDs de evento. | P5a | Candidato (motor puro), UI/Firebase/FG pendentes | [p5a-contrato-navio.md](p5a-contrato-navio.md), 0f5e7a2 |
| D-020 | 28/12 | Solução de integração: exportação/importação explícita, preservar vínculos e evitar duplicar fichas. Não afirmar envio direto só porque XML avulso exportou. | P6 | Candidato e testes de base | Plano P6; PR21, checklist |
| D-021 | 28/12 | Pedra: escolher alternativas reversíveis por etapa e integrar em rodada separada; conservar branches de origem. Sem reset da base real como forma de rollback. | Todos | Decidida | [rodada-integracao-20261228.md](rodada-integracao-20261228.md), a1c60a1 |
| D-022 | 28/12 | Solução da equipe: teste sem perícia usa entrada nativa do ruleset; sem criar perícia ou adicionar penalidade duplicada. Mestre arbitra tarefas permitidas. | P0/P10 | Candidato, ensaio real pendente | [teste-sem-pericia.md](teste-sem-pericia.md), 1db6b18 |
| D-023 | 28/12 | Solução da equipe: rolagens de atributo/perícia fora do CT, sem alvo e sem inventar combatente; abertura manual, poderes fora de combate não incluídos. | P0/P10 | Candidato | [rolagens-fora-combate.md](rolagens-fora-combate.md), bcce013 |
| D-024 | 28/12 | Solução da equipe: tela cheia quando o navegador suporta; orientação para controles do Safari quando não suporta. Não prometer fullscreen real do iPhone; dados preservados. | Interface | Candidato | [tela-cheia.md](tela-cheia.md), 685924b |
| D-025 | 28/12 | Pedra: registrar decisões e testes realizados no PR para que outra IA não repita o mesmo ensaio sem motivo. Distinguir executado, relatado, simulado, inferido e pendente. | Handoff | Decidida | Pedido direto de Pedra, 28/12; este registro |
| D-026 | 28/12 | Solução proposta na frente de defesa: absorção só por pendência própria; recuperação de Abalado e incapacitação via motor SWADE; ACK não é resultado do dado. Sem reimplementar aplicação de ferimento. | P10, expansão | Candidato em worktree isolado; ainda não confirmado na fotografia c38ed55 | Adaptador de defesa e testes da frente; [registro-testes.md](registro-testes.md) |

## Incertezas abertas (não são decisões)

- Fronteira de graduação (antes/depois do avanço), regras especiais não modeladas e concorrência distribuída de Level Up.
- Dados navais provisórios, transação de diário e correspondência navio/veículo no FG.
- Resolução completa de ataques adicionais, poderes, efeitos, absorção, incapacitação e ações avançadas: conferir auditoria de paridade antes de estender o protocolo.
- Arte final e apresentação visual em tablet; alterações de tema não podem substituir dados nem regras de personagem.
- Versão em produção, commit de integração e versões de extensão/FG podem divergir. O registro de testes diz o que foi efetivamente ensaiado.
- A aprovação de deploy por Pedra refere-se ao pacote acordado; não infira autorização a partir de um PR, merge ou teste anterior.

## Handoff obrigatório para todos os PRs

1. Leia AGENTS.md, plano, este registro e [registro-testes.md](registro-testes.md). Verifique commits/PRs posteriores à fotografia.
2. Localize os IDs afetados e cite-os no PR. Se nova decisão, acrescente ID, data, autor/autoridade, escopo, estado, fonte. Se corrigir, acrescente entrada que identifica a anterior como substituída; não reescreva o histórico.
3. Antes de repetir ensaio, consulte as evidências. Repita somente com justificativa (mudança do código/versão/escopo, integração nova, regressão, falta de evidência suficiente ou pedido de Pedra) e registre a razão.
4. Atualize registro-testes para cada ensaio realmente executado. Sem logs observáveis, classifique como relato ou pendência. Nunca converter teste simulado em teste real.
5. PR deve incluir status do candidato, riscos, rollback e lacunas. Não mesclar decisão de produto com alteração de funcionamento sem identificá-la.

### Bloco sugerido para AGENTS.md

> Consulte `docs/registro-decisoes.md` e `docs/registro-testes.md` **antes de editar, testar ou delegar**. Cada PR registra os IDs de decisão afetados e atualiza os ensaios realizados com commit, ambiente, executor, versões, procedimento, resultado, evidência, lacunas e motivo para repetir. Não execute novamente uma prova válida do mesmo artefato sem motivo registrado; se a evidência anterior faltar, marque como recuperação pendente ou explique a repetição. Teste em simulador não equivale a teste real. Não copie segredos ou dados da campanha. Em caso de divergência entre registros, investigue e acrescente correção datada, sem apagar a entrada anterior.

## Atualização de 28/12 — ação e lançamento

- D-027 | Pedra: completar a operação da ficha do jogador pela Mesa Pirata, usando o Fantasy Grounds como motor e mapa. Ações que ainda exigem o mestre/não possuem operação nativa devem ser identificadas, não imitadas. Fonte: pedido direto 28/12; [auditoria](auditoria-paridade-jogador-fg.md).
- D-028 | Solução da equipe: os adaptadores de Benes, defesa, equipamento, PP e turno são integrados por ações validadas, com estado/efeitos resolvidos no FG. A interface distingue pedido aceito e resultado. Estado: candidato integrado 3db6f45, simulação validada; ensaio físico pendente.
- D-029 | Pedra: subir o trabalho pronto em PR e, após verificação, publicar Mesa Pirata. Estado: autorização explícita em 28/12; mudanças futuras seguem o fluxo de publicação da documentação do projeto.

## D-030 — Acesso exclusivamente por link na Mesa Pirata (28/12/2026)

Pedra solicitou retirar o login com Google da Mesa Pirata e usar links de autenticação individuais. Informou que não há jogadores/fichas reais a migrar. Decisão: Custom Auth Firebase, claim dedicada e autorização por UID (dono e allowlist); nenhuma mudança de provedor global para os demais apps. O convite não expõe senha/e-mail e seu segredo deve permanecer privado. O primeiro link mestre é JWT temporário, com abertura válida por até 1 hora e sessão persistente do Firebase; o emissor persistente fica como candidato separado, não ativado nem cobrado ainda. Autorização explícita de Pedra para permissão IAM estritamente temporária de assinatura (até 15 minutos), removida depois de emitir o link mestre. O link, UID e credenciais nunca entram no Git. Ver [acesso por link](acesso-por-link.md) e [emissor persistente, proposta](emissor-links-mesa-pirata.md).

## D-032 a D-034 - Qualidade de vida (28/12/2026)

- **D-032 | Pedra:** qualquer membro autorizado da mesa pode enviar explicitamente o manual uma vez; os demais reutilizam a mesma cópia sem upload local. Sem conteúdo privado no Git. Candidato implementado e testado isoladamente. [Manual compartilhado](manual-compartilhado-mesa.md).
- **D-033 | Pedra:** na criação guiada, abrir ficha completa exige retorno visível que preserve etapa e escolhas. Candidato implementado/testado. [Retorno](voltar-ficha.md).
- **D-034 | Pedra:** corrigir status do Fantasy Grounds que afirmava estar fechado enquanto outra sala recebia heartbeat. Candidato diferencia conexão da sala e estado do programa. [Ponte](status-ponte-fg.md).
## D-035 - Exportação direta e arquivos avançados (28/12/2026)

Pedra definiu os links de acesso como convites de confiança com papel/permissões; todos os convites de jogador desta versão autorizam enviar a própria ficha diretamente ao Fantasy Grounds conectado do mestre, sem aprovação manual intermediária. A ação principal da ficha deve ser **Exportar para Fantasy Grounds**. Importar ficha, salvar PDF e exportar JSON continuam disponíveis em **Opções avançadas**, recolhidas por padrão. Estado: decisão aprovada, implementação e verificação em andamento. Reutilizar o protocolo existente de importação, sem alegar sucesso antes da confirmação do FG; quando desconectado, informar como conectar. Não alterar a função de outros apps.

## D-F1-20261228

Pedido de Pedra via agy, implementação local por Codex em 28/12/2026. Integrar ROLL, MESTRE e NAVIO na 0.10.5. Para /ordens, decisão técnica de Codex implementada localmente após T-F1-RED. Aceitar sem efeito os dois hashes anteriores do mesmo vínculo e proteger cancelamentos pelo hash. Sem aprovação de publicação. Ver [handoff da Fase 1](fase1-merge-codex-20261228.md).

## Fase 2 visual (28/12/2026)

- **F2-1** · 28/12 · Pedra: decisões C1–C10 aprovadas (ficha, criação, menu e Level Up). Estado: Candidato, integrado localmente e não publicado. Fonte: plano de revisão visual e [handoff](fase2-visual-codex-claude-20261228.md).
- **F2-2** · 28/12 · Proposta do implementador (Codex), aguarda Pedra: Mestre no computador usa o mesmo Menu dos jogadores.


## Fase 2.5 | 28/12/2026 | D-CRAFT-25

Pedido de Pedra via agy nesta sessão. Implementação local de Codex em ficha, menu e trilhas conforme C1–C10. Consulta no menu e entrada de rolagens compacta. Aceite visual pendente. Ver [handoff](fase25-craft-codex-20261228.md).


28/12/2026 · D26-01 · Pedra via agy · Exclusão de perfil revogado e fichas implementada localmente. [Escopo, SHA256, evidências e condições de repetição](fase26-apagar-codex-20261228.md)

- D-FAXINA-20261228 • Pedido de Pedra via Agy. Consolidação de CSS e remoção de JS morto implementadas localmente em 28/12/2026, sem aceite visual. [Escopo e evidências](faxina-css-js-20261228.md)


D-UIKIT-20261228 • Pedra via Agy, pedido de 28/12/2026. Aprovados kit pintado no Histórico, F10 em Fantasia e C11 com categoria opcional e limite pelo estágio. Implementação local pela unidade Codex, sem aceite visual do candidato. [Escopo, hash e evidências](fase4-uikit-real-codex-20261228.md).


## Fase 5 • 29/12/2026 • Codex • [Candidato e evidências](fase5-plataforma-uikit-20261228.md)

- **D-UIKIT5-20261229** — Pedido de Pedra via agy. Aplicado o kit à ficha, ao Mestre sem feed, a Navios, Login e Menu. A perícia exibida no ataque é uma indicação pelo grupo e nome da arma, sem alterar a rolagem. O modelo não fornece suprimentos. Restaurar acesso continua pendente, pois a escrita do Mestre exige concessão existente (`naval/database.rules.json`, linha 247).

- 29/12/2026 · D-MOV-20261229 · Liberação pelo Mestre e movimento no próprio turno, pedido de Pedra via agy, implementação local. [Escopo e evidências](fase6-movimento-mewgenics-20261229.md).

29/12/2026 · D-F7-01 a D-F7-03 · Pedra via agy · [Mapa opt-in, Lote 6 e dicas SWADE](fase7-lote6-hover-mapa-20261229.md). Implementação local por Codex, aceite visual pendente.


- D-F9-20261229 • 29/12/2026 • [Fase 9 — corte aprovado por Pedra, execução local por Codex e limites de validação](fase9-corte-legado-20261229.md).

## 29/12/2026 • D-F10-20261229

[Auditoria visual da fase 10](fase10-fix-auditoria-visual-20261229.md) • Pedra via Agy, Codex no PC, base 06091bb. Candidato local com aceite visual pendente. Escopo, SHA256, procedimentos, falhas, reteste e limites no relatório.

## Core funcional — decisões de 31/12/2026

Aprovação expressa de Pedra para implementar em `mesa-pirata-core-rebuild`. A exceção visual é pontual: candidato funcional neutro, sem arte/árvore, não autoriza alterar a direção visual da futura edição final ou publicar sobre o site usado pelo grupo. Fonte: revisão dos fluxogramas low-code com Pedra, 31/12. A lista de perfis é privada.

| ID | Data | Autoridade / decisão | Escopo | Estado | Fonte |
|---|---|---|---|---|---|
| D-CORE-01 | 31/12 | Pedra: front-end novo sem herdar interface visual antiga; preservar regras, backend e ponte. FG continua sendo engine; somente mestre precisa abri-lo. | Criação, ficha, mestre, navios, mapa | Decidida | Plano Core |
| D-CORE-02 | 31/12 | Pedra: montagem livre em qualquer ordem; abas no PC, seções expansíveis no celular, vantagens em lista sem árvore; loja autônoma sem IA. | Criação e ficha | Decidida | Plano Core |
| D-CORE-03 | 31/12 | Pedra: editar a qualquer momento inclusive combate, sem gastar Level Up. FG conectado e confirmação obrigatória para concluir; offline permite rascunho. | Ficha e sincronização | Decidida | Revisão low-code |
| D-CORE-04 | 31/12 | Pedra: D-pad, medidor de altura, Planejar/Agir; trajetória em passos com 200 ms, pausa para confirmar ações. | Mapa/turno | Decidida | Plano Core |
| D-CORE-05 | 31/12 | Pedra: jogador encerra turno; mestre pode intervir. Exploração livre fora de iniciativa, mestre pode bloquear. | Turno e exploração | Decidida | Revisão low-code |
| D-CORE-06 | 31/12 | Pedra: tripulantes agem conforme função. Escolha livre de função vaga ou NPC oficial, nunca desalojar outro jogador; solicitação de embarque/troca depende do mestre. | Navios | Decidida | Revisão low-code |
| D-CORE-07 | 31/12 | Pedra: nove perfis previstos, um mestre; dados privados separados do código. | Acesso | Decidida | Revisão low-code |
| D-CORE-08 | 31/12 | Pedra: separar jornada de usuário de lógica automática, código legível/comentado para leigo e validação independente. | Arquitetura e QA | Decidida | Revisão low-code |

Referência pública sem dados de participantes: [plano Core](superpowers/plans/2026-12-31-core-rebuild.md). A decisão não é evidência de funcionalidade; consulte os relatórios de capacidades e testes.
**D-CORE-09 · 31/12 · Pedra (decidida):** conservar o mapa do jogador bloqueado até comprovar a integração nativa da visibilidade individual do Fantasy Grounds. Não substituir por mapa liberado manualmente, bitmap bruto ou reconstrução de neblina. Altura e bloqueio de token podem ser preparados de forma isolada; não liberam mapa nem movimento web.

**D-CORE-10 (31/12, decidida):** Pedra confirmou que somente marinheiros comuns contam para a tripulação operacional/ideal e o limite de CP. PJs e oficiais NPCs não aumentam esse contador; continuam a bordo e mantêm suas funções. A decisão resolve a divergência de contagem, não a integração das mecânicas navais à autoridade nativa do FG.

**D-CORE-11 (31/12, solução técnica da equipe, candidata):** a ficha do jogador mostra iniciativa, de quem é a vez e "Encerrar turno" por uma consulta própria (`combat`), sem abrir o mapa. A ordem e os nomes são os já filtrados pela extensão do FG. Não altera D-CORE-09: `mapView` continua bloqueado e sem tokens. Fonte: `core-ui/CONTRATOS.md`; prova T-CORE-15.

**D-CORE-12 (31/12, solução técnica da equipe, candidata):** o recibo de uma ação pode levar o resultado que o FG calculou (total com falha, sucesso, ampliação ou desconhecido; ou dano), ligado ao pedido, à sessão e ao próprio ator. Só entra rolagem que o FG marca explicitamente como pública; sem essa marca, a ficha diz "Resultado no Fantasy Grounds". O site não calcula resultado e não recebe Aparar nem Resistência de NPC. Exige publicar juntos site, regras do Firebase e extensão. Os campos do ruleset real ainda não foram confirmados. Fonte: `core-ui/CONTRATOS.md`; prova T-CORE-15.

**D-CORE-13 (31/12, solução técnica da equipe, candidata):** no Core, cada vínculo de ficha recebe uma identificação própria, que acompanha a foto e volta em `/ordens`. Resposta velha do mesmo vínculo é reconhecida sem executar nem cancelar nada; resposta de vínculo trocado é recusada, mesmo com hash igual. Substitui a memória de apenas duas fotos anteriores. Prova T-CORE-15.

### D-NAVIO-FG-01 · 31/12/2026 · Decidida por Pedra

A primeira prioridade é o navio no FG, testável em campanha real em 02/01/2027. O mestre edita na janela do FG, com jogo e estaleiro. O primeiro app consulta o navio do jogador. As próximas prioridades são recursos de personagem fora do FG, navio no app, criação/ficha simples, recursos em via dupla, level up, ações e movimento no app, nesta ordem. Fonte: bilhete de Pedra encaminhado pelo Claude Code em 31/12. Escopo desta entrega: a primeira prioridade e sua projeção de leitura.

### D-NAVIO-FG-02 · 31/12/2026 · Candidato técnico de Codex

Janela própria ligada ao veículo local. Nome e três contadores usam os campos nativos; pares de texto são identificados por rótulo único. Moral indefinida e texto inválido sobrevivem à migração. A capacidade nativa tem precedência sobre a base de catálogo. O mestre identifica tipos desconhecidos. A bateria reconhecida e os EM são atualizados no veículo. O estaleiro gera prévia com custo em dinheiro e depende da confirmação do mestre. Fonte e precedências por campo no [relatório](superpowers/relatorios/navio-fg.md).

### D-NAVIO-FG-03 · 31/12/2026 · Candidato técnico de Codex

Checkpoint e 64 eventos por veículo, IDs crescentes, pré-condições para recuperar gravação interrompida e inversão registrada para desfazer. Postos são lidos e gravados em MesaPirataNaviosCore. O painel publica apenas o navio do vínculo na projeção individual e omite a ficha legada quando falta projeção do jogador. O protocolo do candidato anuncia edição exclusiva do host. Fonte: decisão de Pedra acima, [contrato naval](p5a-contrato-navio.md) e [implementação](../naval/fg/extension/scripts/mesa_pirata_navio.lua).

### D-NAVIO-FG-04 · 31/12/2026 · Candidato técnico de Claude Code, na revisão

O diário é gravado em uma linha só, com espaços e separadores codificados, para não depender de como o FG grava quebras de linha em disco. Os textos da janela passam por uma sonda de acento definida no XML: se o FG entregar acentos em um byte, o texto é convertido antes de aparecer. As duas proteções existem porque o comportamento real do FG ainda não foi observado.

### D-NAVIO-FG-05 · 31/12/2026 · Candidato técnico de Claude Code, na revisão

- Em conflito entre o diário e o veículo, vale o que está no veículo e a mudança aparece no diário. Antes, o navio ficava travado.
- O uso de EM é o maior entre `mods_current` e o que foi instalado pela janela, porque o ruleset pode recalcular o campo.
- O modelo só pode ser trocado sem melhorias instaladas.
- O mestre embarca e desembarca pela janela, e o primeiro embarque cadastra o navio. Os pedidos de embarque pelo app ficam recusados enquanto só o mestre edita (D-ESCOPO-01).
- Navio, personagem ou NPC apagado no FG sai do cadastro sem invalidar os demais. O teste anterior exigia que o cadastro inteiro parasse; o pedido para um navio apagado continua recusado.

### D-ESCOPO-01 · 31/12/2026 · Decidida por Pedra

- **Prazo:** funcional até 03/01/2027 e com a arte aplicada até 05/01/2027. Itens 1 a 6 da ordem de D-NAVIO-FG-01 até 03/01; ações no app só se sobrar tempo; movimento no app depois de 05/01.
- **Onde se edita:** no primeiro teste, só o mestre, no FG. Futuramente, qualquer mestre ou jogador, em qualquer lugar. Os dados já nascem com evento identificado para permitir isso.
- **Navio:** janela com estado em jogo e estaleiro. Combate naval automático fica fora.

Fonte: conversa de Pedra com o Claude Code em 31/12.

### D-ARTE-01 · 31/12/2026 · Decidida por Pedra

- A página inteira deve parecer uma coisa só, com ilustração, arte estilizada e efeitos, e não vários remendos de PNG.
- Em 05/01 entra só a versão **Histórico**, em ficha e navio, com movimento natural (sombra das velas, mar na escotilha). A versão **Fantasia**, com os efeitos mágicos, fica guardada e não aparece aos jogadores.
- As imagens feitas até aqui, pelo Gemini, são boas; o problema foi a direção de arte. O Gemini continua pintando, e Pedra aprova cada imagem antes de ela virar código.

Fonte: conversa de Pedra com o Claude Code em 31/12. Os critérios de [aceite visual](criterios-aceite-visual.md) continuam valendo.
