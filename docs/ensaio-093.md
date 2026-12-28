# Ensaio 0.9.3 — 28/12/2026

Somente candidato 9445; a publicação Firebase permanece 0.10.4. Base 0.9.2, sem reset de sala/ficha.
- Combinação: ataque desarmado em Lua, rotulagem/custo e centralização de poderes; versão/links da extensão atualizados.
- Build e check verdes; 207/207 Node + Lua Fengari; browsers 390 e 1440: 4 cartões (zero, positivo, faixa, custo ausente) geometricamente centrados, sem erro de página; downloads em HTTP e hashes validados.
- Ext SHA256 5379bf799fb0d0899952905d1976042f3c1ef5b5d42efde66f670aae90abf23f
- ZIP SHA256 f204fa3d97f10e3275ff0bf2d74447714c82a95bbdaa7615b4fd9ae2029e24ee
- Backup ext 0.9.2 (SHA 13b51f58037d33441ef1552fa417ab6341d7e6d6eb8259d7cae7abbe65b40248) e campanha teste em ensaio-fisico-20261228.
- Proxy e ponte candidatos reiniciados somente com a mesma sala fictícia, HTTPS 9445 HTTP 200, manifesto 0.9.3. Nunca publicar arquivos da sala, credenciais, backups, config, logs detalhados.
- Fantasy Grounds fechado normalmente, reaberto na mesma campanha de testes; carregamento da extensão única verificado, /ponte on mostrou Ponte ligada. FG pede autorização de URL para cada chamada local. Clicamos Yes somente para URLs 127.0.0.1:47841. A autorização contínua Yes To All aguarda decisão explícita (escopo global de host não garantido).
- PASS carregamento, instalação e pacote. PENDENTE validação física de ataque/desarmado, dano e sem treino. Não confundir testes em Fengari e navegador com FG real.
- Rollback: fechar FG, restaurar backup .ext 0.9.2, parar somente processos candidatos verificados, retomar scripts de origem 0.9.2 na mesma sala. Não restaurar banco de campanha nem modificar sala sem autorização.
## Atualização física após autorização

Pedra autorizou Yes To All nas janelas Open URL da ponte FG. Confirmado somente prompt 127.0.0.1:47841/movimento/fg/poll, e heartbeat voltou: 1 ficha, 1 mapa, 2 atores/tokens. Cena da sala teste (campaignRoom distinta) publicada após a atualização mostrou 1 PJ vinculado com 1 ataque mp-unarmed e nenhuma arma equipada; 1 poder com custo numérico nativo. Isso valida a descoberta dinâmica real do ataque desarmado e o campo PP.
Uma solicitação real na fila do personagem fictício foi aceita pelo Firebase; não retornou ACK correspondente após três leituras. Não há evidência de rolagem ou dano. Não serão emitidas tentativas extras sem confirmar conexão do painel. Sessão Chrome insuficiente: duas tentativas de obter a janela via Remote Control retornaram could not capture accessibility state, inventário sem navegador conectado. A ponte/FG está ativa; painel mestre deve ser recarregado e reconectado (mesma sala, sem reimportar a ficha). Sem deploy.

## Reteste final (28/12/2026)
Com o timestamp do servidor (UI usa ServerValue.TIMESTAMP), o FG físico executou ataque desarmado sem treino e retornou hit 5 contra 4; dano nativo via Firebase devolveu ACK ok e aplicou Abalado/ferimento, NPC Extra incapacitado. O primeiro envio CLI estava 26 s atrasado em relação ao servidor, não valia como falha da UI. Custo PP numérico vindo do FG confirmado. Variante treinada simulada, não validada fisicamente. Extensão 0.9.3 publicada para download como parte da Mesa Pirata 0.10.5; hash preservado e ZIP recomposto com correção de fila Node testada separadamente. [Release](release-0.10.5.md).
