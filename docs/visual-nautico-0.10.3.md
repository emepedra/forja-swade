# Tema náutico — versão visual 0.10.3 (28/12/2026)

Integração reversível da interface da Mesa Pirata, construída sobre a versão 0.10.2. O tema não altera regras de criação, orçamento, compras de vantagens, sincronização da ficha ou catálogo. O botão "Abrir ficha completa" fica ausente na criação; consulta e arquivos avançados continuam acessíveis nos fluxos próprios.

- Criação e Level Up: resumo e atributos à esquerda, uma família por vez no centro, patamares e nós reais em cards; painel de detalhes à direita. Em tela estreita, o fluxo permanece de uma coluna e o detalhe abre abaixo. As cordas representam somente pré-requisitos reais, roteadas sem atravessar cards. Meta, pré-requisitos anteriores, alternativas e estados recebem indicação própria.
- Personagem em jogo: identidade, retrato, recursos essenciais, estatísticas, ações e consulta em hierarquia compacta; exportação Fantasy Grounds e funções existentes preservadas. A foto adicionada na criação usa a mesma referência em jogo, com atualização entre sessões autorizadas.
- Barra superior compacta: marca, tabs e ações de arquivo/tela cheia, sem barra de prévia, personagem fictício ou seletor de fase. Tema histórico por padrão; fantasia decorre da liberação existente do mestre e só fica visível ao membro autorizado da mesa conectada. Revoque o acesso e o cliente retorna ao histórico.
- Navio e Mestre: tratamento visual em CSS sobre a estrutura funcional existente; a maquete independente de Mestre não faz parte desta publicação.
- Assets-modelo Gemini: 14 arquivos selecionados de módulos náuticos (madeira, papel, metal, gravuras, corda, fichas e cenários). Imagens originais copiadas, não alteradas; servidas localmente no Hosting, sem dependências externas. Sem texto ou regras de campanha incorporados nos assets.
- Regras RTDB: a base de 0.10.2 permanece intacta, exceto os dois validadores específicos dos caminhos de retrato em rooms/$room/players/$uid/portrait e sheets/$room/$uid/fields/portrait. Mais informações: [retrato do personagem](retrato-personagem.md).
- Reversão: restaurar módulos de interface (personagem/trilhas.js, criacao.js, em-jogo.js, CSS tema; naval/panel.js para remover ligação de tema e build/stage), regenerar index e Hosting da versão anterior. Não é necessário apagar dados ou retratos existentes. Regras de segurança atuais não devem ser substituídas por regras antigas.

## Evidência do candidato integrado antes do empacotamento final
- 173/173 testes Node.
- Chromium 390 e 1440: navegação por famílias, meta, escolha de vantagem, exportação e arquivos avançados, consulta/retorno à criação, sem dados ou controles demo.
- 360/390/1024/1280/1440/1920: trilhas reais, seis viewports, sem cordas atravessando cartas; testes de unificação e metas.
- Emulator Auth/RTDB/Storage: liberação exclusiva do mestre, fantasia autorizada, retorno histórico após revogação, outsider negado e assets disponíveis.
- Retrato sintético: upload pré-nome, duas sessões 390/1440, troca, reload, formato inválido não sobrescreve, uso em jogo e revogação. Teste geral de acesso também passou.
- Build/stage regenerados sobre base 0.10.2 preservando configuração de Hosting, API de perfis, funções e regras existentes (dois deltas portrait).
