# Mesa Pirata: plano até o ensaio de 5 de janeiro de 2027

**Atualizado em 27/12/2026.** O ensaio geral é em **05/01/2027**. A primeira sessão ainda não tem data (Pedra, 27/12). O modo de trabalho entre Codex, Claude e Agy está em [AGENTS.md](../AGENTS.md).

A lista de itens é de Pedra. Os marcados com ➕ são sugestões do Claude, ainda sem aprovação. As datas e a ordem também são sugestão. As telas de criação, em jogo e level up vêm depois das integrações, como Pedra pediu em 27/12.

## Retomar aqui

1. **P0** está em revisão no [PR 2](https://github.com/emepedra/forja-swade/pull/2). Ele toca a tela da ficha: espere o merge antes de editar `index.html`.
2. Enquanto isso, **P2** (regra de progresso), **P5** (navio) e **P6** (export para o FG) podem começar fora do `index.html`.
3. Depois de P0, o primeiro a usar o `index.html` é **P1**.

## Quadro

Estados: livre, em andamento, em revisão, pronto. Quem está com o item aparece no PR aberto, não aqui.

| Item | O que entrega | Depende de | Toca `index.html`? | Prazo | Estado |
|---|---|---|---|---|---|
| **P0** | Ferimentos entre FG e ficha, nos dois sentidos | nada | sim | 28/12 | em revisão, falta o FG real |
| **P1** | Ficha guardada na conta, com cópia de segurança | P0 | sim | 29/12 | livre |
| **P2** | Mecânica de level up | nada para a regra | só para ligar | 30/12 | livre |
| **P3** | Criação de personagem guiada | P1 | sim | 01/01 | regras em andamento; tela livre |
| **P4** | Tela em jogo e tela de level up | P1, P2 | sim | 02/01 | livre |
| **P5** | Navio: melhorias, tripulação e ligação com as fichas | P1 para a ligação | só pelo build | 31/12 | livre |
| **P6** | Export direto para o Fantasy Grounds | P0; P1 para o envio | só para ligar | 31/12 | livre |
| **P7** ➕ | Pacote do mestre, publicação e contas | P0, P6 | não | 03 e 04/01 | livre |
| **P8** ➕ | Ensaio geral | todos os que entrarem | não | **05/01** | livre |
| **P9** | Remodelagem visual | P1 a P6 | sim | depois | livre |

**Se o tempo apertar:** o ensaio precisa de P0, P1, P4 (tela em jogo) e P7. Level up, criação guiada e export automático podem ser ensaiados depois, porque a primeira sessão não tem data. Em 04/01 só entram correções.

## O que existe e o que falta

Conferido no código da v0.8.3 (`0e78725`) e, quando indicado, no Chromium.

### P0. Ferimentos entre Fantasy Grounds e ficha

- **Existe, no [PR 2](https://github.com/emepedra/forja-swade/pull/2):** soma das mudanças no Firebase, regra para o mestre alterar ferimentos de qualquer jogador, ponte e extensão em `naval/fg/`. Uso e limites em `naval/fg/LEIA-ME.md`, que chega com o merge.
- **Falta:** testar a extensão 0.2 no FG real, com absorção e incapacitação. Segundo o PR, até agora ela só rodou com o FG simulado.
- **Pronto quando:** mestre e jogador mudam ferimentos ao mesmo tempo sem um apagar o outro, e o ataque com absorção no rastreador de combate do FG foi testado.

### P1. Integração da ficha de personagem

- **Existe:** a ficha completa fica só no navegador (`localStorage`, chave `swade-forja-v01`), uma por aparelho. O Firebase recebe apenas nome, Riqueza, ferimentos e retrato. Há exportar e importar JSON.
- **Falta:** guardar a ficha completa na conta Google; abrir a mesma ficha no celular e no computador; o mestre consultar todas; ligar cada ficha a um personagem do FG por identificador (`characterId`). No P0, o vínculo é feito pelo jogador e fica no navegador do mestre.
- ➕ **Queda de internet e cópia de segurança:** aviso de "salvo" ou "pendente", envio ao reconectar, e versões anteriores para restaurar. Hoje, limpar os dados do navegador apaga a ficha.
- **Cuidados:** as regras recusam campos desconhecidos na sala, então o nó novo precisa de regra própria. Na primeira entrada, uma ficha local e uma da conta podem ser diferentes: perguntar qual vale e guardar a outra.
- **Pronto quando:** criar no computador, abrir no celular, desligar a rede, editar, religar e não perder nada.

### P2. Mecânica de level up

- **Existe:** o seletor de estágio é só prévia. `canBuy` recusa toda vantagem acima de Novato: são 60, e nenhuma ficou disponível no teste, nem depois de finalizar a criação. A escolha de poderes também só aceita os de Novato, com exceção da regra própria de Cura.
- **Falta:** registrar progressos em uma lista na ficha, calcular o estágio, validar cada opção e desfazer o último. O desenho está em [plano-modos-da-ficha.md](plano-modos-da-ficha.md).
- **Como evitar conflito:** a regra nasce em arquivo próprio com testes em Node, e só a ligação toca o `index.html`.
- **Conferir no livro antes de codificar:** quantos progressos separam os estágios. Um wiki de fãs diverge da lembrança do Claude; os dois números estão no plano dos modos.
- **Compatibilidade:** o import precisa aceitar fichas antigas, sem a lista.

### P3. Criação de personagem intuitiva

- **Existe:** guia de sete passos, mapa de vantagens, validação e botão Finalizar.
- **Falta:** um caminho passo a passo que mostre só a etapa atual, com pontos restantes e o motivo de cada bloqueio. No celular, o mapa não pode ser a única forma de escolher.
- **Atenção:** com as regras padrão (`campaignRules` falso) não há como finalizar. Resolver ou deixar a mesa só com as regras da campanha.
- **Pronto quando:** alguém que nunca usou cria um personagem válido no celular sem ajuda.

### P4. Interface de jogo e de level up

- **Existe:** nada separado. Depois de finalizar, o mapa e os controles de criação continuam na tela. Há referência para [celular](mockups/historico-mobile.png) e [computador](mockups/historico-desktop.png).
- **Falta:** em jogo, resumo, recursos e consulta, sem árvores nem edição de atributos. No level up, um progresso por vez, com confirmação e desfazer.
- **Decisão em aberto:** fadiga, benes, Abalado e Pontos de Poder gastos não existem na ficha. Ver D1.
- **Limite com P9:** aqui entram organização e funcionamento. Arte e materiais ficam para o fim.

### P5. Navio, melhorias e tripulação

- **Existe:** seis modelos, 21 melhorias com limite de Espaços de Melhoria (EM), canhões, 13 especialistas, contador de marinheiros, tripulantes nomeados, moral, CP, reparos e soma da Riqueza. A tripulação já conta marinheiros, NPCs e jogadores.
- **Falta:**
  - **Evolução:** instalar uma melhoria só muda o número. Não registra quem pagou, quanto custou nem quando ficou pronta.
  - **Tripulação:** não há registro de baixas, contratação ou pagamento.
  - **Fichas:** o navio mostra só nome, Riqueza e ferimentos do jogador. Falta a função a bordo.
  - **Limite de especialistas:** o catálogo permite um de cada (dois médicos), mas a tela só limita médicos. No teste, dois timoneiros foram aceitos e a parte do saque somou os dois.
  - **Dados do mestre:** sem o mínimo operacional, o navio não calcula o limite de CP. A Nau está sem EM no documento de Navios.
- **Decisão em aberto:** ver D3.
- **Conflito:** o build regrava o bloco naval no `index.html`. Trabalhe em `naval/` e gere o `index.html` só na hora do merge.

### P6. Export direto para o Fantasy Grounds

- **Existe:** botão que baixa um XML para importar à mão no FG.
- **Corrigir já, no próprio export:**
  - os ferimentos saem positivos (`2`), mas o FG usa negativos (`-2`);
  - `advances` sai sempre `0`; vai depender de P2.
- **O site consegue gravar direto na pasta?** Na prática, não. O iPhone não oferece essa função, e o Chrome bloqueia a pasta AppData, onde fica a instalação do FG no PC de Pedra.
- **Caminho proposto**, reaproveitando a ponte de P0:
  1. O jogador toca em **Enviar para o Fantasy Grounds**. A ficha vai para o Firebase.
  2. A ponte, aberta no PC do mestre, grava o XML em uma pasta da Mesa Pirata dentro da pasta de dados do FG.
  3. A extensão chama `DB.import(arquivo, "charsheet", "character")` e guarda o `characterId` na ficha criada.
- **Provar primeiro, na campanha de teste:** se `DB.import` aceita o caminho completo do arquivo. A documentação descreve a função, mas não diz quais pastas valem.
- **Risco principal:** importar de novo cria outra ficha. Se o `characterId` já existir, a extensão deve atualizar os campos ou parar e avisar, nunca duplicar.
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
3. Tomar dano com absorção no FG e ver no celular. Curar pelo celular e ver no FG.
4. Mestre e jogador mudarem o mesmo recurso juntos.
5. Desligar a internet de um celular, editar e religar.
6. Fechar e reabrir a ponte e o FG.
7. Ganhar um progresso e atualizar a ficha no FG.
8. Instalar uma melhoria e perder tripulantes no navio.
9. Restaurar uma ficha pela cópia de segurança.

Anotar cada falha como item novo no quadro.

### P9. Remodelagem visual

Começa depois das integrações, por decisão de Pedra. As decisões ficam no histórico. Incluir contraste, nomes dos controles e uso por teclado, que a auditoria de 27/12 apontou.

## Decisões de Pedra em aberto

O trabalho segue pela sugestão até Pedra dizer outra coisa.

| | Pergunta | Sugestão | Trava |
|---|---|---|---|
| **D1** | O que sincroniza com o FG além de ferimentos? | Fadiga e benes agora. Abalado e Pontos de Poder depois do ensaio. | P4 |
| **D2** | Depois da criação, quem manda na ficha? | Forja manda em atributos, vantagens e progressos. Ferimentos e recursos mudam nos dois lados. | P6 |
| **D3** | O navio tem nível próprio ou evolui só por melhorias? | Só por melhorias, como no catálogo atual. | P5 |
| **D4** | O ensaio usa a sala da campanha? | Não. Criar uma sala de ensaio; hoje o site sempre abre a da campanha, então falta um jeito de escolher. | P7 |

## Dias

| Dia | Uso do `index.html` | Em paralelo |
|---|---|---|
| 28/12 | P0 | P2 (regra), P5, prova do `DB.import` (P6) |
| 29/12 | P1 | P2 (regra), P5, P6 |
| 30/12 | ligar P2 | P5, P6 |
| 31/12 | juntar P5 e P6 | testes das regras |
| 01/01 | P3 | guia do mestre (P7) |
| 02/01 | P4 | guia do mestre (P7) |
| 03/01 | correções | P7: pacote, publicação e contas |
| 04/01 | só correções | instalar no PC do mestre e testar a conexão |
| **05/01** | nada | **ensaio** |
