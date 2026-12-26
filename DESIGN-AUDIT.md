# Conferência de design — Forja SWADE v0.6.0

Data: 2026-12-26. Referência: Guia de design do Atlas, versão de 25/12/2026 (20 regras). Aplicação sem substituir decisões explícitas do usuário.

## Referências consultadas (documentação e imagens oficiais, não sessões autenticadas)

- [D&D Beyond: criação de personagem](https://www.dndbeyond.com/posts/1059-how-to-create-your-first-dungeons-dragons): controles agrupados de ficha, ajuda opcional.
- [Obsidian Canvas](https://obsidian.md/canvas): cartões e conexões em canvas navegável.
- [Miro: mapa mental](https://help.miro.com/hc/pt-br/articles/360017730753-Mapa-mental) e [linhas de conexão](https://help.miro.com/hc/pt-br/articles/360017730733-Linhas-de-conex%C3%A3o): caixas, expansão, relações com direção explícita.

## Resultado por regra

| Regra | Resultado | Evidência |
|---|---|---|
| 1 | PASSOU | Removida a borda lateral decorativa da descrição; contornos dos blocos têm significado. |
| 2 | PASSOU | Atributos e perícias mostram dados e controles, descrições no hover; mantidos requisitos e orçamento. |
| 3 | PASSOU nos fluxos testados | Nó expandido no canvas; texto de poder abre no próprio catálogo. Teste de um único dialog aberto. |
| 4 | PASSOU | Ficha, Estágios, Enquadrar mapa, Salvar ficha em PDF; sem slogans na tarefa. |
| 5 | PASSOU | Removidos o painel Explorar nós, repetição de descrição na ficha e enfeites, conforme pedido. Funções preservadas. |
| 6 | PASSOU no fluxo revisado | Requisitos atendidos em texto simples; bloqueios identificados; cores e legenda representam estados, não promoção. |
| 7 | NÃO SE APLICA à carga remota | HTML e catálogo embutidos; nenhuma imagem externa. A expansão voluntária reorganiza o mapa. Rede lenta não testada. |
| 8 | PASSOU em mouse e teclado | Nó inteiro clicável e Enter abre expansão; ações individuais têm botões próprios. Toque físico não testado. |
| 9 | PASSOU na consulta de referência | Três produtos acima, por documentação oficial e exemplos visuais; não testados em sessões reais. |
| 10 | NÃO SE APLICA | Não há busca nem carregamento remoto assíncrono de catálogo. |
| 11 | PASSOU | Gradientes e brilho decorativo removidos; teste computado em CSS. |
| 12 | PASSOU no visual revisado | Ícones funcionais em caracteres simples (+, −, ×), sem emojis decorativos. |
| 13 | NÃO SE APLICA | Não existe indicador de presença ao vivo; estados são da ficha. |
| 14 | PASSOU | Sem etiqueta promocional; nome de categoria é informação contextual. |
| 15 | PASSOU em desktop simulado | Scroll externo oculto; scroll interno fino e espaço reservado. |
| 16 | PASSOU | Ações descrevem a operação; reinício de raça tem botão explícito, sem modal empilhado. |
| 17 | PASSOU parcialmente | Escala reduzida em controles, detalhes e textos auxiliares; interface grande e estreita conferida. |
| 18 | PASSOU no visual revisado | Pontuação simples; símbolos matemáticos/de RPG mantidos quando informativos. |
| 19 | PASSOU | Pontos, dados, requisitos, quantidade e saldos são calculados, sem métricas de marketing. |
| 20 | PASSOU | Atributos, perícias, filtros e os controles de seleção usam padrões consistentes dentro do tipo. |

## Verificação

38 verificações funcionais em Chromium headless, aprovadas. Foram inspecionadas capturas de desktop 1440×900 e viewport estreita 500×900. Não houve teste em aparelho físico nem sob rede lenta. O caso de tela estreita levou à compactação dos menus de arquivos e filtros, mantendo seus controles.

A expansão de cartão é uma mudança intencional provocada pelo clique. A interface mantém filtros combináveis, contornos de categorias, setas reais e discretas, guia retrátil, importação/exportação e saldo de ficha. Nenhum texto integral do manual foi incluído no site público.

