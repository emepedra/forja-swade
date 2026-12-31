> Registro histórico importado da candidata local mesa-pirata-core-rebuild (31/12/2026, HEAD 41c95da). As seções registram etapas cronológicas, não capacidades simultaneamente aprovadas. Arquivos de código e comandos citados referem-se à candidata, não necessariamente à branch mesa-pirata. Nenhum novo teste, instalação ou deploy foi executado neste PR.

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

## Prova física — FG 5.1.20 / SWADE 5.20.5
Diagnóstico host-only separado, executado na campanha descartável. Três relatórios locais de leitura; nenhuma alteração de código da extensão principal nem envio ao navegador.
- APIs de FOW, sight, line-of-sight, line-of-effect, owner, vision e manual visibility presentes. Mapa sintético 700×500, grid 50, offset 0,0, máscara manual desabilitada.
- Token aliado A em (-175,25): FOW 67 bytes, polígono em CSV float delimitado por `|`, seis pares, limites aproximadamente x=-351..0 e y=-251..251. A API de sight retornou apenas aliado B, não os dois inimigos além da parede.
- Movimento nativo até cerca de (-3.1,-175): FOW 78 bytes, sete pares; parede bloqueou travessia. Aliado B continuou sendo único token da lista.
- Para testar a perspectiva realmente oposta, desabilitamos temporariamente LoS, deslocamos A para (196.9,-175) e reativamos LoS. FOW 70 bytes, seis pares, x≈-12.5..351, outro lado. Como houve toggle de LoS, isto NÃO prova se a API conserva exploração histórica em movimento contínuo. A visão geométrica passou a listar os dois inimigos (inclusive o oculto manualmente); aliado B deixou de aparecer. O inimigo oculto tinha CT tokenvis=0 e isVisible (false,false); o visível tinha CT tokenvis=1 e setting nil. Portanto filtrar por ambos, nunca por sight sozinho.
- O segundo retorno de visibilidade manual se mantém relevante; o primeiro mudou conforme seleção/preview do GM, não equivale à perspectiva de A. Ambos os observadores eram NPCs aliados sem proprietário, não PCs autenticados. Falta validar ownership, iluminação e preenchimento/holes múltiplos em cliente real.
- O formato CSV float é evidência positiva suficiente para prototipar parser conservador, mas não prova o framebuffer, máscara global ou iluminação corrente. O mapa do jogador permanece bloqueado até essas verificações.
