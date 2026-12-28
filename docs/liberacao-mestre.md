# Conteúdo que depende da liberação do mestre

**Estado em 28/12/2026: regra isolada em teste no PR 23, ainda sem efeito nas telas.** Pedra decidiu esconder antes de publicar o site. O que esconder está no [PR 15](https://github.com/emepedra/forja-swade/pull/15).

## Combinado

- O dado é `forjaNaval/rooms/<sala>/unlocks/arcane` = `true`, ausente quando fechado. Mestre e dono escrevem, aprovados leem. Campo, regra e botão são do [PR 21](https://github.com/emepedra/forja-swade/pull/21). O bloqueio só lê.
- O padrão, sem conexão ou sem resposta, é escondido.
- Uma ficha que já tem esse conteúdo não perde nada ao abrir.
- Textos de tela, commits e PRs dizem só que depende da liberação do mestre.
- O PR 21 altera `index.html`, `naval/panel.js`, `naval/build.cjs` e `naval/database.rules.json`. Os pontos de ligação nesses arquivos entram depois dele.

## O que esconder

- Antecedente Arcano e toda vantagem que o pede, direta ou indiretamente, ou que pede perícia arcana. Dá para calcular pelo texto `req` do catálogo.
- As perícias de `arcana` (Ciência Estranha, Conjurar, Fé, Foco, Psiônicos), todos os poderes e as origens.
- Continuam visíveis: Curar, Ocultismo, Resistência Arcana, Curandeiro e o que não depende de Antecedente Arcano.

## Proposta de desenho (não testada)

- Um arquivo novo, `personagem/liberacao.js`, com o estado e uma função que diz se um item fica escondido. Item que já está na ficha aparece; os outros não.
- Ler o dado a partir de `ForjaFicha.attach(store, …)`, em `naval/ficha.js`, que já recebe `store.db` e `store.id`.
- Recusar escolha nova em `refuse`, `blocked` e `explain`, de `personagem/verificador.js`. `creation-rules.js` fica como está, porque é a regra do livro.

## Onde aparece hoje

- **Criação guiada** (`personagem/criacao.js`): `drawSkills`, `drawEdgeList` e a contagem de vantagens de outros estágios, `drawPowers`, a etapa `powers` em `STEPS`.
- **Trilhas** (`personagem/trilhas.js`): `all` e o plano de cada grupo são calculados uma vez, ao carregar, e precisam ser refeitos quando a liberação muda. Também a aba Poder, a busca, os contadores, as metas, "Abre caminho para" e o tema "Sorte e magia".
- **Ficha completa** (`index.html`): `layoutItems`, `relationView`, `searchRoute`, a busca em `draw`, `cats` e o seletor de categoria, as perícias em `renderSheet`, `renderOrigins`, `openCatalog` e `renderCatalog`, `GLOSSARY`, as dicas de `traitTooltip`.
- **Textos fixos** (`index.html`): o passo "Finalize e salve" do guia, o exemplo do campo Conceito e o item Cura das regras da campanha.
- **Importar JSON:** `importSheetData` e `sheetFile.onchange` trocam a ficha sem passar pelo verificador.

## A decidir ao implementar

- O PR 15 manda esconder a etapa Poderes enquanto estiver fechado. Uma ficha que já tem poderes precisa de um lugar para vê-los: a sugestão é mostrar só os dela.
- O catálogo fica no código da página e no repositório público. O bloqueio esconde na tela, não de quem abrir o código.

## Testes que faltam

Fechado, liberado, sem conexão, ficha com magia aberta com tudo fechado, importação, celular e computador. `tests/trilhas.cjs` espera as 134 vantagens e vai precisar dos dois estados.

## Implementação em andamento

Em personagem/liberacao.js, createVisibility(catalog, rules) calcula as dependências uma vez. Use view(ficha, {online, unlocks}) a cada mudança de ficha, sala ou conexão. A consulta só determina visibilidade. Nunca use o resultado para limpar dados na importação, na sincronização ou ao salvar. Quatro testes isolados em tests/liberacao.test.cjs cobrem a regra. A ligação com as telas e o build espera o merge do PR 21.
