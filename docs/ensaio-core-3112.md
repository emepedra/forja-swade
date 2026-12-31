# Mesa Pirata Core — ensaio funcional 31/12/2026

## Escopo e decisão

D-CORE-3112: Pedra solicitou uma branch separada, focada em workflow, código e integração real, sem trabalho de refinamento visual. O design original continua preservado na branch `mesa-pirata`; esta etapa não altera os mockups. Nenhum motor de combate paralelo. O FG continua a autoridade da sessão. Loja autônoma, sem recomendações de IA.

- Branch `mesa-pirata-core` originada em `834b938`. `b9372a3`: normalização do HTML gerado pelo build. `7014eff`: correção do contrato do PIN entre perfis e ponte (recuperada do P10). O checkout P10 foi preservado separado.
- Deploy hosting solicitado por Pedra no site oficial para ensaio real. Sem alterações em rules, functions, outros sites, perfis, fichas ou dados de campanha. A interface ainda é a da base; não houve aprovação visual nova nem remoção de layout.

## Evidências e falhas

| ID | Artefato e ambiente | Procedimento e evidência | Resultado |
|---|---|---|---|
| CORE-BUILD-3112 | `834b938`, PC Windows | `node naval/build.cjs --check` falhou; build normalizou uma linha; novo check 0 e stage OK. | PASS em `b9372a3` |
| CORE-UNIT-3112-A | `b9372a3`, Node 26 | `node --test tests/*.test.cjs` | 417/417, sem falhas |
| CORE-PIN-3112-R | `b9372a3`, Node 24.24.0 | Regressão do proxy com PIN sintético de 4 dígitos: esperava 200, recebeu 400. | FAIL reproduzido |
| CORE-PIN-3112-G | `7014eff`, Node 24.24.0 | `node --test tests/bridge-profile-proxy.test.cjs tests/movimento-unificado.test.cjs` | 4/4 PASS |
| CORE-UNIT-3112-B | `7014eff`, Node 24.24.0 | `node --test tests/*.test.cjs` | 417/417, sem falhas |
| CORE-E2E-3112 | `b9372a3`, emulador Firebase e Chromium | `naval-fg-e2e.cjs` linha 25 timeout. Reproduzido: store firebase, aba Navios, status `.naval-status` ausente e estado ficha não vinculada. | FAIL. O teste começa por um seletor antigo; validar o fluxo de vinculação atual sem clicar em elementos ocultos. As demais suítes da cadeia não rodaram. |
| CORE-HOST-3112 | `7014eff`, Firebase hosting | Rota de acesso retornou 404 por configuração de hosting antiga sem rewrite. Restaurada configuração de hosting com rewrite `/api/mesa-pirata/acesso` para o backend existente; GET 200 JSON e login real aceito. Nenhuma credencial ou regra modificada. | PASS reteste. Antes do próximo deploy, verificar a rota e o alvo correto. |
| CORE-FG-3112 | `7014eff`, PC Windows, FG 5.1.20/SWADE 5.20.5, extensão 0.9.4 | Pacote ZIP publicado com hash confirmado, extraído em pasta nova, `--verificar` PASS, ponte loopback HTTP 200. FG reiniciado na campanha de teste; extensão carregada; `/ponte on`; login mestre por PIN; confirmação de challenge observado no chat privado; painel confirmou Firebase e FG conectados, quatro combatentes e quatro tokens. | PASS para conexão e desafio da sessão. Não prova o resto dos fluxos. |

Evidência bruta local: `core-baseline-tests.log`, `core-after-pin-tests.log`, `core-browser-tests.log`, `core-debug-e2e.log` no workspace desta rodada. Não publicar logs com dados da campanha ou segredo. O ambiente de ensaio físico está aberto. Não realizar alterações automáticas enquanto Pedra está no controle.

## Checklist do ensaio físico (sem alegar PASS até executar)

- [x] Abrir FG, extensão habilitada, ponte atualizada, login mestre e confirmação da sessão real.
- [ ] Entrar como jogador por perfil, criar/guardar ficha, reabrir no site e em outro dispositivo.
- [ ] Exportar ficha direta e comprovar recebimento em FG; não duplicar ao repetir.
- [ ] Alterar ferimentos, fadiga, benes e condições nos dois sentidos. Testar ficha com e sem PP, ações e desarmado.
- [ ] Conferir alvos e ataques, resultado de dano, iniciativa, passar turno, ações bloqueadas fora da vez.
- [ ] Confirmar medida e movimento de jogador e NPC nos dois sentidos, distância correta. D-pad, planejamento e altura são requisitos adicionais, não comprovados nesta base.
- [ ] Conferir dashboard mestre de personagens e navios, edição e persistência. Evitar enviar mapa bruto quando houver informação secreta.
- [ ] Desconectar e reconectar sem reexecutar pedidos; checar permissões, concorrência e perfil alheio, 7 jogadores simultâneos + mestre.
- [ ] Revisar teste integrado de navegador e corrigir problemas de fluxo, executar novamente cenários com fixture fictícia; não marcar teste como aprovado só por trocar seletor.

A partir desta fase o foco é problemas reproduzíveis, funcionalidade e testes, não estética. Não publicar a branch principal nem alterar a autoridade do FG.
