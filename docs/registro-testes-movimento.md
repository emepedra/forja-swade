# Registro de testes — movimento nativo (POC)

- ID: MP-MOV-FG-REAL-01
- Data/hora do registro: 2026-12-28 11:11:03 -03:00
- Base Mesa Pirata: 0.10.1; HEAD da cópia de origem f8ef27e (registro de autenticação real).
- Extensão separada: Mesa Pirata - Movimento POC 0.1; SHA256 do .ext instalado e do artefato: 892c2edcf33af0684fc98bc68b99f93200829e55633911eb0669929e1a36224e (igualdade confirmada).
- Executor: Stella; ambiente: FG físico no PC, ruleset Savage Worlds; campanha exclusivamente fictícia.
- Mapa: Quick Map 3. Dimensões nativas 1200×1200 unidades de imagem, grade 50.
- Conexão: ponte local 127.0.0.1:47847, interface do FG; sem CUA, mouse, deploy, acesso à campanha real ou alteração da ponte 47841.

## Procedimentos e resultados observados

| Operação e recibo | Resultado devolvido pelo próprio FG |
| --- | --- |
| Place 4fc419eee166cc7d | PJ fictício sem token → token 1 existente no CT, coordenadas (225,225); code ok |
| Place fc696797ebb91291 | segundo PJ fictício sem token → (375,225); distância ao primeiro = 3 unidades do jogo; code ok |
| Move 10ed41d28392bf47 | primeiro PJ (225,225) → (275,225); distância ao segundo 3 → 2 unidades do jogo; code ok |
| Measure b095d9f62aff5c73 | nova consulta (275,225) → (275,225), distância 2 → 2; code ok |

Também observado: quando o mapa foi fechado entre as colocações, a ponte recusou com mapa aberto não encontrado, sem nova criação. Ao reabrir o mapa, o ensaio continuou normalmente. A ponte não envia automaticamente um comando sem resposta. Os recibos não contêm ficha, identidade, segredo ou credencial. As coordenadas são de imagem, e a distância é a medida do FG entre os tokens reais, não fórmula de pixels nem comprimento acumulado da trajetória.

## Reaproveitamento

A extensão comprova as primitivas nativas: consulta de mapa/token pelo CT, criação do token nativo vinculada ao CT, mudança de posição via tokeninstance.setPosition e leitura de distância via Token.getDistanceBetween. Reusar essa camada em futura integração com a ponte de ficha sob uma autorização por UID/CT específica. Preserve o estado já existente e o ID de token, pré-condição de coordenadas e mapa, confirmações e recibos; nunca aceite destinos arbitrários de qualquer cliente apenas por conhecer o caminho do CT.

**Limitações ainda por testar:** caminhos e paredes/LoS/colisões, mapas dinâmicos e origens não triviais, grid hexagonal, travas de movimento do mestre, alcance permitido por deslocamento/condição/vez, múltiplas etapas/medição de trajetória, resolução de conflitos e autorização individual de jogadores. A POC é host local; não oferece esses recursos nem demonstra segurança para exposição pública. Não foi implementada ou publicada UI/Firebase. Repetir ensaio em nova versão da extensão ou do FG antes da integração, e com jogador autorizado/recusado após introduzir esse vínculo. Sem novo movimento após os resultados acima.
