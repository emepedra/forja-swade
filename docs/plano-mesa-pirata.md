# Mesa Pirata: plano até o ensaio de 5 de janeiro de 2027

**Atualizado em 28/12/2026.** O ensaio geral é em **05/01/2027**. A primeira sessão ainda não tem data (Pedra, 27/12). O modo de trabalho entre Codex, Claude e Agy está em [AGENTS.md](../AGENTS.md).

A lista de itens é de Pedra. Os marcados com ➕ são sugestões do Claude, ainda sem aprovação. As datas e a ordem também são sugestão. O visual vem depois de tudo, como Pedra pediu em 27/12.

## O que Pedra decidiu em 27/12

- **A ficha inteira é sincronizada.** Cada campo da Forja corresponde a um campo da ficha no Fantasy Grounds (FG), e o contrário também.
- **Três vias em jogo.** Site do mestre, site do jogador e FG editam benes, ferimentos, status e o resto. O que um muda chega aos outros dois.
- **Export por botão.** O jogador exporta ao terminar a criação. Se só o mestre puder importar no FG, ele ganha o botão "Importar personagens de jogadores".
- **Criação simples.** Um verificador diz se cada escolha é permitida pelas regras do sistema.
- **Level up altera a ficha sincronizada.** Se isso não funcionar, o export volta a ficar disponível no fim do level up.
- **O navio funciona como a ficha.** As regras de base estão no Google Doc "Navios Savage Worlds", de Pedra, sujeito a mudanças. A Stella descreveu os campos em [ficha-navio.md](ficha-navio.md).

## O que Pedra decidiu em 28/12

- **Trilhas de vantagens** aprovadas, no celular e no computador, em todos os grupos.
- **Modo ação** no lugar de "modo combate": escolher o alvo no site, ver o alvo mudar no FG e rolar a ação.
- **Painel do mestre** já na primeira versão, com o navio. Abre em um segundo monitor ou no celular. Cards simples com as prioridades, que se expandem para mostrar detalhes. Também serve para preparar NPCs fora do PC e importar todos depois.
- **Magia e poderes ficam escondidos** até o mestre liberar, e isso entra antes de publicar o site.
- **O Codex assume o código.** O Claude parou por falta de cota e só documenta. Nada ficou fora do GitHub, exceto o pacote do site e a configuração de produção, no PC de Pedra.
- **O PC do mestre é lento.** Não aumente a frequência das consultas entre o FG e a ponte.

## O que Pedra decidiu em 31/12 (vale sobre o que for diferente abaixo)

Funcional até **03/01** e com a arte aplicada até **05/01**. A base é o Core (`mesa-pirata-core-rebuild`). Ordem:

| # | Item | Estado em 31/12 |
|---|---|---|
| 1 | Navios dentro do FG | Candidato pronto, testado só em simulação. Falta o FG real, em 02/01 ([roteiro](superpowers/relatorios/navio-fg.md)) |
| 2 | Recursos dos personagens do FG fora do FG | Existe no Core. Falta o FG real |
| 3 | Navio no app, para os jogadores | Leitura pronta no candidato do item 1. Falta o FG real |
| 4 | Criação simples e ficha autoexplicativa | A conferir no Core |
| 5 | Recursos em via dupla | A conferir no Core |
| 6 | Level up no app | A conferir no Core |
| 7 | Ações no app | Só se sobrar tempo (PR 46 corrigiu os defeitos conhecidos) |
| 8 | Movimento no app | Depois de 05/01 |

Detalhes: D-NAVIO-FG-01, D-ESCOPO-01 e D-ARTE-01 no [registro de decisões](registro-decisoes.md).

## Retomar aqui

Confira os [PRs abertos](https://github.com/emepedra/forja-swade/pulls) antes de começar. Eles valem mais que esta lista.

**Pronto na `mesa-pirata`**

- Ficha inteira na conta e nas três vias, com export e importação (P0, P1 e P6). Testada no FG real em 28/12, inclusive com magia ([o que foi conferido](ficha-sincronizada.md#teste-no-fg-real)).
- Criação guiada, verificador e trilhas com todas as vantagens (P3).
- Modo ação com um alvo e um dado por ataque (P10), só no FG simulado.

**Em andamento.** Consulte a reserva de arquivos nos PRs antes de editar.

1. **Modo ação (P10).** Extensão 0.6 conferida por SHA-256 no PC. Regras anteriores no ar. Pedra pediu uma única publicação com P4. [Teste real pendente](#teste-do-modo-ação-no-fg-real).
2. **Painel do mestre (P4).** [PR 21](https://github.com/emepedra/forja-swade/pull/21) reservado. Testes locais passaram. Falta validar NPCs na extensão 0.7 no FG real, com autorização.
3. **Liberação do mestre (P3).** [PR 23](https://github.com/emepedra/forja-swade/pull/23) separado para a regra e os testes. A integração nas telas espera o merge do PR 21. Ver [liberação](liberacao-mestre.md).
4. **Publicar a v0.9.0 (P7).** Só depois de 1 e 3, e com o ok de Pedra para as regras do Firebase e para o site. [Passo a passo](publicacao.md), no PC de Pedra.
5. **Melhorias do modo ação (P10).** Nada começado. [Pontos de partida](#p10-modo-ação).

**Livre, em arquivo próprio, sem conflito com os itens acima**

1. **P2, regra de level up.** Arquivo novo `personagem/progresso.js`, com testes em `tests/`. É o que mais falta para o dia 5. Não ligue ao `index.html` ainda.
2. **P5a, regras do navio.** Arquivo novo `naval/regras-navio.js`, com testes. Leia os valores provisórios de `naval/provisorios.json`, que já existe na branch do PR 21. A ligação com o painel espera o PR 21.
3. **P7, guia do mestre.** Arquivo novo `docs/guia-do-mestre.md`, de uma página: instalar, abrir, conferir se está ligado e desligar.

**Depois que o PR 21 entrar:** tela em jogo e tela de level up (P4), ligação de P2 e painel de P5a. Todas usam o `index.html`, então uma por vez.

**Protótipos e pesquisa** estão em [prototipos/](prototipos/LEIA-ME.md).

## Quadro

Estados: livre, em andamento, esperando, em revisão, pronto. Quem está com o item aparece no PR aberto, não aqui.

| Item | O que entrega | Depende de | Toca `index.html`? | Prazo | Estado |
|---|---|---|---|---|---|
| **P0** | Ferimentos entre FG e ficha | nada | sim | 28/12 | testado no FG real em 28/12; falta absorção e incapacitação |
| **P1** | Ficha inteira na conta e nas três vias | P0 | sim | 31/12 | pronto e testado no FG real em 28/12 |
| **P2** | Mecânica de level up | nada para a regra; P1 para ligar | só para ligar | regra 30/12, ligada 02/01 | **regra livre agora** |
| **P3** | Verificador da criação e tela guiada | nada para o verificador; P1 para a tela | só para a tela | verificador 29/12, tela 01/01 | pronto, com as trilhas; falta esconder magia e poderes, publicar e testar com um jogador |
| **P4** | Tela do mestre, tela em jogo e tela de level up | P1; P2 só para o level up | sim | 02/01 | PR 21 passou localmente, falta FG real e merge antes das outras telas |
| **P5a** | Navio: regras do documento no site | nada para as regras; P1 para o painel | só pelo build | regras 31/12, painel 02/01 | **regras livres agora** |
| **P5b** | Navio nas três vias, com o FG | P1, P5a, `docs/ficha-navio.md` | só pelo build | depois do ensaio | esperando |
| **P6** | Export e importação no FG | P0, P1 | sim | 31/12 | pronto e testado no FG real em 28/12 |
| **P7** ➕ | Pacote do mestre, publicação e contas | P0, P6 | não | 03 e 04/01 | publicação descrita, espera P10, o bloqueio de magia e Pedra; guia livre |
| **P8** ➕ | Ensaio geral | o que entrar até 02/01 | não | **05/01** | livre |
| **P10** | Modo ação: alvo e rolagem pelo site, no FG | P1 | só pelo build | 02/01 | 0.6 instalada, aguarda regras com P4 e teste real |
| **P9** | Remodelagem visual | P1 a P6 | sim | depois | livre |

## O dia 5 ainda cabe?

**O ensaio cabe. O escopo inteiro, provavelmente não.** A sincronização completa e o navio são maiores do que o plano anterior previa.

| No ensaio de 05/01 | Entra se ficar pronto até 02/01 | Depois do ensaio |
|---|---|---|
| Criação guiada, com verificador e trilhas | Level up, com o export de novo no fim | Navio nas três vias |
| Ficha guardada na conta | Modo ação, se passar no FG real | Remodelagem visual |
| Export, importação e ficha inteira junto com o FG | Painel do mestre | |
| Ferimentos, benes, fadiga e condições nas três vias | Navio com baixas, moral por viagem, características e diário (P5a) | |
| Navio como já funciona hoje | | |

O que pode atrasar tudo:

- **O que ainda não foi testado no FG real:** dois jogadores ao mesmo tempo, um jogador em outro computador, absorção e incapacitação, e o modo ação. O melhor lugar para testar é o PC do mestre, que é lento.
- **`index.html`.** Painel do mestre, tela em jogo, level up e painel do navio precisam dele, um de cada vez.

A primeira sessão não tem data, então o que ficar de fora não atrasa a campanha.

## O que existe e o que falta

A `mesa-pirata` está na v0.9.0, ainda não publicada. O site no ar é a v0.8.3, de 26/12.

### P0. Ferimentos entre Fantasy Grounds e ficha

- **Existe na v0.9.0 ([PR 2](https://github.com/emepedra/forja-swade/pull/2)):** soma das mudanças no Firebase, regra para o mestre alterar ferimentos de qualquer jogador, ponte e extensão. Uso e limites em [naval/fg/LEIA-ME.md](../naval/fg/LEIA-ME.md).
- **Falta:** um ataque com absorção e uma incapacitação no FG real. O resto passou em 28/12.
- **Pronto quando:** mestre e jogador mudam ferimentos ao mesmo tempo sem um apagar o outro, e o ataque com absorção no rastreador de combate do FG foi testado.

### P1. Ficha inteira sincronizada

- **Existe, na `mesa-pirata`:** a ficha inteira na conta, com edição pelo mestre e versões para restaurar; benes, fadiga, ferimentos, Pontos de Poder e condições nas três vias; e o resto da ficha junto com o FG. Funcionamento em [ficha-sincronizada.md](ficha-sincronizada.md) e tabela de campos em [naval/fg/LEIA-ME.md](../naval/fg/LEIA-ME.md).
- **Testado no FG real em 28/12**, inclusive com magia. Falta com dois jogadores ao mesmo tempo e com um jogador em outro computador.
- **Limites conhecidos:** raça e valores calculados saem só da Forja; iniciativa e retrato não vão; progressos esperam P2.

### P2. Mecânica de level up

- **Existe:** o seletor de estágio é só prévia, e `canBuy` recusa toda vantagem acima de Novato, mesmo depois de finalizar a criação. O verificador já aceita o estágio como opção e deixa de cobrar os pontos de criação em jogo ([regras-criacao.md](regras-criacao.md)).
- **Falta:** registrar progressos em uma lista na ficha, calcular o estágio, validar cada opção e desfazer o último. O desenho está em [plano-modos-da-ficha.md](plano-modos-da-ficha.md).
- **Como evitar conflito:** a regra nasce em `personagem/progresso.js`, com testes em Node. Só a ligação toca o `index.html`, depois do PR 21.
- **Estágios, conferidos no livro de Pedra:** Novato 0 a 3 progressos, Experiente 4 a 7, Veterano 8 a 11, Heroico 12 a 15, Lendário 16 ou mais.
- **Cada progresso permite uma escolha:** uma vantagem; uma perícia igual ou maior que o atributo; duas perícias menores que o atributo, inclusive novas em d4; um atributo, uma vez por estágio (Lendário, a cada dois progressos); ou remover ou reduzir uma complicação. Com o ok do mestre, dois progressos guardados removem uma complicação maior.
- **Em aberto:** se o quarto progresso já pode comprar vantagem de Experiente. O trecho lido não esclarece; perguntar ao mestre.
- **Depois de confirmar:** o level up só precisa mudar a ficha, que o FG recebe sozinho. Para o número de progressos ir junto, inclua `advances` nos campos de `naval/sheet.js`; a tradução para o FG já existe.
- **Compatibilidade:** o import precisa aceitar fichas antigas, sem a lista.

### P3. Criação de personagem

- **Existe, na ficha completa:** guia de sete passos, mapa de vantagens, validação parcial e botão Finalizar.
- **Existe, na `mesa-pirata`:** o verificador, em `personagem/creation-rules.js`, com testes e a referência em `docs/regras-criacao.md`. Ele recebe a ficha e devolve erros, pendências e avisos, com o motivo. As regras saem do documento do sistema indicado por Pedra, que é privado: não copiar o texto para o repositório.
- **Existe, na ficha:** o motivo de cada recusa, o quadro de erros e pendências, e aviso sem trava quando a mudança é do mestre.
- **Existe, na criação guiada:** `personagem/criacao.js` mostra uma etapa por vez, com pontos restantes, o motivo de cada bloqueio, revisão e export no fim. É o modo padrão da ficha em criação; "Abrir ficha completa" volta ao mapa.
- **Trilhas de vantagens, prontas:** todas as vantagens em nós, por grupo, na etapa Vantagens.
- **Falta antes de publicar:** esconder magia e poderes até o mestre liberar, na criação guiada, nas trilhas, na busca e na ficha completa. Combinado, o que esconder e onde mexer em [liberacao-mestre.md](liberacao-mestre.md).
- **Falta:** o teste com um jogador que nunca usou, no celular dele.
- **Atenção:** com as regras padrão (`campaignRules` falso) não há como finalizar. A criação guiada termina direto no export.
- **Mudança do mestre fora do orçamento:** já entra sem travar a edição. O quadro "Fora das regras" mostra o que foi.
- **Reaproveitar:** o verificador também serve ao level up e às mudanças vindas do FG. Ver D6.
- **Pronto quando:** alguém que nunca usou cria um personagem válido no celular sem ajuda e vê o botão de export no fim.

### P4. Interface de jogo, do mestre e de level up

- **Tela do mestre, começada no [PR 21](https://github.com/emepedra/forja-swade/pull/21).** Pedra aprovou o [protótipo](prototipos/painel-do-mestre.html).
  - **Feito e testado:** a área privada `forjaNaval/master`, só para mestre e dono, e as contas de dano, descanso, desfazer e navio.
  - **Conferido localmente em 28/12.** Corrigido escape Lua no simulador. 98 testes passaram com Node 24, mais 6 no emulador, test:ficha e test:e2e. O teste node tests/mestre-browser.cjs cobre a aba e o botão de liberação em 390 × 844 e 1440 × 900 com dados fictícios. Corrigidos sobreposição da criação e corte no tipo do NPC.
  - **O botão grava** `forjaNaval/rooms/<sala>/unlocks/arcane` = `true`; ausente quer dizer fechado. Mestre e dono escrevem, aprovados leem. Ele não esconde nada: isso é o bloqueio, em P3.
  - **Falta** conferir o encontro no FG real com a extensão 0.7, incluindo quantidade, vínculo e facção. Ver [roteiro de NPCs](../naval/fg/LEIA-ME.md#importar-npcs-por-cena-07).
  - Aguardar o ok de Pedra para publicar as regras de P4 e P10 juntas. O pacote conjunto passou em leitura, sem publicação.
- **Tela em jogo e de level up:** não existem. Depois de finalizar, o mapa e os controles de criação continuam na tela. Há referência para [celular](mockups/historico-mobile.png) e [computador](mockups/historico-desktop.png).
- **Falta:** em jogo, resumo, recursos e consulta, sem árvores nem edição de atributos. No level up, um progresso por vez, com confirmação e desfazer. O modo ação (P10) já cobre a hora do combate.
- **Já dá para contar com P1:** fadiga, benes, condições e Pontos de Poder existem, com controles em Estatísticas (`naval/recursos.js` e `naval/panel.js`).
- **Limite com P9:** aqui entram organização e funcionamento. Arte e materiais ficam para o fim.

### P5. Navio, melhorias e tripulação

**Fonte das regras:** o Google Doc "Navios Savage Worlds", no Drive de Pedra. Ele pode mudar, então confira lá antes de codificar. Os números entram por `naval/sync-catalog.cjs`; não copie o texto para o repositório. Comparado com o site em 27/12/2026.

**O que o documento resolve**

- **Evolução:** o documento não prevê nível de navio. Ele evolui por melhorias, compradas e removidas em estaleiro, dentro do limite de Espaços de Melhoria (EM), com preço em porcentagem do valor do navio.
- **Tripulação:** abaixo da ideal, metade dos CP. Sem tripulação suficiente, zero.
- **NPCs:** os 13 especialistas têm custo de contratação e parte do saque, retirada antes da divisão. Bônus da mesma função não se somam.
- **Moral:** cai no máximo 1 por viagem, em regra, e em 0 há motim com deserção.

**O que o site já tem:** os seis modelos, 21 melhorias, três canhões, 13 especialistas e três tipos de reparo do documento, com EM, CdT, CP, moral e ferimentos.

**P5a. Dá para começar agora**

| Falta no site | Regra no documento |
|---|---|
| Características de cada modelo, como gastar 1 CP em uma segunda mudança de posição | Estatísticas dos Navios |
| Metade dos CP abaixo da tripulação ideal. Hoje o limite fica indefinido se o mestre não informar o mínimo | Tripulação |
| Gastar até 3 CP por teste e recuperar todos após descanso | Crew Points |
| Baixas a cada ferimento, com o efeito do Médico e do Veterano | Perdas de Tripulação |
| Fim de viagem, motim, deserção e recuperação de moral | Moral |
| Capitão e oficiais, inclusive jogadores | Sendo Comandantes |
| Recarga dos canhões | Recarga |
| Divisão do saque | Recrutamento e Saque |
| Diário: quem instalou, contratou ou perdeu o quê, quanto custou e quando | proposta do Claude |

As rolagens continuam no FG. O site recebe o resultado e aplica o efeito, com desfazer.

- **Primeiro passo:** regras em `naval/regras-navio.js`, com testes. Não toca `panel.js`, `sync.js` nem as regras do Firebase, que o PR 21 altera.
- **Segundo passo, depois do PR 21:** ligar ao painel e gravar o diário. Gere o `index.html` com o build só na hora do merge.
- **Fora de P5a:** posições, abordagem e combate naval completo ficam na mesa do FG.

**P5b. Espera P5a:** tabela de campos do navio e as três vias, no mesmo modelo da ficha. A Stella descreveu os campos do site e os possíveis destinos no FG em [ficha-navio.md](ficha-navio.md). Antes de codificar, teste a correspondência com um veículo fictício em campanha de teste.

**Valores provisórios do navio.** Em 27/12 Pedra decidiu manter placeholders por enquanto, porque ainda não há resposta. **Nenhum valor desta tabela é regra da mesa.** O Claude escolheu cada um só para o código e os testes não pararem.

| Código | Dúvida em aberto | Placeholder |
|---|---|---|
| N1 | Valor base de cada modelo | $10.000 para todos |
| N2 | Espaços de Melhoria da Nau, ausente da tabela do documento | 6 |
| N3 | Com quantos tripulantes o navio fica com zero CP | só com nenhum tripulante; de 1 até o mínimo ideal, metade dos CP |
| N4 | Máximo de tripulantes: 20 ou 25 no Brig, 40 ou 50 na Fragata | 25 e 50, como no site |
| N5 | Dois especialistas da mesma função | um por função e dois Médicos, como no catálogo |
| N6 | Ordem das categorias de Carga | Muito baixa, Baixa, Média, Boa, Grande, Enorme |
| N7 | Navio capturado vira segundo navio | não; fica só anotado, com um navio por sala |
| N8 | O que muda entre 2 e 16 canhões frontais e traseiros | nada; cada bateria instalada tem CdT 1 |

Como usar em P5a:

- Guarde todos em um único arquivo, `naval/provisorios.json`, criado no PR 21, com o código de cada um. Não os coloque em `naval/catalog.json`, que é gerado do documento de regras, nem espalhe os valores pelo código.
- Leia sempre desse arquivo. Para N4 e N5, que já estão no catálogo, registre ali só que são provisórios.
- O valor que o mestre preencher no site (N1, N2 e N3) vale mais que o placeholder. Não grave o placeholder na sala.
- Na tela, mostre "provisório" ao lado de cada número que venha de um placeholder, inclusive o preço das melhorias.
- Quando Pedra ou o mestre responder, troque o valor no arquivo, tire a marca e apague a linha daqui.

**Ainda por testar:** como o navio aparece no FG. A Stella aponta a ficha de veículo, que tem campos para resistência, tripulação, armas e modificações. CP e moral não têm campo confirmado. Falta o teste com navio fictício e escolher quais campos o mestre altera na sessão.

### P6. Export direto para o Fantasy Grounds

- **Formato:** XML. O JSON da Forja só serve para a própria Forja.
- **Pronto e testado no FG real em 28/12:** o jogador exporta, o mestre importa, e a extensão cria o personagem sem arquivo nem pasta. Importar de novo não duplica. Funcionamento em [ficha-sincronizada.md](ficha-sincronizada.md). O número de progressos depende de P2.
- **Quem importa: só o mestre.** Um moderador do fórum do FG [confirmou em 2025](https://www.fantasygrounds.com/forums/archive/index.php/t-85423.html?pda=1) que o jogador não importa XML na campanha do mestre. Por isso há dois botões.
- **Não fazer:** gravar no `db.xml` da campanha por fora. O FG pode sobrescrever o arquivo ou perder dados.
- **Plano B para o ensaio:** baixar o XML e importar à mão.

### P7. Pacote do mestre, publicação e contas ➕

- **PC do mestre:** um ZIP com a extensão, a ponte e um guia de uma página: instalar, abrir, conferir se está ligado, desligar. Testar em um PC sem Node instalado.
- **Publicação, preparada e esperando Pedra:** sobe a v0.9.0 depois do teste do modo ação no FG real e do bloqueio de magia e poderes. O passo a passo está em [publicacao.md](publicacao.md); o pacote e a cópia para voltar atrás, no PC de Pedra. O pacote atual ainda mostra magia e poderes, então precisa ser refeito. O deploy sai de lá, onde está a configuração de produção. As regras novas entram só no trecho `forjaNaval`, preservando os outros apps. **Ordem:** primeiro a regra, depois o site, e então todos recarregam a página. A versão antiga pode apagar ferimentos vindos do FG. Antes, anotar a versão no ar e guardar as regras atuais para poder voltar.
- **Trava da ponte:** ela recusa a sala da campanha de propósito. Retirar só com o ok de Pedra. Os passos estão em [naval/fg/LEIA-ME.md](../naval/fg/LEIA-ME.md#antes-de-usar-na-campanha).
- **Contas:** cada jogador entra com Google e é aprovado antes do ensaio. O mestre precisa do papel de mestre.
- **Permissões:** conferir no emulador que o mestre altera o que deve em qualquer ficha, o jogador só na dele, e quem não foi aprovado não lê nada. Use `npm run test:emulator`; toda regra nova entra nesse teste.

### P8. Ensaio geral de 05/01 ➕

Com o mestre no PC dele e pelo menos dois celulares reais, um iPhone e um Android:

1. Entrar com Google e abrir a própria ficha.
2. Enviar uma ficha ao FG.
3. Tomar dano com absorção no FG e ver nos dois sites. Repetir mudando pelo site do mestre e pelo do jogador, com ferimentos, benes, fadiga e uma condição.
4. Mestre e jogador mudarem o mesmo recurso juntos.
5. Desligar a internet de um celular, editar e religar.
6. Fechar e reabrir a ponte e o FG.
7. Se P2 entrou, ganhar um progresso e conferir a ficha no FG.
8. Usar o navio como ele estiver no dia, com dois jogadores conectados.
9. Restaurar uma ficha pela cópia de segurança.

Anotar cada falha como item novo no quadro.

### P10. Modo ação

- **Pedido de Pedra em 28/12:** o "modo combate" passa a se chamar **modo ação**. O jogador escolhe o alvo no site, o alvo muda no FG, e depois faz a rolagem.
- **Existe:** quando o personagem entra no rastreador do FG, a tela abre sozinha com a ordem, os alvos e as ações: ataques, poderes, perícias, atributos e o dano de um ataque que acertou. "Ver ficha" volta, e o botão "Modo ação" reabre. Funcionamento e limites em [naval/fg/LEIA-ME.md](../naval/fg/LEIA-ME.md#modo-ação).
- **Leitura do Claude, a confirmar com o uso:** o jogador toca no site e os dados rolam no FG do mestre. O resultado aparece só no FG.
- **Falta** testar no FG real. Em 28/12 a extensão instalada com nome antigo é idêntica à 0.6. O script retornou CONFERIDO. As regras ainda aguardam autorização conjunta com P4.
- **Melhorias pedidas, nada começado.** Pedra pediu para melhorar o modo ação. O Claude leu como: resultado da rolagem no site, vários alvos e vários dados por ataque.
  - O total de cada dado sai por `RollsManager.registerTraitResolutionSubHandler`; o do dano, por `registerResolutionSubHandler`.
  - A quantidade de dados vem do campo `traitcount` da arma.
  - `aTargets` aceita vários alvos, e o ruleset divide os dados entre eles.
  - Resultado e vários alvos devem pedir regra nova em `forjaNaval`.
- **Pronto quando:** no FG real, alvo, ataque, dano e perícia saírem certos pelo celular, com dois jogadores.

#### Teste do modo ação no FG real

Confirme antes, no PC de Pedra:

1. Em `D:\Projetos\mesa-pirata-deploy\modo-acao`, rode `node publicar-regras.cjs`. Sem `--publicar`, ele só confere. "JA PUBLICADAS": as regras entraram. "CONFERIDO": falta publicar, com o ok de Pedra. "PAROU": não publique.
2. A extensão na pasta `extensions` do FG deve ser igual à `Mesa-Pirata-Ponte-0.6.ext` dessa mesma pasta. Se não for, grave por cima do arquivo antigo, mantendo o nome dele, e digite `/reload` no chat do FG.

Teste:

1. Abra a campanha de teste "Testing Grounds 2 SWAE - Pedra". Ponha no rastreador de combate um personagem vinculado, com uma arma em uso na aba Combat, e um inimigo visível.
2. Feche janelas antigas do ensaio e abra `D:\Projetos\mesa-pirata-teste\ABRIR-ENSAIO.cmd`. Entre com Google nas duas abas e digite `/ponte on` no FG.
3. O modo ação deve abrir sozinho na Forja. Toque no inimigo: o alvo deve mudar no FG.
4. Role um ataque: ele deve sair uma vez só, contra esse alvo. Se acertar, role o dano pelo site.
5. Troque o alvo no FG: o site deve acompanhar. Tire o personagem do combate: a tela deve fechar.

### P9. Remodelagem visual

Começa depois das integrações, por decisão de Pedra. As decisões ficam no histórico. Incluir contraste, nomes dos controles e uso por teclado, que a auditoria de 27/12 apontou.

## Decisões de Pedra em aberto

O trabalho segue pela sugestão até Pedra dizer outra coisa.

| | Pergunta | Sugestão | Trava |
|---|---|---|---|
| **D4** | O ensaio usa a sala da campanha? | Não. Criar uma sala de ensaio; hoje o site sempre abre a da campanha, então falta um jeito de escolher. | P7 |
| **D5** | Dois lados mudam o mesmo texto ou item ao mesmo tempo. Quem vale? | Entre dois sites, a última mudança; entre o site e o FG, o FG. A ficha anterior fica em Versões. Já funciona assim. | P1 |
| **D6** | O mestre dá no FG algo que o verificador não permite. O site recusa? | Não. Aceita e mostra o aviso "fora das regras". | P1, P3 |

Respondidas em 27/12: D1 (sincroniza tudo), D2 (os três lados editam) e D3 (o documento dos navios só prevê melhorias, sem nível).

## Dias

| Dia | Uso do `index.html` | Em paralelo |
|---|---|---|
| 28 e 29/12 | P4: painel do mestre | regra de level up (P2), modo ação no FG real |
| 30/12 | esconder magia e poderes; depois, publicar | regras do navio (P5a), dois jogadores no FG real |
| 31/12 | tela em jogo, ligação de P2 e tela de level up | guia do mestre (P7) |
| 01 e 02/01 | painel de P5a | criação testada por um jogador |
| 03/01 | correções | P7: pacote, publicação e contas |
| 04/01 | só correções | instalar no PC do mestre e testar a conexão |
| **05/01** | nada | **ensaio** |

- 29/12/2026 · Fase 6 · Movimento local implementado. Próximo passo é validar em sala fictícia e conferir as quatro larguras. [Escopo e evidências](fase6-movimento-mewgenics-20261229.md).
