# F27 — Level Up concorrente (CAS)

Base 0.10.4; reprodução do Codex em `entrega/tests/codex-paridade-ficha.test.cjs` (F27). Duas abas confirmavam melhorias diferentes partindo do mesmo avanço: merge campo a campo produzia Vigor d6 **e** Navegar d4 mas somente um avanço/log, e Desfazer deixava melhoria órfã. Pedido de Pedra 28/12/2026: resolver a situação; sem mudança visual ou publicação.

## Contrato

- Ficha compartilhada: `ForjaLevelUpHost` aguarda `ForjaFicha.commitProgress` antes de gravar/renderizar a nova ficha; o `ForjaSheet.createSync` usa uma única transação no registro da ficha, com `applyLocally=false`. Não há confirmação especulativa/offline de progresso compartilhado. Ficha local mantém operação local.
- A transação compara os campos de base pertinentes (atributos, perícias, vantagens, complicações, histórico, personagem, recursos de regras e `progressRevision`). Nome/conceito/retrato/história textual/notas independentes não causam conflito. Atualiza somente os campos que correspondem ao evento e o novo log/número/revisão; preserva campos estrangeiros, estado FG e outros dados. Um snapshot de histórico anterior é gravado na mesma transação, com o limite existente de 20. Undo usa o mesmo contrato.
- `progressRevision` é identificador aleatório novo a cada confirmar/desfazer, inclusive após voltar ao mesmo número (ABA). O guia inclui esta revisão na prévia e na comparação de confirmação, sem alterar estrutura, layout ou labels. Restauração explícita de versão em jogo gera revisão nova, não reutiliza token antigo.
- Sync genérico não envia progressos pendentes de abas antigas automaticamente. Merge impede unir melhorias de logs concorrentes; mantém vencedor remoto e demais campos independentes. Se o diálogo está desatualizado, o usuário precisa revisar a escolha; a confirmação concorrente não é transformada automaticamente em outro avanço.
- O cliente mantém listener no caminho pai durante a transação. `once('value')` sozinho podia soltar o cache do caminho pai antes da chamada e a primeira execução recebia `null`, abortando as duas confirmações por engano; isso foi capturado no emulador e corrigido.

## Regras / limite

Nenhuma mudança nas regras em produção ou no candidato. As regras da 0.10.4 permitem ao mesmo jogador ou mestre autorizado ler/escrever o registro já existente e aceitam a revisão como campo escalar. CAS serializa confirmações de clientes atualizados. Não transforma o cliente em fronteira contra um cliente antigo manualmente enviando `update` direto. Para rollout, use a versão atualizada nas duas abas/dispositivos; eventual enforcement de servidor contra versões antigas exigirá projeto de compatibilidade de regras/backend e migração de schema/log opaco, separado do F27. Na ausência desse requisito explícito, não endurecemos Firebase de modo a quebrar clientes existentes. Recursos de jogo ficam fora da ficha plana e não entram na reversão.

## Testes

- `tests/progresso-cas.test.cjs`: RED reproduziu Vigor 6 ≠ 4 do merge antigo, e APIs CAS ausentes. GREEN 3/3: um vencedor, rejeição concorrente, undo, ABA, preservação de alterações independentes, recusa se a base de regras mudou, snapshots.
- Suite completa Node 188/188 PASS em 0.10.4 candidato. Build/check PASS.
- `tests/progresso-cas-browser.cjs`: Chromium 390/1440, Auth/RTDB emuladores, ficha/usuário fictícios e rede de produção não usada. Falha inicial: seletor ambíguo (ajustado); depois ambas confirmações abortaram devido cache do caminho pai (corrigido); reteste já confirmou um único avanço/log/revisão e nenhuma melhoria órfã. Contagem de histórico precisou distinguir snapshots automáticos gerados na inicialização de snapshots explícitos do progresso. Rodada final PASS: dois dispositivos concorrentes (1 progresso, 1 log, 1 snapshot, sem melhoria órfã); undo nos dois, revisão nova, 2 snapshots, reload, zero pageerrors. O Firebase representa chaves numéricas como arrays com posições nulas, então a contagem usa as entradas reais do mapa plano.

## Arquivos de integração

`naval/sheet.js`, `naval/ficha.js`, `personagem/level-up-host.js`, apenas as três âncoras de lógica `seen`/`actual` em `personagem/level-up.js`, testes acima e este documento. Regenerar index pelo build, sem copiar o artefato de outra frente. Sem alteração ou publicação de Firebase, Functions ou FG.
