# Mesa Pirata: plano até o ensaio de 5 de janeiro de 2027

**Atualizado em 27/12/2026, à noite, com o escopo de sincronização completa.** O ensaio geral é em **05/01/2027**. A primeira sessão ainda não tem data (Pedra, 27/12). O modo de trabalho entre Codex, Claude e Agy está em [AGENTS.md](../AGENTS.md).

A lista de itens é de Pedra. Os marcados com ➕ são sugestões do Claude, ainda sem aprovação. As datas e a ordem também são sugestão. As telas de criação, em jogo e level up vêm depois das integrações, como Pedra pediu em 27/12.

## O que Pedra decidiu em 27/12

- **A ficha inteira é sincronizada.** Cada campo da Forja corresponde a um campo da ficha no Fantasy Grounds (FG), e o contrário também.
- **Três vias em jogo.** Site do mestre, site do jogador e FG editam benes, ferimentos, status e o resto. O que um muda chega aos outros dois.
- **Export por botão.** O jogador exporta ao terminar a criação. Se só o mestre puder importar no FG, ele ganha o botão "Importar personagens de jogadores".
- **Criação simples.** Um verificador diz se cada escolha é permitida pelas regras do sistema.
- **Level up altera a ficha sincronizada.** Se isso não funcionar, o export volta a ficar disponível no fim do level up.
- **O navio funciona como a ficha.** As regras de base estão no Google Doc "Navios Savage Worlds", de Pedra, sujeito a mudanças. A Stella descreveu os campos em [ficha-navio.md](ficha-navio.md).

## Retomar aqui

1. **P1 e P6** estão prontos e testados no FG real em 28/12, na campanha de teste ([o que foi conferido](ficha-sincronizada.md#teste-no-fg-real)). Quem está com o `index.html` aparece nos PRs abertos.
2. **P3**: a criação guiada e o verificador estão prontos ([regras-criacao.md](regras-criacao.md)). Falta alguém que nunca usou criar um personagem no celular.
3. **P2** (regra de progresso) é o próximo item livre. Também não precisa do `index.html`.
4. **P5a** (regras do navio) também está livre e começa em arquivo novo. **P5b** espera P5a e um teste com navio fictício no FG. As regras sem resposta usam os valores provisórios de P5.

## Quadro

Estados: livre, em andamento, esperando, em revisão, pronto. Quem está com o item aparece no PR aberto, não aqui.

| Item | O que entrega | Depende de | Toca `index.html`? | Prazo | Estado |
|---|---|---|---|---|---|
| **P0** | Ferimentos entre FG e ficha | nada | sim | 28/12 | na `mesa-pirata`; falta testar no FG real |
| **P1** | Ficha inteira na conta e nas três vias | P0 | sim | 31/12 | pronto e testado no FG real em 28/12 |
| **P2** | Mecânica de level up | nada para a regra; P1 para ligar | só para ligar | regra 30/12, ligada 02/01 | livre |
| **P3** | Verificador da criação e tela guiada | nada para o verificador; P1 para a tela | só para a tela | verificador 29/12, tela 01/01 | pronto; falta testar com um jogador |
| **P4** | Tela em jogo, tela do mestre e tela de level up | P1, P2 | sim | 02/01 | livre |
| **P5a** | Navio: regras do documento no site | nada para as regras; P1 para o painel | só pelo build | regras 31/12, painel 02/01 | livre |
| **P5b** | Navio nas três vias, com o FG | P1, P5a, `docs/ficha-navio.md` | só pelo build | depois do ensaio | esperando |
| **P6** | Export e importação no FG | P0, P1 | sim | 31/12 | pronto e testado no FG real em 28/12 |
| **P7** ➕ | Pacote do mestre, publicação e contas | P0, P6 | não | 03 e 04/01 | livre |
| **P8** ➕ | Ensaio geral | o que entrar até 02/01 | não | **05/01** | livre |
| **P10** | Modo ação: alvo e rolagem pelo site, no FG | P1 | só pelo build | 02/01 | pronto no FG simulado; falta publicar as regras e testar no FG real |
| **P9** | Remodelagem visual | P1 a P6 | sim | depois | livre |

## O dia 5 ainda cabe?

**O ensaio cabe. O escopo inteiro, provavelmente não.** A sincronização completa e o navio são maiores do que o plano anterior previa.

| No ensaio de 05/01 | Entra se ficar pronto até 02/01 | Depois do ensaio |
|---|---|---|
| Criar com o verificador | Level up, com o export de novo no fim | Navio nas três vias |
| Ficha guardada na conta | Edição no FG de vantagens, perícias e inventário chegando ao site | Remodelagem visual |
| Export e importação no FG | Tela guiada de criação | |
| Ferimentos, benes, fadiga e condições nas três vias | Navio com baixas, moral por viagem, características e diário (P5a) | |
| Navio como já funciona hoje | | |

O que pode atrasar tudo:

- **Testes no FG real.** Dependem de Pedra no PC. O primeiro deveria ser até 29/12, porque decide como o export e a sincronização funcionam.
- **Navio.** O painel de P5a usa os mesmos arquivos de P1, então só entra no ensaio se P1 terminar até 31/12.

A primeira sessão não tem data, então o que ficar de fora não atrasa a campanha.

## O que existe e o que falta

Conferido na v0.8.3 (`0e78725`) e, quando indicado, no Chromium. P0 já está na v0.9.0.

### P0. Ferimentos entre Fantasy Grounds e ficha

- **Existe na v0.9.0 ([PR 2](https://github.com/emepedra/forja-swade/pull/2)):** soma das mudanças no Firebase, regra para o mestre alterar ferimentos de qualquer jogador, ponte e extensão. Uso e limites em [naval/fg/LEIA-ME.md](../naval/fg/LEIA-ME.md).
- **Falta:** testar a extensão atual (0.4) no FG real, com absorção e incapacitação. Até agora ela só rodou com o FG simulado.
- **Pronto quando:** mestre e jogador mudam ferimentos ao mesmo tempo sem um apagar o outro, e o ataque com absorção no rastreador de combate do FG foi testado.

### P1. Ficha inteira sincronizada

- **Existe, na `mesa-pirata`:** a ficha inteira na conta, com edição pelo mestre e versões para restaurar; benes, fadiga, ferimentos, Pontos de Poder e condições nas três vias; e o resto da ficha junto com o FG. Funcionamento em [ficha-sincronizada.md](ficha-sincronizada.md) e tabela de campos em [naval/fg/LEIA-ME.md](../naval/fg/LEIA-ME.md).
- **Falta:** o teste no FG real com Pedra. Tudo foi testado só no emulador e no FG simulado.
- **Limites conhecidos:** raça e valores calculados saem só da Forja; iniciativa e retrato não vão; progressos esperam P2.
- **Pronto quando:** cada campo da tabela é alterado em um lado e conferido nos outros dois no FG real, e o caminho Forja, FG e Forja devolve a mesma ficha.

### P2. Mecânica de level up

- **Existe:** o seletor de estágio é só prévia. `canBuy` recusa toda vantagem acima de Novato: são 60, e nenhuma ficou disponível no teste, nem depois de finalizar a criação. A escolha de poderes também só aceita os de Novato, com exceção da regra própria de Cura.
- **Falta:** registrar progressos em uma lista na ficha, calcular o estágio, validar cada opção e desfazer o último. O desenho está em [plano-modos-da-ficha.md](plano-modos-da-ficha.md).
- **Como evitar conflito:** a regra nasce em arquivo próprio com testes em Node, e só a ligação toca o `index.html`.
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
- **Trilhas de Combate, em revisão:** as vantagens de Combate em nós, na etapa Vantagens, a pedido de Pedra em 28/12. Falta Pedra ver a prévia e decidir sobre os outros grupos.
- **Falta:** o teste com um jogador que nunca usou, no celular dele.
- **Atenção:** com as regras padrão (`campaignRules` falso) não há como finalizar. A criação guiada termina direto no export.
- **Mudança do mestre fora do orçamento:** já entra sem travar a edição. O quadro "Fora das regras" mostra o que foi.
- **Reaproveitar:** o verificador também serve ao level up e às mudanças vindas do FG. Ver D6.
- **Pronto quando:** alguém que nunca usou cria um personagem válido no celular sem ajuda e vê o botão de export no fim.

### P4. Interface de jogo, do mestre e de level up

- **Existe:** nada separado. Depois de finalizar, o mapa e os controles de criação continuam na tela. Há referência para [celular](mockups/historico-mobile.png) e [computador](mockups/historico-desktop.png).
- **Falta:** em jogo, resumo, recursos e consulta, sem árvores nem edição de atributos. No level up, um progresso por vez, com confirmação e desfazer. Para o mestre, uma tela com todos os personagens e os recursos de cada um editáveis.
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

- **Primeiro passo:** regras em arquivo novo dentro de `naval/`, com testes. Não toca `panel.js`, `sync.js` nem as regras do Firebase, que P1 está usando.
- **Segundo passo, depois de P1:** ligar ao painel e gravar o diário. Gere o `index.html` com o build só na hora do merge.
- **Fora de P5a:** posições, abordagem e combate naval completo ficam na mesa do FG.

**P5b. Espera P1:** tabela de campos do navio e as três vias, no mesmo modelo da ficha. A Stella descreveu os campos do site e os possíveis destinos no FG em [ficha-navio.md](ficha-navio.md). Antes de codificar, teste a correspondência com um veículo fictício em campanha de teste.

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

- Guarde todos em um único arquivo, `naval/provisorios.json` (a criar), com o código de cada um. Não os coloque em `naval/catalog.json`, que é gerado do documento de regras, nem espalhe os valores pelo código.
- Leia sempre desse arquivo. Para N4 e N5, que já estão no catálogo, registre ali só que são provisórios.
- O valor que o mestre preencher no site (N1, N2 e N3) vale mais que o placeholder. Não grave o placeholder na sala.
- Na tela, mostre "provisório" ao lado de cada número que venha de um placeholder, inclusive o preço das melhorias.
- Quando Pedra ou o mestre responder, troque o valor no arquivo, tire a marca e apague a linha daqui.

**Ainda por testar:** como o navio aparece no FG. A Stella aponta a ficha de veículo, que tem campos para resistência, tripulação, armas e modificações. CP e moral não têm campo confirmado. Falta o teste com navio fictício e escolher quais campos o mestre altera na sessão.

### P6. Export direto para o Fantasy Grounds

- **Formato:** XML. O JSON da Forja só serve para a própria Forja.
- **Existe:** botão que baixa um XML para importar à mão no FG.
- **Feito:** o caminho abaixo, descrito em [ficha-sincronizada.md](ficha-sincronizada.md). Os ferimentos saem negativos no XML. `advances` depende de P2.
- **O site consegue gravar direto na pasta?** Na prática, não. O iPhone não oferece essa função, e o Chrome bloqueia a pasta AppData, onde fica a instalação do FG no PC de Pedra.
- **Quem importa: só o mestre.** Um moderador do fórum do FG [confirmou em 2025](https://www.fantasygrounds.com/forums/archive/index.php/t-85423.html?pda=1) que o jogador não importa XML na campanha do mestre. Por isso há dois botões.
- **Caminho proposto**, reaproveitando a ponte de P0:
  1. O jogador toca em **Exportar para Fantasy Grounds**. A ficha vai para o Firebase.
  2. O mestre usa **Importar personagens de jogadores**.
  3. A ponte entrega a ficha à extensão, que cria o personagem direto na campanha com `DB.createChild` e `DB.setValue`, sem arquivo nem pasta. O `characterId` fica gravado na ficha criada.
- **Provar primeiro, na campanha de teste:** se uma ficha criada assim abre e rola normalmente no FG. Se não, a alternativa é a ponte gravar o XML no PC do mestre e a extensão chamar `DB.import`, sem saber ainda quais pastas valem.
- **Risco principal:** importar de novo pode criar outra ficha. Se o `characterId` já existir, a extensão deve atualizar os campos ou parar e avisar, nunca duplicar.
- **Não fazer:** gravar no `db.xml` da campanha por fora. O FG pode sobrescrever o arquivo ou perder dados.
- **Plano B para o ensaio:** baixar o XML corrigido e importar à mão.

Fontes: [DB](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996644582/DB), [File](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/1482293249/File), [pastas de dados](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996644323/Data+Files+Overview), [acesso a pastas no Chrome](https://developer.chrome.com/docs/capabilities/web-apis/file-system-access), [lista de bloqueios do Chromium](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/chrome/browser/file_system_access/chrome_file_system_access_permission_context.cc) (lida por resumo automático, não linha a linha).

### P7. Pacote do mestre, publicação e contas ➕

- **PC do mestre:** um ZIP com a extensão, a ponte e um guia de uma página: instalar, abrir, conferir se está ligado, desligar. Testar em um PC sem Node instalado.
- **Publicação:** o deploy sai do PC de Pedra, onde está a configuração de produção. As regras novas entram só no trecho `forjaNaval`, preservando os outros apps. **Ordem:** primeiro a regra, depois o site 0.9.0, e então todos recarregam a página. A versão antiga pode apagar ferimentos vindos do FG. Antes, anotar a versão no ar e guardar as regras atuais para poder voltar.
- **Trava da ponte:** ela recusa a sala da campanha de propósito. Retirar só com o ok de Pedra, depois do teste no FG real.
- **Contas:** cada jogador entra com Google e é aprovado antes do ensaio. O mestre precisa do papel de mestre.
- **Permissões:** conferir no emulador que o mestre altera o que deve em qualquer ficha, o jogador só na dele, e quem não foi aprovado não lê nada. O PR 2 traz `npm run test:emulator` para os ferimentos; falta cobrir o que P1 e P6 acrescentarem.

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
- **Falta:** publicar as regras do Firebase, trocar a extensão pela 0.6 e testar no FG real.
- **Pronto quando:** no FG real, alvo, ataque, dano e perícia saírem certos pelo celular, com dois jogadores.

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
| 28/12 | P1: ficha na conta | verificador (P3), regra de progresso (P2), tabela de campos |
| 29/12 | P1: recursos nas três vias | P2, P3, **teste no FG real com Pedra** |
| 30/12 | P6: export e importação | P2, regras do navio (P5a) |
| 31/12 | P1: resto da ficha | regras do navio (P5a), testes das regras do Firebase |
| 01/01 | P3: tela guiada | guia do mestre (P7) |
| 02/01 | P4, ligação de P2 e painel de P5a | guia do mestre (P7) |
| 03/01 | correções | P7: pacote, publicação e contas |
| 04/01 | só correções | instalar no PC do mestre e testar a conexão |
| **05/01** | nada | **ensaio** |
