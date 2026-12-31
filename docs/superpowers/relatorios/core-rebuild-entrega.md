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
