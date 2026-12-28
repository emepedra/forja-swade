# Mesa Pirata | Histórico de decisões

> **Spoilers da campanha.** Este documento é para quem trabalha na interface. O conteúdo inclui uma surpresa para o mestre e os jogadores.

## Onde retomar

**27/12/2026 · Integração de ferimentos na v0.9.0, em teste · Decisão 09**

A integração vem antes do visual. A ponte está em [naval/fg](../naval/fg/LEIA-ME.md), com os limites e o que falta para a campanha. Falta testar a versão nova no Fantasy Grounds real. Nada foi publicado.

**27/12/2026 · Entrevista de direção de arte · Decisões 01 a 08 registradas**

Pedra quer definir a experiência antes de alterar o site. Pedra confirmou o contador no iPhone pela rede local, no notebook pelo Tailscale e pela internet via Firebase. O ensaio de internet foi encerrado. A integração definitiva ainda está em aberto. Leia a decisão 08 e o roteiro no fim. Faça uma pergunta por vez, em português, e espere a resposta. As decisões deste documento descrevem o que se pretende construir. A interface temática ainda não foi implementada.

Para continuar em outra ferramenta, use a branch `mesa-pirata` de `emepedra/forja-swade`. Antes de editar, confira a versão mais recente deste arquivo e as mudanças de outras frentes. Acrescente as decisões com data e número, atualize o ponto de retomada e preserve a sequência das revisões. Quando uma escolha mudar, indique qual entrada ela substitui. Diferencie respostas de Pedra, sugestões das IAs e resultados testados.

## 27/12/2026 · Direção artística

### 01 — Dois ambientes sob a luz do dia

**Decisão de Pedra.** Trocar o visual neutro por pirataria marítima de 1710. A luz do dia é essencial. A madeira deve parecer exposta ao sol, com pregos visíveis e sinais de uso. Evitar uma paleta predominantemente escura.

- **Personagens** corresponde à pirataria crua. A sensação é estar a bordo e manusear objetos usados pela tripulação.
- **Navios** corresponde ao alto-mar. Mar, luz e embarcação dão o tom da tela. A vista do oceano ganha destaque aqui.

**Referências de materiais sugeridas.** Tábuas claras, ferro gasto, corda de cânhamo, couro, lona e papel artesanal. Para Navios, experimentar espuma branca, mar azul-turquesa e instrumentos de latão. A paleta exata continua aberta.

### 02 — Uma ilustração de RPG com base histórica

**Direção aprovada.** Misturar realismo histórico, realismo estilizado e pintura digital. Usar formas e proporções de época nos objetos e embarcações, cores e iluminação expressivas e acabamento de ilustração de livro de RPG. A história determina o que pode existir na cena. A pintura determina como isso aparece na tela.

**Ideias para avaliar.** Dados poliédricos ilustrados para os atributos, gravuras para as vantagens, símbolos para as complicações e dobrões para a riqueza. Nenhum desses elementos individuais foi fechado.

### 03 — Duas versões de cada elemento

**Decisão de Pedra.** A primeira sessão parte da pirataria histórica. Tudo que faz parte do mundo apresentado aos jogadores deve ser plausível em 1710. Depois de um acontecimento da campanha, a mesa passa para alta fantasia marítima. Preparar as duas versões de Personagens e Navios. A data e a causa narrativa da mudança continuam desconhecidas.

A versão inicial deve preservar a surpresa. Pedra participa como jogador e quer surpreender também o mestre com o recurso. O mestre decide quando ativá-lo. Pedra autorizou registrar a revelação neste repositório público. Essa autorização diz respeito ao histórico. Manter credenciais, fichas reais, convites, manual privado e dados da campanha fora do Git.

**Questão de produto em aberto.** A Forja já tem poderes, origens arcanas e raças fantásticas. Definir com Pedra o que ficará visível na fase histórica antes de mudar o catálogo. Preservar os dados existentes e evitar mudar as regras por uma escolha de aparência.

### 04 — O papel queima do centro para as bordas

**Decisão de Pedra.** O mestre terá um botão para disparar uma transição cinematográfica. Um brilho nasce no centro da página. A borda avança de forma irregular, como papel queimando de dentro para fora. A região já atravessada mostra imediatamente a arte fantástica, enquanto a região externa ainda exibe a versão histórica. A transformação continua até cobrir a ficha inteira.

O efeito precisa funcionar em celular e desktop. Manter a ficha, as escolhas, o inventário e o navio durante a troca de tema.

**Sugestões pendentes.** Brasas, partículas, cor do brilho, duração, prévia exclusiva do mestre e confirmação antes de disparar. Ainda faltam decisões sobre a apresentação em Navios e uma alternativa com movimento reduzido.

### 05 — Revelação ao vivo e na próxima abertura

**Decisão de Pedra.** Quem estiver com a ficha aberta acompanha a mudança ao vivo quando o mestre ativar o efeito. Quem não estiver presente vê a transformação ao abrir a ficha pela primeira vez depois da ativação. Depois de assistir, entra diretamente na versão fantástica nas visitas seguintes.

**Exemplo de uso.** O mestre pede que todos peguem as fichas. Uma pessoa acompanha pelo celular, outra pelo computador. Ambas veem a transformação naquele momento. Uma terceira pessoa que faltou à sessão recebe a mesma revelação quando voltar.

**Implicações técnicas a validar.** Distinguir a fase compartilhada da campanha do registro individual de quem já assistiu. Verificar a autorização do mestre no servidor. Definir o que acontece se uma pessoa estiver com dois dispositivos abertos, perder a conexão no meio do efeito ou estiver consultando Navios. O mecanismo de sincronização ainda não foi escolhido.

### 06 — Painel de aventureiro sobre uma mesa de madeira

**Decisão de Pedra.** Usar a opção D com a base da A. A composição parte de uma mesa de tábuas pregadas, iluminada pelo sol, com uma folha artesanal clara como superfície de leitura. Os elementos da ficha ganham materiais próprios para dar a sensação de um painel de aventureiro de RPG.

A proposta aceita combina retrato em moldura de madeira, atributos em placas metálicas, vantagens em cartas ilustradas, inventário em couro e informações pessoais em papel. No celular, reorganizar esses materiais na vertical e manter campos e botões legíveis. A posição de cada peça ainda será definida.

### 07 — Resumo de aventura e modo ação

**Atualização de 28/12/2026.** Pedra trocou o nome "modo combate" por **modo ação** e pediu alvo e rolagem pelo site, executados no Fantasy Grounds. Isso substitui o que os itens 07 e 08 dizem sobre não rolar pelo celular. Estado em [P10](plano-mesa-pirata.md#p10-modo-ação). O texto abaixo é o registro anterior.

**Decisão de Pedra.** Durante a sessão, abrir a ficha no resumo de aventura. A primeira tela deve reunir retrato compacto, identidade, condições atuais, estatísticas essenciais e atalhos. A ordem e os campos exatos continuam em aberto. A proposta de separar a criação do personagem do uso em jogo ainda precisa de confirmação.

**Rolagens.** Nesta etapa, a ficha serve para consulta e acompanhamento. Não incluir botão de rolar dados nem associar o toque num dado ilustrado a uma rolagem. Pedra prevê implementar rolagens futuramente. O modo combate não depende delas.

**Direção proposta por Pedra.** Quando o mestre iniciar a iniciativa, as fichas da mesa devem entrar em uma visualização de combate e mostrar a ordem dos participantes. Esse modo é uma mudança temporária de uso da ficha, independente da transformação narrativa registrada em 03 a 05. Considerar celular e computador nas duas versões artísticas.

**Contexto de regras.** No SWADE, a iniciativa usa [Cartas de Ação](https://shop.peginc.com/products/savage-worlds-over-sized-action-deck-swade-print-pdf). A ordem pode mudar a cada rodada. O [catálogo da Forja](../index.html) já descreve vantagens que permitem trocar cartas ou escolher entre várias. Levar essas exceções em conta antes de automatizar a distribuição.

**Em aberto.** Definir se o mestre registra a ordem de um baralho físico, se o site distribui as cartas ou se as duas opções coexistem. Também faltam decidir como mostrar a vez atual, permitir consulta ao resto da ficha e encerrar o combate.

### 08 — O celular acompanha o Fantasy Grounds

**Decisão de Pedra.** Durante a sessão, o computador concentra as rolagens no Fantasy Grounds (FG). O celular funciona como extensão da mesa para consultar a ficha e acompanhar recursos, na linha do Tabletop Tracker. A referência é conceitual. Os projetos continuam separados. Esta decisão atualiza a 07 sobre rolagens futuras. Elas ficam fora do plano atual para o celular. A viabilidade de comandar o FG a partir do celular não foi descartada tecnicamente.

**Prioridade imediata.** Provar o fluxo de mão única para um personagem. Quando o FG confirmar ferimentos ou cura, a ficha deve refletir o total correto sem exigir lançamento manual no celular. A conexão com Navios e a direção artística ficam para depois da prova. A pergunta sobre baralho físico ou digital ficou suspensa. Se a iniciativa vier do FG, avaliar reaproveitar as cartas e a ordem dele.

**Depois da prova, se Pedra aprovar.** Investigar Fadiga, Benes, condições como Abalado, início e fim de combate, carta individual, ordem da rodada, destaque do turno atual e resultados de rolagens. Navios dependem de como o mestre os representa no FG. Nenhum desses campos adicionais foi validado.

### 09 — Ferimentos nos dois sentidos, integrações antes do visual

**Decisão de Pedra.** Levar a ligação com o FG para a Forja agora, com a lógica do Tabletop Tracker para mestre e jogador mexerem nos ferimentos sem um apagar o outro. Os modos da ficha e o visual ficam para depois das integrações. O prazo é 5 de janeiro. A mesa ainda não começou. Codex, Claude e Agy vão se revezar, então cada etapa fica documentada aqui. Esta decisão muda a 08, que previa mão única do FG para o celular.

**Prova do site para o FG, 27/12/2026.** Pedra rodou no FG real, com a ficha fictícia. O chat do FG registrou os totais 1, 2, 1, 0 e depois 0, 1, 2, 3 pelo Firebase, com a ficha igual ao site. O FG também recebeu por HTTPS uma página pública do Firebase. Ler os ferimentos direto do banco, sem programa no PC do mestre, não foi testado.

**Escolhas técnicas do Claude, reversíveis.**

- O total fica em `players/$uid/wounds`, o campo que o painel de Navios já lê. Não há segundo lugar para o mesmo número.
- Todos enviam a diferença, nunca o total do aparelho. Ao vincular com totais diferentes, o mestre escolhe por qual começar.
- O programa no PC do mestre continua necessário, porque o FG não faz login no Firebase.

**Testado.** Regras e transações no emulador. Extensão real com FG simulado, ponte, painel e ficha em tela de celular, incluindo dano e cura ao mesmo tempo e celular reaberto com valor antigo. **Não testado.** A extensão 0.2 no FG real, ataque com absorção e um aparelho físico.

## Contexto técnico para as outras frentes

- **Base conferida** em `9c65a09` (v0.8.3), antes deste histórico. A edição da campanha fica em `mesa-pirata`. Preservar a `main` e o site publicado. Esta etapa não inclui deploy.
- **Arquivos** — [index.html](../index.html) contém a aplicação autônoma. Para Navios, editar [panel.css](../naval/panel.css) e [panel.js](../naval/panel.js) e rodar `node naval/build.cjs`. O build regenera os blocos navais no HTML.
- **Design** — a integração de design identificada na Central de APIs do Atlas é [Penpot](https://help.penpot.app/technical-guide/integration/). A Central informou que o provedor está ativo. Não houve desenho nem envio de dados ao Penpot nesta etapa. O [DesignLang MCP](../design/README.md) da Forja é uma ferramenta separada. O [retrato atual](../design/DESIGN.md) e os [tokens](../design/design-tokens.json) documentam a interface anterior. A nova direção ainda não tem cores ou componentes finais.
- **Usabilidade** — em 390 × 844, a ficha original começava recolhida, os controles ocupavam grande parte da altura e os nós do mapa ficavam minúsculos. Uma cópia experimental local, fora desta branch, separou Ficha, Catálogo, Mapa e Navios, ampliou controles e testou zoom por pinça e atalhos navais. O teste de toque em 320 × 568 após arrastar o mapa ficou pendente. A navegação experimental ainda precisa ser avaliada com Pedra. Não pressupor que o protótipo está no GitHub.
- **Verificação para futuras mudanças** — usar Node 24 e `npm test`. As instruções do [diretório de design](../design/README.md) cobrem as dependências e o Axe. Conferir edição, rolagem, filtros, zoom, compras, alternância de telas e persistência em celular e desktop. Distinguir simulação de toque, aparelho físico e teste com a mesa conectada.

## Pesquisa e roteiro de teste · 27/12/2026

### O que foi conferido

- A API Lua do FG oferece [DB.addHandler](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996644582/DB) para observar mudanças e [Interface.openURL](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996644632/Interface) para fazer requisições em segundo plano. Há [limitações para conexões iniciadas por aplicativos externos](https://www.fantasygrounds.com/forums/archive/index.php/t-85345.html). A primeira prova funcionou com a extensão instalada na campanha descartável.
- No módulo SWADE instalado, dentro de `SavageWorlds.pak`, o arquivo `scripts/manager_damagetype.lua` registra `main.wounds`. Em `scripts/manager_action_damage.lua`, linhas 644–685, o mestre aplica dano subtraindo ferimentos do valor atual. As linhas 782–795 mostram a atualização direta. A ficha escolhida foi observada em `charsheet`. O fluxo pelo rastreador de combate com absorção ainda requer teste específico.
- A edição brasileira local de Savage Worlds Edição Aventura, transcrita por Pedra em Markdown, trata de dano, absorção e cura nas linhas 4134, 4220 e 4238. Uma rolagem de dano pode resultar em menos ferimentos após absorção. Usar o estado aplicado pelo FG, nunca calcular dano pelo texto do chat.
- Em [index.html](../index.html), a ficha usa `S.currentWounds` positivo. A simulação em Chromium a 390 × 844 reproduziu a sequência abaixo injetando valores convertidos na ficha. O exportador `fantasyGroundsXml` gravou valores positivos. Verificar o sinal na importação real com ficha descartável antes de alterar a exportação.
- Em [naval/panel.js](../naval/panel.js), `personalProjection` e `syncPersonal` enviam o estado local para o navio. Em [naval/sync.js](../naval/sync.js), o Firebase já recebe atualizações da sala. Isso ainda não sincroniza o FG com a ficha. Evitar que a cópia do celular sobrescreva a fonte do mestre.

### Prova mínima

1. Usar um personagem fictício, campanha de teste e um navegador isolado. A extensão observa o personagem escolhido no FG do mestre. Uma ponte local transmite somente o total necessário à ficha de teste.
2. Validar a sequência abaixo. Repetir uma mensagem deve manter o total. Reabrir a ficha deve recuperar o estado atual. Alterar outro personagem não pode afetar o primeiro.

| Situação | Valor no FG | Ferimentos na ficha |
|---|---:|---:|
| Início | 0 | 0 |
| Primeiro ferimento | -1 | 1 |
| Segundo ferimento | -2 | 2 |
| Cura parcial | -1 | 1 |
| Cura completa | 0 | 0 |

3. Separar os resultados de simulação, teste no navegador, teste com a extensão carregada pelo mestre e teste em aparelho físico. A primeira prova local em endereço de loopback só atende o próprio computador.
4. Para a etapa remota, avaliar uma ponte autenticada entre o FG e o Firebase, vinculando campanha, personagem e jogador por identificadores estáveis. Prever autorização, reconexão, ordem dos eventos e estados de incapacitação. Não embutir credenciais no site ou na extensão. Nada de publicar ou alterar campanhas reais durante a prova.

### Resultado da prova local · 27/12/2026

- **Teste real relatado por Pedra à Stella.** Em uma campanha vazia, o mestre habilitou a extensão, iniciou a ponte local e selecionou a ficha pelo comando `/mesapirata Personagem de Teste`. Aumentar e diminuir ferimentos no FG atualizou o contador em Ficha → Estatísticas no navegador do PC. A ficha não envia alterações ao FG. Essa direção única é intencional.
- **Compatibilidade.** Com a declaração CoreRPG a extensão não aparecia. O pacote instalado passou a declarar `SavageWorlds`. Codex conferiu o XML e o Lua contra o pacote instalado e alinhou o fonte local. A extensão e a ponte ficam na cópia de testes separada. Este commit documenta o resultado.
- **Teste independente do Codex.** Os cinco testes da ponte passaram. Com a API do FG simulada, o script Lua real enviou os cinco totais à ponte HTTP e a ficha da Forja exibiu 0, 1, 2, 1 e 0 ferimentos em Chromium a 390 × 844. Recarregar após o segundo ferimento preservou o valor. O teste não usou um iPhone.

### Resultado da segunda prova · 27/12/2026

**Confirmado por Pedra no iPhone e conferido no PC.** A ponte recebeu as mudanças no Fantasy Grounds. Um painel local, autenticado com Google, criou uma sala fictícia e escreveu o total absoluto no próprio jogador de teste. O painel leu o valor de volta do Firebase e disponibilizou somente esse número ao iPhone pela rede local. Com um leitor de rede detectado, a sequência confirmada foi **0 → 1 → 2 → 1**. Dano e cura chegaram ao telefone.

- Os sete testes automatizados locais passaram. Dois deles usam o Firebase simulado e cobrem a atualização do próprio jogador e a recusa de uma sala já ocupada.
- A prova usou as regras existentes, sem credenciais administrativas, sem implantação e sem usar a sala da campanha. A sala fictícia permanece no Firebase. A página temporária expira em 45 minutos.
- O telefone leu uma página de teste servida pelo PC na mesma rede. O teste não demonstrou acesso pela internet ou login direto do telefone na ficha publicada. As alterações foram manuais no FG. O fluxo completo de ataque com absorção no rastreador de combate ainda merece teste.
- O código ficou na cópia local de testes, pasta `fg-poc`. O histórico público documenta o ensaio. O caminho da cópia está no documento de projeto da Forja no Atlas.

### Prova pelo Tailscale no notebook

Pedra confirmou a leitura no notebook. O espelho só atende à rede privada do Tailscale e foi conferido também pelo Olimpo. Se a confirmação do Firebase envelhece, ele pode mostrar o valor vindo diretamente da ponte e identifica essa origem. Esse resultado valida o acesso privado ao PC. Para as próximas prévias locais, usar links do Tailscale e testar de outro nó quando possível. Manter login e gravação no próprio PC, sem Funnel.

### Prova pela internet em canal temporário do Firebase Hosting

Pedra autorizou um canal separado por um dia, só com o contador fictício. O navegador externo entra com a mesma conta Google do ensaio e acompanha o campo de ferimentos do próprio jogador no Realtime Database. Não consulta o PC, a campanha ou o manual. O FG continua determinando o total. O PC precisa manter a extensão, a ponte e a aba autenticada de envio em execução para publicar mudanças.

- A página e o código publicados foram conferidos pelo Olimpo e coincidiram com os arquivos locais. A tela Google abriu depois de usar o endereço de retorno já configurado no projeto. Pedra autorizou a inclusão de um único domínio temporário no Auth e pediu a retirada no fim do teste. As regras, o cliente OAuth e os sites principais foram preservados.
- Em simulação, o painel de retomada enviou dano e cura sem duplicar, recusou sala ou jogador diferente e preservou uma alteração concorrente. O leitor em tela pequena acompanhou 0 → 1 → 2 → 1 e ocultou o número ao perder a conexão com o banco.
- **Confirmação de Pedra em 27/12/2026, às 22h08 de Brasília, repassada por Stella.** O contador funcionou pela internet via Firebase. A confirmação de SSH do notebook foi independente. O leitor HTTPS consulta diretamente o banco.
- **Verificação técnica.** O número da revisão da ponte passou de 33 para 39. Nas duas leituras finais o FG marcou 0 e o painel de envio indicou 0 confirmado pelo Firebase nos últimos 15 segundos. Não houve observação independente da sequência completa de dano e cura na tela remota. A sequência da prova local e as simulações estão registradas separadamente.
- **Encerramento.** A entrada temporária estava presente antes e ausente depois da retirada no Firebase Auth. A comparação das listas preservou todos os demais domínios e a consulta pública do projeto confirmou a ausência. O painel de envio da prova de internet foi desligado. A ponte e o espelho privado anteriores foram preservados. O canal estático expira em 28/12/2026 às 21h57 de Brasília. A retirada da entrada não encerra sessões já autenticadas.
- A pasta local `internet` inclui o guia e os testes. O painel inicial cria a sala, o de retomada exige a ficha fictícia existente. Evitar dois envios simultâneos. Se o PC parar, o leitor ainda pode indicar o último estado salvo. Para a ficha definitiva, indicar também se o mestre continua conectado.

### Ponto de retomada

_Atualizado pela decisão 09. O texto abaixo é o registro anterior._

Definir com Pedra como levar a leitura autenticada à própria ficha, sem depender da rede do mestre para exibir o contador. Preservar o FG como fonte dos ferimentos e evitar o envio de valores antigos por `syncPersonal`. A função `permit` em [naval/panel.js](../naval/panel.js) prioriza a campanha sobre o convite. Não usar a campanha para testes. Antes de ampliar para outros recursos, validar vínculo entre ficha e jogador, reconexão, dano com absorção e incapacitação.
