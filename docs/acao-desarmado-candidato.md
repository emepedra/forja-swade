# Ataque desarmado básico — candidato isolado (28/12/2026)

Base: extensão 0.9.2 em teste (Mesa Pirata 0.10.4). Pedra observou grupo Ataques vazio sem arma. **O 9445 em uso não foi alterado**; nenhuma instalação ou deploy.

## Causa, regra e fonte

- Em `naval/fg/extension/scripts/mesa_pirata_acao.lua` a enumeração de ataques usa apenas `weaponlist` com `carried==2`; sem esse item não há ação `w`, e `naval/modo-acao.js` esconde grupo vazio. O teste de Lutar ou Teste sem perícia existente não gera necessariamente pending attack para dano.
- Manual SWADE Retropunk local fornecido por Pedra, `Savage Worlds - Edição Aventura - Retropunk - DONE V1.md`: linha 2664 (Lutar: combate armado e desarmado), seção Testes Sem Perícias aprox. linhas 3887–3893 (p.103: d4–2; Wild Die também penalizado quando aplicável; mestre decide tarefas que exigem treinamento), seção Dano Desarmado linha 4121 (Força, salvo vantagens específicas como Brigão e Artista Marcial).
- Fonte nativa do ruleset SavageWorlds.pak instalado: `scripts/manager_weapon.lua` linhas 11–13 registra Melee vinculado a Fighting; `scripts/manager_trait.lua` getAssociatedTrait, getAttackRoll, rollAttack, rollDamage; `scripts/manager_skill.lua` getSkillNodeForAttack/getSkillNode documenta fallback Unskilled; `scripts/manager_attack.lua` getAttack processa a expressão Str usando força e modificadores, e getKeywords lê keywords do ataque. Nativo gera dados, efeitos, Wild Die, acertos/raises e dano, sem reconstrução no site.
- A regra **base** é Força; vantagens que alteram dano (p.ex. Brigão/Artista Marcial) exigem efeitos/ajustes corretos no FG. Não afirmar que vantagens/customizações de todas as fichas foram testadas. O keyword unarmed permite efeitos configurados no motor; não duplicar bônus por fora.

## Solução candidata (somente dois arquivos)

- `naval/fg/extension/scripts/mesa_pirata_acao.lua`: quando o personagem está no CT, possui Força e o ruleset confirma o tipo Melee, mas não tem ataque `weaponlist` equipado, anuncia ação `w` reservada `mp-unarmed`, nome “Ataque desarmado”. Nenhum registro é criado apenas para exibir.
- Ao pedir essa ação, revalida as condições, o alvo e o tipo nativo. Cria/usa exclusivamente nó próprio `charsheet.<PJ>.mesapirata.unarmedattack` com marcador managed=1, name, traittype Melee, damage Str, keywords/ damagetype unarmed. Nó persistente é necessário para pending attack/dano encontrar a mesma referência. Não é arma de inventário, não altera carried/equipamento, não cria perícia nem arma. Registro desconhecido de mesmo nome é recusado, não sobrescrito.
- Motor `TraitManager.rollAttack` escolhe Lutar ou teste nativo sem perícia e resolve alvo/acerto. `TraitManager.rollDamage` usa o nó, acerto/raise e Str nativos. Existing nonce/guardas contra duplicação e alvo oculto permanecem. Se uma arma for equipada entre exibição e clique, a ação stale é recusada; arma nativa continua prioritária. Sem CT, não anuncia ou executa ataque.
- `tests/acao-desarmado.test.cjs`: RED 0/3 (ação inexistente), GREEN 3/3. Casos treinado e sem treino, chamada nativa Melee/Str/unarmed, não cria perícia/arma, pending hit real no simulador, ataque/dano/raise, nonce sem repetição, guardas oculto/fora de combate/stale/colisão. FG simulado executa Lua real, mas implementação nativa de dados/Wild Die/efeitos é um stub nesse simulador; verificação física continua necessária.

## Orientação imediata sem atualizar

No Fantasy Grounds, ficha do personagem → Combat → criar ataque nativo chamado Desarmado, tipo Melee/Corpo a corpo, dano Str (Força), manter equipado. Aparece entre Ataques na versão 0.9.2. Este workaround é nativo de arma/ataque, não é automaticamente aplicado pelo site. Alternativa Lutar/sem perícia apenas para rolagem simples (sem garantia de fluxo de dano). Não alterar inventário real automaticamente.

## Teste físico obrigatório antes de integração/publicação

1. Campanha/sala fictícia. PJ sem arma equipada, Lutar treinado; verificar Ataque desarmado, alvo visível, rolar até acerto, conferir pending attack, rolar dano com dado de Força e bônus/raise nativos.
2. Outro PJ sem Lutar; conferir chat FG: d4−2 e Wild Die d6−2 se Carta Selvagem, mesmos efeitos/penalidades, dano Força. Nenhuma perícia/equipamento novo; ficha mantém vínculo; ACK único.
3. Caso Brigão/Artista Marcial (ou configuração de efeitos equivalente), conferir bônus pelo motor, não assumir base serve para todos. Se FG não aplicar efeito de vantagem, definir explicitamente a regra de configuração com Pedra antes de ampliar; não somar duas vezes.
4. Equipar arma nativa, confirmar fallback desaparece e ataque/dano manual continua íntegro. Verificar ataque fora de combate/oculto rejeitado.

A integração exige nova versão da extensão, pacote/ponte correspondentes e backup, sem incompatibilidade de PP trabalhado em outra frente. Não copiar arquivo Lua inteiro se houver edição concorrente de PP: aplicar somente diferenças deste módulo nas âncoras `local function actions` e `perform`. Não publicar nem instalar esta versão sem nova autorização.


Regressão total: Windows Node 24.24.0/Fengari, **205/205**, zero falhas e skips (egressao-desarmado.log). Script de aplicação isolado patch-desarmado.cjs aplica alterações nas âncoras existentes e falha se não encontrá-las; revisão contra patch PP obrigatória.
