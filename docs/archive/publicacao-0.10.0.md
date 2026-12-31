# Publicação 0.10.0 — candidato final de 28/12/2026

Código `3db6f45b2fd357aa7b563212fa1e02220c392461`; detalhes em [T-023](../registro-testes.md). Um único pacote reúne a criação humana, progressão, ficha em jogo, painel mestre, rolagens livres/sem treino, realce transitivo de metas, fullscreen, e adaptadores nativos de Benes, defesa, equipamento, turno e PP. Módulo arcano não está ativado como ocultação nesse candidato, conforme decisão posterior de Pedra de adiar essa ocultação. Regras do navio puras integradas; persistência/painel transacional ainda pendentes.

- Site: 0.10.0. Extensão: 0.8. O painel da ponte precisa carregar os scripts da mesma revisão.
- Regras: atualização exclusiva dos validadores de pedidos de ação em `forjaNaval`. Comparada com as regras vigentes; demais apps intactos.
- O pacote de site não contém manual incorporado. Prévia pública do navio e configuração web existente preservadas.
- Testes de regressão e simuladores aprovados. Ensaios físicos das chamadas novas seguem pendentes: não registrar como resultado real antes de executar com a extensão correspondente.
- Rollback preparado com bytes do site 0.9.0 e regras de banco anteriores. Não destruir fichas nem alterar o banco real para desfazer a hospedagem. Se rollback, desligar ponte e alinhar a versão da extensão/site antes do próximo uso.
- Links/documentos: [registros de decisão](../registro-decisoes.md), [registros de testes](../registro-testes.md), [audit de paridade](../auditoria-paridade-jogador-fg.md).

## Realização

PR #29 criado e mesclado; publicação de 28/12 concluída. Site e regras confirmados; extensão 0.8 instalada e ponte fictícia responde. Hash e procedimentos em T-024 do registro de testes. **Ainda falta ensaio físico das novas operações no FG.**
