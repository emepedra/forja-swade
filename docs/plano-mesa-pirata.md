# Mesa Pirata: plano até o ensaio de 5 de janeiro de 2027

**Atualizado em 27/12/2026, à noite, com o escopo de sincronização completa.** O ensaio geral é em **05/01/2027**. A primeira sessão ainda não tem data (Pedra, 27/12). O modo de trabalho entre Codex, Claude e Agy está em [AGENTS.md](../AGENTS.md).

A lista de itens é de Pedra. Os marcados com ➕ são sugestões do Claude, ainda sem aprovação. As datas e a ordem também são sugestão. As telas de criação, em jogo e level up vêm depois das integrações, como Pedra pediu em 27/12.

## O que Pedra decidiu em 27/12

- **A ficha inteira é sincronizada.** Cada campo da Forja corresponde a um campo da ficha no Fantasy Grounds (FG), e o contrário também.
- **Três vias em jogo.** Site do mestre, site do jogador e FG editam benes, ferimentos, status e o resto. O que um muda chega aos outros dois.
- **Export por botão.** O jogador exporta ao terminar a criação. Se só o mestre puder importar no FG, ele ganha o botão "Importar personagens de jogadores".
- **Criação simples.** Um verificador diz se cada escolha é permitida pelas regras do sistema.
- **Level up altera a ficha sincronizada.** Se isso não funcionar, o export volta a ficar disponível no fim do level up.
- **O navio funciona como a ficha.** As regras dele virão documentadas pela Stella, em `docs/ficha-navio.md`.

## Retomar aqui

1. **P1 e P6** estão em andamento na mesma conversa do Claude. Ela usa o `index.html`; não abra outro PR que toque nele.
2. **P3** (só o verificador) está em andamento em outra conversa, sem tocar o `index.html`.
3. **P2** (regra de progresso) é o próximo item livre. Também não precisa do `index.html`.
4. **P5** espera `docs/ficha-navio.md`. Só o limite de especialistas pode ser corrigido antes.

## Quadro

Estados: livre, em andamento, esperando, em revisão, pronto. Quem está com o item aparece no PR aberto, não aqui.

| Item | O que entrega | Depende de | Toca `index.html`? | Prazo | Estado |
|---|---|---|---|---|---|
| **P0** | Ferimentos entre FG e ficha | nada | sim | 28/12 | na `mesa-pirata`; falta testar no FG real |
| **P1** | Ficha inteira na conta e nas três vias | P0 | sim | 31/12 | em andamento |
| **P2** | Mecânica de level up | nada para a regra; P1 para ligar | só para ligar | regra 30/12, ligada 02/01 | livre |
| **P3** | Verificador da criação e tela guiada | nada para o verificador; P1 para a tela | só para a tela | verificador 29/12, tela 01/01 | verificador em andamento |
| **P4** | Tela em jogo, tela do mestre e tela de level up | P1, P2 | sim | 02/01 | livre |
| **P5** | Navio sincronizado como a ficha | `docs/ficha-navio.md`, P1 | só pelo build | a definir com o documento | esperando |
| **P6** | Export e importação no FG | P0, P1 | sim | 31/12 | em andamento |
| **P7** ➕ | Pacote do mestre, publicação e contas | P0, P6 | não | 03 e 04/01 | livre |
| **P8** ➕ | Ensaio geral | o que entrar até 02/01 | não | **05/01** | livre |
| **P9** | Remodelagem visual | P1 a P6 | sim | depois | livre |

## O dia 5 ainda cabe?

**O ensaio cabe. O escopo inteiro, provavelmente não.** A sincronização completa e o navio são maiores do que o plano anterior previa.

| No ensaio de 05/01 | Entra se ficar pronto até 02/01 | Depois do ensaio |
|---|---|---|
| Criar com o verificador | Level up, com o export de novo no fim | Navio nas três vias |
| Ficha guardada na conta | Edição no FG de vantagens, perícias e inventário chegando ao site | Remodelagem visual |
| Export e importação no FG | Tela guiada de criação | |
| Ferimentos, benes, fadiga e condições nas três vias | | |
| Navio como já funciona hoje | | |

O que pode atrasar tudo:

- **Testes no FG real.** Dependem de Pedra no PC. O primeiro deveria ser até 29/12, porque decide como o export e a sincronização funcionam.
- **Documento do navio.** Se chegar depois de 30/12, não conte com o navio no ensaio.

A primeira sessão não tem data, então o que ficar de fora não atrasa a campanha.

## O que existe e o que falta

Conferido na v0.8.3 (`0e78725`) e, quando indicado, no Chromium. P0 já está na v0.9.0.

### P0. Ferimentos entre Fantasy Grounds e ficha

- **Existe na v0.9.0 ([PR 2](https://github.com/emepedra/forja-swade/pull/2)):** soma das mudanças no Firebase, regra para o mestre alterar ferimentos de qualquer jogador, ponte e extensão. Uso e limites em [naval/fg/LEIA-ME.md](../naval/fg/LEIA-ME.md).
- **Falta:** testar a extensão 0.2 no FG real, com absorção e incapacitação. Segundo o PR, até agora ela só rodou com o FG simulado.
- **Pronto quando:** mestre e jogador mudam ferimentos ao mesmo tempo sem um apagar o outro, e o ataque com absorção no rastreador de combate do FG foi testado.

### P1. Ficha inteira sincronizada

- **Existe:** a ficha completa fica só no navegador (`localStorage`, chave `swade-forja-v01`), uma por aparelho. O Firebase recebe apenas nome, Riqueza, ferimentos e retrato.
- **Falta, nesta ordem:**
  1. **Tabela de campos** entre Forja e FG, em documento próprio. Cada linha diz o campo de cada lado, a conversão e quem não tem par.
  2. **Ficha na conta:** a mesma ficha no celular e no computador, com o mestre vendo e editando todas pelo site.
  3. **Recursos nas três vias:** ferimentos, fadiga, benes e condições. Fadiga, benes e condições ainda não existem na ficha.
  4. **Resto da ficha nas três vias:** atributos, perícias, vantagens, complicações, poderes, inventário e progressos.
- **O que dificulta a correspondência exata:**
  - o export usa nomes em inglês quando há registro no livro do FG e, quando não há, o nome em português. A volta precisa de um identificador da Forja gravado na ficha do FG;
  - um item criado à mão no FG não existe no catálogo. Guardar como texto livre, sem descartar;
  - valores calculados, como Aparar e Resistência, não se sincronizam: cada lado calcula o seu.
- **Mudanças ao mesmo tempo:** números somam a diferença, como em P0. Para texto e listas, ver D5.
- ➕ **Queda de internet e cópia de segurança:** aviso de "salvo" ou "pendente", envio ao reconectar e versões anteriores para restaurar. Com três lados editando tudo, a cópia ficou mais importante.
- **Vínculo:** ligar a ficha pelo `characterId`. Em P0 o vínculo é feito pelo jogador e fica no navegador do mestre.
- **Pronto quando:** cada campo da tabela é alterado em um lado e conferido nos outros dois, e o caminho Forja, FG e Forja devolve a mesma ficha.

### P2. Mecânica de level up

- **Existe:** o seletor de estágio é só prévia. `canBuy` recusa toda vantagem acima de Novato: são 60, e nenhuma ficou disponível no teste, nem depois de finalizar a criação. A escolha de poderes também só aceita os de Novato, com exceção da regra própria de Cura.
- **Falta:** registrar progressos em uma lista na ficha, calcular o estágio, validar cada opção e desfazer o último. O desenho está em [plano-modos-da-ficha.md](plano-modos-da-ficha.md).
- **Como evitar conflito:** a regra nasce em arquivo próprio com testes em Node, e só a ligação toca o `index.html`.
- **Estágios, conferidos no livro de Pedra:** Novato 0 a 3 progressos, Experiente 4 a 7, Veterano 8 a 11, Heroico 12 a 15, Lendário 16 ou mais.
- **Cada progresso permite uma escolha:** uma vantagem; uma perícia igual ou maior que o atributo; duas perícias menores que o atributo, inclusive novas em d4; um atributo, uma vez por estágio (Lendário, a cada dois progressos); ou remover ou reduzir uma complicação. Com o ok do mestre, dois progressos guardados removem uma complicação maior.
- **Em aberto:** se o quarto progresso já pode comprar vantagem de Experiente. O trecho lido não esclarece; perguntar ao mestre.
- **Depois de confirmar:** a ficha sincronizada muda nas três vias. Se P1 ainda não cobrir esses campos, mostrar de novo o botão de export.
- **Compatibilidade:** o import precisa aceitar fichas antigas, sem a lista.

### P3. Criação de personagem

- **Existe:** guia de sete passos, mapa de vantagens, validação parcial e botão Finalizar.
- **Falta, primeira parte:** o verificador, em arquivo próprio com testes. Ele recebe a ficha e devolve o que está fora das regras e por quê. As regras saem do documento do sistema indicado por Pedra, que é privado: não copiar o texto para o repositório.
- **Falta, segunda parte:** a tela que mostra só a etapa atual, com pontos restantes e o motivo de cada bloqueio, sem depender do mapa no celular.
- **Atenção:** com as regras padrão (`campaignRules` falso) não há como finalizar.
- **Reaproveitar:** o verificador também serve ao level up e às mudanças vindas do FG. Ver D6.
- **Pronto quando:** alguém que nunca usou cria um personagem válido no celular sem ajuda e vê o botão de export no fim.

### P4. Interface de jogo, do mestre e de level up

- **Existe:** nada separado. Depois de finalizar, o mapa e os controles de criação continuam na tela. Há referência para [celular](mockups/historico-mobile.png) e [computador](mockups/historico-desktop.png).
- **Falta:** em jogo, resumo, recursos e consulta, sem árvores nem edição de atributos. No level up, um progresso por vez, com confirmação e desfazer. Para o mestre, uma tela com todos os personagens e os recursos de cada um editáveis.
- **Depende de P1:** os campos de fadiga, benes, condições e Pontos de Poder gastos nascem lá.
- **Limite com P9:** aqui entram organização e funcionamento. Arte e materiais ficam para o fim.

### P5. Navio, melhorias e tripulação

- **Existe:** seis modelos, 21 melhorias com limite de Espaços de Melhoria (EM), canhões, 13 especialistas, contador de marinheiros, tripulantes nomeados, moral, CP, reparos e soma da Riqueza. A tripulação já conta marinheiros, NPCs e jogadores.
- **Espera:** `docs/ficha-navio.md`, com os campos, as regras, o que é evolução do navio e como o mestre o representa no FG. Não inventar essas regras antes.
- **Falta, já visível no código:**
  - **Evolução:** instalar uma melhoria só muda o número. Não registra quem pagou, quanto custou nem quando ficou pronta.
  - **Tripulação:** não há registro de baixas, contratação ou pagamento.
  - **Fichas:** o navio mostra só nome, Riqueza e ferimentos do jogador. Falta a função a bordo.
  - **Dados do mestre:** sem o mínimo operacional, o navio não calcula o limite de CP. A Nau está sem EM no catálogo.
- **Pode ser feito já:** o catálogo permite um especialista de cada (dois médicos), mas a tela só limita médicos. No teste, dois timoneiros foram aceitos e a parte do saque somou os dois.
- **Depois do documento:** aplicar ao navio o mesmo modelo de P1, com tabela de campos e três vias.
- **Conflito:** o build regrava o bloco naval no `index.html`. Trabalhe em `naval/` e gere o `index.html` só na hora do merge.

### P6. Export direto para o Fantasy Grounds

- **Formato:** XML. O JSON da Forja só serve para a própria Forja.
- **Existe:** botão que baixa um XML para importar à mão no FG.
- **Corrigir já, no próprio export:**
  - os ferimentos saem positivos (`2`), mas o FG usa negativos (`-2`);
  - `advances` sai sempre `0`; vai depender de P2.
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

### P9. Remodelagem visual

Começa depois das integrações, por decisão de Pedra. As decisões ficam no histórico. Incluir contraste, nomes dos controles e uso por teclado, que a auditoria de 27/12 apontou.

## Decisões de Pedra em aberto

O trabalho segue pela sugestão até Pedra dizer outra coisa.

| | Pergunta | Sugestão | Trava |
|---|---|---|---|
| **D3** | O navio tem nível próprio ou evolui só por melhorias? | Esperar o documento da Stella. | P5 |
| **D4** | O ensaio usa a sala da campanha? | Não. Criar uma sala de ensaio; hoje o site sempre abre a da campanha, então falta um jeito de escolher. | P7 |
| **D5** | Dois lados mudam o mesmo texto ou item ao mesmo tempo. Quem vale? | A última mudança, com a anterior guardada na cópia de segurança. | P1 |
| **D6** | O mestre dá no FG algo que o verificador não permite. O site recusa? | Não. Aceita e mostra o aviso "fora das regras". | P1, P3 |

Respondidas: D1 (sincroniza tudo) e D2 (os três lados editam), em 27/12.

## Dias

| Dia | Uso do `index.html` | Em paralelo |
|---|---|---|
| 28/12 | P1: ficha na conta | verificador (P3), regra de progresso (P2), tabela de campos |
| 29/12 | P1: recursos nas três vias | P2, P3, **teste no FG real com Pedra** |
| 30/12 | P6: export e importação | P2, **data limite do documento do navio** |
| 31/12 | P1: resto da ficha | testes das regras do Firebase |
| 01/01 | P3: tela guiada | guia do mestre (P7) |
| 02/01 | P4 e ligação de P2 | guia do mestre (P7) |
| 03/01 | correções | P7: pacote, publicação e contas |
| 04/01 | só correções | instalar no PC do mestre e testar a conexão |
| **05/01** | nada | **ensaio** |
