# Rolagens livres (P0 — paridade com a ficha)

A primeira fatia de paridade com o Fantasy Grounds permite escolher e rolar atributos, perícias treinadas e Teste sem perícia diretamente na ficha finalizada, mesmo antes de incluir o personagem no Combat Tracker.

- O botão **Rolagens** fica na ficha em jogo, quando a ficha do Fantasy Grounds vinculada fornece as ações. Não existe abertura automática fora do combate. O modo ação de combate continua abrindo quando o personagem entra no rastreador.
- A tela normal contém apenas Perícias e Atributos. Nenhum seletor de alvos, turno, rodada, ataques, poderes ou danos. Esta fatia não engloba rolagens de poderes fora de combate ou tarefas personalizadas.
- A extensão publica o catálogo de testes das fichas mesmo quando não estão no rastreador; o painel só publica o catálogo para o jogador com vínculo UID ↔ ficha e que exista na mesa. Não se inventa um combatente nem um alvo.
- O protocolo existente usa a operação `s`/ `a`, com `target='x'` explícito e o identificador real do nó. Nenhum novo caminho Firebase nem mudança de regras. O painel confere o vínculo, a ficha da mesa, a idade do pedido, os itens publicados e o escopo fora do combate: apenas atributos/perícias sem alvo. A extensão valida novamente. A lógica existente marca e deduplica o pedido. O estado de ações desaparece se a ponte cair.
- No motor SWADE, `TraitManager.rollTrait` recebe o ator da ficha, seus dados e, fora do rastreador, `aTargets={}` e `bNoTargeting=true`. Não se altera o mecanismo de testes, não se força alvo e não se desativa a aplicação de efeitos/modificadores. Para a rolagem sem perícia, ver [teste-sem-pericia.md](teste-sem-pericia.md).
- Testes simulados não garantem modificadores e dados aleatórios ao vivo. Validação real de uma ficha fora do CT fica pendente, sem alterar a campanha.

## Testes
```
node naval/build.cjs
node --test tests/modo-acao.test.cjs tests/rolagens-cena.test.cjs
node tests/rolagens-livres-browser.cjs
```

Os testes cobrem três rolagens sem alvo, rejeição de ataque, pedido com alvo e ação inexistente, proteção de vínculos e consumo único, estado removido ao desconectar a ponte, retorno à ficha e Chromium real em 390 e 1440 px usando a extensão Lua em Fantasy Grounds simulado.
