# Adaptador da Mesa Pirata

A aplicação chama `createApi()` (ou injeta `{config, emulator, accessEndpoint}`); não existe conta de desenvolvimento automática. A configuração Web autorizada é fornecida pelo integrador, não é uma credencial administrativa. Sem configuração, os serviços ficam indisponíveis. O cliente autentica no endpoint de perfis do mesmo site e estabelece sessão Firebase com token customizado.

## O que cada fonte prova

- **Quem pode entrar:** token customizado com claim da mesa, mais a leitura do marcador de proprietário (protegido pelas Rules) ou grant de jogador. O papel exibido não pode ser escolhido no payload. A lista pública não informa se um jogador tem PIN. O perfil do mestre já existe. Cadastro com PIN faz duas operações: cria o perfil aberto e tenta protegê-lo. Se a segunda falhar, a resposta identifica o perfil criado e orienta proteger sem cadastrar de novo.
- **Qual sala:** `forjaNaval/campaignRoom`, consultada com autorização. A Firebase conectada não significa FG conectado. O heartbeat de sala precisa ser recente (15 segundos), com relógio compensado e sessão opaca.
- **Criação e edição:** `saveDraft` grava só no armazenamento deste navegador, separado por sala e UID. Limpar os dados do navegador remove rascunhos. `submitSheet` valida o motor e as liberações, compara a versão anterior em transação e publica o pedido. A ficha e o histórico são escritos juntos. O cartão exigido pela ponte só é criado **após** essa transação, sem redefinir recursos. Um cartão existente nunca é regravado por esta operação.
- **Prova de aplicação:** deve coincidir o ID do pedido, sessão, personagem e digest SHA-256 canônico dos campos. A escrita no banco e `fg/made` não constituem essa prova. Aponte o emissor real para a extensão candidata compatível; uma extensão que não produz esse recibo deixa o comando pendente.
- **Enquanto espera:** primeira criação sem versão anterior retorna ficha pendente, não ficha vazia editável. Na edição, a projeção anterior continua consultável, com `readOnly`. A última candidata arquivada só conta como confirmada se o recibo comprovar seu digest. Campos que mudam depois não passam a ser confirmados por um recibo antigo.
- **Recuperação:** para conferir um pedido existente sem repetir a mutação, use `recheckSheet({requestId})`. Na mudança de sessão do FG, pede nova verificação do **mesmo** personagem e conteúdo somente quando a ponte já reconheceu sua identidade. Não incrementa `asked`/`go` nem cria outro personagem. Se a identidade ainda não foi reconhecida, o mestre precisa verificar a ponte.
- **Progresso:** usa o motor canônico do personagem, revisão da ficha, concessão do mestre/teto do grupo, incremento unitário, histórico e recibo anterior. O servidor revalida a autorização e o novo recibo é indispensável. Cada escolha confirmada ocupa uma revisão. Perfil jogador não concede aprovação do mestre para remover uma Complicação Maior.
- **Ações de ficha e fim de turno:** só do catálogo real da ficha; o painel e o FG verificam a operação. O ID de sessão deve coincidir no pedido e no recibo nativo `done`. Pedido obsoleto, timeout ou desconexão não é sucesso. Reusar o mesmo `requestId` não deve disparar uma nova rolagem no mesmo aparelho. Dois aparelhos podem fazer pedidos distintos: o journal local e o bloqueio entre abas **não** são um ledger global.
- **Mapa:** a projeção antiga não prova a área revelada nem a visibilidade de todos os tokens. Não baixamos essa projeção para desenhar o mapa. Não há movimento livre, altura ou teleporte simulados. A capacidade de passar a vez pode ser informada separadamente da visibilidade.
- **Navio e mestre:** navio compartilhado da sala não implica embarque de jogador. NPC com descrição de função não implica assento exclusivo. Consultas a navio/personagens/perfis são suportadas; pedidos de embarque, ocupação concorrente, ações navais, liberações individuais e mutações de mestre sem endpoint autorizado continuam indisponíveis. Não use o transporte cliente para aplicar regras supostamente autoritativas em memória.

## Repetir as verificações

`node --test core-ui/tests/services*.test.mjs`: testes sintéticos de contrato. A prova que exige emuladores fica **pulada**, não aprovada, sem a opção explícita abaixo.

Para repetir a integração, use uma instalação local do Firebase CLI e Java 21 ou mais recente; não configure nenhum projeto real. Execute da raiz, em PowerShell, com navegador Chromium do Playwright instalado ou caminho local em `CHROME_PATH`:

~~~powershell
$env:CORE_SERVICES_DEMO = '1'
firebase emulators:exec --project demo-core-servicos --config firebase.local.json --only "auth,database" "node --test core-ui/tests/services-emulator.test.mjs"
~~~

O runner recusa outro projeto ou portas externas: Auth 9099, RTDB 9000, em 127.0.0.1. Usa Chromium, o SDK local e as Rules do checkout. O endpoint de emissão e o gravador de recibos são fixtures sintéticas, não uma campanha Fantasy Grounds real; testes da ponte/Lua complementam esta prova. A integração não substitui ensaio físico da extensão e da interface, nem autoriza publicação.
