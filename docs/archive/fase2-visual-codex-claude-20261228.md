# Fase 2 visual (C1–C10): handoff Codex → Claude Code, 28/12/2026

Pasta: `mesa-pirata-integracao-ux-0105-20261228` (sem git). Nada publicado; produção e FG instalado não foram alterados.

`index.html` SHA256: `a68c352a04636b2a10d0a91385815892db42e575f43a4a3217686eb9407637fe`
Cópia anterior ao build (volta do HTML): `.fase2/index-antes.html`.

## Arquivos

- Codex: `naval/{nivel.js,nivel.css,database.rules.json,mestre.js,panel.js,modo-acao.js,mobile-header.js,mobile-header.css,build.cjs}`, `personagem/{em-jogo.js,criacao.js,trilhas.js,tema-trilhas-neon.css,level-up-host.js}`, `tests/nivel.test.cjs`.
- Claude Code: novos `naval/menu.css` e `personagem/fase2.css`; ajustes em `naval/panel.css` e `personagem/{criacao.js,trilhas.js,tema-trilhas-neon.css}`; `index.html` regenerado.
- Testes com expectativa antiga atualizada (C2/C5/C7/C9): `tests/{header-mobile-browser,em-jogo,export-advanced,ux-modal-browser,ux-contrast-browser,ux-player-access-browser,ux-roll-browser,fidelidade-browser}.cjs`.

## Defeitos achados depois do código do Codex e corrigidos

1. O build não rodava: `fase2.css` e `menu.css` não existiam.
2. "Enviar ao Fantasy Grounds" saiu da ficha e seguia escondido no menu por regra antiga de `panel.css`.
3. Nós das cordas vazavam das cartas (`trilhas.cjs` reprovava no celular).
4. O fundo escurecido do menu cobria o botão "Menu".
5. O resumo lateral das trilhas fechava ao passar de celular para computador e voltar.
6. Nomes de perícia quebravam no meio, "Deslocamento" saía cortado, Abalado tinha caixa dupla e a etapa atual ficava fora da tela em 390.

## Item a item

| Item | Estado | Evidência e limite |
|---|---|---|
| C1 retrato clicável | Feito | sem botão "Adicionar foto"; dica "+ Foto" |
| C2 Ataques + Inventário, aba Vantagens | Feito | captura 1440; `ux-player-access-browser` |
| C3 / T2 topo compacto | Feito | barra, etapas e grupo/busca; 1ª carta a 270 px em 390 |
| C4 moldura das cartas e ícones | Feito | texto sem corte (`trilhas.cjs`). Ícones distintos por grupo (cartas/ícones): Antecedentes 24/10, Combate 45/7, Profissionais 12/7, Estranhas 10/6, Lendárias 9/4, Sociais 15/3, Poder 15/2, Liderança 8/1 (um só tema: Comando). Ilustrações por carta ficam para depois de 05/01 |
| C5 Level Up pelo Mestre | Feito | `nivel.test.cjs`, brilho e ícone; emulador: jogador não grava, Mestre só grava `true` ou apaga (`naval-wounds.emulator.cjs`) |
| C6 menu agrupado | Feito | 3 seções, fundo, Fechar, alerta em "Criar ficha nova"; "Sair" só aparece com login |
| C7 sem marca no cabeçalho | Feito | 0 marcas nas 4 larguras; o login (`#pirateLogin`, `naval/access.js`) mantém o título; `login-aa-browser` PASS |
| C8 colunas e guia pontilhada | Feito | capturas 390/686/1440 |
| C9 envio no menu | Feito | presente no menu nas 4 larguras; sem botão solto na ficha |
| C10 linhas clicáveis de 44 px ou mais | Feito | medidas 44–48 px; diálogo abre |
| P0 T1 corda | Feito | 34 px em 390/430; 112 px em 1440 |
| P1 G1 etapas sem corte seco | Feito | bordas esmaecidas e etapa atual visível |
| T3 papel H02 / T5 nome e seletor | Feito | captura 1440 |
| V1 ícones SVG | Feito | linhas e cabeçalhos sem glifos; a bandeira no cabeçalho não volta (C7) |
| V3 moldura F10 e PP | Feito | botões de PP conferidos pelo verificador em 390 e 1440 (10, 7 e 0 pontos) |
| P2 G2 Aparar/Deslocamento, "Navios" | Feito | capturas |
| Contraste `#efc27c` | **Defeito não reproduzido** | sonda na abertura, 7 etapas, ficha, item e Level Up, no `index.html` anterior e no atual: nenhuma ocorrência em nenhum dos dois. Nada foi alterado por esse item; Mestre e Navios não varridos |

## Testes (Node 26.15.1, o projeto pede 24; Chromium local)

- `node naval/build.cjs --check`: PASS.
- `node --test tests/*.test.cjs`: 345/345. `ficha-fg.test.cjs`: 12/12.
- Navegador, 26 executados pelo Claude Code: 24 PASS, 2 FAIL.
  - `fullscreen-browser` (linha 15): mesma falha com o `index.html` anterior.
  - `mestre-ux-browser`: precisa do emulador (porta 9000).
- Verificador independente: `criacao-humana` falha também com o `index.html` anterior.
- `header-mobile-browser` usa `MESA_HEADER_BASE` = pasta do release candidato (só leitura) e grava capturas na raiz do projeto, sobrescrevendo as anteriores.
- Emuladores Auth/RTDB/Storage (projeto demo): `test:emulator` 8/8; `test:ficha` PASS (14); `test:e2e` **FAIL** após 13 PASS (`naval-fg-e2e.cjs:66`, "Sua vez" no Modo Ação), igual com o `index.html` anterior, portanto os passos seguintes do e2e **não foram verificados**; `mestre-ux-browser` e `tema-mesa-browser` PASS.
  - Java: não está no PATH. Usado o JRE 17 do TLauncher e o `firebase-tools`/`firebase` de `D:\Projetos\forja-p4\node_modules` (só leitura), apenas nas variáveis da sessão.
  - `tests/{ficha-e2e,naval-fg-e2e}.cjs` agora abrem o Menu antes de "Fichas da mesa"; nenhuma verificação mudou.
- **Não executados:** iPhone físico; FG real.

## Pendências e avisos

- **Antes de publicar:** resolver a falha de `test:e2e` (anterior à Fase 2) e testar em iPhone e FG reais.
- **Decisão de Pedra:** o Codex fez o Mestre no computador usar o mesmo Menu dos jogadores (antes ficava no cabeçalho original). Não está em C1–C10; os testes foram ajustados a isso e não há teste com perfil real de Mestre.
- O prompt detalhado em `.gemini\...\prompt-codex-fase2.txt` **não foi lido**: o guarda da Íris nega a pasta. Base usada: o plano no Drive e o pedido.
- Sobras temporárias em `.fase2/` (inclui `base/`, cópia usada para comparar): não apagadas.
