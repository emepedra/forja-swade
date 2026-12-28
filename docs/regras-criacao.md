# Regras da criação de personagem

Referência do verificador em [personagem/creation-rules.js](../personagem/creation-rules.js), primeira parte do P3. Ele recebe a ficha e devolve o que está fora das regras e por quê. Não usa a tela e **ainda não está ligado ao `index.html`**.

Fonte: Savage Worlds Edição Aventura, edição brasileira. Os números são as páginas impressas. As regras da mesa valem sobre o livro.

## Como usar

```js
const R = ForjaCreationRules.createRules({catalog, races, powers, gear});
R.check(ficha);            // {legal, complete, phase, issues, budget}
R.decide(ficha, decisão);  // {legal, reasons, sheet}
```

`check` avalia a ficha inteira. Cada item de `issues` traz `severity`, `code`, `step`, `target`, `message` em português e, quando há, `page`.

| `severity` | Significado | Impede finalizar? |
|---|---|---|
| `error` | Fora das regras. `legal` fica falso. | sim |
| `pending` | Falta escolher algo. `complete` fica falso. | decisão da tela |
| `notice` | Permitido, mas convém conferir com o mestre. | não |

`decide` testa uma escolha sem alterar a ficha recebida. Se for legal, `sheet` é a ficha nova. Se não, `reasons` diz o motivo. Ele só recusa o que cria ou piora um erro, então uma ficha inválida pode ser consertada aos poucos.

| Decisão | Formato |
|---|---|
| Raça | `{type:'race', race, heritage, enemyRace}` |
| Atributo ou perícia | `{type:'attribute' ou 'skill', name, value}` |
| Complicação | `{type:'hindrance', id, level}`; `level: 0` remove |
| Vantagem | `{type:'edge', id, options}` ou `{type:'edge', id, remove:true}` |
| Origem arcana | `{type:'arcane', origin}` |
| Poder | `{type:'power', id}` ou `{type:'power', id, remove:true}` |
| Recursos extras | `{type:'money', points}` |
| Equipamento | `{type:'gear', id, quantity}` |

## O que é verificado

| Regra | Página |
|---|---|
| Até 4 pontos de complicação rendem benefício; Maior vale 2, Menor vale 1 | 9 |
| Atributo extra ou vantagem custa 2 pontos; perícia extra ou recursos extras custa 1 | 9 e 10 |
| 5 pontos de atributo, a partir de d4 | 10 |
| 12 pontos de perícia; 1 por dado até o atributo, 2 acima dele; cinco perícias básicas em d4 | 10 |
| Máximo d12, ou d12+1 quando a raça começa em d6 | 10 e 11 |
| Dinheiro inicial de $500; cada ponto em recursos soma o dobro disso | 10 e 12 |
| Raças: bases, vantagem gratuita, complicações que não dão pontos | 12 a 18 |
| Níveis permitidos de cada complicação | 24 a 31 |
| Jovem: 4 ou 3 pontos de atributo e 10 de perícia; a versão Maior traz Pequeno | 28 |
| Idoso: 5 pontos para perícias de Astúcia. Cego: uma vantagem gratuita | 27 e 25 |
| Incompatíveis: Lento e Ligeiro; Hesitante e Rápido ou Focado; Má Sorte e Sorte; Obeso e Musculoso | 27 a 29 |
| Estágio e pré-requisitos de cada vantagem | 42 a 60 |
| Origem arcana, perícia, número de poderes e estágio deles | 53, 177 a 179 |

**Regras da mesa e da Forja:**

- Com `campaignRules`, o poder Cura é de Experiente.
- Pobreza é incompatível com Rico e Podre de Rico. A Forja já fazia assim; o livro não diz.

## Criação e jogo

- **Na criação**, o estágio é Novato e os pontos contam.
- **Em jogo** (`phase: 'play'`), pontos, dinheiro e estágio não são cobrados, porque os progressos mudam a conta. Continuam valendo máximos, pré-requisitos, incompatibilidades e limite de poderes.
- **Para o P2**, passe o estágio: `R.check(ficha, {rank: 1})`, de 0 (Novato) a 4 (Lendário). O custo de cada progresso ainda precisa ser escrito lá.
- **Para mudanças vindas do Fantasy Grounds**, use `check` e mostre os erros como "fora das regras". Recusar ou aceitar é decisão de quem chama (D6 do plano). Item que não existe no catálogo vira aviso, nunca erro.

## O que a ficha de hoje deixa passar

Comparei com `validState` do `index.html` em milhares de fichas sorteadas e em casos escolhidos. Os orçamentos deram sempre o mesmo resultado. O verificador recusa, e a ficha aceita:

- vantagem acima de Novato (a compra bloqueia, mas a importação não);
- complicação em nível que não existe, como Cauteloso Maior;
- Jovem (Maior) sem Pequeno;
- poder acima de Novato ou repetido;
- dado inválido, como d7, e fração de ponto em recursos;
- origem arcana sem Antecedente Arcano.

A importação já barra o dado inválido e os poderes, por fora de `validState`.

## Ligar à tela

Só depois que o PR que usa o `index.html` for concluído.

1. Em `naval/build.cjs`, acrescente `../personagem/creation-rules.js` à lista de arquivos do bloco `NAVAL:JS` e rode `node naval/build.cjs`.
2. Crie o verificador com os dados que já estão na página: `ForjaCreationRules.createRules({catalog: D, races: RACAS, powers: POWERS, gear: GEAR})`. O bloco fica no fim do script, então crie na primeira chamada, não no carregamento: a primeira renderização acontece antes.
3. Em `edit`, troque o alerta genérico pelas mensagens de `reasons`.
4. Em `finalizeCharacter` e `importSheetData`, use `check`. **Fichas antigas:** uma que hoje abre pode passar a ter erro. Na importação, mostre os erros em vez de recusar o arquivo.
5. Na tela guiada, agrupe `issues` por `step`: `race`, `hindrances`, `attributes`, `skills`, `edges`, `powers`, `gear`.

O passo 2 foi testado no Chromium, com o módulo injetado na página atual. Os outros não.

## Limites conhecidos

- **Vantagens repetidas.** O livro permite repetir Novos Poderes, Conexões, Arma Predileta e Senhor das Feras (p. 45, 53, 57 e 59), e Pontos de Poder uma vez por estágio. A ficha guarda cada vantagem uma vez só, então a repetição não cabe nela.
- **Mais de um Antecedente Arcano** exige permissão do mestre (p. 179) e também não cabe na ficha.
- **Idiomas.** A língua nativa em d8 (p. 36) e os idiomas de Linguista (p. 44) não são calculados.
- **Raça personalizada e perícia nova** geram aviso, porque os custos não são conhecidos.

## Confirmar com o mestre

- **Brutamontes na criação.** O livro liga Atletismo a Força "para Progresso". A Forja já aplica isso na criação, e o verificador mantém. Quando o custo muda, ele avisa.
- **Pequeno em Jovem (Maior).** O livro não diz se o Pequeno obrigatório rende 1 ponto. O verificador conta o ponto, como a ficha faz.
