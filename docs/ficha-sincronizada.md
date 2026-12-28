# Ficha sincronizada

Como a ficha inteira fica igual no site do jogador, no site do mestre e no Fantasy Grounds (FG). Itens P1 e P6 do [plano](plano-mesa-pirata.md).

| Etapa | Estado |
|---|---|
| 1. Ficha na conta, com edição pelo jogador e pelo mestre | pronta neste PR, só no emulador |
| 2. Benes, fadiga, ferimentos e condições nas três vias | falta; ferimentos já funcionam (P0) |
| 3. Exportar para o FG e importar personagens de jogadores | falta |
| 4. Resto da ficha nas três vias, com o FG | falta |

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

## Quem importa no FG

Só o mestre. `DB.import` funciona apenas no computador que hospeda a mesa ([DB](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996644582/DB)), e o jogador só traz personagens que já usou no FG dele ([moderador do fórum, 20/07/2025](https://www.fantasygrounds.com/forums/archive/index.php/t-85423.html?pda=1)). Por isso haverá "Exportar para Fantasy Grounds" para o jogador e "Importar personagens de jogadores" para o mestre.

A ideia é a extensão criar a ficha com `DB.createChild` e `DB.setValue`, sem arquivo. Ainda não foi provado no FG real.

## Testes

- `npm test`: junção, falta de internet, versões e campos desconhecidos.
- `npm run test:emulator`: regras de quem lê e edita.
- `npm run test:ficha`: computador, celular e mestre no navegador, com o emulador.
