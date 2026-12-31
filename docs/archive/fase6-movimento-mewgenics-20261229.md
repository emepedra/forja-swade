# Fase 6 · Movimento tático no celular

D-MOV-20261229 · Pedido de Pedra via agy em 29/12/2026. Implementação local por Codex sobre b19d49d9f50045411d8fd80a1f0a5271a0609812. Sem publicação nem alteração da extensão 0.9.4.

Mover abre uma grade de 13 × 13. Toques sucessivos planejam a rota e Desfazer passo remove o último ponto da prévia. A ponte envia somente o destino final. O cliente desconta o custo após confirmação. O saldo e a corrida ficam na memória da página e podem ser reiniciados por recarga. O Mestre ainda precisa conferir paredes e orçamento. A ponte valida a liberação, o vínculo exclusivo, o turno, a revisão, a origem e o destino.

A liberação começa desligada. Para uso remoto será preciso distribuir a ponte atualizada e publicar as regras locais com autorização. Sem estado recente há demonstração. A imagem é opcional. Definir MP_MAP_DATA e MP_MAP_CAMPAIGN na ponte permite enviar o bitmap **inteiro**, inclusive áreas encobertas no FG, até 700000 bytes. Usar apenas mapas próprios para os jogadores. Sem configuração, permanece a grade limpa.

## T-MOV-20261229 · Codex no PC Windows, Node 26.15.1

- node naval/build.cjs e node naval/build.cjs --check passaram.
- NODE_OPTIONS=--test-isolation=none node --test tests/*.test.cjs passou com 411/411, sem saltos. Inclui 14 novos testes desta frente e os testes paralelos do mapa. Evidência local em movimento-final.log. A primeira execução teve 406 aprovados e três erros de sintaxe no ensaio do relay. Após correção, 409/409, depois 411/411 com dois testes adicionais da interface simulada. Isolamento padrão bloqueado por spawn EPERM.
- Testes de ficha e e2e pararam por ausência de firebase-app-compat.js. Emulador sem CLI firebase e Java no PATH. Chromium oculto bloqueado por EPERM e acesso negado. Sem aceite visual nas quatro larguras, celular físico ou FG real. Repetir com ambiente completo e sala fictícia antes de aceitar ou publicar.

## SHA256

- index.html — b91c8864b881d1b6ddd593c063a6445b5d4ec2ad436799a345a617a771e44275
- naval/movimento-regras.js — 6a625fd9a99aff81a6d6939d6304626793ea16ea7b3cb1bf9fca5eead2247db6
- naval/movimento-grid.js — 31cedf34493f6410c5f8b7f7242b0838793e43866bc6fa9ce61213aaa33b541f
- naval/movimento-grid.css — c59b9673c87ede00a9beecebb7c59474831a1cd45e3ca55884710437cc1f24cb
- naval/fg/celular.js — a9df6a706c3f52841f64bd11f653109103055c4b0a3da862d24e01e97271d786
- naval/fg/movimento.cjs — 3971cfacd86337e2f48628af4f8f336126d1457885a7bee9e8aad42bc38b6fad
- naval/fg/ponte.cjs — 04767e63c452aa09711b7f0157b27b375de17eb8e7fb507df699b0ec08be8e6e
- naval/database.rules.json — a4ca23df8f3af0f75ae049c40d07219a4c7235b4363c0bfccbe1e9359f8e3778
- movimento-final.log — b07147846a64d3c60d6fcc7b9ea6df745bc99a2128ea873a3fa22884eec61cf6
