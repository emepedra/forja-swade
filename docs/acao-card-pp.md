# Card de poderes: custo nativo e centralização

Data: 28/12/2026. Pedido direto de Pedra: o card de poder deve exibir corretamente título e custo, ambos centralizados horizontal e verticalmente, sem avançar sobre a moldura. Base publicada 0.10.4, cenário nativo FG extensão 0.9.2; candidato isolado, NÃO publicado.

## Diagnóstico

- Ruleset SWADE instalado (`charsheet/charsheet_powers.xml`, `campaign/record_power.xml`, `campaign/scripts/power_main.lua`) usa o campo nativo de texto `powerpoints` do registro de poder. `mesa_pirata_acao.lua` 0.7/0.9.2 já transmite esse campo como nota do tipo `p`; não é o saldo arcano `arcanebackgrounds.*.powerpoints`.
- `modo-acao.js` anterior acrescentava literalmente ` PP` para qualquer nota truthy, inclusive espaços e placeholders. Não há leitura da ficha real, portanto o conteúdo específico do print não foi confirmado. `poderes.json` descreve custos-base do catálogo, mas não serve para inventar custo de uma entrada FG em execução.
- O fundo ornamental antes era um sprite aplicado ao botão inteiro, sem miolo protegido. Título/nota podiam cruzar a ornamentação.

## Implementação e retorno

- `naval/acao.js`: função `powerCostLabel`; mantém 0 explícito, custos numéricos/faixas/+ e PP já escrito; nota vazia/placeholder se torna `Custo não informado`; texto especial do FG é identificado como custo, sem converter para número.
- `naval/modo-acao.js`: utiliza a função apenas em ações nativas tipo p; agrupa título e custo no miolo centralizado. Sem inferir poder pela árvore de vantagens, sem disponibilizar poderes fora do modo de combate existente.
- `personagem/tema-em-jogo.css`: delta isolado no final (arquivo de entrega `power-card-css-delta.txt`), com moldura externa, fundo opaco no miolo e margens simétricas. Tipografia de custo sans com números lining/tabular. Seleção permanece visível.
- `tests/acao-card-pp.test.cjs`, `tests/acao-card-pp-browser.cjs`; regenerar `index.html` com `naval/build.cjs`.
- Para reverter, remover função/uso e miolo, remover apenas delta CSS. Nenhuma migração ou mudança no protocolo FG, RTDB, regras ou dados.

## Evidências

- QA-PP-CARD-01 (Node 24 PC, 28/12): RED = função inexistente; GREEN = 2 testes específicos PASS, custo 0/1/faixa/ausência, nota com PP existente, especial sem número inventado; wire nativo preserva ações e não cria poder. Suite completa 187/187 PASS. Build/check PASS.
- QA-PP-CARD-02 (Chromium headless PC, dados sintéticos, rede externa bloqueada): 390 e 1440 px, quatro cards (0 PP, 1 PP, nome longo 2–4 PP, custo desconhecido), seleção de Ajuda, ausência de ações de poder sem payload nativo. Geometria centralizada x/y; margens mínimas simétricas 9px em 390 e 11px em 1440; texto dentro do miolo, sem overflow, zero pageerrors. Capturas `pp-card-390.png` e `pp-card-1440.png` na cópia isolada. Reteste após ajuste de fonte numérica PASS. Limitação: cenário FG simulado; não confirma valor específico do print de Pedra. Repetir somente após integração com as outras frentes visuais ou teste físico autorizado.
