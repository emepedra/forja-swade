# Fase 2.6 · Exclusões seguras · 28/12/2026

**D26-01** · Pedido de Pedra via agy, implementado na cópia local 0.10.5 por Codex. Sem publicação.

- Mestre → Permissões → Apagar da lista remove só a entrada do diretório de perfil revogado. Preserva credencial privada, reserva do nome, ficha e cartão. Perfis sem entrada no diretório não aparecem.
- Menu → Apagar ficha reinicia a criação e apaga a ficha local. Se a conta tiver o mesmo personagem, apaga também a ficha e o histórico da sala.
- Mestre → Fichas da mesa inclui desativadas. Apagar ficha remove o registro da sala e suas versões. Cópias em aparelhos, arquivos locais, cartões e FG ficam intactos.
- Modal com foco em Cancelar. Transação confere personagem e versão. As exclusões remotas dependem das novas regras do Firebase.

SHA256 de `index.html` — `2d072b52c66839c4a9677e67f08d47bd260853bac8627b892d7024399982e136`

**T26-01** · Codex, PC Windows, Node 26.15.1, dados simulados. Novo código. `node naval/build.cjs` e `node naval/build.cjs --check` PASS. Trechos externos aos blocos gerados idênticos ao backup. `NODE_OPTIONS=--test-isolation=none node --test tests/*.test.cjs` PASS, 355/355 sem pulos (`.fase26/unit.log`). Repetir após mudanças. Isolamento padrão bloqueado por EPERM.

**T26-02** · Mesmo executor, data e ambiente. Emulador bloqueado por falta da CLI Firebase e Java no PATH. Ficha e e2e pararam no stage por ausência de firebase-app-compat.js. Criação, trilhas e inspeção visual bloqueadas pelo Windows (spawn EPERM e acesso negado no Chromium). Logs em `.fase26/`. Repetir com dependências disponíveis e navegador autorizado em 390 × 844 e desktop. Incluir `tests/profile-auth-rules.emulator.cjs` com Auth 19199 e RTDB 19100 no projeto demo de perfis. Sem teste em produção ou FG instalado.
