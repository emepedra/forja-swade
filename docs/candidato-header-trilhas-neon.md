# Candidato de visual pós-0.10.4 — cabeçalho mobile, dados, Level Up e trilhas

**Estado:** prévia isolada, sem deploy e sem aprovação implícita de publicação. Origem do trabalho: pacote 0.10.4 publicado, PR #36, pedidos de Pedra no iPhone e direção de trilhas aprovada por ele. Não incorpora alterações de Firebase, autenticação, exportação, ponte, FG nem dados de campanha. O diagnóstico da ficha local/sync é outra frente.

## Alterações limitadas a UI

- **Mobile ≤600 px:** barra única com marca curta, Personagem, Navio e Menu; Mestre/Ação seguem disponíveis quando autorizados. O menu real é reposicionado apenas em viewport mobile, com os listeners originais, sem menu aninhado. Senha, Sair, Permissões, Fichas da mesa, arquivos e ajuda de ampliação permanecem acessíveis; ocultação visual de advanced duplicado somente no mobile. Menu fecha após ação, Escape ou toque externo; retorna à posição original no desktop. Status normal de ficha local/na conta resume texto visual sem suprimir texto do leitor de tela; alertas preservados. A criação reduz a faixa de saldo/conta preservando os números e controles.
- **Level Up:** ocultar a ação legada flutuante apenas nos estados guiado/finalizado e ficha em jogo. A ação real em jogo abre o diálogo legítimo e mantém alvo 44px. O fluxo legado continua disponível quando a ficha principal em jogo não está renderizada.
- **Dados:** os PNGs RGBA C06-peca-dado-d4/d6/d8/d10/d12, originais do acervo Gemini no Drive, são usados junto ao valor textual em Atributos/Perícias da criação, trilha e jogo. Opções de requisito também usam figura decorativa, nunca substituem rótulos ou regras; nativo select mantém texto acessível. Sem inventar dado para sem treino. Total 363.612 bytes, mantidos byte a byte.
- **Trilhas Neon:** uma família por vez, nós soltos e relações reais, cadeado/check/mais em símbolo vetorial e estado textual, rota ao clicar requisito anterior, meta e pré-requisitos, corda só em dependência real; sem brilho decorativo. Mantidas as quatro âncoras de ícones de dados do jogador. Ajuste de altura: painel sticky respeita altura rolável do corpo, recalcula no ResizeObserver e evita que rodapé sobreponha o botão Escolher a 1280×720.

## Deltas para integração (não copiar checkout inteiro)

- Novos módulos: naval/mobile-header.css, naval/mobile-header.js, personagem/dados-visuais.css, personagem/dados-visuais.js, personagem/tema-trilhas-neon.css.
- Alterados: naval/build.cjs (encadear módulos CSS/JS; dados antes de trilhas, CSS Neon por último); personagem/criacao.js (decoração de dado em trait e cabeçalho de grupo); personagem/trilhas.js (decoração, nós e rota, altura); personagem/em-jogo.js (decoração do dado).
- Novos assets: assets-gemini/C06-peca-dado-d4.png, d6.png, d8.png, d10.png, d12.png (prefixo completo nos cinco arquivos).
- Testes: tests/header-mobile-browser.cjs e tests/trilhas-neon-browser.cjs; tests/criacao-guiada.cjs adapta a abertura de Arquivos ao comportamento real de desktop e afirma fechamento automático mobile. O index.html é produto gerado por naval/build.cjs; não editar blocos gerados manualmente.
- Não incluir capturas, scripts de servidor de prévia, índice de rollback, configurações de produção, alterações no checkout FG, logs, fixtures de campanha ou arquivos privados.

## Antes/depois medido (fixture sintética com utilidades do jogador)

| Viewport | Barra global antes/depois | Topo até corpo antes/depois | Altura útil do corpo antes/depois |
|---|---:|---:|---:|
| 390×844 | 122 → 52 px | 283 → 154 px | 463 → 592 px (+129) |
| 430×844 | 74 → 52 px | 235 → 154 px | 511 → 592 px (+81) |
| 1440×900 | 54 → 54 px | 176 → 176 px | 626 → 626 px (igual) |

Capturas sintéticas: 390/430/1440-header-antes/depois.png, 390/430-header-menu.png, 390/430-finalizacao-sem-levelup.png, 390/430/1440-dados-atributos/jogo.png. A prévia de 9448 usa somente fonte publicada do candidato, fixtures locais e config nula, CSP impede conexão; não testa sync ou FG. As medidas são de Chromium em viewport, não hardware iPhone.

## Regressão final integrada — 28/12/2026

- Node: 185/185; build e build --check PASS.
- tests/trilhas.cjs: seis larguras 360/390/1024/1280×720/1440/1920 PASS, incluindo correção de altura do painel lateral e clique Escolher anteriormente interceptado pelo rodapé.
- tests/criacao-guiada.cjs: 24/24 desktop/celular. O mobile abre o menu Arquivos e volta à criação, com asserção explícita de fechamento, sem interceptar próximo clique. Desktop conserva seu menu; a fixture abre/fecha explicitamente, sem alteração funcional em desktop. Falha da versão anterior registrada em T-033 do PR #36; agora o fluxo mobile passa sem passo extra.
- tests/header-mobile-browser.cjs: 390/430/1440 PASS, medidas acima, conta/dados/arquivo/menu/reorientação, resumo sem Level Up flutuante, jogo com botão legítimo e diálogo abrindo/fechando, d4/d6/d8/d10/d12 carregados.
- tests/trilhas-neon-browser.cjs: 390/430/686/1440 PASS para 134 nós, estado, lock, meta, rota, layout sem glow decorativo e alvos de toque.
- Prévia Tailscale 9448: Serve somente na tailnet, não Funnel, rota index e assets autorizados; sem dado real, Auth/RTDB/FG, nenhum deploy. Alteração da prévia por substituição atômica do índice, cópia anterior preservada para reversão.
