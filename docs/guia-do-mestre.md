# Guia do mestre · Mesa Pirata + Fantasy Grounds

**Para o ensaio, não para a campanha.** Use uma campanha SWADE vazia, uma sala fictícia e fichas de teste. No PC do mestre ficam o Fantasy Grounds (FG), a ponte e o painel da ponte; o jogador só precisa do navegador.

**1. Preparar uma vez.** Guarde fora da pasta de extensões uma cópia da extensão que funcionava. Anote a versão do site e exporte a ficha fictícia. Copie a extensão .ext para a pasta **extensions** do diretório de dados do FG. Abra a campanha de teste com só uma versão da extensão marcada. Para montar o arquivo a partir do código, siga o [manual da ponte](../naval/fg/LEIA-ME.md).

**2. Abrir.** Num PC preparado com Node e o site de ensaio montado, rode na raiz do projeto:

    node naval/fg/ensaio.cjs --sala="CAMINHO_DO_ARQUIVO_DA_SALA"

Substitua o caminho pelo arquivo entregue em particular. Abra o painel local indicado pelo ensaio e entre com a conta Google do mestre. No chat do FG, digite **/ponte on**. No painel, associe cada ficha à conta certa. Se os valores iniciais divergirem, escolha os da ficha fictícia preparada. No celular, abra o link **do ensaio**: o endereço local do PC e a página pública da campanha não o substituem. No PC lento, basta uma ponte e uma aba do painel; não compile nem rode testes automatizados durante a partida.

**3. Conferir.** Confira as conexões do painel com o Firebase e o FG. Ponha a ficha vinculada no rastreador de combate. Para revelar só um adversário, use o olho na linha dele. No **Modo Ação**, selecione o alvo e role. Confira no chat do FG: um clique, uma rolagem. Após acertar, role o dano; acertar não garante ferimento.

**4. Se algo falhar.** Sem alvo? Confira o olho e o rastreador. Sem ação? Confira conta, vínculo e conexões. Sem atualização após reconectar? Use **/ponte on** novamente, sem abrir outra ponte. Para parar, digite **/ponte off** no FG e encerre o processo do ensaio com **Ctrl+C** no terminal que o iniciou. Fechar só a aba não encerra o processo.

**Voltar atrás.** Com a ponte desligada, volte à extensão guardada e reabra a campanha fictícia. Se o site precisar voltar de versão, chame quem publica: a 0.8.3 pode sobrescrever ferimentos. Recarregue todos os clientes antes de retomar. Não restaure regras gerais do Firebase como parte do ensaio. [Publicação](archive/publicacao.md) · [Checklist](checklist-ensaio-mesa.md).