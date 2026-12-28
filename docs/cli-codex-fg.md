# Integração Fantasy Grounds para Stella

28/12/2026 · Codex · candidato local. Base informada por Pedra e Stella, 0.10.3 `7edbb65` com o delta do PR34 `5e432cd`. Sem Git neste ambiente. Nenhuma ação no FG real, em produção ou no repositório remoto.

**O mestre pode colocar, mover e medir no painel local.** O site do jogador continua com o modo ação existente. O painel usa a mesma conexão de eventos da ficha e o ciclo de consulta da extensão 0.9. A seleção para medir não troca o alvo de ataque. [Guia para Luiz](../naval/fg/LEIA-ME.md).

## Entrega

O [diff comparável](../naval/fg/codex-fg.patch) contém os 13 arquivos abaixo, relativo ao worktree com o overlay já aplicado. Preserva as terminações de linha recebidas. Para aplicar no PC, compare a base e os finais de linha antes ou copie os arquivos da lista. Não reaplique o PR34 sobre essa árvore.

- `naval/fg/ponte.cjs`
- `naval/fg/movimento.cjs`
- `naval/fg/painel.html`
- `naval/fg/painel.js`
- `naval/fg/ensaio.cjs`
- `naval/fg/LEIA-ME.md`
- `naval/fg/npcs.js`
- `naval/fg/extension/scripts/mesa_pirata_npc.lua`
- `naval/fg/extension/scripts/mesa_pirata_movimento.lua`
- `Abrir-Ponte-Mesa-Pirata.cmd`
- `naval/fg-movimento-ui.js`
- `tests/codex-fg-ponte.test.cjs`
- `tests/codex-fg-painel.test.cjs`

Artefatos fora do diff. Stella deve incluir este relatório na integração e manter o pacote e o patch como entregas locais separadas do código.

- `docs/cli-codex-fg.md`
- `naval/fg/codex-fg.patch` · SHA-256 `94fdc56936366805e31d30f7e2d0a12e47283a19c7c6f36014150d6c343ccbb9`
- [Mesa-Pirata-Ponte-0.9.ext](../naval/fg/Mesa-Pirata-Ponte-0.9.ext) · SHA-256 `091d29eaa2d340835004a7aa233f004b037f3ab808bc541002808b2e72a0fed9`. Mesma versão do PR34, conteúdo diferente. Conferir o hash. Não incluir a pasta histórica movimento-poc.

## Decisões de 28/12/2026

- FG-D01 · Pedra e Stella, pedido desta frente e D-039. Implementação candidata em `extension/`, `ponte.cjs` e painel. Uma extensão, porta 47841, `/ponte on` e `/ponte off`. A porta 47842 é do site opcional de ensaio.
- FG-D02 · Codex, adaptação de `referencia-campanha/` ao pedido. Candidata. Ensaio e campanha mutuamente exclusivos. Painel de campanha exige identidade proprietária por leitura de ownerReady sob as regras existentes, presença recente, nome digitado e releitura de campaignRoom. O nome é conferido pelo mestre, nunca enviado nem armazenado pelo painel. A confirmação não detecta troca de campanha no FG. Encerrar a ponte antes da troca. O proxy de senha e a promoção/ACK de exportação de fichas foram preservados.
- FG-D03 · Codex, escopo D-039. Candidata. Movimento restrito ao mestre local, sem gravar coordenadas no Firebase. O navegador usa o identificador efêmero do painel ativo, origem local, sessão da ponte pronta e presença recente. A autorização Firebase ocorre no painel. O processo local confia no PC do mestre e não verifica um token Firebase por comando. Não expor a porta na rede. Cliente de movimento por terminal desativado em campanha.
- FG-D04 · Codex, pedido de teste de aliados e inimigos. Transporte candidato em `npcs.js` e `mesa_pirata_npc.lua`. Persistência e seletor propostos para integração. A facção vai para o encontro na criação, preservando fichas já importadas e o padrão inimigo na ausência do campo. Uma extensão antiga pode ignorar o aliado e criar inimigo.

## Integração para Stella e Claude

1. Usar os arquivos da lista e o pacote conferido. O painel carrega `/fg-movimento-ui.js` via `ponte.cjs` e monta `ForjaFGMovimento.mount(root,es)` após abrir `/eventos`. A função devolvida desmonta os controles. O pacote do mestre precisa incluir também `naval/fg-movimento-ui.js`, Node 24, a configuração web e o SDK preparados pela equipe. Não transportar segredos. O launcher usa Node ao lado do arquivo, MESA_NODE ou PATH.
2. Não há alteração obrigatória no build do site, index ou regras para uso local. Para orientação ao mestre no site, a âncora sugerida é o indicador da ponte em `naval/mestre.js`. Abrir localhost só no PC da ponte. Não chamar a ponte pelo celular.
3. Para NPCs, acrescentar em `npcForm(sid,nid)` e no objeto `next` de `naval/mestre.js` um seletor `faction` com `friend` ou `foe`, independente de `wild`. Em `forjaNaval/master/$room/scenes/$scene/npcs/$npc/faction`, propor validação opcional `newData.isString() && (newData.val() === 'friend' || newData.val() === 'foe')`, mantendo autorização atual e rejeição de outros campos. Testar no emulador inclusive registro antigo sem campo, valor inválido e recusa a jogador. Não migrar dados. Sem esse complemento o fluxo atual do site cria inimigos.
4. Para movimento remoto futuro, a âncora de apresentação é `render()` de `naval/modo-acao.js`, junto de `extra`, após resolver `own` e `aimed`. Seria preciso um transporte autenticado com vínculo do jogador, confirmação do mestre, validação de turno e visibilidade individual. Não publicar o estado bruto da ponte. Não há rota remota nesta entrega.
5. Antes de promover, rodar a suíte com Fengari, `npm test`, `npm run test:ficha` e `npm run test:e2e` em ambiente preparado. Adaptar a fixture de navegador de referência a portas de emulador isoladas e conferir 390 × 844 e desktop, inclusive login, perda de conexão, painel e seletor de NPC.

## Evidências

Todos os resultados abaixo são de Codex em 28/12/2026 no Linux, Node 24.24.0, base e delta identificados acima. Motivo da regressão é a combinação de campanha, painel e movimento, com alterações de Lua. As provas comunicadas por Stella de 192/192 no PR34, distância física 3 → 2 e emulador do candidato de campanha são antecedentes de artefatos separados. Não contam como execução desta combinação.

- FG-T01 · SIM. `node --test tests/codex-fg-ponte.test.cjs` falhou ao abrir loopback na sandbox. Execução direta mostrou EPERM. Com permissão local, 17 passaram, 22 pulados e 1 falhou em presença. O fetch da fixture mandava cabeçalho de navegador para /fg/sync. Corrigido apenas o cliente simulado para node:http. Reteste com proxy incluído, 19 passaram, 22 pulados e zero falhas. Repetir se mudar o transporte.
- FG-T02 · SIM. `node tests/codex-fg-painel.test.cjs` passou 3/3 antes e após reorganizar a confirmação. DOM e autenticação simulados, gerente recusado, sala de campanha recusada em ensaio, perda de presença, troca de sala, clique duplo, recibo e perda da conexão. Não comprova aparência ou regras reais. Repetir com navegador e emulador.
- FG-T03 · SIM. Comando abaixo após incluir cancelamento por mudança entre pedido e entrega. **57 testes, 24 aprovados, 0 falhas, 33 pulados por falta de Fengari**. Ponte real em portas locais efêmeras, FG HTTP falso e dados fictícios. Conferidos origem, proxy, promoção e ACK de exportação, posição antiga, comando único, recibo de ID incorreto, cancelamento e distância simulada 3 → 2. Conferidas quatro linhas de NPC em JS. O teste de criação no encontro e os demais casos Lua precisam de Fengari. Repetir ao integrar.
- FG-T04 · ESTÁTICA. `node --check` nos seis módulos JS/CJS de execução alterados passou. XML lido com ElementTree, dez scripts distintos encontrados. ZipFile confirmou manifesto na raiz, CRC e igualdade byte a byte dos onze arquivos do pacote. Primeiro diff normalizado em LF falhou na conferência reversa por CRLF. Regenerado com finais originais, `patch --dry-run --binary -R -p1 < naval/fg/codex-fg.patch` conferiu os 13 arquivos. Repetir ao reempacotar. Não comprova carga no FG.
- FG-T05 · PENDENTE. Ausentes Playwright, navegador Chromium local, Firebase Tools e Fengari. Sem instalação. Não rodados o build compartilhado, a suíte completa, os fluxos de emulador, a inspeção visual em navegador, o launcher no Windows nem o teste físico. A configuração real não foi transportada.

```sh
node --test tests/codex-fg-*.cjs tests/movimento-unificado.test.cjs tests/fg-ensaio.test.cjs tests/naval-fg.test.cjs tests/mestre.test.cjs tests/ponte-status.test.cjs tests/bridge-profile-proxy.test.cjs tests/auto-export.test.cjs tests/modo-acao.test.cjs
```

## Ensaio físico com Pedra, somente após autorização

1. Campanha descartável Savage Worlds, sala fictícia, painel de ensaio e apenas a extensão empacotada. Confirmar `/ponte on`, presença na sala certa e uma exportação de personagem fictício. Reconectar e confirmar um único personagem e o ACK. Alterar um recurso nos dois sentidos.
2. Abrir mapa bitmap simples com grade. Colocar dois PJs pelo painel, conferir posições no FG, medir, mover uma casa e medir novamente. Comparar as duas leituras com o FG e conferir que não houve segundo movimento. Mudar a posição pelo FG antes da entrega, testar mapa fechado e destino externo. Esperar recusa ou cancelamento.
3. Ocultar e revelar combatente no rastreador. Conferir lista e recusa de alvo oculto. Verificar separadamente o alvo de ataque no modo ação do jogador e uma rolagem única. Não inferir linha de visão pela visibilidade do rastreador. Paredes, terreno, gasto de movimento, turno e alcance legal seguem sob conferência do mestre. Não usar para atravessar obstáculos.
4. Com o contrato de facção integrado, enviar quatro NPCs fictícios novos, aliado Extra, aliado Wild Card, inimigo Extra e inimigo Wild Card. Conferir no encontro e no rastreador lado, tipo, quantidade, perícia, visibilidade, ACK e ausência de duplicata após recarga. Antes do contrato, usar a fixture Lua quando disponível.
5. Desligar com `/ponte off`, conferir indisponibilidade e fechar painel e ponte. Validar o launcher e o fluxo de campanha primeiro com configuração de teste isolada e emissor fictício. Não conectar à campanha publicada para testar.
