# Ficha sincronizada

Como a ficha inteira fica igual no site do jogador, no site do mestre e no Fantasy Grounds (FG). Itens P1 e P6 do [plano](plano-mesa-pirata.md).

| Etapa | Estado |
|---|---|
| 1. Ficha na conta, com edição pelo jogador e pelo mestre | pronta (PR 7), testada com a conta real em 28/12 |
| 2. Benes, fadiga, ferimentos e condições nas três vias | pronta, testada no FG real em 28/12 |
| 3. Exportar para o FG e importar personagens de jogadores | pronta, testada no FG real em 28/12 |
| 4. Resto da ficha nas três vias, com o FG | pronta, testada no FG real em 28/12 |

## Etapa 1: ficha na conta

- **Onde fica:** `forjaNaval/sheets/<sala>/<jogador>`, separada da sala. O jogador lê e edita só a própria; o mestre e o dono leem e editam todas. Os outros jogadores não leem.
- **Como junta:** a ficha vira uma lista de campos (`attrs/Vigor`, `edges/sorte`). Cada lado envia só o que mudou desde a última vez que os dois estavam iguais. Se dois mudarem o mesmo campo, vale o último a chegar.
- **Ferimentos ficam fora da lista.** Continuam no cartão do jogador (`rooms/<sala>/players/<jogador>`) e somam a diferença, como em P0.
- **Sem internet:** a mudança fica no aparelho e é enviada depois, mesmo se a página for fechada.
- **Versões:** a ficha anterior é guardada antes de uma troca, de muitas mudanças juntas ou a cada 10 minutos de edição. Ficam as 20 últimas, com botão Restaurar.
- **Duas fichas diferentes:** o site pergunta qual vale e guarda a outra. "Criar ficha nova" não apaga a da conta; o botão Guardar na conta faz a troca.
- **Mestre:** o botão "Fichas da mesa" abre a ficha de um jogador na mesma tela. A ficha do próprio mestre não é alterada.

Código: `naval/sheet.js` (junção e envio, sem tela), `naval/ficha.js` (tela), `naval/panel.js` (ligação com a mesa) e `naval/database.rules.json`.

### Cuidados

- O mestre vê tudo, inclusive a história do personagem. O aviso aparece ao guardar.
- Quem já tinha a ficha vinculada na versão anterior precisa tocar em Guardar na conta uma vez. A ficha inteira não é enviada sem esse aviso.
- A regra nova precisa ser publicada antes do site. Sem ela, a ficha continua só no aparelho e a tela mostra um erro.
- Um campo que esta versão não conhece fica no banco e não é apagado.

## Etapa 2: recursos de jogo

- **Onde ficam:** no cartão do jogador (`rooms/<sala>/players/<jogador>`): `wounds` e `play/{fatigue,bennies,pp,condições}`. Todos na mesa leem; o jogador e o mestre mudam.
- **Como junta:** ferimentos, fadiga, benes e Pontos de Poder somam a diferença. Condições valem pela última mudança. A lista e a conta ficam em `naval/recursos.js`, usada pelo site e pela ponte.
- **Uma vez só:** `fg/{link,n,seen}` guarda a última mudança vinda do FG. Se a ponte cair e repetir o pedido, ele não conta de novo.
- **Tela:** os controles ficam em Estatísticas. O mestre usa os mesmos controles ao abrir a ficha de um jogador em "Fichas da mesa".
- **No FG:** nomes dos campos e limites em [naval/fg/LEIA-ME.md](../naval/fg/LEIA-ME.md).

## Quem importa no FG

Só o mestre. `DB.import` funciona apenas no computador que hospeda a mesa ([DB](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996644582/DB)), e o jogador só traz personagens que já usou no FG dele ([moderador do fórum, 20/07/2025](https://www.fantasygrounds.com/forums/archive/index.php/t-85423.html?pda=1)). Por isso há "Exportar para Fantasy Grounds" para o jogador e "Importar personagens de jogadores" para o mestre.

## Etapas 3 e 4: exportar, importar e manter igual

1. O jogador toca em Exportar para Fantasy Grounds e envia. Isso grava `sheets/<sala>/<jogador>/fg/asked`.
2. O mestre toca em Importar personagens de jogadores, em "Fichas da mesa" ou no painel da ponte. Isso grava `fg/go`, que só o mestre e o dono podem gravar.
3. A ponte cria o personagem no FG, sem arquivo, e grava `fg/made`. Daí em diante a ficha inteira segue nos dois sentidos, então não é preciso exportar de novo depois do level up.

- A tabela de campos e quem pode mudar cada um ficam em [naval/fg/LEIA-ME.md](../naval/fg/LEIA-ME.md).
- O arquivo XML continua disponível como plano B, agora com ferimentos e fadiga negativos, como o FG usa.
- Se o mestre der algo fora do orçamento da criação, a ficha aceita e continua editável. O quadro "Fora das regras" mostra o que foi ([regras-criacao.md](regras-criacao.md)).
- **Para P2 (level up):** basta mudar a ficha. Para o número de progressos aparecer no FG, inclua `advances` nos campos de `naval/sheet.js`; a tradução já existe.

## Teste no FG real

Em 28/12/2026, na campanha de teste, com a sala fictícia e a conta de Pedra:

- **Importar:** o personagem nasceu com atributos, perícias, vantagens, complicações, itens, dinheiro e notas. A ficha abre e rola (Lutar com o dado selvagem e a penalidade dos ferimentos).
- **Da Forja para o FG:** ferimentos, benes, fadiga, Abalado, Vulnerável, perícia, vantagem e arma nova.
- **Do FG para a Forja:** ferimentos, fadiga, Abalado e Vulnerável tirados no rastreador, Vigor, história e perícia apagada.

Corrigido por causa dele:

- O FG escreve zero negativo como `-0`, e a ponte descartava a ficha.
- Ao abrir a ficha, o ruleset refaz Resistência, Aparar, Movimentação, Armadura e Tamanho. A parte da Forja agora vai na lista de bônus do FG, e a extensão faz a mesma conta com a ficha fechada.
- Arma chegava guardada e não aparecia na aba Combat.
- Duas abas da Forja no mesmo navegador podiam apagar a ficha da conta.

### Personagem com magia

Pedra fez os cinco passos no PC e todos passaram: a maga nasceu no FG com origem, poderes e 10 Pontos de Poder; pontos e poderes mudaram nos dois sentidos; o Bolt rolou com Spellcasting. Mudanças na ficha também chegaram rápido à tela do mestre.

Da Forja para o FG, com a aba da ponte à vista, um poder leva cerca de 1 segundo e um ponto gasto, 0,3. Pedra decidiu não baixar mais esse tempo. O PC do mestre é lento, então evite aumentar a frequência das consultas do FG.

Corrigido por causa dele:

- Quem ganhava magia depois de estar na mesa começava com 0 Pontos de Poder. Agora começa com o máximo.
- A origem arcana ia ao FG sem a perícia (`arcaneskill`), que o ruleset usa para rolar os poderes.
- Com a aba da ponte escondida atrás do FG, o navegador segurava os timers e a ficha podia esperar até um minuto. Ferimentos e outros recursos não passam por essa espera.
- Trocar de ficha com o personagem antigo ainda vinculado impedia importar o novo. O antigo agora fica solto no FG.

**Limite conhecido:** a ficha nova herda ferimentos, fadiga e Pontos de Poder da anterior, porque eles ficam no cartão do jogador.

**Ainda não conferido no FG real:** duas fichas de jogadores ao mesmo tempo e um jogador conectado de outro computador.

## Testes

- `npm test`: junção, falta de internet, versões e campos desconhecidos.
- `npm run test:emulator`: regras de quem lê e edita.
- `npm run test:e2e`: FG simulado, ponte, painel e celular.
- `npm run test:ficha`: computador, celular e mestre no navegador, com o emulador.
