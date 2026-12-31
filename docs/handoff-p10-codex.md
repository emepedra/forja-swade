# P10 — Handoff do Codex para revisão e continuidade

**Data:** 31/12/2026, 00h22 (horário de Brasília). **Status:** interrompido por limite de uso, não concluído. Este relatório consolida o estado real do trabalho, sem atribuir aprovação a testes que não passaram. Não é uma autorização de merge ou deploy.

## 1. Direção aprovada por Pedra (substitui P9)

- Fantasy Grounds (FG) é a única engine e fonte de verdade para cena, combate, regras, rolagens, iniciativa, posições e confirmação de ações. Não criar motor de RPG autônomo nem duplicar regras.
- Somente o mestre precisa abrir FG e ativar a extensão/ponte. O painel Mesa Pirata do mestre é uma **segunda tela interativa**, não substitui o aplicativo FG.
- O jogador usa o navegador (inclusive iPhone), sem instalar FG: criação/consulta de ficha, mapa, movimentação do próprio token, alvos, ações/ataques, dados, iniciativa e resultados. O FG decide as consequências. Envio de solicitação não é confirmação; aguardar ACK da engine.
- Mestre enxerga a informação autorizada de mestre; jogador vê apenas o que foi revelado no FG, sem NPCs ocultos nem dados de outros perfis. Se não houver projeção/máscara de visibilidade verdadeira, não publicar o bitmap bruto nem prometer fog of war; oferecer grade segura e explicitar a limitação.
- Se a ponte cair, permitir consulta de ficha, bloquear ações de sessão e indicar claramente a queda. Reconnect não pode repetir comandos nem aplicar benefícios duplicados.
- Visual e funcionalidade têm prioridade igual: referências originais do projeto, realismo histórico estilizado de pirataria marítima de 1710 à luz do dia, madeira clara desgastada, papel artesanal, couro, ferro/latão, molduras, cartas ilustradas, cordas e dados. Variante fantasia também. Cabeçalho compacto, contraste, ação evidente, linguagem em português, leitura e interação no celular e no desktop. Consultar critérios e mockups do repositório.
- Capacidade-alvo: 14 pessoas/perfis, 7 jogadores simultâneos + mestre. Somente dados sintéticos durante a validação por agentes externos.
- Pré-ensaio manual do proprietário até 03/01; entrega/ensaio com Luiz 05/01. O candidato deve ficar separado até revisão; não publicar em produção nesta etapa.

## 2. Onde está o trabalho

| Referência | Estado |
|---|---|
| `mesa-pirata` @ `834b9388beb9abfcea7680a60d05469dd05f031a` | Base da rodada, preservada; não presumir que seja o HEAD atual do remoto. |
| `codex/p10-jogadores-ponte` | Rodada corrigida. `9a8ed13` documenta o escopo; `d39aab5` corrige contrato de PIN da ponte e testes. |
| `mesa-fg/` | Cópia de trabalho local P10, dentro do workspace desta rodada; contém alterações não commitadas listadas abaixo. |
| `forja/` (`codex/p9-mesa-autonoma`) | Tentativa anterior com engine independente, **fora de escopo**. Preservar somente como fonte de recuperação seletiva, não integrar como conjunto. |
| `forja-base/` | Cópia limpa da base usada para comparação. |
| `backup/mesa-pirata-834b938.bundle` | Backup Git verificado da base (78.455.794 bytes); também há cópia do protótipo original e nove PNG do lote 8. Não enviar o bundle para o remoto. |

**Atenção para quem retomar pelo GitHub:** o commit deste relatório documenta o trabalho, não transforma o conjunto local incompleto em release. A implementação não commitada continua na pasta `mesa-fg/`. Se trabalhar em outra máquina, primeiro combinar a transferência desse checkpoint com Pedra. Não reimplementar do zero sem comparar.

## 3. O que foi produzido na rodada corrigida

- `docs/pre-ensaio-fg.md` contém o inventário original e fronteiras da arquitetura. É a primeira leitura junto deste relatório.
- `d39aab5` altera `naval/fg/painel.html`, `painel.js`, `ponte.cjs` e quatro testes: entrada do mestre consistente com o contrato de perfil/PIN de 4 dígitos, sem mudar o código de confirmação da sessão FG (8 dígitos, distinto do PIN).
- P10 em trabalho local: `naval/fg/cena.js` prepara projeções privadas de movimento por UID com vínculo inequívoco e contexto da cena, sem publicar bitmap bruto, posição de terceiros ou trilha secreta. Somente o token do próprio jogador é projetado na grade segura enquanto a ponte está viva.
- `naval/fg/celular.js` e `naval/modo-acao.js`: projeção de ações/targets permitidos, expiração de solicitações, deduplicação, vínculo único, ACK, bloqueio/aviso na perda de conexão, renovação de carimbo pela ponte; não simular resultado de ataque em paralelo.
- `naval/movimento-grid.js`, `naval/fg-movimento-ui.js`, `naval/fg/painel.js`, `naval/fg/ponte.cjs`: ajustes no fluxo de movimento e painel. `naval/mestre.js`, `naval/panel.js` integram controles e estados. Validar novamente contratos reais com FG.
- UI: `personagem/criacao.js`, `personagem/em-jogo.js`, `naval/mobile-header.js`, `naval/conves.css` (novo), `naval/build.cjs`, `naval/stage.cjs`, `.gitignore`, `index.html` e nove assets recuperados `assets-uikit/lote8/`. Ajustes de cabeçalho, leitura, navegação, atributos/PP, assets e integração; `index.html` é gerado, usar build ao atualizar fonte.
- Novos testes locais `tests/tripulacao-browser.cjs` e `tests/aceite-pirata.cjs`; alterações em `celular.test.cjs`, `codex-paridade-combate.test.cjs`, `ficha-e2e.cjs`, `iniciativa-browser.cjs`, `movimento-grid.test.cjs`, `naval-fg-e2e.cjs`, `turno-browser.cjs`.

Inventário do checkout às 01h25: **23 arquivos rastreados modificados, 12 arquivos novos** (9 PNG + CSS + 2 testes). A lista acima corresponde a todas as frentes. Não existem commits de conclusão, merge, deploy ou PR P10 confirmado.

## 4. Evidência de testes preservada

São resultados registrados durante o trabalho, não uma bateria reexecutada sobre o último estado. A última edição ainda requer verificação.

| Log local | Resultado observado |
|---|---|
| `pin.log` | 4/4 passaram. |
| `core.log` | 44/44 passaram. |
| `suite1.log` | 412/417; 5 falhas em paridade de combate DOM: C03/C07/C11 (marcar/atacar e ACK), C10 (vítima/ampliação), C05 (sem treino), C28 (arma/turno alheio), C41 (desarmado). Não esconder essas falhas. |
| `core2.log` | 38/38 passaram após ajustes, incluindo C37 e C41; não equivale a nova execução completa de 417. |
| `fg-bridge-profile-browser.log` | PASS em 390 e 1440 px: perfil do mestre, token emulado, erro genérico e saída. |
| `fg-campaign-id-browser.log` | PASS em 390 e 1440 px: challenge de sessão, código errado/revogação, troca de sala; dados sintéticos. |
| `trip.log` | Primeira rodada falhou ao verificar alvo de todos os resultados. |
| `trip2.log` | Ensaio Firebase local, 14 fichas/perfis, 7 jogadores + mestre conectados; projeções privadas, um turno, grade acessível; 7 ataques simultâneos confirmados, acesso à grade alheia negado; queda da ponte/cliente bloqueia ações, retorno sem reexecução. O simulador respondeu como FG; não era um FG real. |
| `fg-e2e2.log` | PASS para vínculo escolhido, dano FG→celular, cura celular→FG, reabertura sem valor antigo e dano/cura simultâneos. Depois timeout no botão `Gastar um bene`; E2E incompleto. |
| `fg-ficha2.log` | Timeout ao esperar `Guardada na conta.` visível: elemento presente mas oculto pela versão compacta. Checar UX e teste, não assumir aprovação. |
| `base.log`, `fg-antes/` | 100 screenshots de baseline sintético e JSON de métricas (2 estilos, vários estados e larguras). Há pontos de toque pequenos e contraste a revisar. Não são prova de aprovação final. |

A última ação do Codex foi executar `node naval/build.cjs; node naval/stage.cjs` após alterações, com saída de comando 0, mas a bateria completa e a comparação final das capturas não foram concluídas. As alterações em testes exigem inspeção independente para excluir falso positivo. Nenhuma execução física de Fantasy Grounds na rodada P10 e nenhum ensaio no iPhone real foram confirmados.

## 5. Ordem sugerida de continuidade

1. Comparar com a base e o HEAD atual do remoto. Recuperar o checkout P10 local, preservar o diff e os arquivos não rastreados. Não resgatar `motor.cjs`, `sessao.cjs`, endpoints/regras de sessão autônoma nem mapa decorativo P9 como cena FG.
2. Reproduzir as falhas E2E: bene e estado de sincronização da ficha; validar as cinco falhas da suíte completa. Não esconder os estados de erro ou apenas relaxar as asserções. Evidenciar testes da variante sem PP e desarmado.
3. Verificar contratos da ponte, ACK e idempotência, identidade/UID, comandos fora de ordem, troca/revogação de campanha, movimento somente próprio, direitos do mestre, NPCs ocultos, reconexão e ausência de vazamento para outros perfis. Conferir explicitamente todos os dados transmitidos ao navegador. Não habilitar ações quando o FG não responder.
4. Revisar projeção segura: mapa, iniciativa, alvos, ações e resultados; se o FG não fornecer fog por jogador, não enviar dados secretos. Testar mestre de forma independente da experiência de jogador.
5. Comparar com mockups de design, nos estilos histórico e fantasia nas larguras 390, 430, 686 e 1440 px (e demais larguras relevantes). Tocar nas ações, verificar legibilidade, contraste, recortes, menus redundantes, tamanho do cabeçalho e feedback. Executar as capturas automatizadas e guardar evidência da revisão.
6. Rodar novamente testes unitários, de navegador e Firebase emulador com 14 perfis, 7+1 simultâneos, verificar checagem de build e package da extensão. Documentar limitações e testes que exigem FG físico/iPhone. Preparar checklist do pré-ensaio manual.
7. Criar o PR de revisão somente após o candidato e as evidências estarem coerentes. Não fazer merge/deploy nem reativar a tarefa Codex sem autorização de Pedra.

## 6. Registro histórico P9 (somente rastreabilidade)

A tentativa anterior interpretou incorretamente a substituição de FG. O motor autônomo local passou 14/14 testes isolados e 1.680 turnos simulados; os testes de sessão reportaram 34/34 backend, 14 perfis, 7 jogadores + mestre, 41 ações, oito clientes, sete repetições e 14 leituras equivalentes em emulador. Isso não prova integração com FG. O build dessa tentativa parou por CSS ausente e os componentes de sessão independente não devem ir para P10. A nota original `motor-notas.md` e capturas de aceite estão preservadas no workspace local. Apenas assets, melhorias visuais e testes independentes adequados podem ser reaproveitados.

Documentação relacionada no repositório: [escopo P10](pre-ensaio-fg.md), [ações por turno](acoes-turno-fg.md), [auditoria de paridade](auditoria-paridade-jogador-fg.md), [checklist do ensaio](checklist-ensaio-mesa.md), [ponte FG](status-ponte-fg.md) e [manual da ponte](../naval/fg/LEIA-ME.md).
