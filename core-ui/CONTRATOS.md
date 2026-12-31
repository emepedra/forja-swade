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
