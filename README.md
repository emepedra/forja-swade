# Forja SWADE e Mesa Pirata

O repositório tem duas edições para **Savage Worlds Edição Aventura (SWADE)**. Se você vai **jogar na campanha**, abra a Mesa Pirata. Se quer **criar uma ficha independente**, use a Forja original.

| Quero… | Onde começar | Onde ficam os dados |
| --- | --- | --- |
| Criar uma ficha sem entrar em uma mesa | [Forja SWADE · branch `main`](https://github.com/emepedra/forja-swade/tree/main). Abra o `index.html` dessa edição no navegador. | No próprio navegador. Exporte JSON para guardar uma cópia ou levar a ficha para outro aparelho. |
| Jogar ou mestrar a campanha naval | [Abrir Mesa Pirata](https://mesa-pirata-agghhhh.web.app/) · esta branch, `mesa-pirata` | A ficha vinculada ao perfil, o navio e os recursos da mesa usam o Firebase. A ponte opcional conecta a mesa ao Fantasy Grounds (FG) no PC do mestre. |

**Versões:** o README da Forja original documenta a **0.7.4**. Nesta edição, **0.10.5 é a versão do site** e **0.9.3 é a da ponte/extensão**. Baixar a extensão 0.9.3 não volta o site para uma versão antiga. A publicação do site e a instalação da extensão são operações separadas.

## Para jogar, inclusive pelo celular

1. **Entre com o seu perfil.** Escolha seu nome na entrada da Mesa Pirata. Se ele ainda não aparece, use **Novo jogador**. Não precisa de login Google. O perfil de jogador começa sem senha; para evitar que outra pessoa entre nele, use **Menu › Senha do perfil**. O mestre entra com senha.
2. **Crie a ficha.** Em **Nome e conceito**, escreva quem é o personagem. Toque no retrato para adicionar a foto. Na Mesa Pirata, o personagem começa humano, sem etapa de escolha de raça. O guia passa por complicações, atributos, perícias, vantagens e equipamento; poderes só aparecem quando a ficha se qualifica. Nas trilhas, as conexões mostram pré-requisitos. Termine em **Revisão**.
3. **Leve a ficha para a mesa.** Em **Menu › Ficha e Arquivos**, use **Enviar ao Fantasy Grounds**. A ponte conectada do mestre recebe o pedido na mesma mesa; aguarde a confirmação antes de repetir. Depois de vinculada, a ficha sincroniza sem nova exportação a cada alteração. O jogador não precisa instalar o FG. O retrato acompanha o perfil no site, mas não é transferido para o FG pelo XML ou pela ponte.
4. **Durante o jogo**, abra **Rolagens** na ficha. Selecione um alvo visível quando a ação pedir, role e confira o resultado no chat do FG. Em um acerto, role o dano quando a opção aparecer. A iniciativa mostra o turno atual e quem vem depois; a ordem vem do FG. A ficha também permite acompanhar ferimentos, fadiga, benes e condições. Os Pontos de Poder dependem do personagem.
5. **Para avançar**, abra **Level up** quando estiver disponível. Veja o antes e o depois, confirme uma vez e use **Rever último progresso** se precisar desfazer. Ver a ressalva sobre liberação pelo mestre abaixo. Importar ou guardar JSON, imprimir/salvar PDF e baixar o XML manualmente são alternativas de arquivo, não passos obrigatórios para jogar.

## Para mestrar

- **Sem Fantasy Grounds:** entre como **Mestre**. No painel da mesa, consulte a tripulação e abra as fichas dos jogadores. Em **Navios**, a tripulação usa uma ficha compartilhada por mesa, com estado da embarcação, melhorias, reparos e especialistas. As regras navais próprias da campanha têm prioridade onde divergirem das genéricas.
- **Para conectar o FG pela primeira vez (Windows):** baixe o **pacote completo da ponte** no painel do mestre. Com o FG fechado, coloque o arquivo `.ext` na pasta **extensions** dos dados do Fantasy Grounds. Abra a campanha Savage Worlds com **uma** versão da extensão da Mesa Pirata ativada. A extensão avulsa serve para atualizar uma instalação compatível; sozinha, ela não substitui o pacote.
- **Para começar a sessão:** abra `Abrir-Ponte-Mesa-Pirata.cmd` do pacote, entre no painel local como mestre e digite `/ponte on` no chat do FG. Confira a campanha e confirme a conexão no painel. Deixe-o aberto e verifique **os dois sinais**: Firebase conectado e FG respondendo. Para ensaiar, use a sala de teste, não a campanha publicada. [Instalação, ensaio e encerramento da ponte](naval/fg/LEIA-ME.md).
- **Para usar o mapa:** abra o mapa da sessão e o rastreador de combate no FG. Um combatente no rastreador não é necessariamente um token já colocado no mapa. O painel permite colocar e mover tokens de PJs e NPCs, ou medir até um alvo visível no mesmo mapa. Ele não calcula um caminho que respeite todas as paredes e limites de deslocamento. Ao encerrar ou trocar de campanha, use `/ponte off` e saia do painel.

### Se algo não aparecer

| O que você vê | O que conferir |
| --- | --- |
| O envio aguarda a ponte | No PC do mestre, confirme a mesma mesa, a campanha aberta e os **dois** sinais de conexão. Pedido enviado não significa ficha já importada. |
| Faltam alvos ou rolagens | Confira o vínculo da ficha e o rastreador. Para um adversário aparecer, confira a visibilidade dele no FG. A falta de ações no celular, por si só, não significa que o FG está fechado. |
| Level up não foi liberado na nuvem | O [registro da integração](https://github.com/emepedra/forja-swade/pull/39) documenta a publicação **apenas do site**. O controle de liberação pelo mestre foi testado no emulador; suas regras de produção ficaram pendentes nessa entrega. |
| Quero abrir uma ficha salva em outro navegador | Na Forja original, reimporte o JSON. Na Mesa Pirata, entre no mesmo perfil e confira a ficha vinculada. Não substitua uma ficha existente para tentar corrigir uma conexão. |

## Para desenvolver ou testar a edição naval

A interface é servida a partir de `index.html`. Os módulos editáveis da ficha estão em [personagem/](personagem/); os da mesa, sincronização e navio em [naval/](naval/); a ponte Node e a extensão Lua em [naval/fg/](naval/fg/). Os catálogos de vantagens, complicações, raças, equipamentos e poderes são entradas de dados, não cópias do manual.

Com Git, Node.js e npm, em uma **cópia de desenvolvimento**:

```sh
git clone --branch mesa-pirata https://github.com/emepedra/forja-swade.git
cd forja-swade
npm install
npm test
node naval/build.cjs --check
```

`npm test` executa os testes de unidade e integração em Node. O último comando confere se o HTML integrado bate com as fontes. Para experimentar a hospedagem local, prepare os arquivos com `npm run stage` e inicie `npm run emulators`; abra o endereço de Hosting indicado pelo terminal. Os emuladores de banco requerem Java compatível com o Firebase CLI do projeto. **Preparar o site não faz deploy.** Acesso por perfil e uma sessão real de FG exigem, respectivamente, o serviço de acesso e a ponte configurados; servir o HTML sozinho não os simula.

Os [scripts disponíveis](package.json) separam o teste do navegador (`test:browser`), da ficha (`test:ficha`) e da integração com FG simulado (`test:e2e`). A simulação não substitui o ensaio com o programa instalado. Para configuração de um ambiente próprio, comece pelo [exemplo de configuração web](naval/firebase-config.example.js) e pelas [regras dos emuladores](firebase.local.json); não inclua credenciais administrativas nem dados de campanha no repositório.

## Para consultar

- **Personagem:** [verificação da criação](docs/regras-criacao.md), [progressão](docs/level-up.md) e [sincronização da ficha](docs/ficha-sincronizada.md).
- **Mesa e FG:** [ficha do navio](docs/ficha-navio.md), [envio direto](docs/exportacao-direta-fg.md) e [ponte](naval/fg/LEIA-ME.md). Alguns documentos registram etapas antigas; para a entrada atual, siga o fluxo por perfil acima.
- **Interface e entrega:** [critérios visuais](docs/criterios-aceite-visual.md), [release 0.10.5](docs/release-0.10.5.md) e [integração posterior da interface](https://github.com/emepedra/forja-swade/pull/39).
- **Forja original:** [README e histórico da edição independente](https://github.com/emepedra/forja-swade/blob/main/README.md). Essa edição oferece as raças do livro-base e o mapa de vantagens, além de JSON, PDF por impressão e XML para o FG. Não requer a ponte da campanha naval.

**Créditos e material de jogo.** Projeto independente, não oficial e sem afiliação à Pinnacle Entertainment Group ou à Retropunk. Savage Worlds e sua edição brasileira pertencem aos respectivos titulares. O repositório não distribui o texto integral do livro. Consulte a sua edição para descrições e exceções; use as funções de manual local ou compartilhado somente com material que você tenha autorização para usar dessa forma.
