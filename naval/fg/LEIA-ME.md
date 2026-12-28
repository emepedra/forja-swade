# Ponte com o Fantasy Grounds

Junta os ferimentos da ficha no Fantasy Grounds (FG) com os da Forja, nos dois sentidos. Versão 0.9.0, ainda só para sala de teste.

## Como funciona

1. A extensão, no FG do mestre, pergunta à ponte (`ponte.cjs`, em `127.0.0.1:47841`) cerca de uma vez por segundo. Ela manda o total atual e o último total confirmado de cada ficha.
2. A diferença entre os dois é o que mudou no FG. A ponte passa essa diferença ao painel (`http://localhost:47841/`), que está com o login do mestre e soma no Firebase em uma transação.
3. O celular do jogador também soma a diferença dele, por `adjustWounds` em `../sync.js`. Ninguém grava um total copiado do próprio aparelho.
4. O total do Firebase volta ao FG e às fichas abertas.

É a lógica do Tabletop Tracker (`rebaseCharacter`). O último total confirmado, o vínculo e um contador ficam gravados na ficha do FG, em `mesapirata.*`. Por isso uma resposta perdida ou o FG reaberto não somam duas vezes.

## Usar com a sala de teste

1. Compacte o conteúdo de `extension/` em um zip com `extension.xml` na raiz, renomeie para `.ext` e copie para a pasta `extensions` do FG. Desligue as extensões das provas anteriores.
2. Tenha `firebase-public/naval` com a configuração web e o SDK (`npm run stage`).
3. Rode `node naval/fg/ponte.cjs --sala=caminho/do/arquivo` com o arquivo que guarda o código da sala fictícia. `--web=` indica outra pasta de configuração.
4. Abra `http://localhost:47841/`, entre com Google e deixe a aba aberta.
5. No chat do FG, digite `/ponte on`. No painel, escolha o jogador de cada ficha. Se os totais forem diferentes, escolha por qual começar.

O painel recusa a sala da campanha de propósito. Ver "Antes de usar na campanha".

## Limites conhecidos

- Só ferimentos. Fadiga, Benes, condições e iniciativa ficam para depois.
- O PC do mestre precisa ficar com a ponte e o painel abertos. A Forja continua funcionando sem eles, e as mudanças entram quando voltam.
- Se a ponte cair, o FG não é avisado. A próxima mudança de ferimentos no FG retoma a conversa após 15 segundos, ou use `/ponte on`.
- Uma mudança pode contar duas vezes se a ponte ou a aba fechar no instante entre o Firebase gravar e o FG receber a confirmação.
- Incapacitado no FG passa do limite da Forja. A Forja mostra o máximo e não desfaz o valor do FG.
- O vínculo fica no navegador do mestre. Outro navegador precisa vincular de novo.

## Antes de usar na campanha

1. Publicar a regra nova de `players/$uid/wounds`, em `../database.rules.json`, mesclando só `forjaNaval` nas regras vigentes. Sem ela o mestre só altera a própria ficha.
2. Publicar a Forja 0.9.0. A versão antiga envia o total do aparelho e pode apagar o que veio do FG. Todos precisam recarregar a página.
3. Retirar a recusa da sala da campanha em `painel.js` (função `open`) e permitir que `ponte.cjs` leia `campaignRoom`.
4. Testar no FG real um ataque com absorção e a incapacitação.

Publicar regra ou site depende do pedido de Pedra.

## Testes

- `npm test`: junção, respostas perdidas, FG reaberto, sem painel e recusas. Executa o Lua real com o FG simulado (`fengari`).
- `npm run test:emulator`: regra e transações no emulador. Precisa de Java.
- `npm run test:e2e`: FG simulado, ponte, painel, Firebase no emulador e a ficha em tela de celular. Precisa de Java e do Playwright de `design/`.
