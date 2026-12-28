# Ficha de navio — Mesa Pirata

**Referência para P5, 27/12/2026.** Estado do código revisado na branch `mesa-pirata`, commit `9147aade64299da60e3e9aae3d02cbb9eedda96e` (v0.9.0 em preparação, não equivale a publicação). O navio é compartilhado pela tripulação; atualmente há um navio por sala. Esta especificação descreve o existente e as regras de mesa, não cria novas regras nem revela elementos narrativos.

## 1. Fontes e convenções

- **[DOC]** *Navios Savage Worlds*, documento de regras da mesa, versão consultada 26/12/2026. Seções “Sendo Comandantes”, “Tripulação, Crew Points e Moral”, “Tripulantes Especiais”, “Reparos”, “Estatísticas dos Navios”, “Combates Navais”, “Abordagem Naval” e “Melhorias Navais”. Fonte interna da campanha; aqui só são registradas mecânicas necessárias à ficha, em síntese, sem copiar o texto integral.
- **[CAT]** [naval/catalog.json](../naval/catalog.json): catálogo de seis embarcações, 21 melhorias, três tipos de artilharia, 13 especialistas, três reparos. Derivado do DOC. A atualização do catálogo passa por PR; ver [sync-catalog.cjs](../naval/sync-catalog.cjs).
- **[MOD]** [naval/model.js](../naval/model.js): funções `initial`, `derive`, `setField`, `adjust`, `canAdd`, `changeType`, `serializePlayer` e instalação/remoção de melhorias.
- **[UI]** [naval/panel.js](../naval/panel.js): `shipBasics`, `shipState`, `repairs`, `economy`, `crew`, `upgrades`, handlers dos controles; projeção da ficha pessoal.
- **[SYNC]** [naval/sync.js](../naval/sync.js), [access.js](../naval/access.js), [database.rules.json](../naval/database.rules.json), [storage.rules](../naval/storage.rules): armazenamento e permissões, transações, validações de servidor.
- **[DES]** [desenho do painel naval de 26/12](superpowers/specs/2026-12-26-navios-design.md), decisões da mesa; login Google posterior substitui Auth anônimo.
- **[PLAN]** [plano Mesa Pirata](plano-mesa-pirata.md), P5 e D3: trabalho futuro e decisões pendentes.
- **[FG]** Ruleset *Savage Worlds* instalado do Fantasy Grounds Unity, inspeção estática em 27/12/2026 de `SavageWorlds.pak` nos arquivos `campaign/record_vehicle.xml`, `campaign/template_vehicle.xml`, `campaign/scripts/vehicle_main.lua`, `campaign/scripts/vehicle_combat.lua`, `scripts/manager_vehicle.lua`, `ct/ct_host_entry_section.xml`. Somente nomes de controles e comportamento estrutural identificados, sem copiar o ruleset. [Documentação da API DB do FG](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996644582/DB). [Ponte atual](../naval/fg/LEIA-ME.md) refere-se a ferimentos de **personagens**, não navios.

**Como ler**: *implementado* = existe no código revisado; *manual* = decisão/registro feito pelos participantes, sem resolução automática; *pendente* = não há valor confirmado ou integração. Campos e unidades do DOC são regras próprias da mesa, não afirmações de que o livro-base SWADE traz a mesma mecânica.

## 2. Inventário de campos persistidos

Objeto `ship` compartilhado por sala. No modo local, a mesma estrutura é guardada no navegador. Todos os valores numéricos abaixo são inteiros, salvo cálculo de preço. Valores vazios de mapas podem não existir no Realtime Database e são normalizados em `{}` pelo SYNC. `-1` significa “não definido/usar padrão”, não é valor jogável. [MOD][SYNC]

| Chave | Campo na ficha / significado | Valores e padrão | Mutabilidade |
|---|---|---|---|
| `schema` | Versão do formato (não nível) | 1; não tem controle de UI | Técnica |
| `type` | Tipo de embarcação; determina estatísticas-base | vazio (sem modelo), `escuna`, `brig`, `navio-pirata`, `fragata`, `galeao`, `nau` | Setup, troca explícita |
| `name` | Nome do navio | texto até 80 caracteres; vazio inicial | Compartilhado |
| `description` | Descrição livre | texto até 2.500; vazio inicial | Compartilhado |
| `portrait` | Imagem do navio | vazio ou URL de até 2.000 caracteres; modo local pode usar data URL JPEG | Compartilhado, upload |
| `commonCrew` | Número de marinheiros comuns, sem ficha individual | 0–10.000, inicial 0; capacidade do modelo é exibida, não bloqueia o contador | Em jogo |
| `minOperational` | Mínimo de tripulantes para operar; informado pelo mestre | −1 indefinido ou 0 até mínimo ideal do modelo pela UI; regra do banco permite até 10.000 | Setup do mestre por convenção |
| `baseValue` | Valor base, em $ da mesa, sobre o qual incidem as melhorias | −1 indefinido ou 0–1.000.000.000; sem tabela oficial de preços-base no DOC | Setup do mestre |
| `emOverride` | Limite personalizado de Espaços de Melhoria (EM) | −1 usa catálogo; 0–1.000; obrigatório para Nau enquanto não houver EM no DOC | Setup do mestre |
| `wounds` | Ferimentos atuais do navio (conta dano, não HP restante) | 0 até máximo derivado na UI; inicial 0; banco aceita 0–20 | Em jogo, +/− |
| `cp` | Crew Points ainda disponíveis/registrados | 0 até limite derivado; inicial CP-base do modelo (0 sem modelo); banco 0–100 | Em jogo, +/− |
| `morale` | Moral da tripulação | 0 Amotinados; 1 Descontentes; 2 Confiáveis; 3 Leais (inicial) | Em jogo, +/− |
| `ignoredWounds` | Quantos Ferimentos têm penalidade provisoriamente ignorada; não é cura | 0 até ferimentos atuais na UI; inicial 0; banco 0–20 | Em jogo, +/− |
| `cannon` | Categoria de artilharia instalada | vazio (original/não definido, sem custo adicional) ou `canhoes-pequenos`, `canhoes-padrao`, `canhoes-de-elite` | Estaleiro |
| `economyMode` | Origem da Riqueza coletiva | `sum` padrão ou `manual` | Setup/configuração |
| `manualWealth` | Faces do dado coletivo manual | 0–1.000; inicial 6 (ex.: 14 mostra d14); 0 é “–” | Configuração econômica |
| `upgrades` | Mapa ID de melhoria → quantidade instalada | vazio inicial; inteiros 1–999 quando presentes, remoção da chave quando quantidade 0; limites específicos §5 | Instalação/remoção |
| `npcs` | Mapa de tripulantes nomeados, por ID aleatório | vazio inicial; estrutura abaixo | Em jogo |
| `repairType` | Modalidade de reparo escolhida | `porto` padrão; `emergencia`, `alto-mar` | Em jogo |
| `repairNotes` | Registro livre de reparos, avarias, tempo e recursos | Até 2.500 caracteres; vazio inicial | Em jogo |

**Trocar modelo**: não equivale a subir nível. `changeType` reinicia estado e melhorias (incluindo limites personalizados, dano, CP, moral, tipo de canhão e modalidade de reparo). Preserva nome, descrição, imagem, marinheiros, NPCs, modo/valor manual de Riqueza, registro de reparos. Jogadores vinculados ficam separados do objeto navio. Atenção: mudança estrutural só após o mestre e jogadores concordarem; não usar como reparo. [MOD][UI]

### Tripulantes nomeados e jogadores

| Entidade / chave | Campo | Domínio |
|---|---|---|
| `ship.npcs.<id>` | identificação técnica de NPC | ID hexadecimal aleatório de 32 caracteres; não é nome |
| `name` do NPC | Nome | até 80 caracteres; inicia “Novo tripulante” |
| `role` do NPC | Função a bordo | texto até 80, pode ser livre e diferente da especialidade |
| `specialty` | Especialidade | vazio (sem especialidade) ou ID de uma das 13 do CAT (§6). UI valida catálogo |
| `portrait` do NPC | Retrato | URL/vazio, limites como imagem do navio |
| `players.<uid>` | Registro por conta vinculada | uma projeção por conta, não ficha inteira; não expor identificadores reais |
| `name` do jogador | Nome do personagem | até 80; nome não vazio exigido pela ação Vincular |
| `wealth` | Faces do dado de Riqueza pessoal | inteiro 0–12; 0 = Falido; cálculo vem da ficha pessoal |
| `wounds` | Ferimentos do personagem, exibidos na barra | inteiro 0 até `maxWounds` (servidor 0–8) |
| `maxWounds` | Capacidade de Ferimentos do personagem | 1–8 no formato; a UI deriva 3 normalmente, 4 com Duro na Queda, 5 com Muito Duro na Queda |
| `portrait` do jogador | Retrato | URL/vazio; próprio jogador pode enviar |
| — | Função/ofício a bordo do PJ, condição NPC, ferimentos de NPC, contratação/pagamento, baixas individuais | não há campo estruturado atualmente; pendência P5 |

[MOD][UI][SYNC][DES][PLAN]. PCs são somente personagens jogadores ligados explicitamente; marinheiros comuns e NPCs não contribuem para a Riqueza. A barra de vida dos jogadores é leitura no painel naval; a alteração de ferimentos é feita na ficha de personagem (ou pelo mestre/ponte na versão em preparação). Desvincular remove o cartão do navio, não apaga a ficha pessoal. O cadastro equivale a uma projeção pequena, não à sincronização de todos os atributos/inventário da ficha pessoal (P1).

Imagens: aceita JPEG, PNG, WebP, GIF até 12 MB; o cliente redimensiona para até 640 px de lado maior e produz JPEG de até 1 MB. Nuvem usa Cloud Storage e guarda URL. A autorização do painel e do banco é por conta aprovada; a regra atual do Storage valida login Google verificado, formato de caminho e imagem, não replica o papel do banco. Não publicar exemplos de URLs reais. [SYNC][UI][DES]

## 3. Campos derivados e modelos

Os valores abaixo vêm do catálogo, reproduzidos como dados de regras de mesa. A faixa ideal é mínimo ideal até máximo de ocupação, **não** o mínimo operacional, que é manual. Resistência inclui a Armadura indicada entre parênteses. Aparar no DOC é “—” para os seis modelos e não possui contador próprio. [DOC, Estatísticas dos Navios][CAT][MOD]

| Modelo / função resumida | Faixa ideal | CP-base | Resistência (Armadura) | Ferimentos máx. | Deslocamento | CdT inicial–máx. | EM-base | Carga-base |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| Escuna / exploração e fuga | 8–15 | 4 | 11 (3) | 3 | 20 | 1–2 | 4 | Muito baixa |
| Brig / versátil | 10–25 | 6 | 13 (4) | 3 | 20 | 1–3 | 6 | Média |
| Navio Pirata / saque e abordagem | 20–30 | 7 | 13 (3) | 3 | 15 | 2–3 | 7 | Boa |
| Fragata / militar | 25–50 | 8 | 15 (5) | 4 | 15 | 2–4 | 8 | Média |
| Galeão / navio de linha | 75–100 | 10 | 17 (6) | 5 | 10 | 3–5 | 10 | Boa |
| Nau / transporte | 35–60 | 6 | 16 (5) | 4 | 10 | 2–3 | **indefinido** | Enorme |

**Atenção à fonte:** Nau tem CdT descrita na seção de estatísticas, mas não é listada na tabela de CdT/EM de melhorias. Não inferir EM de CP. Os exemplos iniciais de tripulação do DOC dão Brig 10–20 e Fragata 25–40; as fichas finais trazem 10–25 e 25–50, respectivamente, valores adotados pelo CAT. Confirmar discrepância com mestre antes de mudar o catálogo.

| Campo mostrado | Cálculo/limite no app [MOD][UI] | Regra de mesa ou observação |
|---|---|---|
| Tripulantes | comuns + número de NPCs nomeados + número de PJs vinculados | Não duplicar um nomeado entre comuns/NPCs/PJs |
| Nomeados / Jogadores | quantidade de registros de cada mapa | a soma vê qualquer cartão, não exige especialista |
| Mínimo operacional | `minOperational` válido; se vazio, “A definir” | decisão manual, não inferir metade do ideal |
| Faixa ideal e máximo | ideal do CAT, máximo do CAT ×1,2 com Alojamentos, arredondado para baixo | capacidade excedida é alerta e não impede inclusão |
| Situação da tripulação | excedido se total > máximo; ideal se total ≥ mínimo ideal; indefinido se abaixo do ideal e sem mínimo operacional; reduzido se ≥ mínimo operacional; insuficiente se abaixo dele | informar estado, não alterar registros |
| CP máximo | CP-base +1 por Alojamentos | CP máximo estrutural distinto de CP disponível |
| Limite de CP | moral 0 → 0; tripulação ideal → máximo; reduzida → piso(máximo/2); insuficiente → 0; sem mínimo e abaixo do ideal → desconhecido | DOC: moral 0 impede gasto. UI usa máximo estrutural como fallback de ajuste se limite é desconhecido, mas avisa. CP atual acima de novo limite gera alerta; ajuste manual, não truncamento automático |
| Resistência / Armadura | base + Casco Reforçado (+1 Resistência) + Blindagem Adicional (+1 Resistência e Armadura por nível) | DOC, melhorias estruturais |
| Ferimentos máximos | base + Estrutura Reforçada (+1) | remoção pode deixar Ferimentos acima do máximo, UI avisa |
| Deslocamento | base +5 por Velas Aprimoradas | não há conversão para velocidade real definida |
| Carga | categoria base, exibição “+1 cat.” se Porão Ampliado | não há unidade/peso, manifesto de carga ou ordem oficial entre todas as categorias no DOC; não inventar tonelagem |
| CdT | base +1 por ampliação instalada sequencialmente, limitada ao CAT | cadência de tiro, não quantidade literal de canhões |
| EM máximo/ocupado | limite CAT ou override; soma quantidade × EM de cada melhoria | EM excedido em override inferior é alerta; não apaga melhoria automaticamente |
| Percentual sobre base | soma dos percentuais das melhorias instaladas × quantidades + percentual do tipo de canhão × CdT atual | preço = arredondar(base × percentual)/100; se base ausente, indisponível. Não é histórico de gastos |
| Riqueza coletiva | modo sum: soma inteira das faces dos dados dos PJs, inclusive d6+d8=d14; manual: faces informadas | exclusivamente para testes; nenhum débito automático [DES] |
| Parte do saque de NPCs | soma das porcentagens das especialidades contratadas | não deduz do saldo; pode exceder 100% se cadastros indevidos, revisar |
| Reparos: teste, tempo, materiais | CAT da modalidade | indicadores, não rolagem, economia ou recuperação automática |

## 4. O que muda durante o jogo e quem muda

**Dois níveis de autorização**. Autorização técnica [SYNC] permite ao proprietário, ao mestre/manager e a jogadores aprovados alterar o objeto navio compartilhado. A convenção de mesa [DOC][DES] atribui decisões estruturais, mínimos, custos, consequências e arbitragem ao mestre, ações e registro aos oficiais/jogadores. O rótulo “Mínimo operacional (mestre)” não é uma trava de permissão. Sem acesso aprovado, não se lê/escreve a sala. No modo local só se altera a cópia do navegador. Alterações compartilhadas passam por transações Firebase e exigem conexão; não há fila offline de gravação do navio. O servidor valida tipos e limites globais; **não valida todas as regras semânticas do modelo** (IDs do catálogo em vários campos, capacidade por tipo, sequência CdT, limite específico de CP/EM etc.). Não confundir bloqueio de UI com regra de servidor.

| Evento | Regra do DOC (resumo) | O que atualizar na UI / autoridade |
|---|---|---|
| Dano ao navio | ferimento estrutural; cada Ferimento ou ataque à tripulação dispara perda de 2d4 marinheiros sem Ases | mestre/oficial registra Ferimentos +1 conforme resultado aprovado e reduz comuns ou remove nomeados quando aplicável; não há rolagem, naufrágio, baixa ou modificação automática |
| CP usados | compartilhados; cada CP gasto dá +1 em teste ligado à embarcação, até 3 por teste; habilidades específicas podem usar CP | oficial/capitão registra gasto em CP −; recuperação por descanso tranquilo de ~1h, repor até limite atual. Não repor após captura automaticamente |
| Tripulação reduzida/insuficiente | abaixo do ideal usa metade arredondada para baixo; insuficiente usa 0 | todos podem registrar altas/baixas; mestre define mínimo operacional e ajusta CP no evento. Capacidade máxima é informativa |
| Moral | escala 0–3; ao aportar após viagem estressante normalmente −1 por viagem; em 0 ocorre motim e 1d6+4 desertores, CP indisponíveis | mestre arbitra perda, deserção e efeitos; ajustar moral, comuns/NPCs, CP manualmente; recompensas e discurso podem recuperar moral |
| Recuperar moral | recompensa de custo/forma a critério do mestre; discurso Persuadir/Intimidar, −1 se porto hostil ou viagem estressante, −2 se ambos; falha crítica −1, falha 0, sucesso +1, ampliação +2, teto 3 | rolagens externas, registrar resultado manual |
| Tripulantes | contratação e saque a partir do catálogo, NPCs na tripulação podem conceder benefícios enquanto a bordo; comuns são contador | adicionar/editar/remover cartão, ajustar comuns; sem registro cronológico, contratação paga ou saque automático; mestre decide condição e custo |
| Recursos/carga | DOC tem categorias de carga e provisões como características de modelo, mas não quantifica inventário do navio | não há campos estruturados de carga atual, provisões, munição ou saldo; usar descrição/notas manualmente até definição |
| Abordagem e combate | DOC prevê posicionamento, flancos, recarga, mobilização, disputa de comando, CP e baixas | não há controles de carta de posição, flanco, contagem de recarga, atracamento, tripulantes destacados ou registro automático de ataques; controlar na mesa/FG; refletir resultados em CP, ferimentos, tripulação, moral |
| Ficha do jogador | nome, Riqueza, ferimentos e retrato espelhados da ficha vinculada | próprio jogador vincula e altera a projeção; mestre/proprietário também tem autorização técnica específica para ferimentos de outros jogadores na regra fonte v0.9.0; não para o perfil inteiro. Na ficha naval, Ferimentos do PJ são só leitura |
| Melhorias e tipo | instalação/remoção no estaleiro; mudança de tipo muda estatísticas | mestre e grupo aprovam; selecionar tipo/instalar/remover manualmente; nenhum gasto ou prazo aplicado pelo app |

Fontes: [DOC, Sendo Comandantes, Tripulação, Crew Points e Moral, Tripulantes Especiais, Combates Navais, Abordagem Naval, Melhorias][MOD][UI][SYNC]. A substituição da perícia da ação por Persuadir ou Intimidar é regra do DOC para capitão/oficial comandando; em tensão Persuadir tem −2. A ficha não faz testes por si.

### Reparos

| Modalidade | Teste de Consertar | Tempo/unidade | Custo/unidade | Efeito manual |
|---|---:|---|---|---|
| Emergência | −2 | uma Ação | sem custo registrado no catálogo | sucesso ignora penalidade de 1 Ferimento até fim da cena; cada ampliação +1 ignorado; falha sem efeito; falha crítica contratempo; não cura |
| Porto | 0 | 4 h por Ferimento | $500 em materiais ou reduzir um dado pessoal de Riqueza de um oficial/capitão conforme regra da mesa | sucesso remove 1 Ferimento; ampliação pode reduzir tempo/benefícios a critério do mestre; falha consome tempo/recursos; falha crítica contratempo |
| Alto-mar | −4 | 8 h por Ferimento | $500 ou alternativa de Riqueza da mesa | sucesso remove 1 Ferimento; falha consome tempo/recursos; falha crítica contratempo |

[DOC, Reparos][CAT][UI]. Escolher modalidade não aplica consequência. Registrar resultado em `repairNotes`, baixar `wounds` só em reparo efetivo, aumentar/zerar `ignoredWounds` conforme duração da emergência. O modelo não sincroniza automaticamente `ignoredWounds` ao reduzir ferimentos, portanto conferir manualmente. Alternativa de Riqueza é de **um personagem** se a mesa optar; não aplicar redução ao dado coletivo automaticamente. Intendente pode reduzir custo de recursos da manutenção/reparos por regra do DOC, não altera automaticamente o valor indicativo de $500.

## 5. Evolução: melhorias, custos e requisitos

Não existe XP, nível, estágio ou progressos próprios do navio no schema. Evolução por novas melhorias em EM é o mecanismo implementado; confirmar D3 do [PLAN] se o mestre quiser estabelecer outro sistema. Equipamento original não ocupa EM. No DOC, instalação/remoção em estaleiro adequado; custo em % do valor base; padrão de uma aquisição por melhoria, salvo exceções. A UI não verifica local, pagamentos, pré-requisitos narrativos ou tempo, nem contabiliza gastos históricos. [DOC, Melhorias Navais][CAT][MOD][PLAN]

| Melhoria | EM | % base | Efeito resumido | Limite/requisito |
|---|---:|---:|---|---|
| Ampliação CdT 1→2 | 1 | 5% | +1 CdT | 1; CdT atual 1 e teto ≥2 |
| Ampliação CdT 2→3 | 2 | 10% | +1 CdT | 1; CdT atual 2 e teto ≥3 |
| Ampliação CdT 3→4 | 3 | 15% | +1 CdT | 1; CdT atual 3 e teto ≥4 |
| Ampliação CdT 4→5 | 4 | 20% | +1 CdT | 1; CdT atual 4 e teto ≥5 |
| Recarga Aprimorada | 2 | 10% | −1 ação de recarga, mínimo 1 | 1 |
| Canhões Frontais | 1 | 5% | bateria frontal CdT 1 | 1; exceto Escuna |
| Canhões Traseiros | 1 | 5% | bateria traseira CdT 1 | 1; exceto Escuna |
| Morteiro | 2 | 10% | bombardeio, dano de jogo 3d6 | 1; Galeão; não combina com Bateria de Morteiros |
| Bateria de Morteiros | 3 | 15% | bombardeio, dano de jogo 4d6+1 | 1; Galeão; não combina com Morteiro |
| Casco Reforçado | 2 | 10% | Resistência +1 | 1 |
| Blindagem Adicional | 2 | 15% por nível | Armadura e Resistência +1 por nível | até 2 |
| Estrutura Reforçada | 4 | 25% | máximo de Ferimentos +1 | 1; só Fragata/Galeão |
| Velas Aprimoradas | 2 | 10% | Deslocamento +5 | 1 |
| Navegação Aprimorada | 2 | 10% | Navegar +1 ao operar navio | 1 |
| Alojamentos Ampliados | 2 | 10% | CP máx. +1 e capacidade +20% | 1 |
| Instalações de Suporte | 2 | 10% | +2 Reparar/Curar a bordo | 1 |
| Equipamentos de Abordagem | 2 | 5% | +2 Atracamento | 1 |
| Arsenal de Bordo | 2 | 10% | em ampliação de embate, troca dado de baixas d4 por d6 | 1 |
| Proteções de Combate | 2 | 10% | −1 baixa em embate (mín. 1) | 1 |
| Porão Ampliado | 2 | 10% | +1 categoria de Carga | 1 |
| Compartimento Especial | 1 | 5% | compartimento com efeito definido pelo mestre | repetível até limite de EM; teto técnico 999 |

Os rótulos/outros efeitos são do CAT, que resume o DOC. Somente Resistência, Armadura, Ferimentos máximos, Deslocamento, ocupação/CP, CdT, Carga-bônus, EM e custo são derivados automaticamente. Os demais efeitos são dicas de regras, não bônus já aplicados aos testes.

**Substituir canhões** (seletor separado, 0 EM; custo por CdT atual): Pequenos 2%/CdT, PA 2; Padrão 4%/CdT, PA 4; Elite 8%/CdT, PA 5. Todos com dano de jogo 3d6+1. [DOC, Melhorias/Artilharia Naval][CAT]. O app estima custo da configuração atual, não registra valor pago ao trocar categoria.

**Validações:** o modelo exige modelo selecionado, EM definido e disponível, máximo por melhoria, tipo permitido, exclusões, exclusividade de morteiros e sequência CdT. Para remover ampliações de CdT, retirar a última antes da anterior. Outras remoções não ajustam estado corrente automaticamente; revisitar CP e Ferimentos se seus máximos caírem. Estaleiro e condições especiais cabem ao mestre. [MOD][UI]

**Características especiais por tipo no DOC, ainda manuais:** Escuna tem opção com CP de segunda mudança de posição; Brig pode gastar CP para ignorar contratempo; Navio Pirata tem opções com CP para atracamento/segunda mudança de posição; Fragata/Galeão podem gastar CP para reduzir ações de recarga; Galeão/Nau têm opção de absorção usando dado d8, Nau também ignora contratempo mediante CP e tem capacidade ampliada de transporte/provisões. Não há campo próprio de habilidade, recarga, quantidade de canhões por direção, absorção ou provisões no catálogo atual. As descrições e os limites de sistemas de combate devem continuar no DOC, sem inferir automação. Para integrar, conferir tabela de limites por direção, CdT e características do modelo com mestre. [DOC, Estatísticas dos Navios e Combates Navais]

## 6. Tripulação especializada: catálogo

O custo é de contratação inicial por NPC, e a porcentagem é sua parte do saque enquanto permanecer a bordo; desconta-se antes da divisão na regra de mesa, manualmente no app. Elegibilidade/condições especiais e remuneração ficam com mestre. O DOC diz que bônus da mesma função não acumulam; não estipula um máximo global de NPCs além da capacidade e condições. O CAT tem `max:1` para cada especialidade, exceto médico `max:2`. Na UI revisada só o limite de médico é efetivamente imposto: duplicar qualquer outra especialidade é possível e soma o percentual; corrigir no P5 ou definir política com mestre, sem inventar acúmulo de bônus. [DOC, Tripulantes Especiais/Recrutamento e Saque][CAT][UI][PLAN]

| Especialidade | Recrutamento | Saque | Benefício de jogo (manual) | max CAT |
|---|---:|---:|---|---:|
| Timoneiro | $1.000 | 5% | +1 Navegar para mudança de posição | 1 |
| Navegador | $1.500 | 5% | +2 Navegar em navegação/rotas/viagens | 1 |
| Mestre Artilheiro | $3.000 | 10% | +2 Atirar com artilharia | 1 |
| Cozinheiro | $750 | 1% | +1 nos testes de recuperação de Moral | 1 |
| Capataz | $1.000 | 10% | +2 Intimidar para comando | 1 |
| Olheiro | $800 | 5% | +1 para detecção de navios/perigos | 1 |
| Carpinteiro Naval | $1.500 | 5% | +2 Consertar em reparos do navio | 1 |
| Médico de Bordo | $2.000 | 10% | reduzir baixas em 2 (1 em abordagem) | 2 |
| Contramestre | $1.500 | 5% | +2 Persuadir para comando | 1 |
| Intendente | $1.000 | 5% | −10% no custo de recursos de manutenção/reparo | 1 |
| Veterano de Guerra | $2.500 | 5% | 1 vez por combate pode impedir baixas de um Ferimento | 1 |
| Mestre dos Marinheiros | $2.000 | 10% | 1 vez por viagem pode evitar perda de 1 Moral | 1 |
| Mestre de Abordagem | $1.500 | 5% | +1 nos testes de abordagem da tripulação | 1 |

Não existem marcadores “usado neste combate/viagem”, ficha de combate do NPC, carteira ou registro de mortes. Perdas da tripulação não devem alterar silenciosamente o estado de PJs; resolver na mesa quem foi afetado. O médico reduz o número de baixas conforme arbitragem, não o contador de ferimentos do navio.

## 7. Fantasy Grounds Unity — correspondência de campos

**Importante:** esta é uma relação semântica para uma futura integração e não formato XML final. Nenhum navio foi importado em campanha real ou modificado para produzir este documento. O FG SWADE possui registros `vehicle` e controles `vehicle_main` / `vehicle_combat`. A ficha naval da Mesa Pirata contém regras próprias que não são campos nativos comprovados. A inspeção estática [FG] verifica nomes de controles; não garante caminhos completos, tipos de todos os nós ou comportamento na interface. Não usar XML de personagem para veículo nem escrever no db.xml de campanha.

| Campo Mesa Pirata | Possível destino no FG | Confiança / observação |
|---|---|---|
| Nome | nome do registro do veículo | semântica direta; caminho de DB exato a validar com ficha fictícia |
| Tipo e função do modelo | `catname` ou `group` como classificação, notas | controles existem; correspondência a decidir; não assumir enum nativo com os seis tipos |
| Descrição | `notes` (texto); notas privadas do mestre em `gminfo` somente se necessário | notas existem; **não** sincronizar segredo do mestre para site |
| Retrato do navio | imagem/token do veículo | pendente; não inferir caminho, upload ou sincronização |
| Resistência / Armadura | `vehicletoughness` (texto “13 (4)”), separado de `heavyarmor` | confirmado estaticamente: parser lê total e valor entre parênteses; Armadura numérica não significa Heavy Armor automaticamente |
| Deslocamento | `topspeed` (texto) / velocidade no rastreador | controle e parser presentes; unidade/conversão do Deslocamento da mesa não validada, não converter automaticamente |
| Ferimentos atuais | controle de ferimentos do rastreador; gerenciador de veículos consulta `main.wounds` | caminho relativo observado em código; sinal/conversão, máximo e tratamento de incapacitação exigem teste em veículo fictício, não copiar regra de personagem |
| Ferimentos máximos / ignorados | configuração de resistência a dano ou extensão | não confirmado caminho equivalente; ignorados é regra da mesa |
| CP atual/máximo, Moral e situação | campos customizados/nota, não nativos confirmados | pendente |
| Tripulação total, ideal/limites | `crew` (texto) | controle existe, não equivale a contagem numérica e faixas; não sobrescrever sem decidir formato |
| NPCs, nomes, função, especialidade | abas/controles `sub_passengers`, operador `operator`/`operator_name`; fichas NPC | controles de ocupantes existem; não há equivalência confirmada a mapa de NPCs e bônus. Associar por ID e validar |
| Jogadores vinculados (nome, riqueza, ferimentos, retrato) | referências a personagens/ocupantes | não duplicar fichas; ponte P0 é somente dos ferimentos de personagens. Riqueza/função/retratos não sincronizados pelo FG nesta etapa |
| Carga-base/bônus e conteúdo | `notes` ou extensão | campo de tonelagem/manifesto não confirmado |
| Valor-base | `cost` (texto) | controle nativo existente; custo da Mesa Pirata não é necessariamente “cost” total |
| Riqueza coletiva / modo / manual, saque NPC | extensão/nota | regras próprias, sem campos nativos confirmados |
| EM e melhorias | `sub_modifications` | lista de modificações existente, sem correspondência confirmada a EM, catálogo ou custo; não mapear automaticamente |
| CdT / PA / tipo de canhão e armamento | `sub_mountedweapons` em `vehicle_combat` | há armas montadas; CdT de salva naval, limites por tipo, custos e recarga customizados não validados |
| Modalidade/registro/tempo/custo do reparo | `notes` ou extensão | não há regra/controle confirmado equivalente |
| `schema`, IDs, modo de acesso | só integração | jamais expor dados de autenticação, produção ou IDs reais |

[FG] também possui tamanho (`size`), Manobrabilidade (`handling`), tipo de manobra (`maneuvertype`), disponibilidade (`availability`) e outros controles que não têm equivalente explícito na ficha da Mesa Pirata. Deixar sem mapeamento, não inventar valores. Antes de desenvolver: criar veículo fictício em campanha de teste, salvar/exportar somente esse registro; comparar nós e tipos com o ruleset; verificar sinais e ação real de dano/reparo; testar rejeição de IDs de personagens e registro duplicado. Definir autoridade para cada recurso; nada de integração naval automática até validação.

## 8. Navio fictício: exemplo preenchido

**Albatroz de Papel** (nome, descrição, integrantes, valor e mínimo inventados para testar; não é um navio real da campanha). Imagem em branco. Tipo Brig: navio de navegação costeira; “Embarcação de teste para conferir a ficha”.

| Campo | Valor |
|---|---|
| Tipo, nome, descrição, retrato | Brig / Albatroz de Papel / descrição acima / sem imagem |
| Comuns / nomeados / PJs vinculados | 8 / 1 / 2 = 11 |
| NPC | “Marinheiro A”, função Reparos, especialidade Carpinteiro Naval, sem imagem; custo $1.500 e 5% |
| PJ 1 / PJ 2 | “Personagem A” d6, 1/3 Ferimentos; “Personagem B” d8, 0/3; imagens vazias |
| Mínimo operacional | 6 (exemplo definido pelo mestre) |
| Faixa ideal / máximo / situação | 10–25 / 25 / ideal |
| CP-base / limite / atual | 6 / 6 / 4 |
| Moral | 2, Confiáveis |
| Ferimentos do navio / ignorados | 1 / 3, ignorados 0 |
| Resistência (Armadura) | 14 (4) |
| Deslocamento / Carga | 20 / Média |
| Melhorias | Ampliação CdT 1→2 (1 EM e 5%); Casco Reforçado (2 EM e 10%) |
| CdT / categoria | 2 de 3; Canhões Padrão (0 EM, 4% ×2 = 8%) |
| EM ocupado / máx. | 3 / 6; `emOverride=-1` |
| Valor base / % / custo estimado | $10.000 (hipótese) / 5+10+8=23% / $2.300; contratação não inclusa |
| Modo economia / valor manual | sum / 6 guardado, não utilizado |
| Riqueza coletiva | d6+d8 = d14; sem alteração automática dos dados individuais |
| Parte do saque | 5% |
| Reparar | Porto, 4h, teste 0, $500 por Ferimento; nota “Aguardando reparo de 1 Ferimento”, sem efeitos automáticos |
| Schema | 1 |

Exemplo em jogo: se reparo em porto tiver sucesso, registrar custo/tempo e ajustar wound 1→0. Se a tripulação cair de 11 para 8, torna-se reduzida (mínimo 6; ideal 10): CP limite passa a piso(6/2)=3; se CP registrado ainda for 4, a UI alerta e requer ajuste manual. Se Moral alcançar 0, limite CP passa a 0 e registrar efeitos de motim separadamente. Esses resultados seguem [MOD][DOC], não dados de campanha.

## 9. Checklist P5 antes de alterar código

1. Confirmar mínimo operacional e valor base de cada modelo e EM da Nau; manter indefinido até decisão. Resolver discrepâncias de faixa do DOC e limites de baterias.
2. Confirmar D3: sem nível/XP no esquema atual; definir se existe progresso próprio. Custos/tempo de estaleiro, registro de pagamento e histórico de instalações são pendências.
3. Harmonizar limite/duplicidade de especialistas (incluindo médicos), percentual de saque, contratação/baixas, dados de oficiais e função a bordo dos PJs. Não automatizar custo ou dedução coletiva sem nova decisão.
4. Definir carga/provisões: categorias apenas versus inventário quantificado; decidir sequência de categorias e efeito da melhoria; nenhum limite em peso atualmente.
5. Decidir se CP/ferimentos que excedam novo teto são automaticamente ajustados ou exigem confirmação; duração/remoção de penalidades ignoradas.
6. Separar regras de permissão de mestre/edição por todos; validação de servidor e UI devem concordar antes de automatizar. Se mudar regras, testes de emulador obrigatórios.
7. Integrar posteriormente apenas campos FG que forem comprovados em veículo fictício; preservar P0/P1 e as fichas já existentes.
8. Não publicar o site, regras, dados reais ou segredos como parte deste PR. O documento é só a referência de P5, não sua implementação.

