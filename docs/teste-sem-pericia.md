# Teste sem perícia no Modo Ação

## Decisão de escopo
No Modo Ação, dentro do rastreador de combate do Fantasy Grounds, a ficha exibe uma ação genérica **Teste sem perícia** antes das perícias treinadas, quando o ruleset fornece a sua entrada própria de destreinado. O mestre decide o que pode ser tentado sem treino. A ação não cria nem finge uma perícia específica, arcana ou mundana, e não torna uma tarefa proibida disponível. Os demais testes continuam iguais.

## Regra de referência
Savage Worlds — Edição Aventura (Retropunk), p. 103, seção Testes sem perícias: d4 com penalidade de 2; quem é Carta Selvagem usa também o Dado Selvagem. O mestre pode exigir uma perícia para tarefas certas. Vantagens, complicações, efeitos, modificadores, Dado Selvagem e resultado final são resolvidos pelo motor do Fantasy Grounds, não pela Mesa Pirata.

## Implementação
A extensão consulta a entrada nativa `SkillManager.getUnskilledNode(node)` do ruleset Savage Worlds instalado e publica o seu identificador real como uma ação de perícia existente, com chave de apresentação `unskilled`. O pedido mantém o formato anterior (`kind=s`, `item=id-do-no`); não exige mudança das regras do Firebase. A execução usa o mesmo `TraitManager.rollTrait` das perícias treinadas. A ficha não recebe nova perícia. Não se injeta uma penalidade extra: a própria entrada nativa tem o modificador de destreinado e o motor aplica os demais modificadores. Se a entrada nativa não existir, a ação não é criada pela extensão. A lista clássica da ficha do FG é responsável pela inicialização da entrada.

O campo de descrição/contexto de um teste específico ficou fora desta entrega. Embora o ruleset aceite um prefixo textual ao montar uma rolagem, a ponte atual envia apenas tipo, item, alvo e identificador. Não se inventou um valor novo para esse protocolo; portanto, diga ao mestre verbalmente qual tarefa vai testar.

## Validação
`node --test tests/modo-acao.test.cjs`: FG simulado executa a extensão Lua real; verifica identificar a entrada oficial, delegar uma rolagem, preservar os dados da perícia e recusar uma entrada inexistente. `node naval/build.cjs` e `node tests/sem-pericia-browser.cjs` verificam o fluxo na interface com Chromium em 390 e 1440 px, com FG simulado. Não validam o dado aleatório e os modificadores no Fantasy Grounds ao vivo; é necessário ensaio real com uma ficha fictícia antes de anunciar esse comportamento integralmente confirmado.

## Próxima etapa — paridade fora de combate (P0)
A ponte atual só publica ações para fichas presentes no Combat Tracker. Portanto testes de atributo, perícia treinada ou não treinada ainda não funcionam fora dele. Ampliar esse caminho em etapa própria, sem simular rolagens no navegador.
