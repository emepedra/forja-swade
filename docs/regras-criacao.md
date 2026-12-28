# Regras da criação de personagem

Referência do verificador em [personagem/creation-rules.js](../personagem/creation-rules.js), primeira parte do P3. Ele recebe a ficha e devolve o que está fora das regras e por quê. Ele não usa a tela: quem mostra o resultado na ficha é [personagem/verificador.js](../personagem/verificador.js).

Fonte: Savage Worlds Edição Aventura, edição brasileira. Os números são as páginas impressas. As regras da mesa valem sobre o livro.

## Como usar

```js
const R = ForjaCreationRules.createRules({catalog, races, powers, gear});
R.check(ficha);            // {legal, complete, phase, issues, budget}
R.decide(ficha, decisão);  // {legal, reasons, sheet}
R.newErrors(antes, depois); // só os erros criados ou agravados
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


### Raça na primeira versão (decisão de Pedra, 28/12/2026)

**Requisito pendente de implementação da Mesa Pirata.** Na criação inicial, todos os personagens novos começam automaticamente como Humanos, com os benefícios normais da raça. Não exibir seletor, cartões, lista, busca, etapa de escolha ou botão de alteração de raça em nenhum modo de criação para o jogador; a primeira etapa contém nome e conceito. O verificador deve impedir novas seleções de outras raças nessa versão da mesa. Não eliminar dados ou opções já gravadas em fichas existentes nem alterar as regras padrão do livro fora dessa configuração. Uma futura abertura de outras raças será objeto de decisão separada.

### Disponibilidade de conteúdo por fase da mesa (decisão de Pedra)

**Requisito pendente de implementação, específico da Mesa Pirata, não do livro-base.** Na fase inicial, Antecedente Arcano não está disponível para criação de personagem. O jogador não deve sequer encontrá-lo no catálogo, no mapa, na busca, nas recomendações ou na criação guiada; o mesmo vale para todo conteúdo que dependa direta ou transitivamente dele (origens arcanas, poderes, vantagens e perícias exclusivamente arcanas). Não basta desabilitar a compra ou marcar os nós como indisponíveis. Conteúdo independente, como a perícia Curar, continua normalmente acessível.

A etapa Poderes só fica visível quando o conteúdo estiver liberado e o personagem tiver o antecedente correspondente. A liberação da disponibilidade cabe ao mestre, por configuração explícita da mesa; não acontece automaticamente por concluir a criação ou alcançar um estágio. Depois da liberação, continuam valendo os estágios, pré-requisitos e regras da mesa (inclusive Cura de Experiente). O verificador deve rejeitar novas seleções pelo jogador enquanto a restrição estiver ativa, mesmo por importação ou acesso direto; não apagar dados pré-existentes. O comportamento deve ser consistente nos modos guiado, completo e de progresso. A regra padrão do SWADE permanece intacta fora da mesa configurada com essa restrição.

**Aceite:** antes da liberação, nenhum item exclusivo/dependente aparece nas listas, mapa, busca ou etapas, nem pode ser adquirido pelo jogador; depois da liberação pelo mestre, os itens reaparecem conforme seus requisitos normais. A interface inicial não explica conteúdo ainda oculto. Testar tanto a criação guiada quanto a ficha completa e o verificador. Este documento registra apenas a disponibilidade do conteúdo, sem detalhes narrativos.

## Criação e jogo

- **Na criação**, o estágio é Novato e os pontos contam.
- **Em jogo** (`phase: 'play'`), pontos, dinheiro e estágio não são cobrados, porque os progressos mudam a conta. Continuam valendo máximos, pré-requisitos, incompatibilidades e limite de poderes.
- **Para o P2**, passe o estágio: `R.check(ficha, {rank: 1})`, de 0 (Novato) a 4 (Lendário). O custo de cada progresso ainda precisa ser escrito lá.
- **Para mudanças vindas do Fantasy Grounds**, use `check` e mostre os erros como "fora das regras". Recusar ou aceitar é decisão de quem chama (D6 do plano). Item que não existe no catálogo vira aviso, nunca erro.

## Na tela

- **Recusa:** quando o jogador faz algo que cria ou piora um erro, a ficha volta ao que era e um aviso diz o motivo, com a página. Vale para atributos, perícias, complicações, vantagens, poderes e raça.
- **Quadro da ficha:** "Fora das regras", "Confira com o mestre" e "Falta escolher" ficam abaixo dos pontos.
- **Mestre com a ficha de um jogador aberta:** a mudança entra e só gera aviso. Os botões que o jogador vê desligados funcionam para ele. Características vão até d12+2.
- **O que vem do Fantasy Grounds** entra sempre e aparece no quadro.
- **Ficha com algo fora das regras** continua editável. O jogador não pode criar outro erro. Exceção: se os pontos já passavam do limite, ele ainda pode gastar, com aviso. O verificador não sabe quais pontos o mestre deu, e travar puniria o jogador.
- **Finalizar:** mostra os erros e o que falta. Dá para finalizar mesmo assim, porque o erro pode ter sido permitido pelo mestre.
- **Importar JSON:** uma ficha fora das regras agora abre, com os erros no quadro. Antes era recusada. Valores inválidos continuam barrados.
- **Em jogo:** os pontos de criação não servem para crescer. O P2 precisa trocar essa trava, em `refuse`, pela conta dos progressos.

No `index.html`, `edit`, `buy`, `choosePower`, `changeRace` e o botão de finalizar chamam `ForjaRegras`. `validState` continua em uso no mapa, para calcular o que é alcançável.

## Criação guiada

[personagem/criacao.js](../personagem/criacao.js) mostra uma etapa por vez: nome e raça, complicações, atributos, perícias, vantagens, poderes (só com Antecedente Arcano), equipamento e revisão.

- **Quando aparece:** em toda ficha em criação, no aparelho do jogador. "Abrir ficha completa" mostra o mapa, e o botão "Criação guiada" volta. A escolha fica no aparelho. O mestre com a ficha de um jogador aberta vê sempre a ficha completa.
- **Mesma ficha:** as etapas chamam `changeTrait`, `chooseH`, `buy`, `choosePower`, `changeRace` e `purchaseGear`. Não há regra nova nem dado novo na ficha; a etapa atual fica só no aparelho.
- **Trilhas:** na etapa Vantagens, [personagem/trilhas.js](../personagem/trilhas.js) mostra as 134 vantagens em nós, em oito abas: em colunas por estágio no computador e em seções no celular. Os fios só ligam uma vantagem à que depende dela, inclusive de outra aba. "Lista" mostra as de Novato em cartões, como antes. As metas ficam só no aparelho, fora da ficha. Abas, temas e larguras estão em `GROUPS`, no começo do arquivo; vantagem nova no catálogo sem tema cai em "Outras".
- **Bloqueio:** `ForjaRegras.blocked(decisão)` diz antes do toque se a escolha seria recusada e por quê.
- **Fim:** finalizar mostra o export para o Fantasy Grounds, a cópia em JSON e o PDF.
- **Trocar de raça com conflito** oferece recomeçar os pontos e mantém nome, conceito e a mesma ficha na conta.
- **Só na ficha completa:** recursos do cenário, gastos manuais, armadura fora do catálogo e observações.

Testes: `npm run test:criacao` cria um personagem inteiro no celular e no computador. `npm run test:trilhas` confere as trilhas em seis tamanhos de tela. Os outros são `tests/creation-rules.test.cjs`, `tests/forja-browser-regression.js` e, com o mestre e o jogador juntos, `npm run test:ficha`.

## Limites conhecidos

- **Vantagens repetidas.** O livro permite repetir Novos Poderes, Conexões, Arma Predileta e Senhor das Feras (p. 45, 53, 57 e 59), e Pontos de Poder uma vez por estágio. A ficha guarda cada vantagem uma vez só, então a repetição não cabe nela.
- **Mais de um Antecedente Arcano** exige permissão do mestre (p. 179) e também não cabe na ficha.
- **Idiomas.** A língua nativa em d8 (p. 36) e os idiomas de Linguista (p. 44) não são calculados.
- **Raça personalizada e perícia nova** geram aviso, porque os custos não são conhecidos.

## Confirmar com o mestre

- **Brutamontes na criação.** O livro liga Atletismo a Força "para Progresso". A Forja já aplica isso na criação, e o verificador mantém. Quando o custo muda, ele avisa.
- **Pequeno em Jovem (Maior).** O livro não diz se o Pequeno obrigatório rende 1 ponto. O verificador conta o ponto, como a ficha faz.
