# Ponte com o Fantasy Grounds

## Luiz, como ligar a ponte

Use o pacote preparado pela Stella com Node 24, a configuração web, o SDK e a extensão **Mesa Pirata - Ponte com a Forja 0.9.4** desta entrega. A versão 0.9 anterior não é a mesma build. Para primeira instalação, prefira o ZIP completo disponibilizado em Mestre; a extensão avulsa é apenas atualização com a ponte correspondente.

1. Com o FG fechado, guarde a extensão antiga fora da pasta de extensões. Copie o arquivo `.ext` novo para `extensions` na pasta de dados do FG. Ative só esta extensão da Mesa Pirata na campanha Savage Worlds. Deixe a prova de movimento separada desligada.
2. **Para ensaiar**, use a sala fictícia e o [procedimento de teste](#usar-com-a-sala-de-teste). O atalho abaixo conecta à mesa publicada e pode processar exportações pendentes.
3. **Só para jogar na campanha autorizada**, feche a ponte de ensaio. Dê dois cliques em `Abrir-Ponte-Mesa-Pirata.cmd`. Se o navegador não abrir, entre em http://localhost:47841/ no mesmo PC. Digite a senha do mestre apenas no painel.
4. Confira a campanha aberta no FG e digite `/ponte on` no chat. Com a ponte e a extensão do ajuste A14, digite no painel o código de oito dígitos do chat do mestre e clique em **Conectar campanha publicada**. O código confirma só esta sessão e vence em até 60 segundos. Se o painel pedir o nome, pare e confira as versões com a Stella.
5. Deixe o painel e a janela da ponte abertos. Confira as indicações de Firebase e FG conectados. Antes de vincular fichas antigas, confira o personagem, o jogador e de qual lado copiar os valores. Os pedidos de exportação dos jogadores entram automaticamente.
6. Antes de trocar de campanha ou encerrar, digite `/ponte off`, clique em **Sair** e feche a janela da ponte. Se faltar configuração ou a porta estiver ocupada, peça à Stella para conferir o pacote e se outra ponte está aberta.

### Mover ou medir no painel local

Abra uma imagem simples e o rastreador de combate. Escolha o personagem e, se ele estiver sem token, o mapa. Para medir, escolha um alvo visível no mesmo mapa e clique em **Medir até o alvo**. O alvo de medição é independente do alvo de ataque do modo ação.

Para colocar ou mover o token, informe o destino X e Y em pixels. Use a posição atual e o tamanho da grade como referência. Confira no FG turno, deslocamento restante, paredes e caminho antes de marcar a caixa e clicar. A ponte confere o mapa, o token e os limites da imagem. Ela não calcula o caminho nem aplica todas as regras de movimento. Em dúvida, mova no FG.

Aguarde a confirmação do FG e confira a posição final. Se faltar resposta, olhe o mapa antes de repetir. A distância é a devolvida pelo FG. Visibilidade aqui é a do rastreador, sem garantia de linha de visão individual.

## Como funciona

1. A extensão, no FG do mestre, pergunta à ponte (`ponte.cjs`, em `127.0.0.1:47841`) cerca de uma vez por segundo. Ela manda os totais atuais e os últimos totais confirmados de cada ficha, na ordem de `../recursos.js`.
2. A diferença entre os dois é o que mudou no FG. A ponte passa essa diferença ao painel (`http://localhost:47841/`), que está com o login do mestre e soma no Firebase em uma transação. Condições não somam: vale a última mudança.
3. O celular do jogador também soma a diferença dele, por `ForjaRecursos.change`, em `../recursos.js`. Ninguém grava um total copiado do próprio aparelho.
4. O total do Firebase volta ao FG e às fichas abertas.

É a lógica do Tabletop Tracker (`rebaseCharacter`). O último total confirmado, o vínculo e um contador ficam gravados na ficha do FG, em `mesapirata.*`. Por isso uma resposta perdida ou o FG reaberto não somam duas vezes.

## Onde cada recurso fica no FG

Nomes lidos no ruleset SavageWorlds e na campanha de teste, em 28/12/2026. A tabela que a extensão usa é `FIELDS`, no começo do Lua.

| Forja | FG | Observação |
|---|---|---|
| Ferimentos | `main.wounds` | negativo no FG |
| Fadiga | `main.fatigue` | negativo no FG |
| Benes atuais | `main.bennies` | |
| Pontos de Poder atuais | `arcanebackgrounds.<id>.powerpoints` | só com um único Antecedente Arcano |
| Abalado | `shaken` | 0 ou 1 |
| Incapacitado | `inc` | 0 ou 1 |
| Distraído, Vulnerável, Atordoado, Enredado, Preso | efeito em `effects`, no rastreador de combate | só enquanto o personagem está no rastreador |

- Fora do combate, essas cinco condições ficam só na Forja. Ao entrar no rastreador, o que estiver marcado em qualquer dos lados fica marcado nos dois.
- A extensão usa `ActionEffect.applyEffect`, do próprio ruleset, então valem os efeitos ligados. Marcar Atordoado, por exemplo, também marca Distraído.
- `/ponte campos` mostra no chat os campos que a primeira ficha da campanha tem, para conferir depois de uma atualização do ruleset.

## Ficha inteira

1. A extensão tira um retrato do personagem (`mesa_pirata_ficha.lua`) e manda em pedaços quando ele muda.
2. O painel (`fichas.js`) compara o retrato, a ficha da conta e o que os dois tinham em comum da última vez, com a conta de `../../personagem/ficha-fg.js`. O ponto em comum fica na própria ficha do FG, em `mesapirata.campos`.
3. O que mudou no FG vai para a conta, e o que mudou na Forja volta em linhas. As linhas só valem para o retrato de onde saíram. Se a ficha mudou no caminho, a conta é refeita.

| Forja | FG | Quem muda |
|---|---|---|
| Nome, atributos, perícias | `name`, `agility`…, `skills` | os dois |
| Vantagens, complicações, poderes | `edges`, `hindrances`, `powerlist` | os dois |
| Conceito e história | `notes`, um depois do outro | os dois |
| Inventário e quantidade | `weaponlist` (armas), `invlist` (o resto) | os dois |
| Riqueza depois de finalizar | `wealth.wealth`, `deadbroke` | os dois |
| Item do FG que a Forja não conhece | qualquer uma das listas | os dois, como texto em "Do Fantasy Grounds" |
| Raça e o que vem dela, fundos da criação, Antecedente Arcano | `race`, `special`, `coins`, `arcanebackgrounds` | só a Forja |
| Movimentação, Aparar, Resistência, Armadura, Tamanho, corrida | `pace`, `parry`, `toughness`, `armor`, `size`, `rundie` | o FG faz a conta do livro; o que a Forja soma por fora (vantagens, raça, armadura) fica na linha "Forja" da lista de bônus. Um bônus criado pelo mestre no FG fica no FG |

- Cada item leva a chave da Forja no campo `forja`. Item posto pelo mestre é reconhecido pelo registro do livro ou pelo nome, em inglês ou português.
- Se os dois lados mudarem o mesmo campo, vale o FG, e a ficha anterior fica em Versões.
- `DB.import` não é usado. A extensão cria o personagem com `DB.createChild` e grava o código da ficha em `mesapirata.ficha`, então importar de novo não duplica.
- Armaduras e escudos entram como itens comuns, porque a Forja já os soma em Armadura.
- Se o FG não aceitar uma mudança em três tentativas, a ponte para de insistir e o painel avisa.

## Modo ação

1. A extensão (`mesa_pirata_acao.lua`) lê o rastreador e manda ao painel a ordem, os alvos marcados e as ações de cada personagem, só quando algo muda.
2. O painel (`cena.js`) publica a ordem em `rooms/<sala>/scene`, que a mesa toda lê, e as ações de cada um em `actions/<sala>/<jogador>/state`, que só o jogador e o mestre leem. A tela é `../modo-acao.js`.
3. O jogador grava um pedido em `actions/<sala>/<jogador>/ask`. O painel confere e passa à ponte, que o entrega ao FG e repete até a confirmação.
4. A extensão marca o alvo com `TargetingManager` e rola com `TraitManager`, as funções que um clique na ficha usa. O número do último pedido fica em `mesapirata.acao`, então a repetição não rola de novo.

- Combatente escondido não vai para o site. Quem não foi identificado vai com o nome que o mestre deu para isso.
- Pedido com mais de 20 segundos é descartado, para nada rolar atrasado.
- Os dados saem no FG do mestre, em nome do personagem. O resultado aparece no FG, não no site.
- Um modificador que o mestre tenha deixado na caixa do FG entra na próxima rolagem, como em qualquer rolagem dele.
- O site escolhe um alvo por vez e um dado por ataque. Vários alvos, cadência de tiro maior que 1 e penalidade de ações múltiplas continuam no FG.
- Só aparece arma em uso (aba Combat).
- Com as regras antigas do Firebase no ar, o painel avisa e o modo ação não aparece. O resto funciona.

## Importar NPCs por cena (0.7)

Em **Mestre → Preparar**, o mestre ou dono prepara uma cena pelo celular ou computador. Cada tipo de NPC gera uma ficha no FG. A quantidade vale para o encontro. A ponte envia até 15 fichas por vez e a chave de cada ficha evita duplicatas em caso de reenvio. Depois da importação, edite no FG. Excluir a cena na Forja preserva os registros já importados.

### Conferência no FG real, ainda pendente

Só com autorização de Pedra e na campanha de teste indicada por ele. Use a sala fictícia, as regras de `forjaNaval/master`, a ponte deste PR e a extensão 0.9 desta entrega.

1. Com a ponte desligada, na Forja de teste, toque em **Nova cena** e depois em **Novo NPC**. Crie um Extra com quantidade 3 e Lutar d8, e uma Carta Selvagem com quantidade 1.
2. Selecione os dois e toque em **Enviar 4 ao Fantasy Grounds**. Confira **Na fila**. Ligue a ponte conforme a seção seguinte e use `/ponte on`.
3. Espere **No FG** nas duas linhas. Abra os NPCs no FG e confira as duas fichas, o tipo e a perícia. Abra o encontro com o nome da cena. Confira se os atalhos abrem as fichas certas, as quantidades são 3 e 1 e ambos aparecem como inimigos. Isso valida os campos `link`, `count` e `faction` de `combat.actorlist` no ruleset real.
4. Recarregue o painel da ponte e confira que continuam duas fichas e um encontro. Envie outro NPC da mesma cena e confira que entrou nesse encontro. Ao terminar, use `/ponte off`.

## Usar com a sala de teste

1. Compacte o conteúdo de `extension/` em um zip com `extension.xml` na raiz, renomeie para `.ext` e copie para a pasta `extensions` do FG. Faça a troca com o FG fechado e preserve a versão anterior fora de `extensions`. Desligue as extensões das provas anteriores.
2. Tenha `firebase-public/naval` com a configuração web e o SDK (`npm run stage`).
3. Rode `node naval/fg/ponte.cjs --sala=caminho/do/arquivo` com o arquivo que guarda o código da sala fictícia. `--web=` indica outra pasta de configuração.
4. Abra `http://localhost:47841/`, entre com a senha do mestre e deixe a aba aberta.
5. No chat do FG, digite `/ponte on`. No painel, escolha o jogador de cada ficha. Se os totais forem diferentes, escolha por qual começar.

Para testar também a Forja sem publicar o site, use `node naval/fg/ensaio.cjs` com os mesmos argumentos no passo 3. Ele abre a ponte e a Forja deste repositório (`http://localhost:47842/`), as duas na sala fictícia. O site publicado não serve para esse teste, porque entra sempre na sala da campanha. As regras do Firebase precisam estar publicadas.

O modo de ensaio recusa a sala da campanha de propósito. Para a campanha publicada, use o modo separado abaixo.

## Limites conhecidos

- Iniciativa, retrato e progressos ainda não vão. O campo `advances` espera a mecânica de level up (P2). Ver [ficha sincronizada](../../docs/ficha-sincronizada.md).
- Distraído e Vulnerável vindos da Forja duram uma rodada no rastreador, porque é assim que o ruleset cria o efeito.
- Arma nova chega em uso (aba Combat). Guardar ou empunhar depois é escolha do FG e não volta para a Forja.
- Para achar problemas, `http://localhost:47841/diagnostico` mostra o último texto que o FG mandou e quantas fichas a ponte entendeu.
- O PC do mestre precisa ficar com a ponte e o painel abertos. A Forja continua funcionando sem eles, e as mudanças entram quando voltam.
- Se a ponte cair, o FG não é avisado. A próxima mudança de ferimentos, fadiga, benes, Abalado ou Incapacitado no FG retoma a conversa após 15 segundos, ou use `/ponte on`.
- Quem usava a extensão 0.2 precisa escolher de novo por qual lado começar, vinculando outra vez.
- Incapacitado no FG passa do limite da Forja. A Forja mostra o máximo e não desfaz o valor do FG.
- O vínculo fica no navegador do mestre. Outro navegador precisa vincular de novo.

## Antes de usar na campanha

Somente após ensaio autorizado. A opção `node naval/fg/ponte.cjs --campanha --abrir` exige o proprietário e lê `campaignRoom` pelo painel autenticado. Nunca passe senha no comando. A ponte usa uma porta local, 47841. A porta 47842 é apenas para o site de ensaio. A linha de comando de movimento fica restrita ao ensaio.

## Testes

- `npm test`: junção, respostas perdidas, FG reaberto, sem painel e recusas. Executa o Lua real com o FG simulado (`fengari`).
- `npm run test:emulator`: regra e transações no emulador. Precisa de Java.
- `npm run test:e2e`: FG simulado, ponte, painel, Firebase no emulador e a ficha em tela de celular. Precisa de Java e do Playwright de `design/`.
