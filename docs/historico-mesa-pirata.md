# Mesa Pirata | Histórico de decisões

> **Spoilers da campanha.** Este documento é para quem trabalha na interface. O conteúdo inclui uma surpresa para o mestre e os jogadores.

## Onde retomar

**27/12/2026 · Entrevista de direção de arte · Decisões 01 a 06 registradas**

Pedra quer definir a experiência antes de alterar o site. A próxima pergunta é a 07, sobre a composição da ficha no celular. Faça uma pergunta por vez, em português, e espere a resposta. As decisões deste documento descrevem o que se pretende construir. A interface temática ainda não foi implementada.

Para continuar em outra ferramenta, use a branch `mesa-pirata` de `emepedra/forja-swade`. Antes de editar, confira a versão mais recente deste arquivo e as mudanças de outras frentes. Acrescente as decisões com data e número, atualize o ponto de retomada e preserve a sequência das revisões. Quando uma escolha mudar, indique qual entrada ela substitui. Diferencie respostas de Pedra, sugestões das IAs e resultados testados.

## 27/12/2026 · Direção artística

### 01 — Dois ambientes sob a luz do dia

**Decisão de Pedra.** Trocar o visual neutro por pirataria marítima de 1710. A luz do dia é essencial. A madeira deve parecer exposta ao sol, com pregos visíveis e sinais de uso. Evitar uma paleta predominantemente escura.

- **Personagens** corresponde à pirataria crua. A sensação é estar a bordo e manusear objetos usados pela tripulação.
- **Navios** corresponde ao alto-mar. Mar, luz e embarcação dão o tom da tela. A vista do oceano ganha destaque aqui.

**Referências de materiais sugeridas.** Tábuas claras, ferro gasto, corda de cânhamo, couro, lona e papel artesanal. Para Navios, experimentar espuma branca, mar azul-turquesa e instrumentos de latão. A paleta exata continua aberta.

### 02 — Uma ilustração de RPG com base histórica

**Direção aprovada.** Misturar realismo histórico, realismo estilizado e pintura digital. Usar formas e proporções de época nos objetos e embarcações, cores e iluminação expressivas e acabamento de ilustração de livro de RPG. A história determina o que pode existir na cena. A pintura determina como isso aparece na tela.

**Ideias para avaliar.** Dados poliédricos ilustrados para os atributos, gravuras para as vantagens, símbolos para as complicações e dobrões para a riqueza. Nenhum desses elementos individuais foi fechado.

### 03 — Duas versões de cada elemento

**Decisão de Pedra.** A primeira sessão parte da pirataria histórica. Tudo que faz parte do mundo apresentado aos jogadores deve ser plausível em 1710. Depois de um acontecimento da campanha, a mesa passa para alta fantasia marítima. Preparar as duas versões de Personagens e Navios. A data e a causa narrativa da mudança continuam desconhecidas.

A versão inicial deve preservar a surpresa. Pedra participa como jogador e quer surpreender também o mestre com o recurso. O mestre decide quando ativá-lo. Pedra autorizou registrar a revelação neste repositório público. Essa autorização diz respeito ao histórico. Manter credenciais, fichas reais, convites, manual privado e dados da campanha fora do Git.

**Questão de produto em aberto.** A Forja já tem poderes, origens arcanas e raças fantásticas. Definir com Pedra o que ficará visível na fase histórica antes de mudar o catálogo. Preservar os dados existentes e evitar mudar as regras por uma escolha de aparência.

### 04 — O papel queima do centro para as bordas

**Decisão de Pedra.** O mestre terá um botão para disparar uma transição cinematográfica. Um brilho nasce no centro da página. A borda avança de forma irregular, como papel queimando de dentro para fora. A região já atravessada mostra imediatamente a arte fantástica, enquanto a região externa ainda exibe a versão histórica. A transformação continua até cobrir a ficha inteira.

O efeito precisa funcionar em celular e desktop. Manter a ficha, as escolhas, o inventário e o navio durante a troca de tema.

**Sugestões pendentes.** Brasas, partículas, cor do brilho, duração, prévia exclusiva do mestre e confirmação antes de disparar. Ainda faltam decisões sobre a apresentação em Navios e uma alternativa com movimento reduzido.

### 05 — Revelação ao vivo e na próxima abertura

**Decisão de Pedra.** Quem estiver com a ficha aberta acompanha a mudança ao vivo quando o mestre ativar o efeito. Quem não estiver presente vê a transformação ao abrir a ficha pela primeira vez depois da ativação. Depois de assistir, entra diretamente na versão fantástica nas visitas seguintes.

**Exemplo de uso.** O mestre pede que todos peguem as fichas. Uma pessoa acompanha pelo celular, outra pelo computador. Ambas veem a transformação naquele momento. Uma terceira pessoa que faltou à sessão recebe a mesma revelação quando voltar.

**Implicações técnicas a validar.** Distinguir a fase compartilhada da campanha do registro individual de quem já assistiu. Verificar a autorização do mestre no servidor. Definir o que acontece se uma pessoa estiver com dois dispositivos abertos, perder a conexão no meio do efeito ou estiver consultando Navios. O mecanismo de sincronização ainda não foi escolhido.

### 06 — Painel de aventureiro sobre uma mesa de madeira

**Decisão de Pedra.** Usar a opção D com a base da A. A composição parte de uma mesa de tábuas pregadas, iluminada pelo sol, com uma folha artesanal clara como superfície de leitura. Os elementos da ficha ganham materiais próprios para dar a sensação de um painel de aventureiro de RPG.

A proposta aceita combina retrato em moldura de madeira, atributos em placas metálicas, vantagens em cartas ilustradas, inventário em couro e informações pessoais em papel. No celular, reorganizar esses materiais na vertical e manter campos e botões legíveis. A posição de cada peça ainda será definida.

## Contexto técnico para as outras frentes

- **Base conferida** em `9c65a09` (v0.8.3), antes deste histórico. A edição da campanha fica em `mesa-pirata`. Preservar a `main` e o site publicado. Esta etapa não inclui deploy.
- **Arquivos** — [index.html](../index.html) contém a aplicação autônoma. Para Navios, editar [panel.css](../naval/panel.css) e [panel.js](../naval/panel.js) e rodar `node naval/build.cjs`. O build regenera os blocos navais no HTML.
- **Design** — a integração de design identificada na Central de APIs do Atlas é [Penpot](https://help.penpot.app/technical-guide/integration/). A Central informou que o provedor está ativo. Não houve desenho nem envio de dados ao Penpot nesta etapa. O [DesignLang MCP](../design/README.md) da Forja é uma ferramenta separada. O [retrato atual](../design/DESIGN.md) e os [tokens](../design/design-tokens.json) documentam a interface anterior. A nova direção ainda não tem cores ou componentes finais.
- **Usabilidade** — em 390 × 844, a ficha original começava recolhida, os controles ocupavam grande parte da altura e os nós do mapa ficavam minúsculos. Uma cópia experimental local, fora desta branch, separou Ficha, Catálogo, Mapa e Navios, ampliou controles e testou zoom por pinça e atalhos navais. O teste de toque em 320 × 568 após arrastar o mapa ficou pendente. A navegação experimental ainda precisa ser avaliada com Pedra. Não pressupor que o protótipo está no GitHub.
- **Verificação para futuras mudanças** — usar Node 24 e `npm test`. As instruções do [diretório de design](../design/README.md) cobrem as dependências e o Axe. Conferir edição, rolagem, filtros, zoom, compras, alternância de telas e persistência em celular e desktop. Distinguir simulação de toque, aparelho físico e teste com a mesa conectada.

## Próxima pergunta proposta · 07

Ao abrir a ficha no celular durante a sessão, o que precisa estar à mão antes de rolar a tela? Decidir essa prioridade antes de desenhar o topo da ficha.
