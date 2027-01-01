# Navio no Fantasy Grounds · candidato para 02/01/2027

Pedra pode testar a janela diretamente em uma campanha descartável do Savage Worlds. O pacote de teste é `Mesa-Pirata-Navio-teste.ext`, gerado pelo comando do fim deste documento; ele não fica no repositório. A ponte é opcional para este ensaio. A extensão mantém o nome **Mesa Pirata - Ponte com a Forja** e a versão **0.9.4**. Use o arquivo e a impressão digital do registro de testes para distinguir este candidato de uma cópia anterior.

## Roteiro de mesa

1. Com o FG fechado, guarde a extensão Mesa Pirata anterior fora da pasta `extensions`. Copie o candidato para essa pasta. Abra uma **campanha de teste** Savage Worlds e marque **Mesa Pirata - Ponte com a Forja**.
2. Como mestre, digite `/navio` antes de importar qualquer embarcação. O chat deve avisar que a campanha ainda não tem navio. Carregue o módulo de catálogo e faça uma **cópia local** de uma Escuna em Veículos. Digite `/navio` de novo. Clique no link ao lado do nome, ou digite o comando com o ID que apareceu.
3. Abra também a ficha de veículo dessa mesma cópia. Confira o nome, os ferimentos e o CP. A moral deve aparecer como **não definida**. Digite **2** na caixa de moral inicial da janela Navio, clique em **+** e confirme. Deve aparecer **2 · Confiáveis**, e o campo Moral na ficha de veículo deve conter **2**. A faixa de tripulação do modelo não preenche a contagem de marinheiros comuns.
4. Na janela Navio, clique em **+** em Ferimentos. Confira o mesmo número na ficha de veículo. Edite o número por lá e saia do campo. Confira a janela e abra **Diário**. O último registro deve dizer **editado na ficha de veículo**. Use **Desfazer último** e confirme. Confira que apareceu uma nova linha e que os dois números voltaram juntos.
5. Em **Melhorias**, na Escuna original, escolha **Ampliação CdT 1 → 2**. Clique em **Aplicar**. Confira o custo e a mudança de EM e cancele. A quantidade e os EM devem continuar iguais. Repita e confirme. Os EM devem subir de 0 para 1 na janela e em `mods_current` do veículo. Experimente **Provisórios** para mudar a base de preço N1 apenas deste navio. A próxima prévia usa o valor confirmado. Riqueza continua sob controle do mestre.
6. Confira **Canhões**, **Especialistas** e **Reparos**. O mestre confirma cada troca, contratação ou resultado de reparo. Porto e alto-mar recuperam um ferimento por confirmação de sucesso. Emergência registra uma penalidade ignorada e conserva os ferimentos. **Remover** em Emergência encerra uma penalidade ignorada. Em **Modelo**, as setas selecionam um tipo para **Aplicar**. Para dar um nome próprio, digite-o no campo e use **Renomear**.
7. Feche as duas janelas, encerre a campanha normalmente, abra a mesma campanha e repita `/navio`. Nome, moral, ferimentos, instalação e diário devem reaparecer. Faça uma segunda cópia de teste e verifique que mexer nela conserva os valores da primeira.

### Tripulação, postos e consulta no app

1. Na janela Navio, clique em **Tripulação**. Com **Anterior** e **Seguinte**, escolha um personagem e clique em **Embarcar**. O primeiro embarque já cadastra o navio.
2. Para um oficial NPC, vá até **NPC pelo nome**, digite o nome exato de um NPC da campanha e clique em **Embarcar**.
3. Abra **Postos**, digite uma chave simples, como `leme`, use **Trocar ocupante**, **Aplicar** e **Confirmar**.
4. Embarque a mesma pessoa no segundo navio. O posto antigo deve ficar livre. **Desembarcar** tira do navio sem mudar a ficha da pessoa.

Embarque e desembarque não entram no diário: para voltar atrás, use o botão contrário. Um ocupante de outro navio, ou que já ocupa outra vaga, é recusado. Os comandos `/navioscore` continuam existindo para preparar vários navios de uma vez, antes do primeiro cadastro.

A consulta externa depende da **ponte desta revisão**, do app Core e das regras candidatas em ambiente de teste. Com os componentes configurados, inicie a ponte local em modo campanha com `--campanha --navios-core`, faça o emparelhamento de teste já previsto no painel e vincule o perfil à ficha fictícia. O jogador embarcado deve ver o nome, ferimentos, CP, moral, marinheiros e postos do seu navio. O perfil sem embarque vê a mensagem de ausência de vínculo. A extensão sozinha é suficiente para os passos 1 a 7.

## O que pode falhar na primeira execução real

| Sinal que Pedra vê | O que conferir |
|---|---|
| Extensão ausente no lançador ou comando desconhecido | Campanha Savage Worlds, arquivo com terminação `.ext`, uma única cópia ativa e pacote com o hash esperado. Confira o console do FG ao carregar a campanha. |
| O catálogo está aberto, mas a lista continua vazia | O comando procura registros locais em Veículos. Confirme que o navio foi copiado para a campanha. Um link para o registro do módulo tem outro endereço. |
| Há um nome no chat, mas o clique não abre | Experimente a alternativa `/navio id-xxxxx` exibida na mesma linha. Se esse comando abrir, a falha está no atalho do chat. Se ambos falharem, anote o erro do console. |
| Fundo, letras ou botões ausentes, ou linhas cortadas | Registre captura, tema, escala da interface e versões FG/SWADE. A renderização dos recursos do CoreRPG no tema local depende deste teste. |
| Um contador pede para conferir o rótulo | Procure uma única ocorrência do rótulo com o respectivo campo de texto. Texto inesperado e rótulo ambíguo são preservados. O mestre pode corrigir a ficha original. |
| O número só muda ao sair do campo, ou a mudança chega duas vezes | Saia do campo e confira o diário. Espera-se um único evento por atualização numérica confirmada pelo ruleset. A frequência de notificação durante a digitação e o recálculo de EM/armas pelo SWADE exigem observação real. |
| Funciona até fechar, mas reabre com outro valor | Confira campanha, ID local e última entrada no diário. Registre valor antes/depois e console. A simulação cobriu nova VM e escrita interrompida, mas o salvamento em disco pertence ao FG. |
| Mensagem "O veículo manteve outro valor" | O Savage Worlds recalculou ou recusou o campo. A janela fica com o valor do veículo e não trava. Anote o campo: EM (`mods_current`) é o mais provável. |
| Textos com "Ã£" ou quadrados no lugar de acentos | A sonda de acento não funcionou neste FG. Envie captura; os números não são afetados. |
| Janela funciona e app fica vazio | Confira a opção naval da ponte, o emparelhamento, o vínculo Core e se o ambiente de teste aceita as novas regras de leitura. Exposição de outro navio ou de notas bloqueia o aceite. |

## Fontes por campo e decisões da implementação

| Campo | Fonte durante o jogo |
|---|---|
| Nome | `vehicle.name`. Reconhecimento inicial de tipo exige nome exato de um dos seis modelos após normalização. Nome personalizado sem tipo pede seleção pelo mestre. |
| CP registrados, ferimentos e moral | Texto nativo associado a **CP atual**, **Ferimentos** e **Moral**. O resolvedor percorre todos os `labelN` e só usa o `fieldN` correspondente a um rótulo único. A cópia observada no diário serve para detectar alterações e calcular diferenças. |
| Capacidade de ferimentos e CP | Base numérica do rótulo **Ferim. máx.** e **CP máx.**, quando utilizável. Para a base ausente vale o modelo do catálogo. As melhorias somam seus bônus uma vez. O CP disponível é limitado por moral, marinheiros e tipo. Com moral indefinida, o limite fica pendente. Os CP registrados permanecem visíveis mesmo acima desse limite. |
| EM | Uso vem de `mods_current`, incluindo EM já ocupados antes da extensão. Cada instalação/remoção movimenta esse número pela diferença. Capacidade vem de `mods_max`, depois do modelo e, para Nau sem valor, de N2. A lista nativa de modificações preexistentes permanece no veículo. |
| Bateria | Uma bateria naval reconhecida em `weaponlist` fornece a categoria. A troca confirmada atualiza o nome e a PA desse registro. Desfazer restaura inclusive a grafia e a PA anteriores. Armamento ambíguo bloqueia a troca. Sem bateria reconhecível e sem ambiguidade, a escolha fica como configuração da Mesa. |
| Marinheiros comuns, contratos de especialistas, quantidades instaladas, penalidades ignoradas, tipo e provisórios | Ramo `vehicle.id-….mesapirata_naval.ficha`. Contratos são contados por especialidade. A escala de marinheiros comuns segue o modelo atual do JS. Nomear oficiais e atribuir postos usa o cadastro de vínculos Core. |
| Tripulação ideal, requisitos, percentuais, valores e reparos | `naval/catalog.json` e `naval/provisorios.json`, convertidos no build para Lua. A prévia usa `naval/model.js` e `naval/regras-navio.js` como referência de equivalência no escopo implementado. N1–N8 têm editor por navio. N3 aplica o limiar de zero CP e a fração abaixo da tripulação ideal nos dois motores. N6 ordena as categorias da carga. N8 aparece na descrição da bateria auxiliar. N7 registra a escolha de captura para resolução manual. |
| Postos e oficiais | `MesaPirataNaviosCore` mantém um único cadastro para o veículo. A janela valida embarque, duplicidade e ocupação antes de confirmar. |
| Histórico | Sequência por veículo, data, autor do host, campo, diferença e motivo. Valores absolutos identificam configurações e transições de texto não numérico. Até 64 eventos recentes por veículo, sequência crescente mesmo após a retenção. Uma operação pendente contém a pré-condição e o destino para recuperar escritas nativas interrompidas. Desfazer acrescenta uma inversão do último evento que ainda possa ser desfeito; se um campo mudou por fora, ele é pulado. Edições seguidas do mesmo campo na ficha de veículo, em até 10 segundos, viram um evento. |
| App | Projeção branca de campos de jogo no canal já emparelhado. O filtro por embarque acontece antes da gravação da projeção individual. Metadados privados do veículo, notas, histórico e caminhos de registros ficam fora dela. O host recusa comandos navais remotos no candidato. |

## API e recursos visuais empregados

O XML declara uma classe própria, `mp_navio`. A ficha SWADE de veículo continua com sua própria classe. Não há herança, mesclagem ou template de controle dependente do Savage Worlds.

| Classe, controle ou recurso | Referência pública |
|---|---|
| `windowclass`, `placement`, `sheetdata`, script de janela | [windowclass](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996645644/windowclass) |
| `stringcontrol` para rótulos e entradas temporárias | [stringcontrol](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996645166/stringcontrol) |
| `buttoncontrol` com texto e `onButtonPress` | [buttoncontrol](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996644896/buttoncontrol) |
| `bounds`, `backcolor`, `readonly`, visibilidade | [windowcontrol](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996644833) |
| Frame `storybox` e fonte `sheettext` | [Exemplo oficial de janela com esses recursos](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996644483) |
| Lista local de chat, `shortcuts`, comando | [Comm](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996644567/Comm) |
| `openWindow`, `findWindow`, nó associado e fechamento | [Interface](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996644632/Interface) e [windowinstance](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996644858) |
| Campos tipados e notificação por caminho curinga | [DB](https://fantasygroundsunity.atlassian.net/wiki/spaces/FGCP/pages/996644582/DB) |

O XML declara ISO-8859-1 e usa referências numéricas para os acentos. O gerador preserva os bytes UTF-8 de nomes e efeitos por escapes em Lua. A localização de rótulos tolera acentos vindos de UTF-8 e Latin-1. Continuam para o FG real o tema, a exibição de acentos, o clique no link e os eventos concretos de edição do Savage Worlds.

## Reprodução do pacote e evidência

Na raiz do checkout, com Node 24:

```sh
node naval/build.cjs --check
node naval/fg/pacote.cjs --ext Mesa-Pirata-Navio-teste.ext
NODE_PATH=$PWD/core-ui/node_modules:$PWD/node_modules node --test --test-concurrency=2 tests/*.test.cjs
node --test --test-concurrency=2 core-ui/tests/services.test.mjs core-ui/tests/navio-fg-browser.test.mjs
```

O comando `--ext` empacota somente o XML e os scripts que ele referencia. Dispensa configuração Firebase. As contagens e a impressão digital do candidato estão no [registro de testes](../../registro-testes.md). As escolhas técnicas estão no [registro de decisões](../../registro-decisoes.md). Próximo passo de Pedra em 02/01: executar o roteiro em campanha descartável e registrar o resultado com as versões do FG, SWADE e da extensão.

## Limites conhecidos

- O diário fica dentro do registro do veículo. Se o mestre compartilhar a ficha do navio com jogadores ou puser o navio no rastreador de combate, o FG pode enviar o histórico ao computador deles, mesmo sem mostrar na tela. Não foi verificado no FG real. Até verificar, não compartilhe navio inimigo.
- As regras do Firebase desta revisão precisam ser publicadas antes ou junto da ponte nova: as atuais recusam os campos novos do navio.
