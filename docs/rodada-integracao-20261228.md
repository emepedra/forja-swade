# Rodada de integração — 28/12/2026

Snapshot de ensaio, separado da branch publicada. Base: mesa-pirata, 9fa00b8250612ee83f79438219609cfbdbc152a1 (v0.9.0). Integração local dos PRs #21, #23, #24, #25, #26, #27 e #28, preservando cada branch de origem. Não houve outro deploy nesta rodada.

## Soluções por etapa

| Etapa | Solução adotada e reversibilidade | Validação / pendência |
|---|---|---|
| P0 Ferimentos | Ponte com vínculo explícito, desvinculação, recursos isolados e histórico. | Teste real anterior confirmou ferir/curar em ambos os sentidos; absorção e incapacitação específicas ainda precisam de ensaio. |
| P1 Ficha | Sincronização com revisões, proteção contra escrita antiga e duas abas; restauração de versões. | Emulador: persistência, celular novo, concorrência, offline, mestre e jogador. |
| P2 Level Up | Prévia antes de confirmar; histórico e desfazer; alterações limitadas ao avanço, sem restaurar ferimentos. | Navegador desktop/celular, recarga e XML; fronteira de graduação provisória configurável; integração FG real do avanço ainda pendente. |
| P3 Criação | Humano automático, sem seletor de raça. Trilhas de vantagens consistentes desktop/celular. | Seis builds distintas concluídas e exportadas; seis larguras verificadas. Ocultar magia somente após decisão posterior de Pedra: módulo isolado não ativado. |
| P4 Ficha em jogo e mestre | Nova interface modular de jogo, painéis do mestre e ações; PP somente quando aplicável. | Navegador desktop/celular; edição/sincronização e permissões testadas no emulador. NPC da extensão 0.7 ainda não validado no FG real. |
| P5a Navio | Funções puras; prévia, confirmação, desfazer, CAS e diário; valores provisórios e override explícito. | 18 testes de regras. Persistência transacional do diário e conexão à UI de navio ainda não implementadas nesta rodada. |
| P5b Navio no FG | Preservar modelo do site; testar mapeamento de veículo neutro e referência antes de automatizar. | Ensaio real e correspondência de campos pendentes. |
| P6 Exportação | XML de exportação / importação explícita pelo mestre; não substituir fichas sem escolha. | Seis builds exportadas; fluxo mestre/jogador simulado; importação direta e dano verificados no E2E. |
| P7 Pacote | Guia/checklist; versão separada e rollback de branch. | Guia do mestre e checklist prontos; computador sem Node ainda não testado. |
| P8 Ensaio 05/01 | Seguir checklist, sessões fictícias primeiro; checkpoints por fluxo. | Ensaio real agendado no plano, não realizado. |
| P9 Remodelagem | Mockups separados do código e dados ilustrativos; identidade náutica, não definitiva. | Atlas estrutural entregue com 52 telas; cópia náutica desktop/celular em preparação. |
| P10 Modo ação | Preservar implementação publicada; seleção de alvo, ataque e dano, sem nova alteração visual. | Pedra confirmou teste real; ataque acertou 7 contra Aparar 6, dano 6 contra Resistência 7 corretamente sem ferimento. E2E passou. |

## Evidências

- Checkpoint local anterior: d750310.
- npm test: 128/128.
- Navegador: criação, Level Up, ficha em jogo e painel do mestre em desktop/celular; testes de integração e revisão de layout.
- npm run test:emulator: 6/6 na primeira rodada.
- npm run test:ficha: 14/14 cenários na rodada final.
- npm run test:e2e: 18/18 cenários na rodada final, inclusive alvo, ataque, dano, modo ação, sincronização sem eco, exportação e importação.
- Firebase emulado: projeto demo-forja-naval, sem escrever na produção.
- Build integrado gerado por node naval/build.cjs; level-up por helper docs/level-up-integrar.cjs.

## PRs de origem

- #21 painel do mestre: https://github.com/emepedra/forja-swade/pull/21
- #23 liberação arcana isolada: https://github.com/emepedra/forja-swade/pull/23
- #24 criação humana e visual responsivo: https://github.com/emepedra/forja-swade/pull/24
- #25 progressão e level up: https://github.com/emepedra/forja-swade/pull/25
- #26 guia de ensaio: https://github.com/emepedra/forja-swade/pull/26
- #27 ficha em jogo: https://github.com/emepedra/forja-swade/pull/27
- #28 regras e ações reversíveis do navio: https://github.com/emepedra/forja-swade/pull/28

## Como reverter

Esta branch constitui um snapshot de ensaio, não publicação nem merge na branch principal. Para abandonar a composição, basta não a integrar; a base publicada e os PRs individuais permanecem. Para reverter um subconjunto, partir da base e selecionar somente os PRs pertinentes, aplicar o helper e reconstruir. Não reinicializar dados do Firebase real. Revisar P5a e os pontos pendentes antes de promover a versão inteira.
