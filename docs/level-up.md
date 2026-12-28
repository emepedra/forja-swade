# Level up guiado (P2 / P4)

A ficha em jogo abre **Level up** pelo cabeçalho. O guia tem três passos, no celular e no desktop: escolher o tipo de melhoria, definir a escolha e revisar o antes/depois. Confirmar registra um único progresso; fechar ou voltar não altera a ficha. **Rever último progresso** permite desfazer sem restaurar toda a ficha: ferimentos e outras mudanças de jogo ficam intactos. Se o próprio campo modificado foi alterado depois, o guia não o sobrescreve.

## Regras e limites desta entrega

A base de regras conferida pela mesa está em [P2 no plano](plano-mesa-pirata.md) e nas [anotações dos modos](plano-modos-da-ficha.md). Pré-requisitos e limites dos dados usam o catálogo e o verificador existentes, não uma segunda tabela de regras.

| Decisão | Como funciona |
|---|---|
| Vantagem | Uma vantagem que ainda não está na ficha. Confere estágio, atributos, perícias, outras vantagens e incompatibilidades. Se a vantagem exigir uma origem, poderes, arma ou outra configuração que o guia não coleta, não a confirma incompleta. Repetições de vantagens não são modeladas pelo mapa atual. |
| Perícia | Uma se já estiver no dado do atributo vinculado ou acima; do contrário, duas diferentes abaixo dos respectivos atributos, inclusive perícias novas em d4. Atletismo usa Força com Brutamontes. |
| Atributo | Um aumento por estágio; no Lendário, precisa de pelo menos um progresso intermediário entre aumentos. Aplica o limite de dado da ficha. |
| Complicação | Remover uma Menor, ou reduzir uma Maior a Menor se essa forma existe. Remover a Maior inteira usa o progresso atual e um progresso já guardado. A pessoa declara que o mestre autorizou; não é um fluxo de aprovação autenticada. Atribuições raciais não podem ser removidas por essa ação. |
| Guardar | Conta como progresso e fica registrado para a remoção de uma Maior. Não concede benefícios adicionais na hora. |

O estágio considera 0–3, 4–7, 8–11, 12–15 e 16 ou mais progressos. **A elegibilidade exatamente no avanço de transição continua pendente do mestre.** O motor usa o estágio anterior por padrão (`boundaryRank:'before'`); aceita `'after'` para mesas que liberem o novo estágio naquela escolha. Não existe seletor para jogador. Não alteramos a liberação de magia nesta entrega.

## Dados e sincronização

- `advances`: total numérico (inclui importados e reservas). `advanceLog`: eventos gerados aqui, com número, tipo e patches por campo. Um legado pode ter um total sem histórico: não é apagado, mas a frequência de aumento de atributo anterior não é demonstrável. A prévia pede conferência nesse caso.
- O orçamento da criação usa a ficha sem as mudanças do histórico; exigências de evolução usam a ficha atual. Vantagem adquirida em progresso tem origem `advance`, não `paid` ou `free`.
- `naval/sheet.js` serializa `fields/advances` e **uma folha por progresso** (`fields/advanceLog/<n>`). O histórico não vai para o FG; o total já é traduzido por `personagem/ficha-fg.js`. Não é necessário alterar permissões do banco. Ao encontrar histórico desconhecido, não tentar corrigi-lo ou substituí-lo automaticamente.
- Confirmação revalida a prévia contra a ficha aberta e verifica a identidade local antes de salvar. A sincronização existente é por campos: não há lock distribuído de progresso. Não confirmar simultaneamente em duas abas/dispositivos para a mesma ficha.
- A sincronização de rede continua pelo mecanismo normal da ficha. Um roundtrip do serializador não equivale a um teste com duas contas ou ao vivo no Fantasy Grounds.

## Integração sem sobrepor PRs de terceiros

Arquivos dos módulos: `personagem/progresso.js`, `personagem/level-up.js`, `personagem/level-up.css`, `personagem/level-up-host.js`. Aplicar também o pequeno diff de `naval/sheet.js`. **Não copiar um index.html de outra branch.**

Quando a reserva de `index.html` e `naval/build.cjs` estiver reconciliada:
1. No checkout integrado, rode `node docs/level-up-integrar.cjs` para conferir os pontos de entrada. Sem argumentos não grava. Use `--apply` para aplicar; divergência de âncoras exige conciliar manualmente.
2. O build inclui CSS, motor, guia e adaptador depois da criação. No código anterior aos blocos do build, `spend` recebe a base de criação; `renderContent` atualiza a visibilidade do botão; `importSheetData` preserva o contador/histórico e aceita vantagem de origem `advance` somente em jogo.
3. Rode `node naval/build.cjs` e `node naval/build.cjs --check`.
4. Node 24: `npm test`; com Playwright disponível, `node --test tests/progresso-ui.cjs tests/progresso-integrado.cjs`. O último abre o index real, confirma, recarrega, compara orçamento, exporta XML de verdade e desfaz em 390 × 844 e 1440 × 900.
