# Mesa Pirata — critérios obrigatórios de aceite visual da ficha

**Decisão D-ACEITE-VISUAL-20261228 • 28/12/2026, Brasília.** Autoridade: pedido explícito de Pedra de tornar a direção de arte critério de aceite obrigatório de qualquer versão da ficha. Escopo: Mesa Pirata, ficha de personagem e superfícies ligadas (Criação, Em jogo, Modo Ação, Level Up, Navios e visão do Mestre). Estado: requisito decidido; este documento não declara que uma versão existente foi aprovada nem altera o aplicativo.

Referências: [Histórico, decisões 01–06](historico-mesa-pirata.md), [registro canônico D-001–D-005 e D-041](registro-decisoes.md), [quatro mockups aprovados como referência de estrutura e hierarquia](mockups/README.md). Seus valores e personagens são exemplos; não são regras de jogo nem aprovação irrestrita de cada textura/asset. As decisões de função e autorização permanecem nos documentos próprios.

## 1. Identidade de arte (obrigatório)

O princípio é **realismo histórico estilizado + pintura de RPG**, com proporções e materiais críveis, acabamento de ilustração digital, luz natural clara e contraste suficiente. Não é tema genérico escuro, fantasia medieval nem interface plana que substitui a proposta aprovada.

| ID | Elemento | Critério observável de aceite |
|---|---|---|
| AV01 | Ambiente histórico | A ficha comunica pirataria marítima de 1710 e luz do dia. Tábuas claras desbotadas pelo sol, pregos visíveis, sinais de uso, sem escurecer dominantemente a cena. Objetos, ferramentas e embarcações plausíveis na época. |
| AV02 | Papel e materiais | Superfícies de leitura lembram papel artesanal claro; couro, lona, ferro gasto, latão e corda de cânhamo são materiais reconhecíveis, com textura e peso visual coerentes. Nenhuma textura precisa competir com o texto. |
| AV03 | Retrato / identidade | Retrato em moldura de madeira, nome/conceito legíveis em papel. Moldura não corta informação essencial nem rosto sem intenção; estado sem retrato tem placeholder deliberado da mesma linguagem visual. |
| AV04 | Atributos e recursos | Atributos em placas metálicas; dados poliédricos reconhecíveis, correspondentes ao tipo/valor exibido pela ficha (d4, d6, d8 etc.). Ferimentos, Benes, Fadiga, estado e PP quando aplicável são legíveis e navegáveis. Ícone ilustrado não deve sugerir dado/estatística inexistente. |
| AV05 | Vantagens, trilhas e ligações | Cartas com gravuras de RPG distinguíveis e nós ligados por cordas físicas que aparentem tensão, nós e/ou fixação quando cabível. A corda representa somente pré-requisito verdadeiro; nenhum ornamento pode parecer ligação inexistente, esconder rótulo ou bloquear o toque. |
| AV06 | Inventário | Equipamento e inventário usam couro/bolsas/organização visual coerentes com bordo. Nome, quantidade, estado e ações permanecem legíveis; adorno não se confunde com controle. |
| AV07 | Navio | Ambiente marítimo distinto do de Personagem: vista do oceano, luz do dia, embarcação e materiais navais reconhecíveis. Instrumentos/placas de latão, mar e espuma podem apoiar navegação, não encobrir tripulação ou controles. |
| AV08 | Variante sob autorização | Preparar e verificar as duas variantes definidas nas decisões 03–05. A primeira conserva a linguagem histórica; a segunda expande a identidade sem perder hierarquia, legibilidade, ficha, navio ou estado funcional. O jogador não vê botão, rótulo, opção, dica, asset revelador ou prévia sem autorização. Não descrever a narrativa de transição em UI, capturas compartilhadas ou documentação pública nova. Controle somente por autorização efetiva da mesa conforme regra vigente. |
| AV09 | Assets | A superfície final usa o asset temático correspondente, sem fallback indevido para fundo neutro, placa solta, emoji ou ícone genérico quando já existe material adequado. Placeholder intencional (retrato ausente, carregamento, erro) é exceção funcional, não substituto silencioso. Requisições de imagens/fontes/CSS exigidos pela cena retornam HTTP 200 em carregamento frio; sem 404/403, erro de decodificação ou imagem vazia. Texturas e pranchas decorativas não trazem texto acidental, marcas de interface, números, letras, marca-d'água ou caracteres embutidos na imagem: rótulo e valor vêm da UI, preservando acessibilidade. |

Uma alteração pode evoluir a aparência e trocar assets por versões melhores, mas precisa demonstrar que mantém a identidade. O que ainda não foi fechado (paleta exata, dimensões específicas, ilustração individual) não deve ser congelado artificialmente: justifique a escolha e compare com as referências.

## 2. Composição, hierarquia e adaptação

Use as quatro referências: [histórico mobile](mockups/historico-mobile.png), [histórico desktop](mockups/historico-desktop.png), [variante mobile](mockups/fantasia-mobile.png) e [variante desktop](mockups/fantasia-desktop.png). Compare proporção dos blocos, ordem de leitura, relações espaciais e peso visual, e não pixels idênticos. Os mockups nem sempre contêm funções posteriores: uma integração não deve desaparecer para "caber na arte".

| ID | Critério | Como verificar |
|---|---|---|
| AV10 | Desktop | Em 1440 px de largura, retrato/identidade, recursos e estatísticas relevantes ficam reconhecíveis em primeiro plano; consulta de ficha/atributos, vantagens, equipamento e ações têm grupos claros, com densidade proporcionada e áreas de respiro como nos mockups. Não transformar tudo em uma coluna móvel sem motivo. |
| AV11 | Celular | Em 390 e 430 px, os mesmos elementos se reorganizam verticalmente, com ordem lógica, controles próximos aos dados e ação principal visível quando aplicável. Não encolher o desktop até ficar ilegível nem ocultar funções essenciais. |
| AV12 | Tablet / dimensão intermediária | Em 686 px, testar a reorganização entre coluna móvel e grade desktop. Se houver modo tablet específico, testá-lo também no viewport declarado. Não manter coluna ociosa, sobreposição, corte horizontal ou salto de layout que dificulte leitura. |
| AV13 | Modo de ficha | Criação, Em jogo, Modo Ação e Level Up preservam seu fluxo, controle primário e estado. Nome/retrato/recursos em contexto, ação e alvo com feedback legível, cartas/cordas dos requisitos, inventário e consulta conforme o modo. Não mostrar PP/Poderes a quem não os possui nem antecipar informação protegida. |
| AV14 | Leitura e interação | Texto normal com contraste mínimo 4,5:1; texto grande e indicadores/limites necessários dos controles com mínimo 3:1. Medir no fundo efetivo, inclusive onde houver textura. Alvos de toque preferencialmente 44 × 44 CSS px, com espaçamento suficiente; se algum controle realmente exigir alternativa menor, justificar e provar que há alternativa acessível. Foco visível, rótulo/nome acessível, ícone acompanhado de significado, estado distinguível sem depender apenas da cor. Sem texto cortado, botão inalcançável, scroll horizontal global ou contraste mascarado por textura. |
| AV15 | Funções preservadas | Comparar antes/depois usando a mesma ficha fictícia e o conjunto de ações relevantes: criar/revisar, trocar retrato, avançar/voltar, consultar, selecionar alvo/rolar, editar recursos válidos, inventário, recuperar estado, navegar e permissões. Verificar estados carregando, vazio, sem conexão e erro aplicáveis; nenhum campo desaparece por acidente, nenhum comando muda de sentido, nenhum modal bloqueia a navegação. Desenho não substitui regra, validação, sincronização ou ação nativa do FG. |

## 3. Evidência obrigatória por versão

Esta verificação é uma **porta de aceite** para qualquer versão que altere ou publique a ficha (mesmo se a alteração for descrita como técnica, correção pequena, integração, CSS ou QoL). Não basta o teste funcional passar, não basta um mockup solto, e uma versão não recebe aceite automático só por parecer próxima de uma imagem. Verifique a versão efetiva que se quer mesclar/publicar.

1. Identifique hash/PR e versão do candidato, hash/versão de comparação, executor, data, ambiente, dimensões e modo da interface. Use fichas fictícias, sem dados reais ou segredos.
2. Capture **antes e depois** da mesma área/estado, com recarga fria e após carregamento de fontes/imagens, layout e animações estabilizados. Identifique fase autorizada no ambiente de teste sem expor spoiler em material público de jogador. Capture 390 × 844, 430 × 932, 686 × 900 e 1440 × 900 CSS px (ou alturas equivalentes justificadas); sempre identifique se viewport emulado ou aparelho físico. Nos modos aplicáveis, compare as quatro referências, as duas variantes autorizadas, Criar → Em jogo → Level Up e Modo Ação, além das superfícies de Mestre/Navios afetadas. Se uma captura não se aplica, marque N/A com motivo, nunca como PASS.
3. Valide recursos nos logs de rede após recarga fria; confirme HTTP 200 dos assets requeridos e zero imagem/decodificação quebrada ou regressão visual. Capture também estados deliberadamente vazios/erro quando relevantes, para distinguir fallback intencional de recurso faltante.
4. Compare hierarquia, proporção e cor com os mockups e critérios AV01–AV15. Meça contraste/toque com inspeção DOM e contraste no fundo composto (inspeção visual quando o fundo for complexo); teste teclado, toque/rolagem e a função representativa. Evidências deixam claro o que foi apenas visual, emulado, automatizado ou físico.
5. Registre cada item como PASS, FALHA, N/A justificado ou NÃO TESTADO. No PR/release, anexe ou faça referência acessível às capturas e ao registro de testes; não armazene arquivos de campanha, conteúdo protegido ou material que revele a surpresa a jogadores. Quando o material não puder estar no Git público, use evidência privada autorizada e mantenha no PR somente resumo não sensível.
6. Toda falha ou item obrigatório NÃO TESTADO impede aceite visual; corrija e reteste no candidato. A decisão de exceção é exclusivamente de Pedra, de forma explícita, pontual e registrada (IDs, versão/escopo, motivo, risco e pendência). Não presumir que uma publicação anteriormente autorizada, avanço técnico ou saldo de IA dispensa o critério. Nenhum agente pode autoaprovar exceção. Sem esse aceite, não promover o candidato a merge/deploy.

## Checklist copiável para PR e publicação

- [ ] Versões/hash comparáveis identificados; capturas antes/depois no estado estabilizado, sem dados reais.
- [ ] AV01–AV09: materiais, época/luz, retrato, placas/dados, cartas/cordas, couro, navio, duas variantes sob autorização e assets válidos.
- [ ] AV10–AV13: hierarquia/proporção dos mockups, layout 390/430/686/1440, modos e recursos condicionais.
- [ ] AV14: contraste, alvos, foco, rótulos e legibilidade; sem overflow ou perda de controle.
- [ ] AV15: funções e estados preservados, testes técnicos relacionados; alterações comparadas à versão efetiva.
- [ ] Evidência com PASS/FALHA/N/A/NÃO TESTADO no [registro de testes](registro-testes.md), distinguindo ambiente físico/simulado. Falhas/pendências corrigidas e retestadas, ou exceção explícita de Pedra registrada.
- [ ] Revisão humana do PR e autorização de publicação conforme AGENTS.md. Aceite visual não é autorização automática para merge/deploy.

**Este registro estabelece o requisito, não altera nem valida retroativamente as versões em circulação.**
