# Checkpoint de integração visual — 28/12/2026 (PAUSADO a pedido de Pedra)

Base congelada PR38 f914fa7, v0.10.5, índice SHA256 `80A389013002EC87BF46FBA009FE90903F911D9605B9CDEF64A5A8AE4A42D436`. Cópia separada, nenhuma edição na fonte compartilhada e nenhum publish/PR/deploy. Sem mudança de versão.

## Integrado antes da pausa
1. UX-PLAYER/ACCESS `ux-player-access-0105.patch`: `git apply --check` e apply PASS. Menu único e rótulos de perfil/conta/FG, arquivo manual e estados de envio, correções de duplicação; testes/doc do agente preservados.
2. UX-MODALS/CONTRAST `ux-modals.patch`: check e apply PASS, CSS `tema-ux-modal.css`, testes `ux-modal-browser.cjs`, `ux-contrast-browser.cjs`, doc. Não tocar ações, navio, login novo ou FG. Três window.confirm nativos continuam como pendência.
3. PWA `app-update.js/css` + dois testes e handoff, âncoras de build inseridas após CSS/JS existentes (CSS após tema-ux-modal; JS após mobile-header). Na API ForjaFicha inserido só `refreshReady` junto de `viewing`, preservando UX Player `exportLabel`, `viewing`, conta e fluxo de exportação. Menu #fileActions permanece único, appUpdateButton único. Sem SW/cache clear, sem alterações Firebase/auth.

`node naval/build.cjs` e `node naval/build.cjs --check` PASS. Hash integrado congelado: `5516B7752F70E74A3E172A47C990568D610A6CEC858A1ADC10B184F6B7C1D044`. `package.json` 0.10.5, ponte intacta SHA256 `731456236142AC9DD33F8EC65709E08225C5237B0CBA2C1F284016BA7F2E0DBA`. Nenhum conflito de código. Capturas locais fictícias em `capturas/` (prefixo `integrado-`) + `app-update-390/1440.png`; sem acesso à produção.

## Testes que concluíram antes do pedido de pausa
- `ux-player-access-browser.cjs` PASS 390, 430, 686, 1440; 0 falhas, código de saída 0; `integracao-ux-player-access-browser.cjs.log`, `capturas/integrado-report.json`.
- `app-update-browser.cjs` PASS 390 e 1440; menu único, rascunho e offline, requisição sintética de versão nova, rota/query/hash e armazenamento preservados; código de saída 0; `integracao-app-update-browser.cjs.log`.
- `ux-modal-browser.cjs` iniciou com PASS 390; NÃO concluído. Sessão de testes interrompida com Ctrl+C em resposta à pausa, saída 1 da interrupção, não registrar falha de funcionalidade nem PASS total.
- O restante da bateria programada NÃO iniciou/concluiu: `ux-contrast`, `header-mobile`, `export-advanced`, `em-jogo`, `criacao-guiada`, `mestre`, `iniciativa`, `login-aa`, `trilhas-neon`, `turno`, Node focal e Node serial completo. Os resultados isolados das frentes não equivalem à integração completa.

## Pendências / ao retomar
- UX-MESTRE patch recebido, docs lidos, **NÃO aplicado** por pausa do usuário. Precisa merge cirúrgico em `ficha.js`: conservar refreshReady e exportLabel, novos textos, Guardar na conta/FG e contexto returnView; integrar só `naval/fg/ponte.cjs` bloco POST /npcs/npcs.js quando autorizado, sem sobrescrever 0.9.4. Possível conflito textual previsto em status() por UX Player; não aplicar cegamente. Patch e docs em `mesa-pirata-ux-mestre-20261228`, branch/candidata independente.
- UX-ROLL, UX-NAVIO e sentinela não incorporados. Aguardar handoffs e autorização para retomar. Nenhuma integração 0.9.4, nenhuma mudança de protocolo/FG/regras, nenhuma publicação.
- Após retomar, reexecutar bateria integrada e corrigir conflitos; validar que menu único contém Atualizar aplicativo, export e senha, que volta contextual, modais e dados continuam. Base PR38 possui falha concorrente ficha-fg.test.cjs:54 /ordens 400 reproduzida nas outras frentes; Node em série 332/332 pass na candidata modais isolada, não mascarar problema da ponte. Sentinelas/FG físico e emuladores não executados nesta integração inicial.