# Pesquisa técnica — Fog of War do Fantasy Grounds Unity

31/12/2026 — cinco frentes independentes: APIs oficiais, fóruns, extensões, formatos e alternativas de captura.

## Conclusões
- A [API Token atual](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996644662/Token) documenta `getFOW(token)` (string dos caminhos da névoa por token), `getTokensWithinSight(token,distance)` (tokens visíveis ao observador) e `hasLineOfSight(source,target)`. `isVisible(token)` se refere ao usuário corrente, não à perspectiva arbitrária; segundo retorno indica o ajuste de visibilidade do token.
- Não encontramos API pública que entregue os pixels renderizados da visão atual. [Image](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/2165473281/Image) e [imagecontrol](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996645070/imagecontrol) informam tamanho, grade, tokens e existência de máscara; não entregam o contorno da máscara global manual.
- A névoa explorada e a visão atual são conceitos distintos. A [discussão oficial sobre coordenadas em 4.6](https://www.fantasygrounds.com/forums/archive/index.php/t-83874.html) registra que paredes e luzes passaram a usar coordenadas da camada; FoW/LoS continuam world-space. O [XML histórico](https://www.fantasygrounds.com/forums/archive/index.php/t-70554.html) contém sequências de coordenadas decimais em token/fow/points; não comprova a gramática da string da API atual. Não alterar XML de campanha.
- [FoWEnhanced](https://forge.fantasygrounds.com/shop/items/224/view) e [discussão](https://www.fantasygrounds.com/forums/archive/index.php/t-70474.html) demonstram persistência por token; o formato mudou em 4.6. [Exportação DB](https://www.fantasygrounds.com/forums/archive/index.php/t-70559.html) é alternativa experimental para leitura local, não prova estado atual da engine.
- [TableLink](https://github.com/zaibach333/FantasyGroundsTableLink) confirma a arquitetura de companion web, mas não oferece mapas. O [MCP Bridge](https://forge.fantasygrounds.com/shop/items/3718/view) não comprova exportação do framebuffer. O [conversor uvtt2fgu](https://github.com/Imagix/uvtt2fgu) é antigo, trabalha com geometria estática e não implementa fog vivo.
- Gambiarra usada por jogadores: [segundo cliente do FG + OBS](https://www.reddit.com/r/FantasyGrounds/comments/x7t4g9/) e [relato posterior](https://www.reddit.com/r/FantasyGrounds/comments/1uip8jf/). [Guia oficial](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/2072641544/How%2Bto%2BOpen%2BMultiple%2BInstances%2Bof%2BFantasy%2BGrounds%2BUnity) orienta máximo de duas instâncias no mesmo ambiente. Uma captura de jogador autenticado preserva a renderização para aquela perspectiva, mas não resolve N perspectivas individuais. Não usar captura da janela GM. [Captura de janela OBS](https://obsproject.com/kb/window-capture-sources) ou [Windows Graphics Capture](https://learn.microsoft.com/en-us/windows/apps/develop/media-authoring-processing/screen-capture) são opções.
- [Visão compartilhada do grupo](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/3697541133) também altera permissão de movimento; não ligar como gambiarra sem decisão do mestre.

## Experimento autorizado (campanha descartável)
1. Provar presença e assinatura das quatro funções no FG 5.1.20.
2. Ler dois personagens em lados opostos de uma parede, dois aliados e dois inimigos (um oculto), sem escrever no banco.
3. Comparar strings e listas de visão antes/depois de mover cada personagem, abrir porta, mudar luz e revelar token. Conferir com visão nativa.
4. Verificar origem, dimensões, transformações, máscaras manuais e camadas GM-only. Distinguir área explorada de área atualmente visível.
5. Só liberar mapa ao jogador se a composição nativa for demonstrável. Gerar imagem separada no host, sem enviar bitmap bruto nem coordenadas de inimigos ocultos. Falhar fechado se a sessão, formato, máscara, propriedade ou geometria não for comprovada. A filtragem de tokens não substitui fog de pixels.
6. Se a API não entregar a visão de pixels necessária, avaliar streaming de cliente nativo isolado, com autorização explícita sobre visão comum ou perspectivas individuais.

Ainda não há fog web aprovado. Nenhuma conclusão deste relatório autoriza substituir a engine ou publicar uma aproximação como integração nativa.
