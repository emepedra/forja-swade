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

## v0.6.7
Removido o botão Ver caminho de requisitos dos nós. A busca continua permitindo revelar cadeias de dependência.

Animação de abertura/recolhimento com transição simultânea de caixa, nós e câmera; respeita redução de movimento. Faixa superior inteira recolhe o nó. Catálogo de equipamentos com cabeçalho compacto e ordenação por custo e nome nos dois sentidos.

Ficha lateral com cabeçalhos maiores e área clicável, expansão/recolhimento de 180 ms (redução de movimento respeitada) e menos texto repetido.
Raça sob o nome do personagem, estágio e barra de progressão à direita do nome, liberando espaço na ficha lateral.
História do personagem oculta na ficha, dados previamente preenchidos preservados na importação/exportação.
Estatísticas uniformes em cartões com descrição sob demanda e sem texto explicativo redundante no rodapé.
Painel de ficha redimensionável e recolhível por barra lateral, empurra o mapa em vez de sobrepor. Largura persistente e cartões em grades adaptativas.
Equipamentos e recursos reorganizados: fundos extras, saldo, inventário, gastos e armadura em cartões responsivos; observações recolhidas.
Hover em cartões inteiros de atributos/perícias e nos saldos de atributos, perícias e complicações.
Distribuição responsiva balanceada dos cartões: calcula a capacidade da largura disponível e divide as linhas em grupos de tamanho semelhante; cada linha ocupa toda a largura.
Câmera ancorada ao nó editado nas reorganizações do mapa compacto, preservando a posição na tela e o zoom. Se o nó desaparecer, a câmera mantém a região do vizinho mais próximo.
Origem Arcana inicia sem seleção, opções em cartões e seleção removível. Complicações, vantagens e poderes aprendidos em cartões com hover e remoção. Poderes escolhidos exclusivamente no mapa; manifestações ocultas.
Categorias do mapa com hover explicativo e acesso por foco; Poderes na extrema esquerda, Complicações na extrema direita.

## v0.6.8
Catálogo de equipamentos simplificado: nome, preço e ação Comprar sem borda; informações mecânicas e notas factuais no hover/foco de todo o cartão. Compra em dois passos com quantidade, atalhos e confirmação condicionada ao saldo.
Alternador experimental de visualização: Colunas, Ilhas (três categorias por linha), Trilha (camadas de dependência e estágio) e Foco (escolhidos, disponíveis e alcançáveis). As regras e ficha são compartilhadas entre modos.
Clique no nó abre visão de relações: requisitos anteriores por estágio, condições da ficha, item central, desbloqueios do mesmo estágio nas laterais e futuros abaixo. Modos com hover e filtros de estágio em caixas diretas; zoom e guia reorganizados.
Busca destaca sem reorganizar os nós; guia de sete etapas expansível no cabeçalho e navegável horizontalmente em telas estreitas; filtros em duas linhas e ações de expandir/recolher toda a ficha.
Linhas de dependência mascaradas nas áreas internas de nós e condições da ficha, inclusive nós esmaecidos.
Incompatibilidades de criação são relações vermelhas bidirecionais na visão de relações; a escolha de uma bloqueia a outra. Busca com X para limpar mantendo a câmera e a disposição.
Cartões da ficha: amarelo fosco para concessões raciais fixas, vermelho discreto para complicações escolhidas e verde discreto para vantagens escolhidas.

## v0.6.9
Filtros do mapa e modo de visualização persistem no navegador. Criação de nova ficha usa diálogo de confirmação da Forja, sem alerta nativo.

## v0.7.0
Exportação XML para Fantasy Grounds Unity (SavageWorlds) com atributos, perícias, vantagens, complicações, origem arcana, poderes, moedas e inventário. JSON continua sendo a opção para reimportação na Forja.

## v0.7.1
Clique abre cartão no mapa; Focar abre a árvore de relações. Subexpansões independentes preservam o foco e o zoom.
Controles Recolher, Focar e Descrição integral mais visíveis; requisitos acima do nome; cursor grab/grabbing ao mover mapa.

## v0.7.2
Filtro de disponibilidade simula complicações adicionais até quatro pontos na criação, ligado por padrão e persistente. Não altera a ficha nem habilita compra antes dos requisitos reais.

## v0.7.3
Configuração de campanha padrão: Cura passa a Experiente, regra opcional Cura Rápida ativa e regra opcional Riqueza ao finalizar a criação. O saldo de criação não é transferido; Riqueza inicial vem de Pobreza/Rico/Podre de Rico e Fama altera rolagens. Compras em jogo registram o resultado definido pela mesa. Regras padrão continuam disponíveis antes de finalizar.

## v0.7.4
Riqueza aparece ao lado dos atributos desde a criação, automaticamente calculada e sem controles diretos. Não consome pontos de atributo. Em jogo aplica apenas os resultados de compra e as mudanças das vantagens/complicações relevantes.

## v0.7.5
- Pobreza e Rico/Podre de Rico são mutuamente incompatíveis; a seleção, a simulação, as relações do mapa e a validação usam a mesma regra. Fichas antigas recebem um aviso sem apagar escolhas.

## MESA PIRATA AGGHHHH — v0.8.1

- Aba **Navios**: painel coletivo, seis modelos, 21 melhorias, 13 especialistas, CP, ferimentos, moral, reparos e economia. Um navio por campanha, todos os jogadores autorizados podem editar o estado de bordo; ferimentos pessoais são somente leitura no painel naval.
- Google Auth: solicitação de acesso, aprovação/revogação por proprietário ou mestre, promoção a mestre apenas pelo proprietário. Manual da mesa é conteúdo privado autenticado, fora do HTML e GitHub.
- Realtime Database + Cloud Storage. Dados, permissões, imagens e configuração privada isolados do Tabletop e dos outros apps. O link curto redireciona ao domínio principal.
- Catálogo: `node naval/sync-catalog.cjs <snapshot-json-do-doc> naval/catalog.json`; `node naval/build.cjs` gera a edição pública, `--local` também atualiza a edição privada. Nunca versionar snapshot original ou manual.
- Testes: `npm test`; use `npm run stage` após instalar dependências; emuladores no projeto demo. O teste browser usa CDP em Chrome headless porta 9333 + staging HTTP na porta 8383 e contas fictícias. O arquivo `tests/naval-access-browser.cjs` verifica aprovações, revogação, compartilhamento, uploads e concorrência.
- **Deploy:** o repo público no GitHub não é a origem do deploy Firebase. A branch mesa-pirata isola as mudanças do Pages. Não substituir as regras inteiras do projeto: mesclar apenas o namespace `forjaNaval` nas regras RTDB vigentes e manter outros apps intactos; o Storage exige Blaze. Arquivos locais de configuração, regras de produção mescladas, artefatos e dados privados são ignorados pela versão.
- Sincronização do Google Doc: PR revisável para o catálogo, sem publicação automática. Mudanças em redação, enumerações, limites ausentes e divergências precisam de revisão.

## v0.8.2
- Rota amigável `/navios/nome-do-navio`, baseada no nome atual; links legados continuam válidos. O navio canônico é resolvido depois da autenticação. Hospedagem Firebase reescreve `/navios/**` para `index.html` e o domínio curto preserva o caminho.

## v0.8.3
- Autenticação Google no celular ajustada para a mesma origem na Mesa Pirata.

### Prévia de compartilhamento do navio

A página `/navios/going-merry` tem metadados Open Graph e uma miniatura JPEG de 600 × 315. Apenas o nome e a miniatura são públicos; a sessão normal e o controle de acesso permanecem intactos. O HTML da raiz não tem esses metadados. A imagem original, URLs privadas do Storage e dados do navio/personagens nunca entram no repositório.

A imagem e o arquivo `meta.json` (`name` e `slug`) ficam em `.firebase-prod/ship-preview/`, ignorado pelo Git; `thumbnail.jpg` é uma cópia reduzida da foto autorizada. `node naval/stage.cjs` gera `navio-preview.html` e o JPEG com hash. A configuração de produção deve reescrever apenas o caminho exato `/navios/<slug>` para `/navio-preview.html` antes do wildcard. Ao trocar o retrato ou nome, atualizar a miniatura e o slug no staging/Hosting; esta implementação estática não atualiza automaticamente pela edição da ficha. Isso evita custos de uma função de servidor exclusiva para a prévia.

## v0.9.0
- Ferimentos da ficha vinculada ficam na mesa: cada aparelho soma a própria mudança, e a ficha recebe o total do Firebase. Um celular com valor antigo não apaga mais o que o mestre fez. Sem conexão, os botões de ferimento ficam desativados.
- Mestre e dono da mesa podem alterar os ferimentos de qualquer jogador (regra nova).
- Ficha inteira guardada na conta, a mesma no celular e no computador, com versões para restaurar. O mestre edita todas em "Fichas da mesa" ([docs/ficha-sincronizada.md](docs/ficha-sincronizada.md)).
- Benes, fadiga, condições e Pontos de Poder na ficha.
- Fantasy Grounds: exportar e importar personagens sem arquivo, e a ficha inteira junto nos dois sentidos, restrito à sala de teste. Uso, limites e passos para a campanha em [naval/fg/LEIA-ME.md](naval/fg/LEIA-ME.md).
- Criação guiada, com verificador de regras ([docs/regras-criacao.md](docs/regras-criacao.md)) e trilhas com todas as vantagens.
- Modo ação: alvo e rolagem pelo site, com os dados no Fantasy Grounds do mestre.

Estado de cada item e próximos passos em [docs/plano-mesa-pirata.md](docs/plano-mesa-pirata.md).
