# Status da ponte no painel de mestre

## Diagnóstico, 28/12/2026 (v0.10.1)
O indicador antigo "Fantasy Grounds fechado" não significava que o processo Fantasy Grounds estivesse fechado. O site observa a marca Firebase da **ponte daquela sala**. A marca é gravada pelo painel **web** da ponte quando ele está autenticado como mestre, com Firebase conectado e com mensagens recentes da extensão FG. Executar `/ponte on` no Fantasy Grounds liga a extensão; sozinho, não conecta o painel web ao Firebase.

O ensaio local usa sala de teste separada da campanha. O site da campanha não vê a marca da sala de teste, de propósito. Não alteramos a trava de campanha. Em um ensaio, abra as duas telas:
- no computador do mestre, painel local da ponte (`http://localhost:47841/`), entre com um link individual de mestre e mantenha a aba aberta;
- site do ensaio (`http://localhost:47842/`), entre com o link de acesso adequado (se estiver em outro dispositivo, use o endereço de ensaio autorizado nesse dispositivo);
- no Fantasy Grounds de teste, execute `/ponte on`. A marca será gravada apenas na mesma sala do ensaio.

## Correção do indicador
Exibe "Verificando ponte…" enquanto a leitura está pendente, "Ponte Fantasy Grounds conectada" quando a marca daquela sala existe, "Ponte não conectada nesta sala" quando não existe, "Não foi possível verificar a ponte" caso a leitura seja recusada, e "Sem conexão com a mesa" quando o Firebase estiver desconectado. A mensagem sem ponte orienta abrir o painel local, autenticar como mestre e usar a mesma sala. Não afirma que o programa FG está fechado com base na ausência de marca.

## Correção de sincronização
Uma falha temporária de escrita/registro de onDisconnect não fica marcada falsamente como sucesso. O painel confirma apenas após o Firebase aceitar, e tenta novamente a cada aviso de vida da extensão; não duplica as escritas quando já conectado. Em perda de FG, desconexão do Firebase ou fechamento do painel, remove/invalidada a marca. Nenhum novo caminho de Firebase, regras ou alteração da sala real.

## Testes locais
- `node --test tests/ponte-status.test.cjs`: reprodução de falha temporária, tentativa seguinte, marcação apenas da sala selecionada, não duplicação, remoção e reconexão.
- `node naval/build.cjs` e `node tests/mestre-browser.cjs`: rótulos e ajuda no navegador Chromium com mock de Firebase (390 px e desktop).
- Ensaio real: verificar indicadores no site e no painel local com Firebase, sessão de mestre autorizada e FG de teste. O teste simulado não garante o momento em que um servidor real recebeu a marca.

