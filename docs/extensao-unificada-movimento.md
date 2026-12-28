# Extensão unificada Mesa Pirata — ensaio 0.9

A extensão oficial 0.8 de ficha/ações foi ampliada com o módulo de movimento já testado fisicamente em POC. A versão 0.9 ainda é **candidata de ensaio**, não uma publicação estável. O pacote único carrega `MesaPirataMovimento` antes de `MesaPirataPonte`; não é necessária uma segunda extensão. O servidor existente `naval/fg/ponte.cjs` monta `movimento.cjs` na mesma porta localhost **47841** (rotas separadas `/movimento/... ` para manter isolados os domínios). A ficha continua usando seu protocolo original. A POC histórica 0.1 (porta 47847) fica apenas como documentação/rollback; não ative as duas.

## Como testar no FG real, sem alterar a versão publicada do site

1. Desligue a ponte de POC antiga com `/mpmov off` se ainda estiver na extensão antiga. Abra o launcher do FG, desmarque a **Mesa Pirata - Movimento POC** separada e a extensão antiga, caso o arquivo seja mantido com outro nome. Faça backup antes de substituir o arquivo oficial. Instale somente a versão candidata da extensão oficial e selecione apenas **Mesa Pirata - Ponte com a Forja** na campanha fictícia.
2. Atualize a ponte local Node para o código unificado (incluindo `movimento.cjs` e `cliente-movimento.cjs`), mantendo o método de abertura da ponte e configurações autorizadas. Não troque o acesso ou a sala de produção para este ensaio.
3. No FG, somente `/ponte on` liga ficha e movimento. `/ponte off` para ambos. No painel habitual, confirme a sincronização de ficha. Se a ponte antiga não conhecer a rota de movimento, o Lua suspende esse domínio com uma mensagem de compatibilidade; as fichas permanecem sincronizadas.
4. Em terminal, dentro de `naval/fg`: `node cliente-movimento.cjs status`. O status retorna `capability:"movimento-v1"`, conexão, mapas e coordenadas dos PJs. O cliente usa localhost:47841, a mesma ponte habitual.
5. Em mapa fictício aberto, `$env:MP_CONFIRM='1'` e `node cliente-movimento.cjs move CT MAP X Y [CT_REFERENCIA]`. `place` posiciona PJ sem token, com asset do CT válido, sem duplicar; `measure CT MAP REF_CT` consulta a distância nativa. Confira o FG após o recibo. Não é permitido mover NPCs, enviar Lua genérico ou executar fora da máquina local.

A instalação da candidata e o teste físico de unificação ainda precisam ser coordenados. O teste físico anterior, documentado em `registro-testes-movimento.md`, validou as mesmas primitivas de posição e de distância no FG, mas com a POC separada. Aqui, a integração dos dois domínios em uma única extensão/servidor foi **simulada** com o Lua real executado via Fengari e HTTP.

## Regressão
- `node --test tests/movimento-unificado.test.cjs`: mesma ponte HTTP 47841 em produção, porta efêmera no teste; ficha continua viva enquanto cria dois tokens, desloca um e confirma distância; bloqueia comando obsoleto e externo; desligar para os dois pollings; compatibilidade com servidor antigo.
- `node --test tests/modo-acao.test.cjs tests/naval-fg.test.cjs`: preservação do comportamento preexistente.
- O .ext deve ser gerado com a estrutura `extension.xml` no nível raiz do arquivo ZIP, incluindo todos os scripts oficiais; não confundir com a POC antiga.

## Limites
O host pode ensaiar movimentação de PJs na mesa fictícia usando coordenadas da imagem e estado real do CT. Ainda não é autorização de jogador pelo aplicativo, nem aplica deslocamento restante, paredes, LOS ou custo de turnos. Não publicar nem expor a rota por Tailscale/Firebase enquanto essas regras não forem implementadas/revisadas. Nenhuma mudança no site HTML ou nas regras do Firebase é necessária para testar estas primitivas locais.

## Troca reversível preparada para a próxima sessão

Use o script `naval/fg/atualizar-extensao-unificada.ps1` **uma única vez** com o FG completamente fechado e autorização de instalação. Exemplo a partir da raiz da cópia:

    pwsh -NoProfile -File naval/fg/atualizar-extensao-unificada.ps1 -CandidatePath "<caminho do .ext candidato>" -ExpectedSha256 D2E7A06422A8714674A2115741144920E88227ED07D5E4E7795D2B1119BB2EA4 -Confirmar

O script verifica SHA e metadados, guarda backup fora de extensions, substitui somente `Mesa-Pirata-Ponte-0.4.ext` (o nome do arquivo é antigo, mas o XML atual é oficial 0.8) e arquiva `MesaPirataMovimentoPOC.ext`. Não altera a terceira extensão `Mesa-Pirata-Site-para-FG.ext`. Não encerra o FG nem a ponte, não modifica campanhas, não publica. Depois da cópia, atualize/reabra a ponte oficial com esta fonte na porta 47841 e encerre somente a POC 47847 se estiver ativa (sem encerrar a oficial enquanto houver sessão). Ao reabrir a campanha fictícia, marque apenas a extensão oficial e use `/ponte on`. Se precisar voltar à versão anterior, copie o backup oficial e a POC do diretório indicado de volta a extensions, antes de reabrir o FG, e use a ponte anterior.
