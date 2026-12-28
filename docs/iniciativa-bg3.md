# Iniciativa do FG — referência BG3, identidade Mesa Pirata

## Decisão em avaliação (28/12/2026)
Pedra pediu referência à barra de iniciativa de Baldur's Gate 3 por confusão na leitura da ordem da ação. Candidata isolada, derivada do release 0.10.4 (`SHA256 DB6E7CE72CDB332E7B273AFE05DDF5DF98EFB127EC4583BCACA0976B888C553D`). Não publicada nem acoplada a sessão real. Não reproduz interface/arte BG3; usa moldura de papel náutico, tipografia e cores já da Mesa.

## Fontes e transferência
- [Larian, Community Update 15](https://baldursgate3.game/news/community-update-15-absolute-frenzy_49): lista horizontal no topo, navegável, indica ordem de entrada e combatente ativo. Usamos o princípio de uma faixa sempre identificável, antes das ações da ficha.
- [Larian, Patch 4](https://baldursgate3.game/news/patch-4-now-live_96): distinção de facções por moldura/contorno e opção para daltonismo. Na Mesa há texto explícito Aliado/Inimigo/Neutro além de cor/estilo, iniciais ou retrato; borda e rótulo Agora para turno corrente.
- [Larian, A Little About Combat & Stealth](https://baldursgate3.game/news/a-little-about-combat-stealth_3): regras de iniciativa compartilhada do BG3. Não transferidas: SWADE mantém cartas, ordenação e decisões no FG; não inventar grupo simultâneo, arraste, nova rodada, próxima carta ou posição real entre ocultos.
- Referências oficiais foram pesquisadas e descrições consultadas. Não usamos imagens ou arte do jogo e não testamos o BG3 diretamente.

## Contrato efetivamente disponível
| Dado | Origem | Candidata |
|---|---|---|
| Ordem | `naval/fg/extension/scripts/mesa_pirata_acao.lua`: `scene()` e `getSortedCombatantList` | mesma sequência, sem sort/rotação; número é posição visível |
| Visibilidade | `CombatManager2.isCombatantVisibleToClient`; `shownName` respeita identificação; `naval/acao.js:read`, `naval/fg/cena.js` | renderiza só os itens visíveis disponibilizados; defesa adicional para hidden/visible false; nenhum placeholder, contagem ou nome de ocultos |
| Ativo | `turn` na cena | Agora (pode não ser visível; nesse caso, não inventa) |
| Próximo | itens seguintes da mesma cena | Próximo **visível**; último item não volta ao primeiro, pois SWADE pode redistribuir cartas |
| Rodada | `round` na cena | exibição somente se inteiro positivo |
| Relação | `side` (aliado/inimigo/neutro) | texto mais contorno |
| Retrato | registro de jogador vinculado por `uid`, `ForjaNaval.imageURL` | retrato existente; iniciais se indisponível/NPC; não busca imagens externas |
| Estados | `ForjaRecursos` no registro vinculado | ferimentos, fadiga, flags reais; sem inferir condições em NPCs |
| Carta | `state.acts`, `kind=t`, `item=status` na ficha aberta, gerado por `mesa_pirata_turno.lua` | somente da ficha aberta (rank/naipe e símbolo SVG original quando formato reconhecido), salvo nota não reconhecida; demais não têm carta inventada |
| Mestre | mesmo `/forjaNaval/rooms/{id}/scene` já filtrado | lê cena sob permissão admin, cancela assinatura ao fechar; não envia eventos, não tem visão de ocultos nesta proposta |

**Futuro, separado de aprovação visual**: cartas de todos, token e condições reais dos NPCs exigem ampliação coordenada do contrato FG e regras. Se desejado, mestre poderia receber alimentar visão privada de ocultos, que jamais seria a cena player. Não há alteração de protocolo nesta candidata. O botão/lista Alvo existente permanece separado; a barra apenas informa ordem.

## Testes executados localmente (dados fictícios)
- `node tests/iniciativa-browser.cjs` PASS Modo Ação e Mestre em 390 e 1440 px, ordem, turno, próximo visível, cartas só da ficha, lados, estados, avatar/fallback, não escrita, fim da ordem sem circular e ausência de vazamento de ocultos. Mestre vê barra antes de tripulação/ações. Teste RED antes da implementação (barra ausente), GREEN depois.
- `node tests/turno-browser.cjs` PASS 390/1440; `node tests/mestre-browser.cjs` PASS 390/1440.
- Capturas fictícias `capturas/acao-390.png`, `acao-1440.png`, `mestre-390.png`, `mestre-1440.png`.
- Nenhum teste FG físico/produção desta candidata; nenhum deploy.

## Integração reversível
Aplicar `iniciativa.patch` aos pontos de `naval/mestre.js` e `naval/modo-acao.js`; `git apply --check --ignore-space-change` passou em release 0.10.4 e na candidata header-neon integrada. Copiar `naval/iniciativa.js` e `.css`, `tests/iniciativa-browser.cjs`. Inserir `iniciativa.js` antes de `modo-acao.js` em `naval/build.cjs` e `iniciativa.css` ao final da lista de temas (para precedência de layout). Reconstruir HTML; rodar suite de teste e ensaio de FG antes de publicar. Para reverter, remova módulos e entradas de build e aplique patch inverso apenas nas âncoras. Nenhuma migração.