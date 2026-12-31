# Mesa Pirata — plano de reconstrução funcional

> Implementadores: usem desenvolvimento por subagentes e testes primeiro, com evidências verificáveis. Não alterar produção.

**Goal:** Implementar uma interface nova, neutra, acessível, completa e conectada à engine Fantasy Grounds, sem HTML/CSS antigo.
**Architecture:** React/JSX e módulos de responsabilidade única, adaptadores para regras/serviços existentes. FG é autoridade da sessão; Firebase é a porta de entrada e projeção autorizada, não um segundo motor.
**Tech Stack:** Node 24, React, Vite, JavaScript, Node test, Playwright, Firebase Emulator e FG em campanha de teste separada.
**Spec:** revisão low-code aprovada em 31/12/2026, documento privado local. O resumo redigido sem nomes reais abaixo é o contrato público de trabalho.

## Global Constraints
- Branch mesa-pirata-core-rebuild (base 01e57e2); não alterar mesa-pirata, mesa-pirata-core, índices gerados antigos, produção, dados reais ou pacote FG instalado.
- Sem CSS/arte/HTML antigo ou árvore de vantagens; uma linguagem neutra e componentes comuns. Desktop abas e mobile seções expansíveis, sem fluxo linear.
- Dados de entrada/perfis vindos do backend existente; lista estimada de nove perfis será configuração privada, nunca hardcoded pública. Somente um mestre. PIN se exigido.
- Concluir criação ou editar ficha existente exige FG conectado e ACK; sem conexão salvar rascunho, nunca criar duplicata. Editar a qualquer momento, inclusive combate, sem Level Up, manter estado e progresso.
- Todas as escolhas livres de criação conectadas pelo motor existente; sem IA ou recomendações de loja. Saldo, requisito e conflito explicados.
- Ficha em jogo com recursos, equipamento, ações, navio e progressão liberada. Somente mestre abre FG. Mestre vê retrato, personagem, navio e vida, abre detalhes e edita com confirmação FG.
- Mapa somente revelado ao jogador; D-pad e altura, não clicar mapa para movimentar. Planejar localmente ou Agir! ao vivo. Executar um passo de cada vez com ACK e intervalo 200ms; pausar nas ações para confirmar. Jogador encerra seu turno, mestre intervém; exploração livre com capacidade de bloqueio pelo mestre.
- Tripulante solicita embarque/troca; mestre confirma. Escolhe função livre ou substitui oficial NPC, não outro jogador; troca atômica, preservar NPC e vínculos. Ações navais conforme função e docs do mestre, nunca inventar regras.
- Se integração real não estiver disponível, exibir indisponibilidade, não simular sucesso. Fixtures e testes exclusivamente sintéticos. Sem publicação, merge, operações em campanha real, mudança de Firebase Rules de produção ou envio de dados.
- Comentários úteis em português explicam o porquê; evitar duplicar regras. Cada módulo recebe seus dados via contratos claros; nunca importar interface antiga.
- Revisão independente e teste de navegador/FG real são critérios de candidato; distinguir simulação de real, não declarar pronto só por testes unitários.

## Contrato dos módulos
Toda tela exporta componente default e recebe `{api, session, onNavigate}`. api é objeto controlado pelo adaptador; funções assíncronas retornam objetos `{ok, data?, error?, pending?}` e jamais simulam sucesso. `session={uid,role,profileId,name}` role player/master. `onNavigate(route)` com routes "login","creation","sheet","map","ship","master". Cada componente mantém estado de tela local e consulta fontes via api. Navegação não altera regras. Contrato complementar em core-ui/CONTRATOS.md.

## Tarefas paralelas (propriedade exclusiva)
1. Fundação e integração (Stella): core-ui/package.json, lock, vite config, index.html, src/main.jsx, src/App.jsx, src/styles.css, src/ui.jsx, CONTRATOS.md, testes de integração. Teste vermelho de navegação e estado offline antes do shell funcional; build saída separada. Preservar build e testes legados.
2. Adaptador de serviços (agente): core-ui/src/services/** e core-ui/tests/services*.test.*. Reutilizar createClient do room-access, sync connectAuth/fb store e contratos de jogadores/bridge; autenticação, sessão, estado, comandos e ACK. Investigar apenas capacidades existentes; retornar erro explícito quando faltarem endpoints. Tests de fake transport, ACK tardio/duplicado, papel, sessão, desconexão. Não importar UI legada.
3. Criação/ficha (agente): core-ui/src/character/** e core-ui/tests/character*.test.*. Usa createRules existente com catálogos reais autorizados no repo, regras livres por categoria, saldo e pesquisa, edição/cancelamento, conclusão com ACK. Sheet: recursos, equipamento/ações e Level Up liberado, sem duplicar regra; teste do personagem sintético completo, edição sem progressão e pendência offline.
4. Mapa/turno (agente): core-ui/src/gameplay/** e core-ui/tests/gameplay*.test.*. Planejamento puramente local, D-pad, altura honestamente indisponível se não suportada, contadores, sequência 200ms após ACK, interrupção, ação confirmada, encerramento e exploração. Testes de perda de conexão, confirmação, cancelamento e estado alterado. Sem mapa oculto.
5. Mestre/navio (agente): core-ui/src/master/** + core-ui/src/ship/** e core-ui/tests/master*.test.* ou ship*.test.*. Dashboard/cards, estado da ponte, navio, personagem e combate; pedidos de embarque e exclusividade de funções com substituição NPC na fonte autorizada, comandos navais. Testar dupla tentativa, NPC preservado, recusa de troca e autorização. Sem regra inventada.
6. Capacidade FG/backend (agente): relatório em docs/superpowers/relatorios/core-rebuild-capacidades.md; changes apenas naval/fg/** (não painel HTML ou visual) e tests/core-rebuild-fg*.test.cjs, e backend functions/rules somente em branch se testes emulador e necessidade comprovada. Identificar contrato seguro para mapa/fog/altura, exploração/turno, finalização ficha e navios; não usar campanha real/produção. Propor gaps e resolver os de baixo risco com testes antes de código. Comunicar contrato ao agente serviços.
7. Integrar todos os módulos, testar navegação desktop/celular e Firebase emulador, suíte legada e nova; revisão independente de qualidade/segurança e evidência. FG real somente com campanha de teste e autorização apropriada. Candidato e relatório de limites, sem deploy automático.

## Review Focus
- Login/role não pode ser definido pelo cliente; dados de acesso foram preservados, leitura autorizada.
- Ficha concluída não pode ser duplicada ou zerar recursos usados em reconexão; teste edição e ACK perdido.
- Não publicar mapa cru ou nome de inimigo oculto; ausência de visibilidade verificável bloqueia mapa.
- Turno encerrado pelo mestre simultaneamente com jogador não deve avançar duas vezes.
- Duas pessoas disputando vaga, inclusive substituição de NPC; somente uma seleção confirmada.
- Sem estes testes não declarar que a integração total funciona.

## Evidências
Cada frente escreve testes antes de implementar, executa comandos e registra resultado (incluindo falhas), alterações, arquivo/limite; commit local só dos arquivos próprios após autorização do integrador para evitar index compartilhado. O integrador valida a combinação. Não usar cotas do Codex externo nem reativar goal antigo.

## Decisão complementar de Pedra (31/12)
Mapa bloqueado até integração nativa da máscara por jogador. Nenhum fallback manual ou mapa bruto. Preparar altura e lock com APIs nativas isoladas, sem habilitar movimento web sem visibilidade comprovada.

**Complemento aprovado D-CORE-10:** contar só marinheiros comuns para dimensionamento operacional e CP; oficiais NPCs e jogadores são vínculos/postos distintos. Conservar a execução mecânica no FG, com a mesma autoridade naval.
