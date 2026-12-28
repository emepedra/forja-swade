# P10 — equipar e guardar armas; munição observável

Base local 07901a2 (inclui 1db6b18); criado por Stella para integração, sem mexer no checkout partilhado. Não instalado/publicado. Não usa uma campanha.

## Contrato
- e = equipar a arma carregada (carried 1 → 2).
- g = guardar a arma em inventário (carried 2 → 1).
- item = ID filho direto de weaponlist na ficha do jogador; máximo 64 caracteres, [a-zA-Z0-9_-].
- target sempre "-" para preservar a seleção do jogador. Não aceitar x ou outro alvo.
- Repetição do mesmo estado é idempotente, sem rolagem e sem gasto.
- Item não carregado (carried 0), outra ficha, ID ausente, saída do rastreador: não pode equipar/guardar.
- Recebemos estado real do FG nas linhas A da cena, com kind e ou g e nota de munição/cadência. Nenhuma alteração otimista no cliente.
- A fila, autenticação por UID, autorização da ficha vinculada e deduplicação de pedido permanecem as do P10.

## Ligações pequenas para integração central
1. extension.xml: antes de MesaPirataAcao inserir <script name="MesaPirataEquipamento" file="scripts/mesa_pirata_equipamento.lua" /> (não alterar versão aqui). Incluir o script na carga do tests/fg-simulado.cjs de integração.
2. mesa_pirata_acao.lua, no começo de actions(node,sSheet,aRows): chamar MesaPirataEquipamento.rows(node,sSheet,aRows); na função perform, antes de qualquer alteração de alvos, if MesaPirataEquipamento.isKind(sKind) then return MesaPirataEquipamento.perform(node,sTarget,sKind,sItem) end.
3. Importante: no handler antigo w (rollAttack), logo após resolver nodeItem, rejeitar com 'acao' se DB.getValue(nodeItem,"carried",0) ~= 2. Isso impede que um clique obsoleto ou pedido forjado role uma arma que já foi guardada. Não afeta dano pendente (d) de acerto anterior.
4. naval/acao.js KINDS acrescentar e:'Equipar', g:'Guardar'. No começo de valid(q), se e/g, validar id original + target==='-' e NODE.test(q.item) (item deve ser string). O restante continua. O parser A aceita os mesmos campos e os kinds adicionais; nenhuma nova chave de estado necessária. A ponte /acao já delega ao A.valid. A regex Lua do transporte permite letras; não precisa alterar.
5. database.rules.json /forjaNaval/actions/$room/$uid/ask: incluir e/g no enum do kind, mantendo as outras extensões de agentes. Recomenda-se validação cruzada no .validate pai: && ((newData.child('kind').val() !== 'e' && newData.child('kind').val() !== 'g') || (newData.child('target').val() === '-' && newData.child('item').val().matches(/^[a-zA-Z0-9_-]{1,64}$/))). Se ampliar whitelist de estado, incluir também e/g.
6. naval/build.cjs: concatenar read('equipamento-acao.js') e read('equipamento-acao.css') antes do modo-acao correspondente. Não altera index manualmente.
7. naval/modo-acao.js: chamar ForjaEquipamentoAcao.section(document, state.acts, {pending:!!pending,send}) depois de grupos de ataque/ação e antes do fechamento da área de ações. O módulo cria a seção se há armas; e/g não devem ser adicionados ao seletor de ações com botão Rolar. Em send/settle para e/g, note = 'Atualizando equipamento no Fantasy Grounds.' e sucesso 'Equipamento atualizado no Fantasy Grounds.'; não alterar pick/target pela operação, e desabilitar controles enquanto aguarda. Encaminhar só '-' no target. Se renderizador compartilhado usar API de escolha em vez de seção direta, o contrato de botão é send('-',kind,item). O teste browser cobre o componente, não o Modo Ação completo.
8. Não adicionar recarga fictícia. Deixei no componente instrução de registrar recarga no FG. Uma implementação futura depende de confirmar regra de recarga e estoque na mesa; permitir só alteração explícita com economia validada, não um refill automático universal.
9. Após build/testar, verificar FG real em campanha fictícia: guardar → some da lista de ataques, equipar → volta, munição e alvo permanecem intactos; verificar como armas importadas com shots se tornam ammo.max na instalação real antes de corrigir importador.

## Fontes técnicas consultadas localmente, sem copiar código
SavageWorlds.pak instalado: scripts/manager_item2.lua (isEquipped, efeitos condicionados a carried=2), scripts/model_inventory.lua (carried 0 não entra no peso), charsheet/scripts/charsheet_inventory_weaponlist.lua (novo item carried=1), charsheet/charsheet_inventory_weapon.xml (controle nativo carried); scripts/manager_weapon.lua getAmmoConsume (calcula consumo com tipo, CdT, configuração, número de traços e efeitos), scripts/manager_attack.lua (usa ammo.used como saldo, reduz quando motor solicita, checked/ammo.max), charsheet/charsheet_minisheet.xml e charsheet/template_charsheet.xml (controle ammo.used com limite ammo.max).
No projeto atual, personagem/ficha-fg.js usa carried 2 na criação da arma e deliberadamente não sobrescreve carried de um item previamente vinculado, compatível com a autoridade FG. Exportador hoje aponta shots; o módulo não assume que isso seja uma capacidade real, então mostra 'não rastreada'. A ficha nativa numérica deixa editar saldo, mas não encontrei método genérico que implemente recarga e estoque. A cadência é apenas exibida; motor calcula consumo. Nada de copiar regra externa nem subtrair manualmente.

## Verificação desta frente
- Node 26.15.1 disponível neste terminal: 2 testes passaram em tests/equipamento-acao.test.cjs; Fengari usa a árvore DB simulada já existente e executa o Lua real do módulo. Equipar, guardar, repetição, alvo preservado, sem rolagem, saldo intacto, fora de combate, item ausente e não carregado, caminho inválido.
- Playwright/Chrome: 390×844 e 1440×900 passaram em tests/equipamento-acao-browser.cjs; textos/munição, envio de ambos botões com target "-", bloqueio enquanto pendente. Componente isolado, não integração total.
- Faltam teste da fila integrada, regras no emulador e FG real. Não fiz deploy nem mudei extensão instalada.
