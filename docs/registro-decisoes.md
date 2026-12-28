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
| D-ACEITE-VISUAL-20261228 | 28/12/2026 | Pedra: direção de arte obrigatória no aceite de qualquer versão da ficha; comparar referências, responsividade, assets, legibilidade e funções. Bloquear falha ou verificação obrigatória pendente; somente Pedra autoriza exceção explícita e registrada. | P9/P2-P5/P10; todo merge/deploy da ficha | Decidida; não valida retroativamente versões | Pedido explícito de Pedra; [critérios obrigatórios de aceite visual](criterios-aceite-visual.md); Hist. 01–06; D-001–D-005/D-041 |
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
## D-040 - Convites permanentes (28/12/2026; substituída por D-036)

Pedra aprovou o emissor persistente de links. A implantação chegou à criação privada de uma função, sem invocação pública, sem regras novas, sem rewrite e sem convites publicados; a decisão foi substituída pela entrada por perfil antes de produzir acesso persistente. A infraestrutura técnica mínima pode ser reaproveitada.

## D-036 - Entrada por perfil em uma única mesa (28/12/2026)

Pedra substituiu o link pelo seletor de perfil: Mestre com senha obrigatória; lista pública mínima de perfis de jogadores, sem senha por padrão; Novo jogador registra o nome e entra; senha individual opcional configurável depois; reset pelo Mestre. Não há criação de salas nesta versão. A identidade do perfil permanece estável, o jogador mantém autorização de exportar a própria ficha, sem confirmação adicional. A proteção dos demais módulos Firebase foi autorizada explicitamente por Pedra: identidades da Mesa não acessam outros ramos; permissões dos demais usuários não mudam. Não publicar senha, hash, UID de mestre, conteúdo de manual ou dados reais.

## D-037 - Reset da Mesa Pirata e novo navio fictício (28/12/2026)

Pedra pediu zerar os logins, fichas, progresso e dados anteriores somente da Mesa Pirata, preservando a estrutura/código/regras. Confirmou preservar o manual compartilhado e preencher um navio fictício completo. Reiniciar com acesso Mestre novo e sem perfis de jogadores. Outros aplicativos e recursos globais não entram no reset. Backup restrito antes de substituir os dados; apenas informações fictícias e estado técnico não secreto entram no Git.

## D-038 - Criação guiada, cabeçalho compacto (28/12/2026)

Pedra pediu remover o botão Abrir ficha completa da criação e compactar os cabeçalhos redundantes. O fluxo guiado é principal; a função interna e o retorno ficam para compatibilidade de estados legados. A versão visual fiel aos mockups históricos/fantásticos permanece separada até integração validada; manter cordas apenas entre pré-requisitos reais, nós e detalhes responsivos. Auditoria de frontend morto pelo Antigravity adiada por Pedra; não executar agora.

## D-039 - Movimento nativo do Fantasy Grounds e extensão única (28/12/2026)

Pedra autorizou testar posicionamento e movimento pela API nativa do FG, sem simular cliques. O ensaio físico confirmado coloca tokens e mede distância, não valida ainda paredes/deslocamento máximo nas regras. Solicita unificar extensão da ficha/combate e a POC de movimento; não confundir POC física com controle já integrado ao frontend. Resultado e integração serão registrados em frente separada.
## D-031 — Roteamento de agentes por competência e saldo semanal (28/12/2026)

Decisão de Pedra: avaliar e distribuir adequadamente as funções entre os agentes disponíveis na Íris. Se alguém estiver acima da barra esperada semanal de saldo, priorizar frentes adequadas para essa capacidade, a menos que a qualidade vá cair. Verificar o saldo real e a disponibilidade antes de decidir; não gastar por gastar nem sacrificar adequação, segurança ou qualidade. Evitar duplicidade e colisões de arquivos. Regra canônica em AGENTS.md.

## D-041 - Visual náutico e retrato persistente (28/12/2026)

Pedra solicitou publicar a identidade visual fiel às prévias, compactar cabeçalhos e adicionar/trocar retrato já na criação, com armazenamento no backend e recuperação ao entrar em outro aparelho. Fase histórica/fantástica controlada pela autorização real da mesa, não por botão de demonstração. Cordas ligam apenas pré-requisitos verdadeiros; o foco e as metas permanecem funcionais. A extensão única e a expansão ancorada dos cartões de Mestre permanecem em revisão separada. [Visual](visual-nautico-0.10.3.md) e [retrato](retrato-personagem.md).
## D-042 — Acabamento visual 0.10.4 (28/12/2026)

Autoridade: pedidos explícitos de Pedra para corrigir o login desktop, contraste e grade ancorada de Mestre; escopo de integração visual aprovado, preservando estética, funções e dados. Estado: publicado em 0.10.4, sem implantar novos achados da auditoria. Login centrado e AA, contrastes pontuais, grade Mestre inicialmente fechada em 3/2/1 colunas com ancoragem/FLIP 250 ms, modais legados com 100 ms e fechamento seguro. Fontes: [publicação 0.10.4](publicacao-0.10.4.md), [frente Agy](cli-agy-visual.md), T-033. A extensão FG 0.9.1 segue em outra frente.

## D-043 — Alterar senha do Mestre no app (28/12/2026)

Autoridade: pedido de Pedra para permitir troca da senha pelo próprio Mestre. Implementado/publicado em 0.10.4: autenticação owner, senha atual válida e confirmação da nova, backend com CAS e rate limit, alteração apenas do hash da própria conta Mestre pelo escritor técnico; nenhuma senha/UID real em logs ou Git. Sem reset de dados e sem ampliar permissões a jogadores ou outros apps. [Entrada por perfil](entrada-perfis-mesa-pirata.md), [publicação](publicacao-0.10.4.md), T-033.

## D-044 - Release visual e navegação 0.10.5 (28/12/2026)

Autoridade: solicitação direta de Pedra para fidelidade aos quatro mockups históricos/fantasia, refinamento das trilhas/dados e publicação. Estado: Hosting Mesa Pirata publicado 0.10.5; preservar critério de arte obrigatório aprovado em PR37. Testes de geometria, contraste e assets não substituem a validação estética humana. Header reduzido, os dados visuais e a faixa de iniciativa seguem interface existente, mostrando apenas a cena visível fornecida pelo FG. Fonte: [fidelidade](fidelidade-mockups.md), [iniciativa](iniciativa-bg3.md), [release](release-0.10.5.md), T-034.

## D-045 - Progresso concorrente e desfazer atômico (28/12/2026)

Autoridade: pedido de Pedra para corrigir F27 da revisão Codex. Estado: implementado e publicado 0.10.5. CAS por revisão e base de regras para a ficha compartilhada; um único avanço vence, histórico e undo preservados, cliente desatualizado precisa revisar. Operações locais independentes preservadas. Clientes legados não são bloqueados no backend por novo enforcement; atualizar todas as abas/dispositivos. Sem alteração de rules/Functions. Fonte [F27](level-up-cas.md), T-034.

## D-046 - Extensão 0.9.3 e fila do vínculo (28/12/2026)

Autoridade: Pedra solicitou card PP centralizado, ataque desarmado, download e correção de fila no vínculo. Estado: extensão 0.9.3 e ZIP disponibilizados em Mestre pela release 0.10.5; física nativa para desarmado sem treino e dano/ACK verificada; variante treinada simulada; patch fila Node testado em HTTP/Lua simulado, não física conjunta. Não inventar custo PP ou dano, não criar perícia permanente. Não declarar validade de requisição antiga inédita após troca de vínculo; identidade de campanha e gate de protocolo ficam em outra frente. Fonte [ensaio](ensaio-093.md), [fila](fila-vinculo-p0.md), [release](release-0.10.5.md), T-034.