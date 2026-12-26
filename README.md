# Forja SWADE

Protótipo independente de criador de personagens para Savage Worlds Edição Aventura. Não é produto oficial e não inclui o manual. A base contém nomes, pré-requisitos e relações mecânicas; consulte o livro original para descrições e exceções. Savage Worlds pertence a seus respectivos titulares.

- Abra `index.html` no navegador. Não há instalação, servidor ou API.
- `catalogo.json`: dados estruturados; `vantagens-complicacoes.mmd`: grafo Mermaid.
- Salvamento local no navegador; exportação JSON.
- As dez raças do livro-base estão disponíveis; atributos, perícias iniciais, vantagens/complicações raciais, limites e derivados aplicáveis entram automaticamente. Raças de cenário e efeitos situacionais exigem revisão do mestre. Equipamento e poderes são registrados manualmente.
- v0.2: guia inicial em sete passos; 16 verificações no Chrome.

- v0.3: seleção de raças, guia ampliado, descrições mecânicas das 223 entradas, espaçamento do mapa e importação local do manual Markdown sem envio a servidor. Arquivo integral do manual não integra este repositório.
- O site é independente e não afiliado à Pinnacle ou Retropunk. O catálogo é um auxílio de jogo, consulte sua edição do livro para regras e exceções.

## v0.4
Catálogo de equipamentos pessoais e poderes do livro-base, orçamento em moeda do cenário, quantidade e remoção, limite de poderes por Antecedente Arcano, seleção Novato e explicação detalhada dos três orçamentos. Dados são parâmetros de jogo; textos integrais são consultáveis após importação local do manual. Armadura do tronco usa o maior valor selecionado; itens de suplementos, veículos, efeitos situacionais e restrições do cenário são conferidos pelo mestre. Importação JSON versionada e ficha para impressão/PDF via navegador.

## v0.5.0
Fluxograma de categorias, estágios e dependências; ocultação dinâmica, busca que revela cadeia de requisitos e estágio central atualizado.


## v0.6.0
Famílias de pré-requisitos no fluxograma, conexões reais esmaecidas até a aquisição, cartões expansíveis no mapa, atributos compactos e perícias agrupadas. Conferência de design em DESIGN-AUDIT.md.


## v0.6.1
Caixa de detalhes com altura calculada pelo conteúdo, descrição integral em Markdown formatado e ação principal junto ao título. Sem rolagem interna no nó.


## v0.6.2
Glossário pesquisável com conceitos, atributos, perícias, condições, combate, equipamentos e poderes.


## v0.6.3
Validação automática dos requisitos do catálogo, incluindo alternativas OR de Ameaçador, Atirador e Tiro Mortal; entradas específicas para arma predileta e característica das vantagens lendárias. O estágio futuro continua apenas prévia. 54 testes funcionais.


## v0.6.4
Nomes de raças centralizados; seletor de estágio com setas e cinco segmentos (prévia, sem conceder progressos); nome editável no cabeçalho, narrativa em seção própria; perícias em cartões compactos por atributo, mantendo descrições sob demanda.

## v0.6.5
As seções do manual importado são salvas localmente no armazenamento do navegador e restauradas automaticamente ao abrir a página, inclusive após atualizações. O botão Manual local salvo permite trocar ou remover a cópia. Nenhum texto original é hospedado ou enviado; limpar os dados do site ou trocar de navegador exige nova importação.

## v0.6.6
Filtro compacto mantém vantagens alcançáveis com pontos restantes, distinguindo-as das selecionáveis. Simulação considera requisitos AND/OR, custo de atributos/perícias, limites raciais e orçamento de compra; outras vantagens e complicações faltantes continuam bloqueadas. Poderes no mapa têm grupo próprio, estágio, custo de conjuração, vagas e ação de aprender/remover, com caminho para Antecedente Arcano. Nome do personagem usa fonte do título.
