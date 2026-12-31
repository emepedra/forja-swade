> Registro histórico importado da candidata local mesa-pirata-core-rebuild (31/12/2026, HEAD 41c95da). As seções registram etapas cronológicas, não capacidades simultaneamente aprovadas. Arquivos de código e comandos citados referem-se à candidata, não necessariamente à branch mesa-pirata. Nenhum novo teste, instalação ou deploy foi executado neste PR.

# Mesa Pirata — estado da reconstrução funcional (31/12)

**Branch:** `mesa-pirata-core-rebuild`, derivada da `mesa-pirata-core` em `01e57e2`. O front-end antigo permanece disponível na branch anterior e no Firebase atual; nenhuma publicação, instalação da extensão candidata, migração ou alteração de campanha real ocorreu.

## Inicial, atual, previsto

| Inicial | Atual | Antes da entrega |
|---|---|---|
| A neutralização anterior escondia artes usando CSS por cima da interface legada. | Novo ponto de entrada independente (`core-ui/index.html`), módulos React, navegação e folhas de estilo próprias. A criação é livre e as listas compartilham a mesma lógica. | Auditar no dispositivo real, concluir capacidades ausentes e promover apenas após aceite. |
| A presença da ponte e a existência de um personagem podiam ser confundidas com confirmação da revisão. | Heartbeat de sessão opaco e releitura do personagem no FG; o recibo correlaciona pedido, ID, sessão e digest. | Testar pacote RC no FG físico, com campanha sintética isolada, incluindo desconexão e revisão simultânea. |
| O navio do Firebase era compartilhado, sem vínculo comprovado de tripulante/posto. | Módulo de FG host-only para configurar embarcações reais e persistir pedidos/vínculos/postos; consulta mínima, transporte autenticado, projeção Firebase isolada por UID e confirmação. | Executar o setup nativo e validar no FG físico; portar as mecânicas navais não comprovadas para a mesma autoridade. |

## Provas e limites (não confundir)
- **Criação, edição, rolagem:** fluxo combinado em Chromium 390 px com UI real, SDK Auth/RTDB emulados, painel HTTP da ponte e Lua real em Fengari confirmado. A mesma ficha permanece, não cria outra. Edição e avanço não zeram ferimentos. A emissão de identidade no teste é sintética.
- **Perfil, sessão e PIN:** login, troca, revogação prevalecendo sobre consulta antiga, perfil sem PIN/PIN opcional e autenticação mestre; criação de perfil com PIN não é atômica, falha parcial informa ao usuário.
- **Retrato e rascunho:** Chromium + Auth, RTDB e Storage emulados confirmam recarregamento em outro navegador, rascunho remoto com CAS, foto antes da ficha sem cartão órfão, promoção após recibo, substituição e consulta do mestre. Foto final preserva o caminho legado da mesa, com acesso por claim; interface só consulta próprios dados ou dados permitidos ao mestre.
- **Level Up:** emulador e Lua confirmam incremento permitido e bloqueio do aumento acima da liberação. Há limites na recuperação de histórico importado incompleto.
- **Navio e função:** pedido de embarque, decisão de mestre, seleção de vaga, NPC preservado quando substituído, revisão concorrente e recibo; teste atravessa a própria UI Core (jogador mobile e mestre desktop), Firebase Emulator, painel HTTP/SSE emparelhado e Lua em Fengari. O ensaio independente naval combinado terminou sem erros JavaScript, com uma ficha FG, NPC preservado, três revisões confirmadas e projeção sem caminhos internos do FG. O pacote RC não ativa esse modo por padrão.
- **Mapa do jogador:** bloqueado por decisão explícita de Pedra até prova de visibilidade nativa individual. Altura e lock possuem APIs verificadas e helper testado isoladamente; nenhuma exposição de imagem bruta nem posição não autorizada. D-pad/Planejar/Agir foram exercitados com projeções sintéticas, não mapa real.
- **Mecânicas do navio:** ainda não há autoridade FG consolidada para casco, CP, moral, diários e manobras do documento do mestre. Não apresentar as ações como funcionando nem converter dados nativos em regras homebrew presumidas. Consultar relatório de ações.
- **Comandos do mestre:** consulta, navegação, solicitações e controles dependem da capacidade real exposta. Não afirmar controle remoto completo para os campos/ações sem endpoint e ACK provados.
- **Lista de presença:** configuração privada ignorada pelo Git; ferramenta de provisionamento compara antes de criar e não duplica mestre ou jogador. Não executada no banco real.

## Como usar esta entrega
1. Veja `core-ui/README.md` e `core-ui/CONTRATOS.md`.
2. Build separado: `cd core-ui`, `npm ci`, `npm run build`, `npm run preview`. Sem configuração autorizada a entrada não se conecta; não há fallback demo oculto.
3. As provas completas de Auth/RTDB/Storage e ponte são **opt-in** em projeto demo. Consulte `core-ui/src/services/LEIA-ME.md`, `docs/superpowers/relatorios/core-rebuild-capacidades.md` e `docs/registro-testes.md`.
4. O RC da ponte tem identificador de pacote 0.9.5-core-rc. O build só fornece download após configuração local explícita e validação dos hashes. O pacote em uso anterior não é apresentado como candidato.
5. Para naval, modo candidato exige host FG configurado, emparelhamento da campanha, e flag explícita `--navios-core`; seguir relatório nativo. Nenhum comando real foi executado neste trabalho.
6. Solicitar autorização antes de instalar a extensão ou abrir campanha física; repetir pré-ensaio com dados fictícios. Só depois considerar deploy na conta certa, regras da candidata e criação dos perfis aprovados.

## Critério de aceite
O candidato ainda não é uma versão completa pronta para jogar: mapa nativo está formalmente bloqueado e ações navais sem implementação nativa devem ficar indisponíveis. O valor deste trabalho é a base funcional limpa com integrações já verificadas em ambientes isolados, sem esconder lacunas, duplicar a engine ou alterar produção.

## Fechamento da rodada
- Liberações globais de magia, raças, equipamentos e teto de progresso passam por CAS autorizado e confirmação do Firebase; alteração por jogador é recusada. Edição mestre confirma nome, conceito e história de uma ficha existente pelo recibo da ponte, preservando ID, progresso e ferimentos; demais edições mecânicas permanecem limitadas.
- D-CORE-10: somente marinheiros comuns contam para tripulação operacional/ideal e CP; jogadores e oficiais NPCs não contam. Isso resolve a divergência de semântica, sem liberar mecânicas não integradas.
- Regressão do backend anterior: 447 aprovados, 7 opt-ins pulados, nenhum falhou; suíte sequencial de 454. A rodada paralela mostrou duas falhas intermediárias, corrigidas/retestadas (manifesto XML e corrida do harness). Regressão UI final: 95 aprovados, 1 opt-in pulado, zero falhas; build produzido. Provas combinadas opt-in de ficha e vínculo naval: 2/2 anteriores à última edição mestre. Prova focal de serviços com Auth/RTDB/Storage confirma liberações e edição mestre com recibo sintético; não confundir com instalação física.

## Pré-ensaio físico autorizado em 31/12/2026

Aplicativo Fantasy Grounds Unity 5.1.20 / SWADE 5.20.5, com a campanha descartável existente de Pedra. A extensão RC 0.9.5 foi construída e conferida por SHA-256; extensão anterior e campanha foram copiadas antes da troca. O nome do arquivo de extensão selecionado pela campanha foi mantido por compatibilidade; a versão interna é 0.9.5. Software FG é o produto real, em execução como host; serviços Firebase permanecem em Auth/RTDB/Storage Emulator localhost, com perfis e dados de RPG sintéticos. Não há publicação.

| Prova | Resultado confirmado |
|---|---|
| Pareamento da sessão local e carga da extensão | Passou; código efêmero específico para a campanha, heartbeat confirmado; nenhuma chamada de produção. |
| Criar e editar ficha por serviços Core / painel local / FG | Passou; recibos da sessão e revisão correlacionados, mesmo personagem; nome editado confirmado na seleção de personagens. |
| Rolagem FG | Passou; Agilidade d8 e dado selvagem d6; resultado 2 mostrado no chat nativo. |
| Edição descritiva mestre | Passou; nome atualizado no FG, mesmo ID. |
| Level Up | Passou; teto 1 liberado pelo mestre, Força d4 para d6, 1 avanço visto na aba Traits, ferimentos preservados. |
| Embarque e função | Passou; cadastro de veículo e NPC no FG; rev 0 capitão NPC, rev 1 pedido, rev 2 aprovação e vínculo, rev 3 jogador assume posto. Todos recibos mesmo sessionId, sem caminhos FG na projeção do PJ. NPC original permanece visível na lista de NPCs. |
| FG→Core | Passou; clique na ficha nativa mudou ferimentos de 0 para 1 e movimento derivado de 6 para 5 no FG. Card RTDB e consulta Core autenticada como jogador observaram 1 ferimento, mesmo ID. |
| Visibilidade individual do mapa / mecânicas de navio | Não habilitadas nesta sessão; não afirmar que ações nativas ainda ausentes passaram. |

A integração física usa SDK real dos serviços Core, painel headless conectado ao host, e infraestrutura demo local. Ela não testa a Cloud Function de produção, nem constitui uma auditoria de todos os fluxos interativos do React num iPhone físico. O monitor de ferimento usou somente leitura autenticada como PJ. O painel da ponte e os emuladores foram mantidos abertos por solicitação de Pedra para que possa acompanhar a prévia privada. Não iniciar a ponte de produção simultaneamente. Para reproduzir, executar build de core-ui, emuladores locais com namespace demo-forja-naval e Rules desta branch, depois o launcher tests/fg-core-physical-rc-demo.cjs --demo-confirmado; exige sessão de teste sem outro usuário, porta 47841 livre, setup explícito no FG. O launcher não publica, não instala e não presume pareamento.

### Prova física complementar de mapa e NPCs
Mapa sintético de 700×500 importado pela UI nativa. Corrigido o prefixo textual campaign/images/ no resolvedor, que antes não encontrava o arquivo salvo pelo FG; hash e bytes do endpoint autenticado correspondem ao PNG e o acesso sem autorização/revogado foi recusado. Quatro NPCs criados pelo mestre, facções 2+2; o Firebase rejeitava faction, agora aceita friend/foe apenas no nó de NPC, com teste positivo/negativos. Quatro comandos de colocar, medir e mover receberam ACK, porém o teste físico demonstrou que coordenadas mundiais do mapa importado têm origem centrada, e os limites antigos pressupõem origem no canto. Houve dois tokens fora do bitmap; os quatro foram reposicionados via FG e a conversão world→pixel verificada visualmente apenas nesse mapa de prova. Visibilidade: ocultar um adversário fez o wire legado deixar de receber seu token; o FG mestre ainda o mostra translúcido, mas a visão web de mestre perde a posição. Nenhum nome/ID ou coordenada desse NPC foi recebido pelo jogador autenticado. O mapa jogador permanece bloqueado. Não habilitar mapa/movimentação sem correção nativa da geometria e projeções separadas.

### Observação ao vivo no celular
A segunda rodada de prova manteve o monitor mestre autenticado lendo continuamente a sessão e os quatro NPCs sintéticos, com timestamps da captura efetiva. Na prévia Tailscale somente leitura e fail-closed, duas abas Chromium iPhone 390 px foram mantidas abertas sem refresh: polling de 500 ms atualizou o DOM após captura de movimento em 289 ms e revelação em 510 ms; a aba antiga com polling 5 s recebeu as mudanças em ciclos subsequentes. O movimento do aliado foi verificado por FG nativo (Y175→275 em pixel de imagem), a revelação retornou quatro marcadores, ocultação voltou a três. Divergências e captura expirada não exibem posições antigas. Isso é somente observação do ensaio isolado de mestre; a correção do contrato de transformação de mapas gerais e separação mestre/jogador continuam pendentes. Nenhuma publicação.

### Fog of War físico
A parede foi criada por ferramentas de oclusão do FG real e a prévia nativa de jogador mostrou a região do outro lado preta. A extensão atual não transmite a máscara nativa: o CT identificado e visível globalmente continua na projeção de cena mesmo atrás da parede. Em 84 consultas autorizadas somente leitura de PJ sintético, 6 no estado de visão ativo, não foram obtidos bitmap, máscara, posições de mapa ou acesso mestre/cross-UID; mapa Core continuou indisponível. Não aprovar fog individual nem usar os campos de cena global como substituto. Referência oficial: [imagecontrol](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996645070/imagecontrol) e [tokeninstance](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996644788). A API documentada de máscara indica estado, ferramentas e operações; retorno de visibilidade de token não prova máscara espacial por PJ. Necessário experimento isolado específico da API suportada antes de qualquer liberação.
