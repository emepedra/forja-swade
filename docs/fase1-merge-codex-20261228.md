# Mesa Pirata 0.10.5 · Fase 1 local · 28/12/2026

Base PR38 f914fa7 segundo o checkpoint, sem .git nesta cópia. SHA256 inicial conferido 5516b7752f70e74a3e172a47c990568d610a6cec858a1adc10b184f6b7c1d044.

SHA256 de `index.html` regenerado por build e conferido após nova geração

`616aab186d155badfaee91b809ea6f61e2f291aa37c6068911da45f8794ee8cc`

## Arquivos da integração

- ROLL · naval/modo-acao.js, naval/modo-acao.css, personagem/em-jogo.js, docs/ux-roll.md. Entrada junto à identidade, preservado o cabeçalho de jogador.
- MESTRE · naval/mestre.js, naval/mestre.css, naval/ficha.js, naval/fg/npcs.js, naval/fg/ponte.cjs (somente POST /npcs para esse patch), docs/ux-mestre-queue-return.md. Mantidos refreshReady, exportLabel, textos de conta e FG. returnView restaura contexto. Guardar na conta só aparece para a ficha própria.
- NAVIO · naval/model.js, naval/panel.js, naval/tema-navio.css, firebase.ux-navio.local.json (demo local). Preservado Guardar na conta.
- Sentinela · naval/fg/ponte.cjs, recebimento de foto e POST /ordens. Sem alteração de fichas.js ou da fixture ficha-fg.
- Testes em tests/ · ux-roll-browser.cjs, ux-roll-visual.cjs, rolagens-livres-browser.cjs, sem-pericia-browser.cjs, turno-browser.cjs, iniciativa-browser.cjs, acao-card-pp-browser.cjs, codex-paridade-combate.test.cjs, mestre.test.cjs, codex-fg-ponte.test.cjs, mestre-ux-browser.cjs, mestre-ux-feedback.cjs, ux-navio.test.cjs, ux-navio-browser.cjs, ux-navio-shared-browser.cjs, fg-queue-vinculos.test.cjs, build.test.cjs.
- Gerado index.html. Registros em docs/registro-testes.md, docs/registro-decisoes.md e neste handoff. Backups, logs e auxiliares locais em .fase1/, dependências do cache em node_modules/. Não distribuir essas duas pastas.

## Diagnóstico e testes

Codex, PC Windows, Fengari e FG simulado. IDs abaixo valem para 28/12/2026, versão e hash acima salvo indicação. Repetição solicitada por Pedra para a combinação inédita dos três patches.

- T-F1-RED · Em 5 tentativas sem atraso o caso simultâneo não falhou. Antes da correção, instrumentação em memória no caso da linha 54 reteve o trabalho até a edição de Espírito 10 e atrasou o POST 50 ms. Saída observada `GUARD HASH 954124551 2059865121 3` seguida de `/ordens 400`. A ordem de três linhas chegou após a troca da foto. Mesmo atraso passou após a correção. Evidência transcrita, sem log bruto dessa injeção.
- T-F1-FILA · A regressão nova em fg-queue-vinculos.test.cjs flagrou cancelamento sem foto com 200 em vez de 400. Reteste 11/11. A ponte ignora com 200 pedidos dos dois hashes anteriores do vínculo, inclusive cancelamentos. Apenas a foto atual altera a fila. Hash desconhecido, ausência de vínculo ou foto seguem com 400. Histórico descartado ao desfazer vínculo. Atrasos além dessa janela continuam sujeitos a 400.
- T-F1-NAV · Node 26.15.1 bloqueou spawn nos dois arquivos focais. Com --test-isolation=none, naval-model e ux-navio passaram 6/6. Também cobertos pela suíte Node 24.
- T-F1-BUILD · Node 24.24.0 local em node_modules/node-win-x64/bin. PASS em node naval/build.cjs e node naval/build.cjs --check. O teste de build herda a saída do processo para evitar pipes bloqueados no Windows e exige o mesmo código zero.
- T-F1-SUITE · O runner padrão falhou antes da fixture com spawn EPERM (.fase1/normal.log). Usado NODE_OPTIONS=--test-isolation=none para executar arquivos em série no mesmo processo. Tentativa de incluir --test-concurrency em NODE_OPTIONS recusada pelo Node. Com apenas a opção de isolamento, node --test tests/*.test.cjs passou 344, falhou 0, pulou 0 (.fase1/pre.log).
- T-F1-10 · NODE_OPTIONS=--test-isolation=none, node --test tests/ficha-fg.test.cjs em dez processos consecutivos ligados por &&. 10/10 PASS, cada rodada com 12 pass, 0 fail, 0 skip, inclusive edição simultânea. Logs .fase1/fg1.log até .fase1/fg10.log. Repetir após mudanças na fila, fotos ou vínculos.
- T-F1-VIS · Chromium headless não abriu o canal Mojo no Windows, acesso negado 0x5 (.fase1/roll3.log). Primeira tentativa sem DevToolsActivePort, interrompida ao aguardar servidor local. Auxiliar intermediário com erro de sintaxe corrigido antes da tentativa com log de Mojo. Nenhum PASS visual integrado.

## Fase 2

Rodar C1–C10 em ambiente com Chromium funcional, 390 × 844 e desktop. Conferir Rolagens e alvos ocultos, retorno e fila do Mestre, Navio, conta/exportação, menu único com atualização, modais e contraste. Usar dados fictícios e definir UX_ROLL_BASE explicitamente para uma base local permitida no teste comparativo. Revalidar ficha e e2e nos emuladores. Celular físico e FG real pendentes. Nenhuma publicação, alteração de versão, instalação no FG ou escrita em produção.
