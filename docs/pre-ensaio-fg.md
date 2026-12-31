# P10 · Pré-ensaio da Mesa Pirata

D-P10-3112 · 31/12/2026 · Pedra, escopo corrigido em conversa. Candidato para revisão a partir de 834b938. Somente o mestre abre o Fantasy Grounds. O site do mestre complementa o FG e cada jogador usa o navegador. Cena, iniciativa, regras, dados e confirmação de ações pertencem ao FG.

## Inventário do trabalho interrompido

A base verificada no GitHub é a mesma da cópia de segurança, 834b938. A árvore interrompida permanece intacta. O único outro PR aberto no início era o #40, sobre o README.

- Aproveitar os nove PNG de assets-uikit/lote8, a inclusão dos diretórios de imagens em .gitignore e naval/stage.cjs, o retorno ao topo em personagem/criacao.js e a captura sintética tests/aceite-pirata.cjs.
- Adaptar a condição de PP de personagem/em-jogo.js e o cabeçalho de naval/mobile-header.js. Regenerar index.html via naval/build.cjs somente com a integração FG.
- Excluir as alterações de funções (db-rest, http, index, motor, sessao e seus testes), regras de banco da tentativa, ligação em naval/panel.js, naval/sessao.js e tests/sessao.emulator.cjs. Nenhum cálculo de sessão paralelo. Não usar o mapa decorativo sessao-conves.webp como se fosse uma cena real.

## Fronteiras a verificar

- A extensão expõe a lista pública do rastreador, ações de cada ficha e resultados de comandos para a ponte local. Apenas o mestre opera essa ponte.
- O site envia pedidos de ação e destino pela própria conta. Um envio ao banco ainda não confirma uma ação no FG.
- A imagem de fundo bruta e a lista de movimento local do mestre podem incluir informação privada. Não há máscara de névoa por observador comprovada. Restringir o jogador à projeção segura.
- Validar com dados sintéticos, documentar limitações e deixar o pré-ensaio real para o mestre. Sem publicação.
