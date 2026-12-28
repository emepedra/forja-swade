# Retrato do personagem

Pedido de Pedra em 28/12/2026: adicionar/trocar foto no primeiro passo da criação, mostrar na ficha em jogo e recuperar a mesma foto a partir da conta em outro aparelho. A imagem não deve depender do armazenamento local do aparelho.

## Comportamento
- O primeiro passo (Nome e conceito) mostra avatar ou iniciais e botão **Adicionar foto**. Depois de salvar, o botão vira **Trocar foto**. A ficha em jogo usa a mesma referência e oferece o mesmo controle. O cartão do navio e o painel do mestre podem mostrar o mesmo retrato.
- O seletor e compactador existentes são reaproveitados: JPEG, PNG, WebP ou GIF até 12 MB, redimensionados a 640 px (lado maior), convertidos para JPEG até 1 MB. Não se faz upload se a conta não estiver conectada/permitida ou se outra ficha da conta estiver selecionada. Uma foto de ficha nova pode ser salva antes de escrever o nome; não cria personagem no Fantasy Grounds.
- O arquivo vai para o Storage em `forjaNaval/<mediaKey>/<id>.jpg`, e a referência (não o conteúdo ou URL pública) é guardada em `forjaNaval/sheets/<room>/<UID>/fields/portrait`. O cartão em `rooms/<room>/players/<UID>/portrait` usa a referência do mesmo personagem ativo; não herda automaticamente foto de outro personagem. O caminho é validado como imagem JPEG do escopo da mesa.
- A leitura usa Firebase Storage autenticado (ID token do usuário apenas no cabeçalho HTTP) e cria um Blob URL em memória. Não chama getDownloadURL para novos retratos. As imagens são carregadas após reconectar/reabrir; seu conteúdo não é gravado em localStorage. O Blob URL é liberado ao desconectar, trocar de contexto ou perder autorização. Retratos legados dos cartões, se existirem, continuam legíveis.
- O histórico de campos da ficha preserva referências anteriores. Não elimina objetos anteriores por substituição, para não quebrar histórico/reversão.
- A exportação XML e o protocolo FG não incluem o arquivo da imagem; não há sincronização do retrato para o FG nesta entrega.
- A revogação da allowlist RTDB bloqueia a interface e invalida a leitura autorizada pela aplicação. As regras do Storage existentes exigem a claim custom da Mesa; tokens Firebase expedidos podem durar até sua expiração. Para bloquear também uso externo de um token já emitido, remover a claim, desativar credencial e revogar refresh tokens. Novos retratos não expõem URLs tokenizadas.

## Validação local
Windows, Node 24, Chromium 390/1440 e Auth/RTDB/Storage Emulator. Somente fotos sintéticas:
- primeiro upload ainda sem nome, referência confirmada no registro da ficha;
- segunda sessão em outro contexto recebe a imagem por download autenticado, sem novo upload;
- substituição atualiza as duas sessões e reload recupera a imagem nova;
- arquivo inválido mantém a referência anterior e exibe erro;
- modo em jogo mostra retrato e controle de troca;
- retirar autorização do perfil fecha a UI em ambas as sessões;
- nenhuma imagem/token de download pública foi salva no banco.

Teste reproduzível: gerar build/stage e executar `node tests/portrait-browser.cjs` sob Auth, RTDB e Storage Emulator. A execução real no Storage de produção e CORS nos domínios publicados ainda precisa de ensaio autorizado; não houve deploy ou upload real nesta entrega.
