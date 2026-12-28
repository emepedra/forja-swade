# Navegação: devolver a ficha completa à criação guiada

Decisão (28/12/2026, solicitação direta de Pedra em chamada; sugerir numeração no registro central): “Quando clico em Abrir ficha completa, não tenho uma forma de voltar pra ficha anterior, preciso botão de volta.”

Base: candidato local da publicação 0.10.1, 05ecdd6/PR31. Alteração isolada, ainda não publicada. Não é alteração de regra, cálculo, vínculo nem gravação de ficha.

## Causa e solução

O retorno já existia como “Criação guiada”, mas estava dentro do painel de arquivos (`#fileActions`) recolhido em telas pequenas. Assim, após abrir o mapa/ficha completa, não havia uma volta contextual evidente. Uma barra independente abaixo do header apresenta “← Voltar à criação guiada” apenas quando a ficha própria está em criação e a tela completa está visível. É ocultada na aba Navios, na ficha de outro personagem consultada pelo mestre, no modo guiado e nas fichas finalizadas. A consulta de uma ficha em jogo já possui “Voltar ao resumo”; não reabre criação nem foi modificada.

As duas visualizações continuam a usar o mesmo estado S e a mesma etapa registrada pela criação. Retornar não reinicia personagem, não apaga escolhas, não promove estágio nem refaz orçamento. Se a ficha e etapa forem as mesmas, o scroll da etapa anterior é restaurado enquanto a sessão está aberta; a etapa também persiste depois de um reload pela memória já existente. Foco vai para o botão ao abrir a completa, e volta ao título da etapa na criação. A barra tem alvo acessível de 44px no mínimo e ocupa toda a largura disponível no celular.

## Evidências de teste (28/12/2026, Windows PC, Stella)

Node v24.24.0 / Playwright Chromium usando Chrome instalado, 1440×900 e 390×844. Motivação: regressão diretamente ligada à nova navegação, pós-alteração. Ambiente: navegador com dados fictícios e bloqueio de rede; sem Firebase, FG ou fichas reais. Executar:

```
node naval/build.cjs --check
node tests/voltar-ficha.cjs
```

Em ambos os tamanhos: da etapa Atributos, abre ficha completa pelo botão existente; confirma nova volta visível e acima do mapa sem abrir Arquivos, foco e mínimo 44px; edita o nome diretamente na completa e retorna à mesma etapa com ID/atributo/complicação/conceito preservados; modifica outro atributo, abre completa e recarrega; completa e botão persistem, outra aba esconde a barra, ao voltar Personagem a barra reaparece. Retorna novamente à etapa correta e confirma o atributo editado. Finaliza no estado fictício, verifica ausência da volta e confirma “Consultar ficha” → “Voltar ao resumo”. Sem erros JavaScript. Capturas: voltar-desktop.png, voltar-mobile.png na cópia do ensaio.

Limite: ensaio navegador local, não valida publicação ou sessão autenticada real. Não precisa deploy imediato. Retornar ao código anterior retira somente a barra e o foco/scroll associados; nenhuma migração de estado necessária.

## Integração

- personagem/criacao.js: acrescentar retorno contextual e conservar a função mode com o mesmo estado da ficha.
- naval/panel.css: acrescentar estilos no fim; escopo exclusivo dos IDs voltarCriacaoBar/voltarCriacao.
- tests/voltar-ficha.cjs: novo teste.
- Regenerar index.html por build. Não copiar a versão gerada se outras frentes alteraram build. Não publicar a partir desta cópia.
