# Publicação 0.10.4 — acabamento visual e senha do Mestre (28/12/2026)

Versão publicada mediante autorização de Pedra. Este PR registra o conteúdo já publicado, não executa deploy, reset de sala ou migração.

## Escopo publicado

- Login centralizado no desktop, tablet e celular: sem animação de gaveta inferior; estados de perfil, senha, erro, proteção e disabled com texto legível, contraste AA, foco e placeholders explícitos. Rodapé, marcadores da criação e algumas superfícies receberam ajustes pontuais.
- Painel do Mestre: grade ancorada e responsiva, inicialmente fechada; 3/2/1 colunas em 1440/686/390. Um card expandido ocupa a posição atual, os demais que colidiriam passam para a próxima linha; animação FLIP de 250 ms com preferência de movimento reduzido respeitada. Retrato mantido.
- Modais legados: tema náutico, transições funcionais de 100 ms, fechamento por Escape/backdrop quando seguro e proteção de campo editado. Não substitui os fluxos próprios de login/proteção e Modo Ação. Não confundir com revisão ampla de hierarquia futura.
- Senha do Mestre: o mestre autenticado pode alterar a própria senha informando senha atual, nova e confirmação; verificação no backend, autorização do owner exato, comparação atômica CAS e limitador de tentativas. Só o escritor técnico autorizado pode atualizar o hash existente no caminho específico; cliente e jogadores continuam sem leitura do hash. O endpoint público validado faz a autorização no backend. Não guardar credenciais no Git.

Fontes: [D-042 e D-043](../registro-decisoes.md), [relatório da frente Agy](../cli-agy-visual.md), [entrada por perfil](../entrada-perfis-mesa-pirata.md). Arte histórica/fantasia, cordas, retrato, manual compartilhado e FG vigentes preservados. Nada da extensão FG 0.9.1 candidata ou das novas sugestões de auditoria entrou aqui.

## Evidência de publicação e reprodutibilidade

- Versão e arquivo HTML publicados no Hosting da Mesa Pirata, verificação pública HTTP bem-sucedida: SHA-256 do arquivo recebido e do artefato local publicado: DB6E7CE72CDB332E7B273AFE05DDF5DF98EFB127EC4583BCACA0976B888C553D. O HTML fonte desta cópia do PR corresponde byte a byte ao artefato no momento da preparação. Git pode normalizar CRLF para LF no blob; a comparação de conteúdo normalizado e build continuam validando a mesma versão.
- O pacote mantém somente os módulos de origem, índice gerado, documentação e testes sintéticos; a configuração real de produção, preview/dados de campanha, fotos, dumps, backups e variáveis secretas não integram o repositório.
- Não foi executada aqui troca de senha real, operação de sala real, deploy novo ou merge. A comprovação do backend neste PR vem de contrato, HTTP/CAS e regras emuladas, mais a confirmação da publicação anterior, não de senha de campanha.

## Reteste da cópia de PR

Ver [T-033 — 0.10.4](../registro-testes.md). O reteste foi necessário por retomar a branch remota posterior ao deploy e garantir que os módulos e regras registrados correspondiam à publicação. Validação local em Node24, Chromium e emulador demo Auth/RTDB.
