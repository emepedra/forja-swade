# Design e acessibilidade da Mesa Pirata

O Atlas registrou a primeira tela da versão 0.8.3 em [DESIGN.md](DESIGN.md) e [design-tokens.json](design-tokens.json). Os arquivos descrevem o que o gerador detectou. Confira as ressalvas no início do documento, o [histórico de revisão](../DESIGN-AUDIT.md) e o CSS antes de adotar um valor.

## Preparação

Na raiz do checkout, com Node 24 e npm, execute `npm --prefix design ci --ignore-scripts`. As dependências ficam em `design/node_modules` e não entram no pacote do Firebase Hosting.

Na nuvem, as duas ferramentas usam o Chromium do sistema. Em outra máquina, se necessário, instale o navegador do Playwright com `cd design && npx playwright install chromium`.

## DesignLang MCP

A configuração do projeto fica em [../.codex/config.toml](../.codex/config.toml). Abra o Codex na raiz do projeto confiável depois de instalar as dependências. Para outros clientes MCP, use o transporte stdio com `node design/mcp.mjs` a partir da raiz do checkout.

O servidor copia os tokens para seu cache com o prefixo exigido pelo DesignLang 13. Reinicie o servidor após atualizar os tokens. Para conferir a conexão, invoque `search_tokens` com a consulta `brand.primary`. O resultado esperado para esta versão é `#efc27c`. Os recursos `designlang://tokens/primitive` e `designlang://tokens/semantic` expõem os valores do Atlas. Para inspecionar componentes atuais, use `extract_design` na URL local e acompanhe o trabalho com `get_job_status`. O Atlas não incluiu um arquivo complementar de componentes.

## Axe

Execute `npm --prefix design run axe` para obter o relatório ou `npm --prefix design run axe -- --strict` para retornar código 1 se houver violações. Falhas de execução encerram ambos os modos com erro. A auditoria abre o HTML do checkout em um navegador isolado, sem rede, e alterna para Navios. A variável opcional `CHROMIUM_PATH` seleciona outro executável para o Axe.

### Resultado inicial

Axe Core 4.14.1, Chromium 156, 1440 × 900, ficha inicial sem login.

| Tela | Regras aprovadas | Regras com falhas | Regras para revisão manual |
|---|---:|---:|---:|
| Personagens | 42 | 5 | 3 |
| Navios | 31 | 3 | 1 |

- **Personagens** — dois seletores sem nome acessível (`select-name`, crítico), 16 divergências entre rótulo visível e nome acessível, dois controles interativos aninhados, uma falha de contraste e duas ocorrências de conteúdo fora das regiões de referência.
- **Navios** — falta uma região principal e um título de nível 1. Três trechos de conteúdo estão fora das regiões de referência.

A auditoria cobre os estados iniciais das abas. A pontuação de contraste do DesignLang cobre apenas parte dessas verificações. Diálogos, estados autenticados, telas menores e navegação por teclado exigem avaliação separada.
