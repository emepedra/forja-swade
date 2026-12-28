# Modos da ficha | Anotações para retomar

**27/12/2026 · Adiado por Pedra para depois das integrações.** Nenhum código da interface foi alterado. Este arquivo registra o pedido, o que foi conferido na v0.8.3 e uma proposta de montagem.

## Pedido de Pedra

- Três modos: **criação**, **em jogo** e **level up**.
- As árvores de opções não devem aparecer para os jogadores durante as sessões.
- O modo normal (em jogo) segue o mockup deixado pelo Codex em [docs/mockups](mockups/README.md): [desktop](mockups/historico-desktop.png) e [celular](mockups/historico-mobile.png).

## O que existe hoje (conferido no Chromium)

- `S.phase` só tem `creation` e `play`. Finalizar a criação muda a Riqueza, esconde o botão de finalizar e os campos de fundos. O mapa, os filtros, os controles de + e − e a troca de raça continuam na tela.
- Em jogo ainda é possível baixar atributos e escolher complicações, que voltam a render pontos de criação.
- Não existe level up. O seletor de estágio é uma prévia e volta a Novato ao recarregar. As 60 vantagens acima de Novato não podem ser compradas em nenhum estágio, porque `canBuy` exige `rankOf(e)===0`.
- Com as regras padrão (`campaignRules` falso), não há como finalizar a criação.
- Fadiga, Benes gastos, Abalado, Pontos de Poder gastos e retrato próprio aparecem no mockup e não existem na ficha. A sincronização com o Fantasy Grounds também não.

## Proposta de montagem (sugestão do Claude, não aprovada)

1. Guardar os progressos em uma lista na ficha, com o valor anterior de cada mudança. `spend()` calcula o orçamento sobre a ficha sem os progressos, e os requisitos usam a ficha completa.
2. Em jogo, mostrar uma tela própria com a estrutura do mockup e bloquear `buy`, `chooseH`, `changeTrait` e `choosePower`.
3. No level up, reaproveitar o mapa para escolher um progresso por vez, confirmar e permitir desfazer o último.
4. Os diálogos de raça e do catálogo e o `nodeTooltip` ficam dentro do cabeçalho ou do `main`. Movê-los para o `body` antes de esconder essas áreas.

## A conferir no livro

A quantidade de progressos por estágio. Um wiki de fãs lista Veterano 8 a 12, Heroico 13 a 17 e Lendário a partir de 18, o que diverge da lembrança do Claude (8 a 11, 12 a 15 e 16). Conferir também se o quarto progresso já permite escolher vantagem de Experiente.
