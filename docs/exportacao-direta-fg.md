# Exportação direta para o Fantasy Grounds

**Pedido de Pedra, 28/12/2026.** Todo jogador autorizado por seu link individual pode enviar a própria ficha para o Fantasy Grounds. A ficha apresenta somente um botão principal de exportação, **Exportar para Fantasy Grounds**, na criação concluída, ficha completa e modo em jogo. Importar ficha, exportar JSON, salvar PDF e baixar XML manual ficam em **Opções avançadas**, recolhidas por padrão. Nenhum arquivo é baixado automaticamente quando a ponte está desconectada.

## Operação
- Clique em Exportar. A ficha precisa estar na sala e ter nome e código próprios. Se ainda não está na conta e não há outra ficha, salva e vincula a conta automaticamente. Se outra ficha já existe na conta, o fluxo não a substitui: use a opção Guardar na conta conscientemente antes de enviar.
- O pedido registra `fg/asked` e `fg/requestedCharacterId` na própria ficha. A mensagem de espera não é confirmação de importação.
- A ponte do mestre usa o protocolo já existente: só quando autenticada, conectada ao Firebase e FG vivo, promove o pedido para `fg/go`; seu FG cria/reaproveita o personagem por código. O jogador não pode escrever `go`, `made` ou erro.
- `fg/made` só é confirmado após o código da ficha ser observado no Fantasy Grounds. Os campos continuam sincronizados; não se afirma que todos os campos foram aplicados antes da confirmação do FG.
- Sem ponte, o pedido registrado aguarda a conexão do mestre na mesma sala. O botão mostra o andamento e não envia em duplicidade. Sem Firebase, mostra instruções para reconectar. Nada é baixado automaticamente.
- O envio estruturado não recebe XML arbitrário. O download manual avançado gera XML local limitado a 1 MB. As regras existentes limitam campos e tamanhos.
- Trocar de ficha limpa o pedido anterior atomicamente, e o pedido fica vinculado ao código exato da ficha. Se o mesmo código existir em duas contas da mesa ou estiver ligado a outra, não cria nem altera personagem; informa conflito para o mestre revisar. Os pedidos legados sem código permanecem no caminho manual anterior.
- No mestre, a lista informa envio automático; não precisa clicar em importar para o novo fluxo. A importação manual legada continua disponível onde antes existia.
- A trava de sala de teste da ponte permanece. Para ensaio, usar a mesma sala nos dois painéis; esta correção não altera a autorização de conectar campanha real.

## Validação local
- `node --test tests/auto-export.test.cjs`: espera offline, pedido promovido uma vez, ACK após código no FG, pedido obsoleto e código duplicado recusados.
- `node tests/export-advanced.cjs` e `node tests/criacao-guiada.cjs`: Chromium real 390/1440, criação + ficha completa + em jogo, avançadas recolhidas, sem download automático.
- Emulador RTDB: jogador pode enviar o código de sua ficha, mas não outro UID/código ou forçar os campos de confirmação do mestre.
- E2E da plataforma e extensão Lua real com Fantasy Grounds simulado: exportação automática sem confirmação manual do mestre, depois sincronização.
- Não houve publicação, alteração da campanha real nem validação em FG ao vivo.
