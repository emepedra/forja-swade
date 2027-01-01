# Contratos do candidato Core
Arquitetura proposta: React (JSX, JS ES modules) sem importar qualquer tela/estilo legado. Entradas UI: default exports:
- character/Creation.jsx, character/Sheet.jsx
- gameplay/MapTurn.jsx
- master/Master.jsx, ship/Ship.jsx
- services/api.js: `createApi(options={})` retorna API abaixo; `options` injeta transporte/configuração para tests/emulator, nunca contém segredo no código.
- Shell root App.jsx entrega `{ api, session, onNavigate }` a todas as telas. session = {uid, profileId, name, role:"player"|"master"}. Auth real obrigatório, session é apenas exibição.
- onNavigate("login"|"creation"|"sheet"|"map"|"ship"|"master"), shell mantém rota e bloqueia acesso por papel. Entrada em creation pode ser ficha inicial ou edição; query draft fornece a ficha.
- Componentes HTML nativos com classes reutilizáveis `panel`, `stack`, `row`, `grid`, `primary`, `secondary`, `danger`, `status`, `muted`, `tabs`, `field`. Componentes React opcionais root ui.jsx: Page, Panel, Status, Button; NÃO depender deles antes de serem disponíveis; evitar CSS local, só se necessário e prefixado.

API: `await api.query(kind, params={})`, `await api.command(kind, payload={})`; `api.subscribe(kind, params, callback)` retorna unsubscribe. Resultado sempre `{ok:boolean,data?:any,error?:string,pending?:boolean}`. callback recebe mesmo resultado. Nenhuma operação de sessão assume sucesso pela escrita no Firebase. Se inexistente, erro claro/indisponível, nunca falso sucesso. Transações de ações só podem ser aceitas pelos serviços existentes ou pela extensão verificada. UI exibe erro/pending.

Queries:
- profiles → {profiles:[{id,name,role:"player"|"master",requiresPin:boolean}]}; source server. Pode normalizar propriedades reais. Mestre não cadastrável via jogador.
- session → session ou null; subscribe "session" acompanha auth/logout.
- bridge → {connected:boolean,sessionId?:string,status:string}; connected exige heartbeat atual do FG, não só Firebase.
- draft → {sheet: object|null, editing:boolean, id?:string, revision?:string}; ficha domínio existente (attrs,skills,hinds,edges,edgeOptions,inventory,phase etc); ficha final existente serve para edição sem reset.
- sheet → {id,revision,sheet,profile,resources,actions,levelUp:{allowed:boolean,options?:[]},shipId?}; campos de sheet mantêm esquema existente + dados normalizados se necessário, recursos confirmados; data null se não existe.
- map → {connected,combat:boolean,turnId?,myTurn:boolean,blocked:boolean,grid,me:{x,y,z?,tokenId,ct},tokens:[{id,x,y,z?,name,pc}],width,height,mapImageUrl?,revealed:boolean,movement:{used,available},capabilities:{height:boolean,exploration:boolean,endTurn:boolean},actions:[]}. Não servir mapa bruto ou NPC oculto se não houver confirmação de visibilidade. Posição D-pad em células ou pixels de grid, documentar unidade e adaptar uma vez.
- master → {players:[{id,name,portrait?,shipId?,wounds,maxWounds,resources?,sheet?}],ships:[{id,name,hull,maxHull,crew,roles}],initiative:[],requests:[],bridge:{connected,status},capabilities:{...}}; sem inventar dados.
- ship → {id,name,hull,maxHull,crew,roles:[{id,name,occupant?:{id,name,kind:"player"|"npc"}}],eligibleShips:[{id,name}],requests:[],actions:[],myRoleId?}; ausência de navio pode retornar id:null.
- characterDetail, shipDetail → entidade selecionada pelo id e autorizada; se não existe retornar erro.

Commands:
- login({profileId,pin?}), createProfile({name,pin?}), logout(); retorno session se sucesso.
- saveDraft({sheet,id?,revision?}); submitSheet({sheet,id?,revision?}) somente conclusão com FG conectado + ACK; data ficha quando confirmada; manter identidade.
- cancelEdit({id?}) descarta rascunho de edição apenas, não ficha; resource({kind,delta?,value?}), action({id,targetId?,params?}), levelUp({choice,revision}); aceitar somente se permitido.
- move({from:{x,y,z?},to:{x,y,z?},turnId?,requestId}); action({id,targetId?,params?,turnId?,requestId}); endTurn({turnId,requestId}); true só quando confirmado. Não passar posições arbitrárias via clique; UI D-pad usa um quadrado.
- masterEdit({kind:"character"|"ship",id,patch}), masterCommand({kind,params}), masterRelease({characterId,feature,value}), manageProfile({operation,profileId,params}); nenhuma alteração remota não confirmada.
- requestShip({shipId}), decideShipRequest({requestId,approve}), selectRole({shipId,roleId,revision?}), navalAction({shipId,actionId,params?,requestId}); validado na fonte autoritativa, não na tela. Ações sem implementação bloqueadas.
- Para APIs faltantes, informar integrador + documentar capacidade. Não criar backend paralelo. Usar payload com ids opacos de sessão, revisão e idempotência quando servidor suporta.
- Fábrica `createApi` precisa subir com config injetada ou arquivo local privado; sem acesso retorna erro claro. Testes sintéticos podem injetar mock explícito; produção não faz fallback silencioso para mock.

## Complementos confirmados durante a execução
- `protectProfile({pin,currentPin?})` aplica PIN à sessão autenticada; mestre exige PIN atual via endpoint mestre. Cadastro com PIN não é atômico: criação confirmada e falha de proteção não devem recadastrar nem expor PIN.
- `recheckSheet` reconcilia a mesma revisão pendente com o FG, inclusive depois de reconexão, sem novo pedido de importação. O serviço expõe rascunho submetido e recibos; a rotina de recuperação nunca abre uma ficha nova por engano.
- `query('portrait',{id?})` retorna somente o retrato autorizado como objeto recuperado do Storage. `command('uploadPortrait',{file})` valida arquivo, compacta JPEG, grava no Storage autorizado e confirma a referência antes de apresentar sucesso. Rascunho separado de ficha concluída; não publicar retrato em cartão inexistente.
- Decisão D-CORE-09: nenhum mapa liberado manualmente ou bitmap cru. A interface mantém mapa bloqueado até integração nativa, real e comprovada de visibilidade de cada jogador. Altura e bloqueio de exploração nativos podem ser preparados isoladamente sem ativar o mapa.
- `bridge.package` é configuração de build verificada: {verified:true,version,files:{zip,ext,guide,manifest}}. Sem ela o botão de download fica indisponível. Somente `CORE_STAGE_BRIDGE=1` com configuração local explícita pode gerar artefato candidato; não publica nada.
- Operações de vínculo naval (`requestShip`, `decideShipRequest`, `selectRole`) exigem `sessionId` e `revision` inteiros/opacos provenientes da projeção FG confirmada. A projeção de mestre contém só pedidos/vínculos/postos autorizados; jogador recebe sua projeção isolada. A fila local só executa via painel mestre emparelhado e modo campanha; confirmação exige recibo e projeção atualizada da mesma sessão. Revisão antiga ou corrida impede aplicação. A autoridade reside na extensão Lua do FG, não no redutor JS de referência. Mecânicas CP/moral/arqueação/ações de bordo ainda só são habilitadas quando implementadas e verificadas no módulo nativo.

- D-CORE-10: somente marinheiros comuns entram na contagem operacional/ideal e CP; PJs e NPCs oficiais mantêm vínculos e funções separados. A regra não libera mecanicamente ações navais sem integração FG.
- Liberações globais: masterRelease({feature,value,scope:"party",expectedValue?}) com CAS no Firebase; teto de 0 a 20, remoção para voltar ao padrão. Não são liberações individuais.
- Edição mestre: masterEdit({kind:"character",id,profileId,revision,patch}) para ficha confirmada, aceita apenas name/concept/background. Requer capacidade, mesmo perfil/personagem/revisão e recibo da ponte. Campos mecânicos não estão habilitados.

- `query('combat')` e `subscribe('combat', {}, callback)` retornam `{initiative: string[], active: string|null, myTurn, canEndTurn, sessionId, turnId}`. A ordem e os nomes vêm do rastreador filtrado pelo FG. Só a ação nativa de passar a rodada atual habilita a confirmação. Sem pulso vigente a ordem fica vazia. A ficha confirma com `endTurn({sessionId,turnId,requestId})` e aguarda o recibo do próprio jogador.

- O recibo de `action` identifica `requestId`, `commandId` e `sessionId`. Um resultado público correlacionado pode incluir `roll:{total,outcome}` (failure, success, raise ou unknown) ou `roll:{total,damage}`. Sem resolução reconhecida, o ACK confirma apenas a execução. A ponte aguarda até 4,5 s após observar um ACK com resolução pendente. Os campos de callback e a indicação explícita de rolagem pública estão testados com Fengari e pendem de confirmação no SWADE físico.
