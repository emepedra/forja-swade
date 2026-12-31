# Fase 3 · Funcional · 28/12/2026

D3-01 · Pedra via agy, pedido “100% Funcional Hoje”, implementação local Codex na 0.10.5. Sem push, publicação, campanha real ou gravação externa.

Mesa → Liberações da Mesa reúne Level Up, magia, raças e equipamentos. A liberação exige true, sala conectada e acesso. Sem liberação, criação humana e catálogo 1710 por grupo e nome, inclusive em modo local. Mantidos personagens e inventários existentes. O filtro é de interface. As regras RTDB protegem a alteração das permissões por dono/gerente vinculado. Para uso remoto ainda dependem de publicação autorizada.

D3-02 · Mesma autoridade e data. Conferência dos lotes 8 e 9 da TRIAGEM-COLAB-GPU-20261228.md contra sources/Navios-Luiz.txt. Sem divergência comprovada em naval/catalog.json ou naval/model.js. Ambos preservados.

- Escuna (293–302, 433–435) · 8–15, 4 CP, CdT 1–2.
- Canhões padrão (718–720, 828–830) · 3d6+1, PA 4, 0 EM, 4% por CdT.
- Timoneiro (174–178) · +1 Navegar para Mudar de Posição, $1.000, 5%.
- Mestre de Abordagem (235–239) · +1 nos testes de Abordagem da tripulação, $1.500, 5%.
- Porto (263–269) · 4h e $500 por ferimento. Consertar e opção de Riqueza manuais.
- N3 (68–75) · metade arredondada para baixo. Limiar para zero CP indefinido.
- N6 (302, 317, 333, 349, 365, 380, 796–798) · cargas de base e +1 categoria. Escala completa, inclusive Baixa e Grande, indefinida. Mantidos provisórios do plano.

D3-03 · Mesma autoridade e data. Ponte 0.9.4 com identidade da sessão pelo código temporário do host, dois hashes anteriores, cancelamento condicionado ao hash e tentativas por NPC em POST /npcs. A configuração pública local estava nula. Empacotamento via stagePackage com out na raiz oficial e web apontando para firebase-public/naval da candidata 094 em leitura. Nenhum pacote 0.9.3 encontrado na cópia oficial. Não houve substituição de 0.9.3. Confirmar rollback antes de publicar.

## Validação · Codex no PC Windows em 28/12/2026

Repetir ao alterar fontes ou desbloquear dependências. Referência pelos hashes abaixo. Sem teste físico de celular ou FG.

- T3-01 · Node 24.24.0, node naval/build.cjs e --check passaram. Com NODE_OPTIONS=--test-isolation=none, node --test tests/*.test.cjs passou 387/387 (fase3-inicial.log) e após incluir dois testes de permissões passou 389/389 sem pulos ou cancelamentos (fase3-unit.log). Inclui ficha-fg, nível, CampaignID e simulação das expressões RTDB.
- T3-02 · Node 26.15.1, FG simulado. Duas rodadas 51/52 pelo link antigo, reteste após atualizar Mestre 52/52 (fase3-fg-test.log). ZIP, CRC e extensão interna conferidos. Filtro 1710 isolado 3/3.
- T3-03 · npm run test:emulator bloqueado sem firebase e Java no PATH. test:ficha e test:e2e pararam no stage por ausência de firebase-app-compat.js. test:criacao, test:trilhas, mestre-browser e fg-download-browser bloqueados por spawn EPERM. Chromium direto com acesso negado no Mojo. Repetir com SDK, CLI, Java e Chromium disponíveis, incluindo inspeção visual em 390 × 844 e 1440 × 900. Logs fase3-{ficha,e2e,criacao,trilhas,download}.log. Backup de integração em .fase3-backup/.

## Arquivos alterados ou criados

- naval/mestre.js
- naval/mestre.css
- naval/nivel.js
- naval/database.rules.json
- personagem/criacao.js
- personagem/liberacao.js
- tests/liberacoes.test.cjs
- tests/equipamentos-1710.test.cjs
- tests/naval-wounds.emulator.cjs
- tests/mestre-browser.cjs
- naval/fg-movimento-ui.js
- naval/fg/LEIA-ME.md
- naval/fg/campanha.cjs
- naval/fg/extension/extension.xml
- naval/fg/extension/scripts/mesa_pirata_movimento.lua
- naval/fg/extension/scripts/mesa_pirata_ponte.lua
- naval/fg/movimento.cjs
- naval/fg/pacote.cjs
- naval/fg/painel.html
- naval/fg/painel.js
- naval/fg/ponte.cjs
- tests/campaign-id-browser.cjs
- tests/codex-fg-painel.test.cjs
- tests/codex-fg-ponte.test.cjs
- tests/codex-paridade-acesso.test.cjs
- tests/codex-paridade-movimento.test.cjs
- tests/fg-campaign-physical-demo.cjs
- tests/fg-download-browser.cjs
- tests/fg-download.test.cjs
- tests/mestre.test.cjs
- tests/qa-p0-campaign-id-lua.test.cjs
- tests/qa-p0-campaign-id.test.cjs
- docs/fase3-funcional-codex-20261228.md

## Build e artefatos · SHA256

- index.html · 99df0d4ba0a677dc3727330d84bd2114a5693015e3e0342134c5fcca86e36853
- downloads/guia-ponte-0.9.4.txt · 7ddf72b21d8915c2b2d393f841bc8d2a01057ebfb266bb69915eaa9a730ee741
- downloads/manifesto-ponte-0.9.4.json · 4dacc36114d5ee026688ce548c2b5c62afa42ec7c5df21c76f11d137649b1f6e
- downloads/mesa-pirata-ponte-0.9.4.ext · f4ae146c9bc9ad2cd2ec5e007c8bb0de31fa0ce935b057d95dd50e341411276b
- downloads/mesa-pirata-ponte-0.9.4.zip · 735627d0c1fbcae0e54de6ec8c31b3cb2af16e97d60a28e1cf3b9f46e66d174e
