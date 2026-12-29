# Fase 10 • Auditoria visual • 29/12/2026

Candidato local da branch agy/faxina-css-js-20261228, base 06091bb. Executor Codex no PC Windows. Sem publicação. **Aceite visual pendente.**

SHA256 de index.html gerado por node naval/build.cjs

    848cf9d23492b603c97cf963f4d4bb2f32578e4dd876267260a1529b29523263

## D-F10-20261229 • Escopo autorizado por Pedra via Agy

Implementação local do pedido de 29/12. O cabeçalho do login continua restrito ao login. Sem blur, conversão de imagens ou alteração de versão.

1. Rodapé oculto no tema da mesa.
2. Atributos em coluna no celular, espaço para perícias no desktop, rótulos inteiros e Abalado menor.
3. Grade de 13 por 13 com trilhas de mínimo zero, dicas alinhadas e botões de pergaminho. As regras de botões genéricos de diálogo excluem a grade.
4. Alerta de erro e motivos de recusa em fundo opaco.
5. Faixas de criação com margens internas maiores e etapa ativa centralizada no celular.
6. Guia rápido em camada fixa com rolagem própria.
7. Acabamento sépia em Navios, Glossário, ficha e criação. Suprimentos usa o mesmo fluxo vertical dos demais indicadores.
8. Foto e campos de identidade agrupados, empilhados no celular.
9. O cartão de PP usa o valor e os controles nativos. Quando o tema ou os poderes pedem o anel e o recurso está ausente, mostra um traço sem inventar saldo.
10. Trilhas preserva a abertura manual do resumo entre renderizações móveis e ignora a abertura herdada do desktop. Categoria ocupa uma linha e Saldo volta ao fluxo.

## Evidências de 29/12/2026 • Codex • PC Windows • candidato acima

- T-F10-BUILD. node naval/build.cjs seguido de node naval/build.cjs --check terminou com código 0. Repetir após alterar fontes.
- T-F10-NODE. Com NODE_OPTIONS=--test-isolation=none, node --test tests/*.test.cjs passou em 417 de 417, sem falhas, cancelamentos ou testes ignorados. Primeira rodada também passou. Reteste motivado pelos ajustes de Suprimentos e das regras de diálogo. Node 26.15.1 disponível no PATH. Repetir em Node 24 para confirmar o ambiente de referência.
- T-F10-VIS. Playwright convencional bloqueado por EPERM. Chromium headless em processo único via CDP falhou ao navegar para o arquivo e ao capturar imagem (Mojo, acesso negado). Firebase CLI e Java ausentes no PATH. Sem validação de ponta a ponta, celular físico ou FG.
- T-F10-GRADE. Reprodução isolada com os estilos de index.html via setContent, body com data-tema-mesa=true, dialog#mg aberto, .mg-board com 169 button.mg-cell.friend desabilitados e footer. Na primeira medição, o estilo global de desabilitado substituiu o verde por rgb(217,199,170). Após excluir #mg dessas regras, a sessão caiu durante a série. Na repetição completa, o último aliado ficou rgb(159,199,139) e o footer com display none em todos os casos. Medição com getBoundingClientRect, tolerância inferior a 1 px para diferença entre lados e para bordas direita e inferior. Altura de viewport 844 px.

| Largura | Lado Histórico | Lado Fantasia | Quadradas e sem corte à direita ou abaixo por tema |
|---|---:|---:|---:|
| 390 | 321,11 | 315,20 | 169 |
| 430 | 349,15 | 349,15 | 169 |
| 686 | 349,15 | 349,15 | 169 |
| 1440 | 516,14 | 516,14 | 169 |

Repetir no aplicativo completo com navegador liberado. Antes de merge ou deploy, comparar antes/depois com referências aprovadas nos quatro tamanhos e dois temas, testar criação, trilhas, ficha e e2e, conferir legibilidade, controles, assets e funções conforme criterios-aceite-visual.md. As medidas isoladas não comprovam esses critérios.
