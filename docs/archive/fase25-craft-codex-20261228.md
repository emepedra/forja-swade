# Fase 2.5 | 28/12/2026

Integração local sem Git, sem publicação ou alteração do FG instalado.

SHA256 de `index.html` gerado por `node naval/build.cjs`

`dd55ea8c1c4cbb7a00ebdc3dce18cdc7b59f2a884779bd388535017bc01da300`

- Rolagens mostra o estado da ficha. Consultar ficha passou para Menu → Ficha e Arquivos.
- Quatro arquivos `personagem/fase25*.css` dão acabamento à barra, abas, ficha, vitais, PP, trilhas e menu. Integração em `naval/build.cjs`.
- JS em `personagem/{em-jogo,criacao}.js` e `naval/{mobile-header,ficha}.js`. Só os testes de consulta em `tests/{em-jogo,voltar-ficha}.cjs` foram adaptados.
- Build e conferência passaram. Node 26.15.1, 345/345 em `.fase25/final.log`. Cópia inicial em `.fase25/original.html`.
- Próximo passo local com navegador liberado, SDK Firebase, CLI e Java disponíveis. Repetir criação, trilhas, ficha e e2e. Conferir 390 × 844 e 1440 × 900 nos dois temas, altura do topo, PP, navegação por teclado, alvos de 44 px e movimento reduzido. Os quatro mockups foram lidos. A renderização nova ficou bloqueada.
