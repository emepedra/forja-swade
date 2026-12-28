# Correção movimento Mestre 0.9.2 — CT/Mapa + NPC

28/12/2026, candidata testada em cópia isolada, depois instalada **somente no ensaio 9445** a pedido explícito de Pedra. Produção Mesa Pirata não publicada. Base 0.10.4 + ponte 0.9.1 entregue antes.

## Achados reais e causa

No painel 0.9.1, Pedra confundiu dropdown de Personagem com tokens no mapa. Metadados lidos sem comandos: 3 CT distintos (nomes distintos; cada grupo tinha sufixo id-00001), 2 sem token, 1 token no mapa aberto, 0 IDs duplicados. Um mapa 1200×1200/grade 50. Depois da limpeza feita pelo próprio Pedra, 1 CT e 1 token. Não era duplicidade. Usuário confirmou ida/volta de sincronização; importação 0.9.1 foi confirmada com ACK e 1 ficha no FG, ver relatório anterior. Recebido também ACK real de medida: antes/depois (300,250) e distância 8→8, `code=ok`, 2 tokens. Isto confirma medida física, não movimento físico por si só.

NPC não podia ser movido na 0.9.1 porque três camadas exigiam `pc`: UI `request` e lista de atores, `movimento.cjs` validação, e `mesa_pirata_movimento.lua` execute. Snapshot omitia NPC sem token. Não era bug das regras de Savage Worlds, nem necessidade de instalar outro plugin.

## Implementação

- `naval/fg-movimento-ui.js`: “Combatente (PJ ou NPC)” e contagem “Combat Tracker: N visíveis · No mapa: N tokens”. Opções com grupo/id completo reduzido para distinguir sufixos, tipo PJ/NPC, “fora do mapa (sem token)”, “no mapa” ou “em outro mapa”; sem asset informa atribuir imagem. Alvo para medir somente tokens do mapa, exclui próprio; distância não altera alvo de ataque. Sem referência ou ator ainda sem token, medir desabilitado. Manter checkbox de confirmação de legalidade.
- `naval/fg/movimento.cjs`: whitelist aceita somente combatente do snapshot do CT autorizado, independentemente de PJ/NPC; mesmas guardas de token, coordenada anterior, mapa aberto, pending/ACK, origem e painel ativo. No modo campanha, CLI direta segue desabilitada.
- `naval/fg/extension/scripts/mesa_pirata_movimento.lua`: snapshot inclui NPCs visíveis mesmo sem token, nome local do combatente; execução host-only valida CT, visibilidade, ID, mapa, posição, destino, token, chamadas nativas `addTokenFromCT`, `TokenManager.linkToken`, `setPosition` e `Token.getDistanceBetween`. NPC oculto permanece fora por segurança; mestre deve revelar se quiser controlá-lo pelo painel, ou mover diretamente no FG. Nenhum dado de movimento é enviado ao Firebase. A ponte não verifica paredes/terreno/deslocamento, como antes.
- Testes novos `tests/fg-movimento-claridade.test.cjs` e `tests/fg-movimento-npc.test.cjs`. Ajuste `tests/codex-fg-ponte.test.cjs`: NPC visível pode medir (decisão atual); ator inexistente/oculto e origem externa continuam recusados.
- Versão 0.9.2 em `extension.xml`, links em `naval/mestre.js`, guia em `naval/fg/LEIA-ME.md`, testes de download/browser adaptados à nova versão. `index.html` regenerado. Gerador pacote não alterado. Tudo em cópia separada; não sobrescrevi fonte da 0.9.1.

## Evidência de teste e release

- RED interface: CT/Mapa contagem ausente. RED NPC: esperava 5 combatentes (PJ+4 NPC visíveis), recebia 1. Após correção e ajuste de teste antigo, 12/12 específicos PASS.
- Quatro combinações **NPC aliado Extra / aliado Wild Card / inimigo Extra / inimigo Wild Card** testadas via Lua real, FG simulado, HTTP de uma ponte: 4 colocações, 4 movimentos e 4 medidas (mais PJ de referência), ACK correlacionado, distância variou, nomes e tipo não impedem. Oculto recusado; origem externa 403; duplicação de token recusada. Alvo de ataque não é alterado.
- Suíte total Windows Node 24/Fengari **202/202** sem skips e falhas (log `regressao-npcs-claridade.log`). Após mudança de versão, build/check e 5/5 testes do download novamente PASS.
- Artefatos `firebase-public/downloads/`: .ext 21920 B SHA256 13b51f58037d33441ef1552fa417ab6341d7e6d6eb8259d7cae7abbe65b40248; ZIP 214236 B SHA256 e9d9fe6e11935ac667c373c2b5aea79128d731d0d4f323fd112dc50b63e8ae9a; guia 1936 B SHA256 2bae25b24cb3f4dbfc3720f767581f23dd1932935572c92e8a12e3f7d2835783. Config apenas web pública validada, fonte temporária removida.

## Troca autorizada no ensaio (não deploy)

- FG fechado, backup 0.9.1 anterior em `C:\Users\Mateus\AppData\Roaming\SmiteWorks\Fantasy Grounds\backup-mesa-pirata-ext-0.9.1-20261228-130044`; campanha de teste copiada em `ensaio-fisico-20261228/backup-campanha-091`. Nenhuma escrita na campanha ou ficha; arquivo .ext substituído no mesmo nome oficial, hash conferido.
- Parados só processos de teste 0.9.1 PID 35360 e proxy 7524; candidatos PID 30980 e proxy 35732. Mesmo arquivo de sala fictícia, mesmo domínio/porta 9445 tailnet-only, mesmo localStorage da origem. Local 47841 HTTP 200, candidato Tailscale 9445 HTTP 200 e manifesto 0.9.2; interface da ponte contém nova contagem.
- Roteiro: reabrir Testing Grounds 2 SWAE - Pedra, ativar Ponte única, PLAY, /ponte on, atualizar localhost:47841 e 9445. Abrir Quick Map 3; NPC visível no CT com imagem → Combatente → Mapa → (X,Y dentro imagem) → confirmar → Colocar/Mover. Com dois tokens, Alvo para medir → Medir. Não confundir com alvo de combate. Aguardar recibo.
- Rollback: fechar FG, copiar .ext 0.9.1 do backup (hash 5d27c4c7c189a4700249818cf79104fd7fd2bc1ac2070d673051aa6d17fdec70), revalidar identidade dos processos de ensaio antes de parar e iniciar novamente a versão anterior usando o mesmo arquivo de sala. Nenhum rollback por exclusão, nenhum reset de dados.

**Estado:** 0.9.2 local instalada, pacote e ensaio HTTP verificados, teste físico de NPC ainda aguardando ação de Pedra. Produção intocada. Não afirmar que NPC foi movido no FG físico até recibo real.


## Evidência física 0.9.2 28/12/2026 (13:03–13:04 BRT)

Usuário operou diretamente; agente só consultou GET localhost de metadados, sem transmitir comandos nem ler ficha. Após reload e /ponte on, heartbeat recente, 1 ficha preservada, 1 mapa, 2 combatentes visíveis (1 PJ e 1 NPC), 2 tokens colocados. Ambos CT e mapa reconhecidos. No FG, deslocamentos manuais de NPC chegaram ao painel (425,625 → 325,625 → 425,650), sem recibo de comando — prova observação FG→painel.

- 13:03:49 e 13:03:57: dois ACKs distintos `code=ok`, NPC antes/depois (425,650), distância nativa 8→8. **Medição partindo do NPC física PASS**, não desloca token.
- 13:04:09: ACK `code=ok`, NPC antes (425,650) e depois (125,200), distância nativa 8→4. Snapshot posterior NPC em (125,200), fila não pendente. **Mover NPC painel→FG e retorno de posição PASS físico**.
- Colocação de NPC a partir de CT sem token ainda não comprovada fisicamente: esse NPC já estava colocado, embora simulador passe todas 4 combinações. Não extrapolar sucesso para paredes, limite de movimento, NPC oculto ou outras combinações ainda não exercitadas fisicamente.

