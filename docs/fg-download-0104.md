# Ponte Mesa Pirata 0.9.1 — candidato baixável no Mestre

28/12/2026 | base local 0.10.4 efetivamente publicada, `mesa-pirata-visual-release-0104-20261228` (index base SHA-256 DB6E7CE72CDB332E7B273AFE05DDF5DF98EFB127EC4583BCACA0976B888C553D). PR34 + alterações da CLI Codex, integrados em cópia separada; **ainda não publicado ou instalado**. A atualização para 0.9.1 evita confundir o pacote com as duas builds 0.9 anteriores.

## Entrega e hashes (estado: validado localmente, físico pendente)

| Artefato em `firebase-public/downloads/` | Bytes | SHA-256 |
|---|---:|---|
| `mesa-pirata-ponte-0.9.1.zip` | 213959 | d79dbdd835461682919233d078373fa29dd7041300b6ff5147fe827178d63d18 |
| `mesa-pirata-ponte-0.9.1.ext` | 21918 | 5d27c4c7c189a4700249818cf79104fd7fd2bc1ac2070d673051aa6d17fdec70 |
| `guia-ponte-0.9.1.txt` | 1936 | 7f688d13a7dd64b859dccec6747e23b2d3464bee599ec9c19911a02b04df5a6d |
| `manifesto-ponte-0.9.1.json` | — | contém os hashes e bytes acima |

O ZIP completo é o download recomendado para Luiz. Contém uma única extensão, launcher Windows, guia em texto, ponte e dependências JS/JSON, SDK compat público que já acompanha o app e **somente configuração web pública** (allowlist validada do arquivo público que o site entrega ao browser). Nada de chave de serviço, senha, token, banco, campanha, backup, credencial administrativa, Node executável, instalador, arquivo `.env` ou configuração do sistema. Node 24 deve estar instalado. A extensão avulsa é para atualização de quem já possui o restante da ponte correspondente; não basta para instalação do zero. As URLs são estáticas e não são mecanismo de controle de acesso; nenhum conteúdo privado no pacote.

A tela Mestre tem uma seção nativa expansível “Conectar Fantasy Grounds · versão 0.9.1”, sempre disponível para o mestre, incluindo quatro links (ZIP, extensão, guia e manifesto) e instrução breve. Mantém estado aberto durante atualização do painel, sem empilhar modais. Nada de chamar localhost a partir do celular.

## Arquivos de integração (além dos 13 arquivos da entrega Codex e delta PR34)

- `naval/fg/pacote.cjs`: ZIP/EXT reproduzíveis, nomes e hashes calculados, arquivo de configuração web com allowlist e validação. Somente fontes necessárias à ponte da campanha são empacotadas.
- `naval/fg/extension/extension.xml`: 0.9.1; mesmos domínios em uma extensão.
- `Abrir-Ponte-Mesa-Pirata.cmd`: valida Node 24, usa PATH/MESA_NODE ou Node ao lado; retira caminho particular da máquina anterior; modo `--verificar` não conecta.
- `naval/fg/LEIA-ME.md`: separa a versão atual das antigas; guia Luiz.
- `naval/mestre.js` e `naval/mestre.css`: disclosure e links, apenas âncora de ajuda da ponte e estado preservado; mudanças da grade AGY preservadas.
- `naval/stage.cjs`: gera downloads depois dos ativos web existentes, se houver configuração web válida; stage sem config retorna ausência de pacote. **Use uma staging nova nesta publicação**; não reutilize downloads gerados com outra configuração. O comando `node naval/fg/pacote.cjs` também funciona após o stage com arquivo web público correto.
- `tests/fg-download.test.cjs`, `tests/fg-download-browser.cjs`, ajuste explícito em `tests/mestre-browser.cjs` para disclosure sempre disponível; `index.html` regenerado com `node naval/build.cjs`, não editado à mão.
- `docs/cli-codex-fg.md`: relatório original do agente Codex; seu pacote 0.9 é evidência histórica e não é o pacote final.

## Verificação local

| ID | Condição | Resultado |
|---|---|---|
| FG-DL01 | Baseline 0.10.4 AGY, Node v24.24.0, Fengari, Windows | **185/185**, 0 skips |
| FG-DL02 | PR34 + candidata Codex sobre baseline; integração FG, Lua simulado, transporte, autorização, fila, NPC, ACK, movimento e senha | **57/57**, 0 skips. Teste Lua real executado em ambiente simulado; não no FG físico. |
| FG-DL03 | Testes novos pacote, manifestos, ZIP, config inválida, HTTP e interface; red inicialmente módulo inexistente, depois green | **5/5** |
| FG-DL04 | Regressão total Node Windows sequencial após download e build | **200/200**, 0 falhas, 0 skips; `regressao-final.log`. |
| FG-DL05 | Browser local 390/1440, perfil fictício e internet bloqueada, clique nos três downloads HTTP, hashes dos bytes baixados | **PASS ambas**, sem overflow, `capturas/download-mestre-390.png`, `capturas/download-mestre-1440.png`. Primeira tentativa falhou por fixture de navio inválida; corrigida fixture (não produto). |
| FG-DL06 | Regressão Mestre, 390×844 e 1440×900; novas âncoras, disclosure aberto após heartbeat, telas restantes | **PASS ambas**. Capturas `capturas/mestre-*.png`. Primeira execução Playwright local faltou path de browser; correto `PLAYWRIGHT_BROWSERS_PATH` utilizado, sem instalar. |
| FG-DL07 | Windows `Expand-Archive` e inspeção com .NET dos 11 arquivos da extensão; launcher extraído `--verificar` | **PASS**, valida configuração e modo campanha sem autenticar. |
| FG-DL08 | Ponte do pacote extraído, porta efêmera no localhost, GET 21 rotas estáticas com host esperado | **PASS** 21; as primeiras requisições com cabeçalho Host/API de browser incompatíveis receberam 403 corretamente. Nada conectado. |
| FG-DL09 | Build/check e stage real local, configuração web pública copiada temporariamente da edição publicada para o stage isolado; fonte temporária removida após teste | **PASS**, todos os hashes iguais ao manifesto acima. Nenhum Firebase deploy. |

## Pendências que permanecem, condição antes de publicar

1. Pedra precisa voltar ao PC e testar em campanha/sala fictícias com extensão única desta build. Não reinstalar/alterar o FG sem o momento autorizado. Backup das extensões anteriores, inclusive POC, fora da pasta extensions. Roteiro detalhado em `docs/cli-codex-fg.md` e guia Luiz.
2. Em FG real validar versão 0.9.1 na lista, `/ponte on`, movimento nativo com medida, ambos sentidos da ficha, visibilidade/rolagem/ACK, fechamento e nova sessão. Paredes, terreno, teto de deslocamento, E2E Firebase real e nome da campanha automático **não comprovados**. O Codex exige confirmação manual da campanha.
3. Facção de NPC aliada depende de seletor e regra do backend, que estão em outra frente. Sem esse contrato, NPCs do site seguem default inimigo; pacote transporta a capacidade, não finge que o site/backend já a usam.
4. Só após teste físico e autorização, integrar fontes ao branch e publicar hosting específico da Mesa Pirata; verificar versão, manifesto e download de novo no domínio real. Nenhuma alteração em instalação, campanha, Firebase ou repo remoto realizada por este trabalho.

Estado para Kanban: **pronto localmente / aguardando validação física de Pedra**, não marcar publicado.

