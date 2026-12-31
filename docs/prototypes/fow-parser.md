> Registro histórico importado da candidata local mesa-pirata-core-rebuild (31/12/2026, HEAD 41c95da). As seções registram etapas cronológicas, não capacidades simultaneamente aprovadas. Arquivos de código e comandos citados referem-se à candidata, não necessariamente à branch mesa-pirata. Nenhum novo teste, instalação ou deploy foi executado neste PR.

# Protótipo isolado: leitura conservadora da string FOW

**Não é código de produção. Não é máscara de pixels.** Nenhum módulo da interface, ponte, Firebase, campanha ou Fantasy Grounds importa este arquivo. `renderAuthorized` é sempre `false`, inclusive para entradas que passam.

## Evidência

Relatório de pesquisa e prova física: [core-fog-of-war-pesquisa.md](../superpowers/relatorios/core-fog-of-war-pesquisa.md). API oficial: [Token.getFOW](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996644662/Token).

Na campanha sintética de teste (FG 5.1.20, SWADE 5.20.5, imagem 700×500 centrada na origem, grade 50, máscara manual desativada), a API devolveu quatro formas distintas de um único caminho. As quatro strings literais foram copiadas somente das linhas `FOW_RAW_LUA_QUOTED` dos quatro tokens do mapa sintético, sem copiar identidades, caminhos absolutos, nomes, outros mapas ou registros. Elas estão na suíte de teste. Dois tokens deram string vazia.

As observações incluem valores negativos, o limite aproximado −350,9..350,9 e −250,9..250,9, a abreviação decimal `-.7`, pares de coordenadas ordenados e um `|` terminal. As dimensões não provam que a origem, escala ou polaridade sejam as mesmas em outros mapas. O limite dos caminhos ultrapassa por aproximadamente 0,9 as meias dimensões do bitmap, portanto o parser não faz clamp ao bitmap.

## Contrato

`parseFOW(raw)` recebe apenas uma string. Aceita a interseção estrita do formato observado com um subconjunto decimal e geométrico defensivo:

- `""` significa ausência de paths retornados; nunca mapa todo liberado.
- Um caminho não vazio precisa terminar em exatamente um `|`. Antes dele, apenas números separados por vírgulas, em pares (x,y), com pelo menos três pontos.
- Decimal opcionalmente negativo, incluindo `.7` e `-.7`. Sem sinais positivos, expoentes, espaços, letras, NaN/Infinity, notação hexadecimal, vírgula inicial/final ou token parcial.
- Limites conservadores escolhidos para este protótipo (não são limites documentados da engine): 16 KiB ASCII por entrada, 256 vértices, coordenadas em [−1.000.000, +1.000.000] e até seis casas decimais. A validação geométrica usa BigInt de escala fixa e custa O(n²) sob esse teto.
- Um caminho degenerado, com vértice repetido, cruzamento ou reversão sobre a própria aresta é ambíguo e recusado. A prova física só mostrou listas sem vértice inicial repetido; este protótipo não infere outras convenções de fechamento, preenchimento, orientação ou buracos.
- Múltiplos paths, inclusive um separador extra, são recusados integralmente: não há evidência da semântica de holes, união ou subtração.

Resultado reconhecido: `{ok:true,kind:'single-path-candidate',points:[{x,y},...],bounds:{minX,maxX,minY,maxY},renderAuthorized:false}`. Não altera ordem, origem, orientação, escala nem conteúdo. Vazio: `{ok:true,kind:'empty',points:[],bounds:null,renderAuthorized:false}`. Rejeição: `{ok:false,code,renderAuthorized:false}`, sem pontos parciais. Códigos: TYPE, TOO_LONG, MISSING_TERMINATOR, EMPTY_PATH, MULTIPLE_PATHS, PAIR_COUNT, TOO_MANY_VERTICES, COORDINATE, AMBIGUOUS_RING.

Um texto cortado sem `|` ou no meio de par é recusado. Um truncamento que ainda forme outra string válida não é detectável puramente pelo conteúdo; a completude precisa de transporte confiável/identidade da revisão. Este parser não autentica origem, personagem nem sessão.

## Verificação e limites

Executar isoladamente:

```powershell
node --test docs/prototypes/fow-parser.test.mjs
```

Os testes cobrem as quatro strings da prova física, vazio, número truncado e parcial, `|`, caminhos múltiplos, tipos inválidos, geometria ambígua, extremos e limites de complexidade. Todo erro retorna somente motivo, sem máscara parcial. A entrada aceita continua candidata, sem autorização de visualização.

A próxima prova depende de PCs autenticados em visões diferentes, movimento contínuo sem toggle de LoS, formato com múltiplos paths e buracos, luz/porta dinâmica, transformação/origem/camadas e máscara global manual. `Token.getTokensWithinSight` não basta para excluir tokens manualmente ocultos. O protótipo não supõe que FOW represente área atualmente visível, não implementa rasterização, não publica bitmap cru e não substitui a engine. O bloqueio atual do mapa permanece intacto.
