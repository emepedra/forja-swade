# Mapa de reuso: Mesa Pirata Core × Fantasy Grounds SWADE

31/12/2026 — inventário somente leitura do ruleset instalado 5.20.5/FGU 5.1.20, documentação oficial e ponte Core RC. Não implementa novas funcionalidades. **Existência de API no ruleset ≠ já integrada/testada.** A interface apresenta intenção, solicita a ação nativa, exibe estado/recibo/resultado; o host FG é a autoridade. Exceções homebrew seguem documento do Luiz.

## Catálogo bilíngue

[Mapa JSON de identificadores](core-fg-catalogo-map.json): auditado contra as chaves e nomes XML reais do módulo SWADE Player Guide instalado. Nenhuma descrição do módulo foi copiada.

| Categoria | Catálogo PT | Vínculo atual | Evidência |
|---|---:|---:|---|
| Perícias | 32 | 32 | Todos IDs/nomes FG conferidos |
| Vantagens | 134 | 133 diretas + antecedente dinâmico | Cinco variações do Antecedente Arcano existem no FG |
| Complicações | 57 | 57 | Todos IDs/nomes FG conferidos |
| Poderes | 54 | 53 | Ferir = Smite, ID smite, registro existe; falta associação no exportador |
| Antecedentes | 5 | 5 | Tipos e links confirmados |

No código `personagem/ficha-fg.js`, NAMES mapeia IDs estáveis, nome EN e referência `reference.<grupo>.<id>@SWADE Player Guide`; exporta nome EN e texto PT, importa por referência ou nome. Não alterar o título nativo que o motor usa para identificar mecânica. Antecedente Arcano vira um record por origem. Todos os IDs/nomes já preenchidos conferem diretamente com XML instalado; validar efeitos e opções em FG físico permanece obrigatório (não inferir que link ativa efeito). Ferir consta no manual local como encantamento aplicado a arma, corresponde a Smite. Registro proposto no mapa: **reference.powers.smite@SWADE Player Guide**. Ainda não alterado no código.

## Mecânicas e integração

| Função | Já existe no FG nativo | Mesa Pirata hoje | Trabalho restante (não reimplementar o motor) |
|---|---|---|---|
| Ficha | CharacterManager, TraitManager, DerivedStatManager, SkillManager, registros nativos | Criação PT, edição, sincronização, Level Up guiado, físico confirmado em exemplo | Importar efeitos por record, validar valores finais derivados; separar prévia criação de cálculo de jogo |
| Testes de atributo/perícia | TraitManager/RollsManager: Dado Selvagem, Áses, ampliação, modificadores, sem treino, agravantes | rollTrait já chamado; teste físico de Agilidade | Lista completa de testes específicos e feedback resultado, verificar sem treino/contexto |
| Ataques e dano | TraitManager.rollAttack/rollDamage, AttackManager, DamageTypeManager: resultado pendente, acerto, dano, armadura, condições | Ataque/desarmado, dano, resultados pendentes; evidência física anterior | Alvo individual/múltiplo, cadência, área/LoS, confirmação, consumir/reagir e resultado final; não duplicar dano |
| Ações múltiplas/corrida | manager_modifier.lua buildMultiActionEffectSource, ModifierStack.getMultiActionInfo; penalidade emitida nativamente; CombatManager2.onTurnEnd reseta | Planejar/Agir ainda incompletos | Declarar quantidade antes de primeira rolagem, validar escopo por ator/sessão, chamar stack/modificador nativo; FG não comprovou execução automática de plano inteiro |
| Suporte/Desafio | SupportManager/C​hallengeManager: efeitos, resolução, resistência e bônus | Defesa pendente já consulta ChallengeManager | Botões de intenção, parceiro, perícia apoiada, rolagem oposta e resultado; respeitar interação narrativa |
| Estados/dano | manager_action_damage, manager_action_trait; Abalado, atordoado, ferimentos, fadiga, incapacidade, sangramento, Evasão, cura natural, medo; regras opcionais | Ponte de defesa/recuperação e absorção; sync de ferimentos comprovado | Expor reações/eventos pendentes, não alterar condições na web primeiro |
| Benes e Convicção | BennyManager: rerrolagem, absorção, recuperação, carta, PP, prolongar Convicção | Benes/rerrolagem/recuperação/PP integrados em parte | Botões contextuais, deduplicação, carta e Convicção conforme opções reais |
| Poderes | ArcaneManager, AttackManager e ActionConsumables: record, custo, recurso e rolagem; efeitos e duração | Poderes na ficha, PP informativo, operações nativas de recurso | Seleção por LoS inclusive aliado, modificador variável, alvo, duração/manutenção e efeitos. Doc alerta PP não deduzido automaticamente em geral; não confundir API de consumo com automação universal |
| Efeitos, buffs/debuffs | EffectManager, EffectTaskManager, duração por turno/round, condições, efeitos por equipamento/keyword, tarefas automáticas | Aplicação/remoção básica na ponte; não todos os efeitos | Selecionar efeito permitido e usar dados/handlers nativos. Evitar somar no app bônus já aplicado pelo FG |
| Equipamento, carga e munição | ItemManager, ArmorManager, WeaponManager, CharEncumbrance; consumo/efeitos de itens, armas, veículos | Catálogo PT 186, gearFields gera dados de arma; parte sincronizada | Mapa semântico PT→registro, estoque e custeio do app, equipar/recarga/consumo reais. Não converter automaticamente homebrew em outro item com nome parecido |
| Iniciativa e turno | ActionCardManager e CombatManager2: cartas, coringa, grupos, rodada, espera e interrupção | Mostra ordem; passar/aguardar com restrições | Intervenção mestre, grupos, estado de espera e efeitos temporais, sem duplicar baralho |
| Mapa/token/LoS | API Token: posições, getFOW, getTokensWithinSight, hasLineOfSight, hasLineOfEffect; Image para dimensões e grid; templates FG | Mapa mestre real, 4 NPCs, teste nativo de FoW; mapa jogador bloqueado; parser experimental | Projeção privada de pixels e atores, iluminação, LoS aliados, geometria genérica, seleção área native e orçamento por estado do FG; D-pad e animação 200ms são UI |
| Veículos e tripulação | VehicleManager, CombatManager2.addVehicle, handling, proteção, operadores/piloto, arma montada e ocupação | Navios homebrew, pedidos/cargos, vínculo e projeção; mecânicas bloqueadas onde ainda não integradas | Reaproveitar veículo e rolagens nativas; postos/crew points/armamento/vida e regras do Luiz requerem extensão, sem substituir por regras genéricas |
| Preparar encontro e NPC | CombatManager2.addNPC/addBattle, banco de registros NPC/encounters, NPCManager; criação/edição e efeitos de ficha | Legado Mestre→Preparar cria ficha simples e encontro (Lua), teste físico criou 4; Core novo ainda não tem aba Preparar | Biblioteca de adversários nativos por referência, criador/editor de NPC no celular, duplicar/importar módulo sem alterar fonte, montar encontro/quantidade/facção e salvar no FG. Somente mestre |
| Recursos avançados | QuickChaseManager/ActionChase, DramaticTaskManager, MassBattleManager, WealthManager, ConvictionManager, Adventure Deck se habilitado | Não há paridade completa confirmada; Riqueza tem suporte na ficha | Expor recursos efetivamente adotados pela mesa, testar cada fluxo em vez de criar sistemas alternativos |

### Prioridade de reuso

1. Ficha, catálogo em português e vínculo nativo dos registros; corregir Ferir apenas após aprovação.
2. Ações: motor FG decide passes, modificadores, dano, Benes/PP, condições, suporte/desafio. Nenhum cálculo duplicado.
3. Preparar (aba mestre): biblioteca de NPC, criação/edição e montagem de encontros. Referência ao FG, sem distribuir o banco do módulo.
4. Mapa e visão: a experiência web é nossa, a visão e o estado de jogo são nativos; manter bloqueio de jogador até validação.
5. Navios: regras específicas do Luiz implementadas como extensão sobre o FG; não inventar regra genérica.
6. Avançados opcionais conforme demanda.

### Fontes (31/12/2026)
- [Wiki SWADE](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996643730/Savage%2BWorlds%2BRuleset)
- [Ficha SWADE](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996643743/Savage%2BWorlds%2BCharacter%2BSheet)
- [Efeitos](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996643800/), [desafios](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/3136716814/Savage%2BWorlds%2BChallenge%2BEffects), [tarefas de efeito](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/3136782343/Savage%2BWorlds%2BEffect%2BTasks)
- [Itens/veículos](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996643787/Savage%2BWorlds%2BItem%2BSheet) e [funcionalidades misc.](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/2076737552/Savage%2BWorlds%2BMiscellaneous)
- [Templates de área](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996640854/Area%2Bof%2BEffect%2BPointers%2Band%2BPings), [movimento autorizado](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996640805/Token%2BLocking%2B-%2BGM-Approved%2BPlayer%2BMovement), [Token API](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996644662/Token).
- Inspeção local de SavageWorlds.pak e módulos SWADE Player Guide/GM Guide (somente metadados e nomes de funções), ponte em naval/fg/extension/scripts, personagem/ficha-fg.js, Core UI e registros de teste existentes. Documentação do fornecedor pode estar defasada; API interna exige teste na versão instalada.

### Auditoria estrutural dos poderes
No módulo nativo, 54 registros, 52 com campo de modificadores, 51 com lista de efeitos, 40 com tipo de rolagem, 32 com campo effect, 12 com subataques, 10 com defesa. São contagens de campos XML presentes (não prova de que todos são não vazios nem de aplicação automática). O exportador atual inicializa campos básicos e link; não presume que a ligação seja suficiente para importar esses dados de ação. Priorizar importação/cópia autorizada dentro do FG e validação das opções de cada poder. A criação local pode calcular prévias; a projeção de jogo usa o resultado do FG, nunca aplica novamente bônus de vantagens/efeitos já contabilizados. O exportador escreve alguns bônus de atributos derivados: testar a potencial dupla contagem (não comprovada).
