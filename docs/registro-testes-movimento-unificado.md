# Registro de integração — extensão unificada 0.9 em fonte 0.10.2

- ID: MP-MOV-UNIFICADO-02; 28/12/2026, PC local.
- Base de ensaio: checkpoint QOL 0.10.2 congelado (`9839307`); POC histórica `a4f7bf7` preservada; sem alteração de dados, Firebase ou index fora do build.
- Pacote candidato .ext (gerado fora do checkout): MesaPirata-Ponte-Unificada-0.9-ENSAIO.ext, SHA256 **D2E7A06422A8714674A2115741144920E88227ED07D5E4E7795D2B1119BB2EA4**.
- Node 24.24.0 e Fengari. `node --test --test-concurrency=1 tests/*.test.cjs functions/mesa-pirata-profiles/*.test.cjs naval/fg/movimento-poc/teste.cjs`: **192 testes aprovados, 0 falhas, 0 saltados**, sequencial. `node naval/build.cjs --check`: aprovado.
- O teste novo de coexistência da senha do Mestre com o movimento (mesmo processo HTTP, sem compartilhar tokens/credenciais) passou. Também passaram o contrato de senha/UID do owner, o proxy restrito do login Mestre, o ensaio com dois pollings simultâneos, duas colocações/movimento e a compatibilidade com o servidor antigo. Dados inteiramente fictícios.
- Empacotamento: .ext inspecionado, contendo extension.xml e 10 scripts Lua oficiais, incluindo movimento.
- Atualizador local: teste de guarda de processo confirmou recusa enquanto o FG permanece aberto. Em uma pasta temporária com cópias dos 3 .ext e detecção de FG fechado simulada, confirmou backup da antiga 0.8, troca com SHA256 esperado, arquivamento da POC fora de extensions e preservação byte a byte da terceira extensão alheia.
- Limitação: integração unificada **não** instalada nem executada no FG físico. A prova física anterior de movimento (registro separado) não comprova a unificação 0.9; os 192 testes não são ensaio físico ou validação de tela real. Nenhum deploy. Repetir no FG físico após o próximo aceite; confirmar sincronização de senha, ficha e mapa sem segunda extensão/porta.

## Reintegração do PR sobre mesa-pirata atualizada

Em 28/12/2026, a base remota `fb23bd9` já continha P7 (#31) e o registro POC (#33). Somente o commit de unificação foi reaplicado (`4353768`), sem mudanças em index.html, Firebase, POC ou QOL. Regressão dedicada: **4/4** (`tests/movimento-unificado.test.cjs` e `tests/bridge-profile-proxy.test.cjs`). `build --check` encontrou index desalinhado também no archive intocado de `fb23bd9`; a regeneração em cópia descartável da branch seguida de `build --check` passou. Não carregamos a alteração de index para este PR independente. Candidato físico de unificação continua pendente, sem instalação ou publicação.
