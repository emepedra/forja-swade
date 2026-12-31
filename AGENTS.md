# Mesa Pirata: por onde começar

Instruções para Codex, Claude e Agy (Antigravity). Pedra alterna entre os três, então tudo o que o próximo precisa saber fica no repositório.

## Antes de mexer

1. Trabalhe a partir da branch `mesa-pirata`. A `main` é a edição pública antiga (v0.7.4), sem Navios nem login.
2. Leia [docs/plano-mesa-pirata.md](docs/plano-mesa-pirata.md): ordem, estado e próximo passo de cada item.
3. Veja os [pull requests abertos](https://github.com/emepedra/forja-swade/pulls). Cada um reserva um item e os arquivos dele.
4. Decisões de produto estão em [docs/historico-mesa-pirata.md](docs/historico-mesa-pirata.md). Leia o aviso no topo antes de citar qualquer trecho.
5. Protótipos aprovados e referências de tela estão em [docs/prototipos/](docs/prototipos/LEIA-ME.md), com o que já virou código e o que ainda não.

## Registros obrigatórios de decisões e testes

- Antes de atuar, leia [registro de decisões](docs/registro-decisoes.md) e [registro de testes](docs/registro-testes.md), além dos documentos de cada etapa. São as referências canônicas de escolhas e evidências.
- Em todo PR, registre cada nova decisão com data, autoridade, escopo, estado, fonte e ID. Diferencie decisão, proposta e implementação confirmada.
- Cada teste executado deve ter ID/data, commit/hash/versão, executor, ambiente (Cloud, PC, celular, FG real ou simulado), procedimento, resultado observado, evidência verificável, limitação e condição para repetir. Se falhar, preserve a falha e acrescente o reteste.
- Antes de repetir um teste existente, compare artefato, ambiente e evidência; não repita por perda de contexto. Registre o motivo se for regressão, novo código, ambiente diferente, falha, evidência ausente ou pedido explícito. Jamais tratar resultado no emulador como teste físico.
- Não inclua credenciais, dados de campanha ou fichas reais nos registros.

## Aceite visual obrigatório da ficha

- Qualquer candidato que altere ou publique a ficha da Mesa Pirata deve cumprir [critérios obrigatórios de aceite visual](docs/criterios-aceite-visual.md), incluindo comparação antes/depois com as referências aprovadas, 390/430/686/1440, assets, legibilidade, controles e funções preservados. Registrar evidência visual estabilizada e o resultado de cada critério antes de merge/deploy.
- Falha ou critério obrigatório não testado bloqueia aceite; só Pedra pode autorizar explicitamente uma exceção pontual, registrada com escopo/versão e motivo. Não confundir teste funcional ou mockup com aceite visual, nem aceite com autorização de deploy.

## Roteamento pela Íris e saldo semanal

- Antes de atribuir uma frente de trabalho, consulte os agentes/modelos realmente disponíveis na Íris, suas competências para a tarefa e o saldo da semana em relação à barra esperada.
- Se um agente tiver saldo acima da barra esperada semanal, encaminhe frentes compatíveis a ele para aproveitar a capacidade disponível, **a menos que isso reduza a qualidade esperada**. Qualidade, adequação técnica e segurança prevalecem sobre consumo de cotas; nunca gastar saldo só por gastar.
- Divida frentes independentes de forma clara, informe escopo/critério de aceite, reutilize resultados registrados e evite edições concorrentes nos mesmos arquivos. Não duplique tarefas em andamento. Se houver diferença material de qualidade, use o agente mais adequado e registre brevemente o motivo de roteamento.
- Não considerar um agente disponível ou com saldo alto sem verificar o painel; se os dados estiverem ausentes, não inventar números e escolher pela competência/estado da tarefa.

## Como pegar e devolver um item

1. Escolha o primeiro item livre do plano cujas dependências estejam prontas.
2. Crie uma branch a partir da `mesa-pirata` atualizada, faça um primeiro commit pequeno e abra um PR **em rascunho** para `mesa-pirata`, com o código do item no título, por exemplo `[P2] Regra de progresso`. O PR aberto é a reserva. Diga nele quais arquivos vai tocar.
3. **Só um PR aberto por vez pode tocar `index.html`.** Quase todo o código dele está em poucas linhas gigantes, então duas edições em paralelo dão conflito mesmo em funções diferentes. Se já houver um, pegue um item que não toque esse arquivo.
4. Se parar no meio, faça commit e push do que tem e escreva no PR: o que funciona, o que falta e o próximo comando. Quem retoma continua na mesma branch.
5. Ao terminar, atualize a linha do item no plano dentro do mesmo PR. O merge é de Pedra.

## Regras do código

- Código novo vai em arquivo próprio, montado por `node naval/build.cjs`, como já é feito em `naval/`. No `index.html`, só o ponto de ligação.
- Nunca edite à mão o que está entre os marcadores `NAVAL:CSS` e `NAVAL:JS` do `index.html`. Edite `naval/` ou `personagem/` e rode o build. `node naval/build.cjs --check` diz se o `index.html` está atrasado, e `npm test` também acusa.
- Antes de dar um PR como pronto, rode `npm run verify`. O CI roda o mesmo em todo PR para `mesa-pirata`.
- Rode `npm test` com Node 24. Mudança em `naval/database.rules.json` precisa de teste no emulador (`npm run test:emulator`, com Java).
- Mudança na ficha ou no FG: rode também `npm run test:ficha` e `npm run test:e2e`. Na criação: `npm run test:criacao` e `npm run test:trilhas`.
- Para experimentar com o FG sem publicar, use `npm run ensaio`, explicado em [naval/fg/LEIA-ME.md](naval/fg/LEIA-ME.md).
- Mudança de tela: confira em 390 × 844 e no computador.
- Não troque o número da versão nos PRs. Ele muda uma vez, na publicação.

## Só com o ok de Pedra

Publicar o site ou as regras do Firebase, mexer na sala da campanha e abrir ou alterar uma campanha real no Fantasy Grounds. O repositório é público: nada de manual, fichas reais, convites, e-mails ou configuração de produção.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, use the graph before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. For a precise structural lookup, run a terse `file:line` command — `graphify def NAME`, `graphify callers NAME` / `graphify callees NAME` (add `--depth 3` for callers of callers), `graphify chain FROM TO`, `graphify importers FILE`, `graphify tests NAME`, or `graphify outline FILE`; `callers` already cross-checks with rg, so do not grep again to confirm. Use `graphify query "<question>"` for a broad question about how a feature spans files. Read raw files only for the lines these commands point to. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- `graphify-out/` is local and ignored by Git; never commit it. If it does not exist, search the files normally.

## Roteamento

| Quando mexer em | Leia |
|---|---|
| Visual da ficha ou de qualquer tela | [docs/criterios-aceite-visual.md](docs/criterios-aceite-visual.md) |
| Uma decisão de produto ou técnica | [docs/registro-decisoes.md](docs/registro-decisoes.md) |
| Um teste, novo ou repetido | [docs/registro-testes.md](docs/registro-testes.md) |
| Ordem, estado e próximo passo dos itens | [docs/plano-mesa-pirata.md](docs/plano-mesa-pirata.md) |
| Onde algo fica no código e como se liga | `graphify-out/` (local, fora do Git), veja a seção graphify acima |
| Entrega já concluída: fases, rodadas, publicações e releases | `docs/archive/` (histórico, não é o estado atual) |
