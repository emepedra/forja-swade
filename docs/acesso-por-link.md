# Acesso por links individuais — Mesa Pirata v0.10.0

Decisão de Pedra em 28/12/2026: remover o login visível do Google da Mesa Pirata. O mestre entrega um link individual a cada pessoa. Nenhum provedor de autenticação global é habilitado ou desabilitado por este trabalho, e nenhuma identidade, sala ou dado antigo é apagado. Uma conta Google, uma identidade anônima ou uma identidade custom sem a reivindicação exclusiva da Mesa Pirata não dá acesso ao aplicativo.

## O formato
- `#acesso=<JWT custom token>`: token assinado por ambiente administrativo autorizado para o UID específico. Normalmente expira em até uma hora antes do primeiro uso. O navegador troca o token por uma sessão Firebase.
- `#convite=<43 caracteres base64url>`: convite persistente opcional; requer `accessEndpoint` configurado no objeto público `FORJA_NAVAL_FIREBASE`, com serviço real que receba POST JSON `{"convite":"..."}` e retorne `{"token":"..."}` sem cache. O endpoint não faz parte dos arquivos de frontend e não é inventado/fabricado. Se ausente, a troca falha de modo genérico.
- O fragmento é removido via History API antes de carregar a sessão Firebase. Token/segredo não é enviado na query, não é copiado para armazenamento local, logs ou mensagens de erro. O SDK persiste a sessão Firebase autorizada, não o convite ou token de troca. Colar o link no formulário também limpa imediatamente o campo. Se o navegador não puder remover o fragmento, o login automático não é efetuado.
- Links são credenciais de posse: compartilhar um link equivale a compartilhar a identidade. Não mandar o link a outras pessoas, não inserir em GitHub e não enviar prints mostrando o fragmento. O link da sala de navio continua sendo apenas uma rota, não concede autorização por si.

## Autorização
A regra RTDB verifica `auth.token.firebase.sign_in_provider === 'custom'`, `auth.token.mesaPirataLink === true` e a autorização: UID protegido `forjaNaval/ownerLinkUid` para o proprietário (mais `ownerReady: true` para indicação no site), ou `forjaNaval/access/$uid` com `role: manager|player`. O provisionamento é exclusivamente por Admin; registros de access devem ter `name`, `email: ""` (campo legado para manter o esquema) e `role`. O gerente pode revogar jogador, sem cadastrar UIDs novos; o proprietário pode também mudar papéis existentes. A ponte exige autorização de mestre ou dono e para se o papel for revogado. Os campos legados ownerEmail/ownerAlias permanecem protegidos e sem efeito de autorização na Mesa Pirata.

## Revogação e armazenamento
Remover o UID da allowlist RTDB corta o acesso a banco e telas durante a sessão. Cloud Storage não consulta essa allowlist RTDB: suas regras exigem a claim exclusiva e o provider custom. Revogar um convite exige também revogar o segredo do convite, desativar a identidade técnica, remover claim e revogar refresh tokens; ID tokens já expedidos podem durar até sua expiração. Links de download com tokens de acesso antigos precisam de revisão administrativa quando necessário. Não se alteram objetos ou regras de outros projetos.

## Validação sem produção
- `node --test tests/link-auth.test.cjs`: parser, bootstrap, consumo e tratamento de erro fictícios.
- `npm run test:emulator`: RTDB/Auth/Storage, owner e roles; usuário Google e usuário custom sem claim rejeitados; promoção e revogação. As suítes são sequenciais porque semeiam a mesma base fictícia.
- `npm run test:browser`: browser real com emuladores; seed fictício. 
- `npm run test:ficha` e `npm run test:e2e`: fixtures agora usam custom tokens exclusivamente para emulador.

Antes de publicar, é indispensável que a equipe de infraestrutura confirme o emissor autorizado e crie o UID do proprietário. Se o projeto publicado compartilhar infraestrutura com outros apps, mesclar apenas os escopos da Mesa Pirata. Nenhum deploy ou emissão de link real fez parte desta implementação local.

## Resultado da publicação 0.10.1

PR #31 aberto e versão publicada. Teste real de token e autorização do mestre aprovado; SHA-256 do pacote publicado confirmado. Permissão IAM de assinatura revogada, sem mudar providers globais. O link inicial é de ativação temporária, não o emissor definitivo de links reutilizáveis. Veja T-026 em [registro de testes](registro-testes.md). 
