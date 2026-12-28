# Ponte com o Fantasy Grounds

Junta ferimentos, fadiga, benes, Pontos de Poder e condições da ficha no Fantasy Grounds (FG) com os da Forja, nos dois sentidos. Extensão 0.3, ainda só para sala de teste e ainda não testada no FG real.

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

## Usar com a sala de teste

1. Compacte o conteúdo de `extension/` em um zip com `extension.xml` na raiz, renomeie para `.ext` e copie para a pasta `extensions` do FG. Desligue as extensões das provas anteriores.
2. Tenha `firebase-public/naval` com a configuração web e o SDK (`npm run stage`).
3. Rode `node naval/fg/ponte.cjs --sala=caminho/do/arquivo` com o arquivo que guarda o código da sala fictícia. `--web=` indica outra pasta de configuração.
4. Abra `http://localhost:47841/`, entre com Google e deixe a aba aberta.
5. No chat do FG, digite `/ponte on`. No painel, escolha o jogador de cada ficha. Se os totais forem diferentes, escolha por qual começar.

O painel recusa a sala da campanha de propósito. Ver "Antes de usar na campanha".

## Limites conhecidos

- Iniciativa e o resto da ficha ficam para depois. Ver [ficha sincronizada](../../docs/ficha-sincronizada.md).
- O PC do mestre precisa ficar com a ponte e o painel abertos. A Forja continua funcionando sem eles, e as mudanças entram quando voltam.
- Se a ponte cair, o FG não é avisado. A próxima mudança de ferimentos, fadiga, benes, Abalado ou Incapacitado no FG retoma a conversa após 15 segundos, ou use `/ponte on`.
- Quem usava a extensão 0.2 precisa escolher de novo por qual lado começar, vinculando outra vez.
- Incapacitado no FG passa do limite da Forja. A Forja mostra o máximo e não desfaz o valor do FG.
- O vínculo fica no navegador do mestre. Outro navegador precisa vincular de novo.

## Antes de usar na campanha

1. Publicar as regras novas de `players/$uid` (`wounds`, `play` e `fg`), em `../database.rules.json`, mesclando só `forjaNaval` nas regras vigentes. Sem ela o mestre só altera a própria ficha.
2. Publicar a Forja 0.9.0. A versão antiga envia o total do aparelho e pode apagar o que veio do FG. Todos precisam recarregar a página.
3. Retirar a recusa da sala da campanha em `painel.js` (função `open`) e permitir que `ponte.cjs` leia `campaignRoom`.
4. Testar no FG real um ataque com absorção, a incapacitação e uma condição aplicada pelo rastreador.

Publicar regra ou site depende do pedido de Pedra.

## Testes

- `npm test`: junção, respostas perdidas, FG reaberto, sem painel e recusas. Executa o Lua real com o FG simulado (`fengari`).
- `npm run test:emulator`: regra e transações no emulador. Precisa de Java.
- `npm run test:e2e`: FG simulado, ponte, painel, Firebase no emulador e a ficha em tela de celular. Precisa de Java e do Playwright de `design/`.
