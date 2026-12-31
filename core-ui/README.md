# Mesa Pirata — candidato funcional limpo

Este front-end é independente da interface antiga. Tem seu próprio ponto de entrada, `core-ui/index.html`, React, módulos por responsabilidade e um único estilo neutro. As regras existentes e os serviços autorizados permanecem a fonte de verdade; Fantasy Grounds é a autoridade da sessão. Não substitua o site em uso antes de auditar e aprovar.

## Como executar
1. Use Node.js 24.
2. Nesta pasta: `npm ci`, `npm test`, `npm run build`.
3. `npm run preview` abre o artefato em endereço local. Sem configuração explícita, a entrada informa indisponibilidade; nunca muda para um servidor de demonstração automaticamente.
4. O arquivo ignorado `runtime-config.local.js` pode definir `window.FORJA_NAVAL_FIREBASE` para ambiente explicitamente autorizado. Não inclua credenciais administrativas nem copie configuração de produção para o Git. O build copia os SDKs Firebase compatíveis e uma configuração vazia/injetada local.
5. Para testar com dados sintéticos, use os testes em `tests/` e o runner documentado do emulador. O emulador não é uma sessão FG física.
6. A lista privada dos perfis previstos está em `profiles.local.json`, ignorada pelo Git. É uma lista de preparação, **não um seed executado**. O app lê os perfis reais da API; provisionamento precisa ser feito no ambiente autorizado, sem fixar identidades no código.

## Onde encontrar cada coisa
- `src/App.jsx` e `src/navigation.js`: sessão, rotas e navegação.
- `src/Login.jsx` e `src/PinPanel.jsx`: entrada e proteção de perfil.
- `src/character/`: criar, editar, ficha em jogo, regras e progressão.
- `src/gameplay/`: D-pad, planejamento e executor de passos.
- `src/master/` e `src/ship/`: painel Mestre, estado e fluxos navais.
- `src/services/`: acesso real, leitura/projeção, comandos, confirmação.
- `src/domain/naval-membership.mjs`: modelo testável das decisões de pertencimento e funções; não substitui a extensão FG.
- `src/styles.css`: estilo único neutro. Não utiliza CSS ou árvores antigas.
- `CONTRATOS.md`: entradas, saídas e fronteiras dos módulos.
- `../docs/superpowers/plans/2026-12-31-core-rebuild.md`: escopo aprovado e plano de implementação, sem dados privados.

## Garantias e limites
Cada operação precisa de confirmação da fonte que a executa. Sem conexão com o FG, a criação/edição fica em rascunho. A consulta não transforma um pedido pendente em ficha concluída. O mapa sem projeção de visibilidade comprovada não é exibido; o navio da sala não prova vínculo nem cargo. O botão para baixar a ponte precisa de um manifesto validado do candidato, nunca oferece um pacote legado como compatível.
Não confunda teste unitário, navegador com dados fictícios, Firebase Emulator, Lua em Fengari e Fantasy Grounds de verdade. Consulte o relatório de capacidades e evidências antes de decidir publicar.

## Preparar lista de perfis sem duplicar
O arquivo local ignorado tem os perfis previstos. A ferramenta de preparação compara os nomes com a normalização do servidor e nunca cria um segundo mestre. Com a API do ambiente já autorizado, `node build/provision-roster.mjs --endpoint <URL autorizada>/api/mesa-pirata/acesso` só consulta e mostra os perfis faltantes. A opção `--apply` efetua os cadastros faltantes; executar exclusivamente após autorização de preparação daquela mesa, nunca por padrão. Não imprime tokens nem define PIN inicial. `CORE_STAGE_ROSTER=1` injeta apenas o nome de exibição do mestre a partir do arquivo privado; os jogadores aparecem pela API. Nenhum provisionamento real ocorreu nesta branch.

O build opcional `CORE_STAGE_BRIDGE=1` exige uma configuração web local válida: gera a ponte candidata, valida versão, bytes e SHA-256 de cada artefato e disponibiliza os downloads por manifesto. Não instala nem publica.