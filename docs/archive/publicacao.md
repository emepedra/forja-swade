# Publicar a Forja 0.9.0 (preparado em 28/12/2026, nada publicado)

**Só com o ok de Pedra, depois do teste do modo ação no Fantasy Grounds real.** Os arquivos ficam em `D:\Projetos\forja-publicacao`, no PC de Pedra, com a configuração de produção, que não vai para o GitHub. O `.firebaserc` de lá já indica o projeto. Rodar os comandos nessa pasta.

- `no-ar-agora/`: cópia do site no ar, baixada em 28/12. É a 0.8.3, commit `1fc0f2e`, publicada em 26/12 às 22h36.
- `fonte/firebase-public/`: pacote novo, feito da `mesa-pirata` em `81a3e66`. Se a branch mudar, refazer.
- `firebase.novo.json` e `firebase.anterior.json`: só o site `mesa-pirata-agghhhh`. Não têm regras de banco nem de Storage, para nada disso subir por engano.

**Antes de publicar:** Pedra decidiu em 28/12 esconder o conteúdo que depende da liberação do mestre. O bloqueio ainda não existe ([liberacao-mestre.md](../liberacao-mestre.md)), e o pacote atual mostra tudo. Refazer o pacote depois dele.

## Ordem

1. Regras do banco primeiro (ok próprio de Pedra). Baixar as regras vigentes, guardar uma cópia e trocar só o trecho `forjaNaval`. Não reaproveitar `database.merged.json`: é de 26/12, e outros apps podem ter mudado.
2. Conferir se a `mesa-pirata` ainda é `81a3e66`. Se não for, refazer o pacote e os testes.
3. Site, nesta pasta: `npx -y firebase-tools@14.27.0 deploy --config firebase.novo.json --only hosting:forja`
4. Baixar o site e comparar com o pacote. Todos recarregam a página: a versão antiga aberta pode apagar ferimentos vindos do FG.

## Voltar atrás

`npx -y firebase-tools@14.27.0 deploy --config firebase.anterior.json --only hosting:forja`

Também dá pelo console do Firebase, em Hosting, no histórico de versões. Antes de voltar, desligar a ponte do FG: a 0.8.3 pode apagar ferimentos vindos dele. As regras novas podem ficar, porque só acrescentam campos e mudam uma permissão de escrita nos cartões dos jogadores.

## Refazer o pacote

1. Exportar a `mesa-pirata` para `fonte/`, sem trocar os fins de linha: `git -c core.autocrlf=false archive origin/mesa-pirata | tar -x -C D:/Projetos/forja-publicacao/fonte`. Arquivo removido da branch continua em `fonte/`: conferir.
2. Em `fonte/`, manter `.firebase-prod/ship-preview/` e `naval/firebase-config.js`, que já estão lá.
3. Rodar `node naval/build.cjs --check` e depois `node naval/stage.cjs`, com `FIREBASE_SDK_PATH` apontando para `no-ar-agora/naval/vendor`.
4. Conferir se `fonte/firebase-public/index.html` é igual ao da branch.

## O que foi conferido em 28/12

- A cópia em `no-ar-agora/` é igual ao último pacote publicado e ao commit `1fc0f2e`.
- No Chromium, em 390 e 1440 px, com a rede externa bloqueada: uma ficha feita na 0.8.3 abre igual na 0.9.0 e de novo na 0.8.3. As rotas `/navios` abrem sem erro.
- O acesso ao site pela CLI funciona (só leitura). Os comandos de publicar e de voltar não foram executados.
- As regras vigentes do banco não foram lidas. A comparação usou a cópia local de 26/12.
