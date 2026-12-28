# Pontos de Poder — controles nativos de gasto/recuperação

**Não é correção automática do custo de poder.** O código oficial instalado em `scripts/manager_arcane.lua::getPowerPointConsume` devolve 0 para ataque arcano e tem um TODO de consumo automático. O mesmo ruleset já tem consumo manual pelo botão da ficha e recuperação via Bene. Então uma ativação bem sucedida no modo ação NÃO prova que pontos foram gastos. Não inferir o débito de um texto de custo como "2/3", não calcular modificadores de poder na web e não habilitar magia sem um pool real.

## Fatia isolada

`naval/fg/extension/scripts/mesa_pirata_pp.lua`:
- Anuncia controles somente para recursos reais, positivos no máximo, em `charsheet/arcanebackgrounds`, com opção NOPP desativada e `ArcaneManager.nodeToEntity(...).bPowerPoints` verdadeiro. Não aceita pool de outra ficha, arcano sem PP, modo individual, saldo inconsistente ou inexistente.
- Gastar 1 PP imita a ação nativa `ActionConsumables.changeAmount` chamada pelo botão oficial. O FG valida/muda o valor. Não introduz desconto automático ao rolar.
- Recuperação explícita chama `BennyManager.consumeBennyToRegainPowerPoints(actor,nil,nodeAB)` (o FG determina ganho e limite; a função nativa aplica recuperação de 5 pontos por Bene). Não apresenta ação se saldo está cheio ou se não tem Bene; após chamada confirma que o saldo do pool aumentou e o Bene caiu em um. Não altera PP de outras fichas.
- Nunca atualiza otimisticamente navegador. A linha de ação carrega o saldo/máximo observado no FG. A ficha atual sincroniza o campo PP quando existe exatamente um antecedente; para vários antecedentes, o resumo não deve inventar saldo agregado.
- Proteção de nonce adicional por ficha em memória (últimos 64) e nonce global da ponte. Nenhum ledger no banco da campanha.

## Integração (coordenação conjunta)

- Script: `<script name="MesaPirataPP" file="scripts/mesa_pirata_pp.lua" />` antes de MesaPirataAcao.
- Chamar `MesaPirataPP.ppActions(node,add)` em actions, que já escreve registros A. Não oferecer até existir um pool válido no FG. No futuro a liberação da magia precisa igualmente respeitar as regras de UI e ficha da Mesa.
- Dispachar `MesaPirataPP.ppPerform(node,sTarget,sItem,sID)` no ramo kind j antes de tocar seleção de alvo/CT. Validar id de ficha e proprietário como já ocorre na ponte.
- `kind=j`, target `-` (não mudar alvo), item `s-<idpool>` ou `r-<idpool>`. Regex protocolo: `/^[sr]-[\w-]{1,62}$/`. Mesmo limite de 64 caracteres. Atualizar enum de validação de Firebase, KINDS e grupo visível da UI coordenadamente, sem relaxar identidade. Rótulos de gasto manual e recuperação de PP (com Bene), saldo informado no texto A.
- A ativação `kind=p` continua usando o FG. Seu custo em texto é indicativo: informar ao jogador que o consumo é separado, inclusive falha, extensão de duração, manutenção e modificações. Não aplicar débito automático de PP.
- Os custos de poderes, duração, efeitos e modificadores vivem nos registros do ruleset (`campaign/scripts/power_main.lua`, `campaign/scripts/powermodifier_listentry.lua`). Não encontrei uma operação oficial única para selecionar vários modificadores, calcular custo variável e ativar um poder pelo contrato atual. Fica pendente a validação do modo de ativação, falhas, custo reduzido, shorting, manutenção, múltiplos pools, opções específicas, efeitos automáticos e testes de cenário. Um futuro adaptador deve separar seleção de opções de validação e consumo nativo; não assumir que o custo máximo/texto equivale a escolha do jogador.

## Evidência e ensaio real

Fontes do ruleset local: `scripts/manager_arcane.lua` (getPowerPointConsume, nodeToEntity, regainPowerPoints, onArcaneBackgroundDrop), `scripts/manager_action_consumables.lua` (changeAmount), `charsheet/scripts/template_modifyResource.lua` (botão nativo de gasto), `charsheet/scripts/charsheet_ab.lua` (opções e visibilidade), `scripts/manager_benny.lua` (recuperação via Bene). A estrutura `forja` que gera campos `arcanebackgrounds` e `powerlist` é de `personagem/ficha-fg.js`; ponte `mesa_pirata_ponte.lua` não mistura múltiplos antecedentes no mesmo saldo.

Teste isolado: `node --test tests/acao-pp.test.cjs`. Seis cenários em Fengari passaram, com API nativa simulada:
1. Consumo 1 PP somente no pool escolhido; rejeita zero, outro ator ou target indevido.
2. Opção NOPP/ausência de PP desativa operações.
3. Recuperação custa Bene, não ultrapassa máximo e recusa cheio/zero benes.
4. Repetição de nonce, inclusive depois de outro pedido, não debita.
5. Anúncios de ação seguem saldo e não aparecem sem pool.
6. Falha de dependência/valor inválido não retorna sucesso inventado.

Ensaio em FG real (não realizado): crie duas fichas fictícias — uma sem AA e outra com PP — e confirme que não existe controle mágico na primeira. Na outra, gaste um ponto, confira saldo FG→site. Role poder uma vez, confirme separadamente que isso **não** deve inventar débito. Use um Bene para recuperar PP, veja caixa nativa e saldo; repita com saldo cheio e zero Bene, rejeitados. Desative PP pelo ruleset; os controles não devem aparecer. Verifique com duas origens se o saldo de uma não muda o da outra. Não teste em ficha/campanha real.
