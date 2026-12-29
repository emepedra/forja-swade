# Fase 8 — Diálogos e criação guiada

29/12/2026 · Codex no PC Windows · base local 0f65fea · agy/faxina-css-js-20261228

**D-F8-01** — Pedido de Pedra via agy nesta conversa. Implementação local das molduras Histórico e Fantasia, controles, cartões e listas em diálogos nativos, Guia rápido e criação comum até Pronto. O build incorpora o CSS e o stage verifica sua presença. Sem publicação.

Mantida a rolagem interna de .criacao-corpo que o controlador restaura. Atributos e Perícias usam .criacao-dado. O modo com .trilhas-naval-layout fica fora das novas regras de criação. O identificador forjaLevelUp pertence ao botão que abre o diálogo. A etapa inicial em criacao.js não cria cartão de foto. O filtro de grupo é um select.

## Evidências do candidato local

Cada execução abaixo foi feita por Codex em 29/12/2026 no Windows com Node v26.15.1 disponível. Os hashes abaixo identificam a revisão final.

- **T-F8-01** — Antes do ajuste de prioridade do CSS, node naval/build.cjs e node naval/build.cjs --check saíram com código 0. Com NODE_OPTIONS=--test-isolation=none, node --test tests/*.test.cjs passou 417/417 em 30151,7445 ms. Log local node_modules/fase8.log.
- **T-F8-02** — Após ajuste de prioridade, mesmos comandos com saída 0. Log local node_modules/fase8-final.log com 417 testes, 417 aprovados, 0 falhas, 0 ignorados em 30042,0858 ms. Repetir se o candidato mudar ou em Node 24 para confirmar o ambiente de referência.
- **T-F8-03** — PostCSS analisou os dois arquivos, fs.accessSync encontrou os PNG referenciados e a comparação de texto após normalizar CRLF confirmou ambos no index. node --check naval/stage.cjs e git diff --check sem erro. Repetir após alterações nos arquivos ou assets. Stage completo e emuladores não executados.
- **T-F8-04** — Aceite visual bloqueado. tests/criacao-guiada.cjs e tests/trilhas.cjs pararam por falta do módulo playwright. Com playwright-core, Chromium, Chrome e Edge retornaram spawn EPERM. Chromium headless direto falhou em platform_channel.cc com acesso negado, inclusive em processo único. Sem capturas. Repetir com navegador disponível em 390, 430, 686 e 1440 nos dois temas, comparar com as referências, verificar contraste sobre as texturas, tamanho dos controles, rolagem, foco e regressão de Trilhas. Rodar também ficha e e2e antes do aceite.

## SHA256 dos arquivos locais

```text
335309c0009c9896a118ebcfff86921483015cc1cf6d5a849b35854a340dc102  naval/uikit-dialogs.css
3d6a59db1b9810f215d2d3820ef6485ec94ff7377d54ac143ccf9d0a086d9f88  personagem/uikit-criacao.css
9012a483a10b8e14992343161074fc57371c2e1310ae0e813035564c9b52026e  naval/build.cjs
cb956b077d51aafd23f751f4a4be92f04960afc87ec43cf7164fc1cde73eb324  naval/stage.cjs
3f1be66b14ed7e3402592853e9becdbc3453ad07a4be24f917ef602e53d984e6  index.html
```
