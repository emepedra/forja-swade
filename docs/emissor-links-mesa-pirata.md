# Emissor persistente de convite da Mesa Pirata (candidato, não publicar)

## Contrato e limites

Pedra solicitou acesso apenas por links (sem login Google na experiência da Mesa Pirata). O emissor é acrescentável e separado: não ativa provedores, não muda os outros aplicativos/projetos, não publica regras nem migra fichas reais. A integração frontend/rules é outra frente. Não há chave privada permanente; não se cria usuário arbitrário por parâmetro, nem se aceita um UID de cliente.

- Link: `https://mesa-pirata.web.app/#convite=<segredo>`; 32 bytes de entropia criptográfica (base64url canônico, 43 caracteres), gerados por operador. Fragmento não chega ao servidor do site; frontend deve extrair o valor, apagar o fragmento da URL com history.replaceState e enviar **apenas** POST JSON `{"convite":"..."}` ao endpoint HTTPS configurado. Nunca colocar segredo no query, path, analytics ou referer. Não adotar um campo de UID/role do frontend.
- Endpoint candidato `mesaPirataLinkIssuer`: 200 `{"token":"..."}`, 401 genérico para inválido/revogado, 429 limites, 503 erro genérico; `Cache-Control: no-store`, `Pragma: no-cache`, sem cookies ni logs de corpo/resposta/segredo/hash. HTTPS obrigatório no deployed function. CORS exato para `https://mesa-pirata.web.app` e origens extras explicitamente configuradas; localhost pode ser HTTP para ensaio; Tailscale somente HTTPS, hostname exato. CORS não é autenticação.
- Emissor busca hash SHA-256 do segredo (64 hex) em `forjaNaval/linkInvites/{hash}` com `{active:true,uid,role,createdAt,expiresAt?}`. Identidade fixa `mp-link-<32 hex>` não colide com contas preexistentes por projeto; não é derivada do dispositivo. O proprietário precisa coincidir com `forjaNaval/ownerLinkUid`; mestre usa `manager` e jogador `player`, exatamente o papel atual no grant `forjaNaval/access/{uid}.role`. Um papel diferente não eleva privilégio e também revoga a reutilização daquele convite com papel antigo, até emissão explícita.
- Custom token usa somente claim `mesaPirataLink:true` e UID fixo; não incorpora owner/manager/player como claims confiadas indefinidamente. Front usa `signInWithCustomToken`; Firebase Auth emite ID token; regras de RTDB/Storage precisam exigir sign_in_provider custom + claim e validar proprietário/grant vigentes em cada operação. A UI deve observar mudança de grant e encerrar estado local. Não apenas confiar no estado de Auth. A claim do emissor tem de ser impossível a usuários normais (somente runtime signer autorizado).
- A função faz leitura nas três rotas do namespace Mesa Pirata via instância Admin do RTDB com `databaseAuthVariableOverride:{uid:'__mesa_pirata_link_issuer'}`. Não lê outras raízes, nem usa dados de campanha. Não reutilizar instância Admin de assinatura para RTDB. O SDK Admin sem override teria acesso amplo: a restrição é defesa em profundidade, **não garantia de isolamento IAM por subtree**. Um runtime comprometido, com privilégios amplos, pode fugir dela; por isso a identidade dedicada e a revisão IAM são obrigatórias. Nunca dar amplo Owner/Editor.
- Rate limiter em memória por instância (12 pedidos/min por fonte, máximo global 120 pedidos/min, mapa limitado a 512 fontes), `minInstances:0`, `maxInstances:2`, `concurrency:10`, 256 MiB, timeout 10s. Requisições malformadas não fazem leitura nem assinatura; limite de corpo verificado antes do processamento de negócio, mas o parser da plataforma roda antes. IP usa a identificação que o framework disponibiliza, não header arbitrário. O limite é best-effort, reinicia com nova instância, não substitui proteção distribuída; CORS não bloqueia curl nem garante gasto zero.

## Patch das regras — aplicar somente em candidato isolado com responsáveis de regras e frontend

Não substituir o arquivo de regras inteiro, especialmente o Firebase compartilhado. A concessão ao emissor fica sob `forjaNaval` exclusivamente. Nenhuma regra de escrita para runtime; provisionador autorizado é separado. A condição existente de leitura de `access/$uid` deve ser **preservada** com OR adicional `auth != null && auth.uid === '__mesa_pirata_link_issuer'`; a leitura de pai não deve ser aberta a esse UID.

```json
"linkInvites": {
  ".read": false, ".write": false,
  "$digest": {
    ".read": "auth != null && auth.uid === '__mesa_pirata_link_issuer' && $digest.matches(/^[a-f0-9]{64}$/)",
    ".write": false
  }
},
"ownerLinkUid": {
  ".read": "auth != null && auth.uid === '__mesa_pirata_link_issuer'",
  ".write": false
}
```

Atenção: condições de rules no pai que autorizem leitura/escrita propagam para os filhos; conferir `forjaNaval` e `access` por completo, negar acesso de cliente aos hashes e não tornar ownerLinkUid legível/escrevível por toda conta. O UID reservado ao runtime nunca pode sair de um convite ou token emitido ao cliente. Se a regra de `access/$uid` aceitar escrita pelo mestre, ela não pode criar owner, elevar gerente ou escrever dados de outro aplicativo. O administrador de links futuro deve emitir/revogar por endpoint próprio autenticado e validado, não por escrita do cliente em `linkInvites`.

O desenvolvimento atual não inclui migração de identidades Google; quem já tem ficha vinculada a um UID antigo precisa de um plano explícito e reversível de mapeamento (não criar uma ficha duplicada nem alterar o vínculo automaticamente). A conta link é persistente em vários navegadores, mas cada navegador terá sua própria sessão Auth.

### Revogação e rotação

- Desativar `active` no registro impede novas autenticações daquele convite. Desativar link não invalida automaticamente ID token já emitido, cuja sessão pode continuar via refresh token.
- Revogar acesso de principal remove o grant/ownerLinkUid vigente, com regras consultando esse valor em cada operação. Assim mesmo uma sessão antiga não deve ler/escrever; revogar refresh tokens de UID quando autorizado. Não remover último owner sem recuperação previamente definida.
- Rotacionar convite mantendo UID exige política adicional se o antigo titular já estiver autenticado. Para invalidar sessões antigas sem apagar ficha, usar marcador privado por UID e comparar `auth.token.auth_time` com piso temporal nas regras, além de `revokeRefreshTokens(uid)`; o timestamp deve ser atualizado de forma atômica com a desativação/rotação. Testar concorrência de emissão/revogação. Esta política ainda não implementada em regras, não prometer logout imediato de toda sessão só por desativar um link.
- A autorização do emissor pode correr em paralelo à revogação; as regras sempre decidem no momento do uso. Verificar também Storage, downloads e caches do navegador para não prometer revogação retroativa de algo que já foi baixado.

## Provisionamento do dono, sem Google no cliente (somente operador autorizado)

`provision-owner.cjs` **não foi executado**. A ferramenta exige `--apply --out <arquivo-novo-privado>` e `MP_DATABASE_URL`. Usa a credencial de operador autorizada (ADC existente, nunca uma chave embutida no repositório), gera um UID e segredo, verifica que não há ownerLinkUid e grava atomicamente em `forjaNaval` um registro de convite e a identidade do owner. Não lê/escreve outras raízes. Se já houver um dono, a transação é recusada. Não usar isso para trocar proprietário ou migrar UID existente. O arquivo de saída é criado exclusivo (modo 0600 em POSIX; no Windows é necessário configurar ACL do diretório antes). O link nunca sai no stdout do script. Em caso de falha após confirmação no banco, a mensagem exige recuperação autorizada antes de nova tentativa, já que a identidade do proprietário não é recriada automaticamente.

Exemplo **para documentação**, não executar até Pedra aprovar infraestrutura e custo: a partir desta pasta, após configurar ADC e banco correto, `node provision-owner.cjs --apply --out caminho-privado-novo.txt`. Guardar o link em gerenciador de senhas, nunca em Git/logs e não em convite de grupo. Para mestre/jogador, futura operação autenticada valida que o solicitante é owner ou manager permitido pelo produto; só owner pode criar/remover managers, e nenhum deles deve gerar owner. Gerar link igualmente randômico, salvar hash e grant junto, devolver segredo uma única vez e jamais listar links existentes em claro. Revogar por referência opaca do convite (hash internamente) e, conforme finalidade, grant/refresh tokens. Em nenhuma operação confiar no papel declarado no corpo do pedido.

## Infraestrutura, permissões e custo (não habilitados)

- Criar configuração Firebase Functions em **codebase exclusiva** `mesa-pirata-links`, apontando para esta pasta, sem trocar outros codebases, targets do Hosting ou regras dos outros apps. Dependências declaradas; lockfile/versões de Functions e Admin ainda devem ser resolvidas/validadas antes de uma publicação. Não adicionar deploy automático, provider novo, banco novo, faturamento ou serviço ativo por esta entrega.
- Definir uma identidade runtime dedicada (não a conta compute/editor padrão) e uma identidade signer dedicada. Configurar `MP_RUNTIME_SA` para a conta de execução, `MP_SIGNER_EMAIL` para quem assina e `MP_DATABASE_URL` para o banco correto. Dar ao runtime apenas acesso necessário à leitura do RTDB (validar com emulador/regras override e conta de ensaio) e `iam.serviceAccounts.signBlob` no signer específico; se não houver papel customizado adequado, avaliar roles/iam.serviceAccountTokenCreator **no recurso signer**, não no projeto inteiro. Identidade de deploy precisa de actAs na conta runtime, separada da função de emissão. Verificar que não existem chaves de serviço persistentes. Não habilitar IAM por conta própria. SDK e IAM deverão ser testados com conta dedicada e emulador/ambiente de ensaio autorizado; RTDB IAM não tem concessão por subtree equivalente às rules.
- **Custo potencial:** Functions 2nd gen (execuções, CPU/memória mesmo em tentativas inválidas, rede/egress), build/container/armazenamento de artefatos, leituras do Realtime Database, Auth/assinaturas IAM e logs podem gerar custo. `minInstances:0` elimina instância quente reservada, não elimina cobranças; `maxInstances`/limites mitigam abuso, sem representar teto financeiro. Confirmar preços, região, alertas e quotas com a documentação/simulador oficial atual somente quando existir aprovação de ativação. O projeto já compartilhado não autoriza mudar faturamento ou afetar outros serviços. Não foram feitas chamadas HTTP cloud, alterações no IAM ou deploy.
- Cloud logs padrão podem registrar IP, caminho fixo, status, duração; código não registra corpo, hash nem token. Confirmar que middleware/proxy/APM não faz captura de requests/respostas. Se mecanismo de proteção distribuir rate limit futuro, não registrar IP bruto além do necessário e não usar hashes do segredo como chave dos logs.

## Evidência desta rodada

Base isolada 6b2d85f, contrato puro Node, sem Firebase Admin SDK em execução: `node --test contract.test.cjs` (8/8, zero skip, zero falhas) cobre canonicalidade do segredo, rejeição de escalada/UID informado, mesmo UID entre dispositivos, convite inválido/expirado/revogado, papel vigente/owner real, limitação local, HTTP e redação de erros. `index.cjs` e provisionador ainda precisam de ensaio no Functions/RTDB emulator, inclusive regra que prova que runtime não lê nada além de 3 caminhos, assinatura ADC/IAM e autorização cliente Storage/RTDB. Teste de contrato não prova segurança de deploy/infraestrutura, nem prova revogação de sessão já emitida.

**Não houve publicação, custo ativado, credencial lida, usuário real criado, banco alterado nem conta IAM habilitada.**
