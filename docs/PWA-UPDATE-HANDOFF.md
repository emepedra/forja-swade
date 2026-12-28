# Atualizar aplicativo — candidata isolada 0.10.5

Pedido: botão único de atualização para web app adicionado à tela inicial. Autoridade: pedido anterior de Pedra e autorização de implementação isolada pela Stella, 28/12/2026. Não publicado.

## Integração

Copiar APENAS novos arquivos:

- naval/app-update.js
- naval/app-update.css
- tests/app-update.test.cjs
- tests/app-update-browser.cjs

No build.cjs incluir app-update.css no fim da lista CSS e app-update.js no fim da lista JS. Não copiar build ou index inteiro.

Em naval/ficha.js: na API ForjaFicha, junto de viewing, acrescente apenas:

    refreshReady:()=>!view&&!problem&&(!table||(sync?.isActive()?online&&info.ready===true&&!info.sending&&!sync.pending(S):info.ready===true)),

Este hook é leitura semântica, não depende dos textos da ficha. Preserve mudanças do agente UX. #fileActions é o único menu, botão próprio #appUpdateButton; o agente UX confirmou que esse elemento/filhos permanecem.

## Comportamento

- Clica, não abre modal; feedback com role status. Verifica internet, diálogo aberto, operação marcada aria-busy, ficha de outro jogador aberta, rascunho não persistido (compara bytes de storage com estado em memória), sincronização ativa/pendente.
- Faz fetch do mesmo HTML/rota, sem hash, no-cache/no-store e query temporária. Verifica origem e Content-Type, extrai a versão visível. Em caso de falha, não navega.
- Verifica guardas novamente e recarrega usando location.replace, preservando query/hash, acrescenta timestamp _mp_update. Se já é mesma versão, ainda faz atualização sob demanda.
- Não limpa localStorage/sessionStorage/IndexedDB/cache, não chama signOut, não muda ID/roteamento, não registra Service Worker, não cria manifest. Não altera Backend, regras ou Firebase.
- Limitação: navegador/servidor/CDN pode ainda servir caches de assets não versionados. Não promete limpeza total do Safari nem desligamento de app na tela inicial. Auth real iOS não exercitado; teste browser usa storage sintético e rota interceptada, sem produção. Ações não representadas por ficha pendente/modal/aria-busy não têm um flush global (não inventar), revalidar caso específico se necessário.

## Evidência

- RED: módulo inexistente, teste de label semântica falhava antes do hook. GREEN: suite focal passou 9/9.
- Browser Chrome headless em 390/1440: menu único, rascunho não persistido bloqueia fetch, falha de rede não navega, versão sintética 0.10.5→0.10.6, rota/query/hash, ficha e sentinelas local/session storage preservadas. Screenshots app-update-390.png e app-update-1440.png.
- Repetir build/check e todos Node, e rodar browser após integração; teste iPhone real permanece pendente. Nenhum deploy, PR ou alteração em branch compartilhada.