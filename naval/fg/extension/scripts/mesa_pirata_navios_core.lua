-- Autoridade de vinculos a bordo, executada APENAS no host de Fantasy Grounds.
-- Um campo privado de campanha recebe a revisao e o estado inteiros em uma escrita.
-- Nao executa manobras, rolagens ou outras mecanicas de navios.
local ROOT, FIELD = "mesapirata_core_naval", "state";
local LIMIT = 131072;
local busy = false;

local function fail(code) return {ok=false,code=code}; end
local function host() return Session and Session.IsHost == true; end
local function id(v)
 return type(v)=="string" and #v>0 and #v<=96 and v~="-" and v:match("^[%w_%-]+$")~=nil;
end
local function path(v,kind)
 return type(v)=="string" and #v<=96 and v:match("^"..kind.."%.id%-%d+$")~=nil
   and DB.findNode(v)~=nil;
end
local function integer(n) return type(n)=="number" and n>=0 and n<=2147483646 and n==math.floor(n); end
local function keys(t)
 local k={}; for x in pairs(t) do k[#k+1]=x; end; table.sort(k); return k;
end
local function valid(s)
 if not integer(s.revision) then return false; end
 local occupied,vehicles,npcAll={},{},{};
 for member,ship in pairs(s.memberships) do
  if not path(member,"charsheet") or not s.ships[ship] then return false; end
 end
 for shipId,ship in pairs(s.ships) do
  if not id(shipId) or not path(ship.recordPath,"vehicle") or vehicles[ship.recordPath]
    or type(ship.roles)~="table" or type(ship.npcs)~="table" then return false; end
  vehicles[ship.recordPath]=true;
  for n,v in pairs(ship.npcs) do
   if v~=true or not path(n,"npc") or npcAll[n] then return false; end
   npcAll[n]=true;
  end
  local posts={};
  for role,slot in pairs(ship.roles) do
   if not id(role) or type(slot)~="table" then return false; end
   if slot.kind=="player" then
    if not path(slot.id,"charsheet") or occupied[slot.id] or s.memberships[slot.id]~=shipId then return false; end
    occupied[slot.id]=true;
   elseif slot.kind=="npc" then
    if not ship.npcs[slot.id] or posts[slot.id] then return false; end
    posts[slot.id]=true;
   elseif slot.kind~=nil or slot.id~=nil then return false; end
  end
 end
 local pending={};
 for key,r in pairs(s.requests) do
  if not id(key) or not path(r.member,"charsheet") or not s.ships[r.ship]
   or (r.from and not s.ships[r.from]) or not ({pending=true,denied=true,approved=true})[r.status] then return false; end
  if r.status=="pending" then
   if pending[r.member] then return false; end; pending[r.member]=true;
  end
 end
 for key,r in pairs(s.receipts) do
  if not id(key) or not (r.actor=="master" or path(r.actor,"charsheet"))
   or not integer(r.revision) or r.revision>s.revision or type(r.signature)~="string"
   or not r.signature:match("^[%w_%-%:]+$") then return false; end
 end
 return true;
end

-- Formato interno ASCII canonico, sem eval/loadstring. Apenas IDs, sem nomes de jogadores.
local function encode(s)
 local lines={"V|"..s.revision};
 local function line(...) lines[#lines+1]=table.concat({...},"|"); end
 for _,k in ipairs(keys(s.ships)) do
  local v=s.ships[k]; line("S",k,v.recordPath);
  for _,n in ipairs(keys(v.npcs)) do line("N",k,n); end
  for _,role in ipairs(keys(v.roles)) do
   local slot=v.roles[role]; line("R",k,role,slot.kind or "-",slot.id or "-");
  end
 end
 for _,m in ipairs(keys(s.memberships)) do line("M",m,s.memberships[m]); end
 for _,k in ipairs(keys(s.requests)) do
  local r=s.requests[k]; line("Q",k,r.member,r.from or "-",r.ship,r.status);
 end
 for _,k in ipairs(keys(s.receipts)) do
  local r=s.receipts[k]; line("A",k,r.actor,r.signature,tostring(r.revision));
 end
 -- Uma linha so: a gravacao em disco do FG pode alterar quebras de linha.
 return table.concat(lines,";");
end
-- Personagem, NPC ou navio apagado no FG sai do cadastro sem invalidar o resto.
local function prune(s)
 for k,ship in pairs(s.ships) do
  if not path(ship.recordPath,"vehicle") then s.ships[k]=nil;
  else
   for n in pairs(ship.npcs) do if not path(n,"npc") then ship.npcs[n]=nil;end;end
   for role,slot in pairs(ship.roles) do
    if slot.id and not path(slot.id,slot.kind=="npc" and "npc" or "charsheet") then ship.roles[role]={};end
   end
  end
 end
 for m,k in pairs(s.memberships) do if not s.ships[k] or not path(m,"charsheet") then s.memberships[m]=nil;end;end
 for k,r in pairs(s.requests) do
  if not path(r.member,"charsheet") or not s.ships[r.ship] or r.from and not s.ships[r.from] then s.requests[k]=nil;end
 end
 for k,r in pairs(s.receipts) do if r.actor~="master" and not path(r.actor,"charsheet") then s.receipts[k]=nil;end;end
end
local function decode(raw)
 if type(raw)~="string" or raw=="" or #raw>LIMIT then return nil; end
 raw=raw:gsub("[\r\n]+",";"); -- cadastros gravados antes de 31/12/2026
 local s={ships={},memberships={},requests={},receipts={}};
 for row in raw:gmatch("[^;]+") do
  local a={}; for x in row:gmatch("[^|]+") do a[#a+1]=x; end
  local t,k=a[1],a[2];
  if t=="V" and #a==2 and not s.revision then s.revision=tonumber(k);
  elseif t=="S" and #a==3 and not s.ships[k] then s.ships[k]={recordPath=a[3],roles={},npcs={}};
  elseif t=="N" and #a==3 and s.ships[k] and not s.ships[k].npcs[a[3]] then s.ships[k].npcs[a[3]]=true;
  elseif t=="R" and #a==5 and s.ships[k] and not s.ships[k].roles[a[3]] then
   local v={}; if a[4]~="-" then v.kind=a[4];v.id=a[5]; end; s.ships[k].roles[a[3]]=v;
  elseif t=="M" and #a==3 and not s.memberships[k] then s.memberships[k]=a[3];
  elseif t=="Q" and #a==6 and not s.requests[k] then
   s.requests[k]={member=a[3],ship=a[5],status=a[6]}; if a[4]~="-" then s.requests[k].from=a[4];end;
  elseif t=="A" and #a==5 and not s.receipts[k] then s.receipts[k]={actor=a[3],signature=a[4],revision=tonumber(a[5])};
  else return nil; end
 end
 if not integer(s.revision) or encode(s)~=raw then return nil; end
 prune(s);
 if not valid(s) then return nil; end
 return s;
end
local function read()
 local node=DB.findNode(ROOT);
 if not node or DB.isPublic(node) then return nil; end
 return decode(DB.getValue(node,FIELD,""));
end
local function write(s)
 local data=encode(s);
 if #data>LIMIT then return fail("capacity"); end
 local node=DB.findNode(ROOT);
 if not node then node=DB.createNode(ROOT); DB.setPublic(node,false); end
 if DB.isPublic(node) then return fail("forbidden"); end
 DB.setValue(node,FIELD,"string",data);
 if DB.getValue(node,FIELD,"")~=data then return fail("persistence"); end
 return {ok=true,revision=s.revision,replayed=false};
end
local function serialized(fn)
 if not host() then return fail("forbidden"); end
 if busy then return fail("busy"); end
 busy=true;local ok,r=pcall(fn);busy=false;
 -- Nao responde sucesso se erro no DB; consultar recibo pelo mesmo ID apos perda de resposta.
 return ok and r or fail("persistence");
end

-- Provisionamento local explicito pelo mestre/desenvolvedor em campanha de teste.
-- Nunca exponha configure por polling ou endpoint; nao inferir a lista de veiculos/cargos.
function configure(ships,memberships)
 return serialized(function()
  if DB.findNode(ROOT) then return fail("already_configured"); end
  if type(ships)~="table" or type(memberships)~="table" or not next(ships) then return fail("invalid_state"); end
  local s={ships=ships,memberships=memberships,requests={},receipts={},revision=0};
  if not valid(s) then return fail("invalid_state"); end
  return write(s);
 end);
end

-- Privado: somente bridge do mestre, filtrar a projecao antes de entregar aos jogadores.
function snapshot()
 if not host() or busy then return nil; end
 local ok,s=pcall(read);return ok and s or nil;
end
-- Editor local da janela Navio. Reaproveita o mesmo cadastro e o validador
-- de vinculos. Alterar o posto nunca move nem exclui um tripulante.
local function aboard(s,record)
 if s then
  for shipId,ship in pairs(s.ships) do
   if ship.recordPath==record then return ship,shipId end
  end
 end
end
function stationRoster(record)
 local s=snapshot()
 local ship,shipId=aboard(s,record)
 if not ship then return nil end
 local roster={}
 for member,k in pairs(s.memberships) do if k==shipId then roster[#roster+1]=member end end
 for n in pairs(ship.npcs) do roster[#roster+1]=n end
 table.sort(roster)
 return ship.roles,roster
end
local function stationEdit(s,record,key,value)
 local ship=aboard(s,record)
 if not ship or not id(key) then return nil end
 local slot=ship.roles[key]
 local old=slot and (slot.id or "-") or ""
 if value=="" then ship.roles[key]=nil
 elseif value=="-" then ship.roles[key]={}
 elseif path(value,"npc") then ship.roles[key]={kind="npc",id=value}
 elseif path(value,"charsheet") then ship.roles[key]={kind="player",id=value}
 else return nil end
 if not valid(s) then return nil end
 return old
end
function checkStation(record,key,value)
 return stationEdit(snapshot(),record,key,value)
end
function setStation(record,key,expected,value)
 return serialized(function()
  local s=read()
  local old=stationEdit(s,record,key,value)
  if old==nil or (old~=expected and old~=value) then return fail("conflict") end
  if old==value then return {ok=true,revision=s.revision} end
  s.revision=s.revision+1
  return write(s)
 end)
end
local function release(ship,member)
 for k,slot in pairs(ship.roles) do
  if slot.kind=="player" and slot.id==member then ship.roles[k]={}; end
 end
end
-- Embarque feito pelo mestre na janela Navio. O primeiro embarque cadastra o navio.
-- Trocar de navio libera o posto antigo; o registro da pessoa no FG nunca muda.
function shipOf(ref)
 local s=snapshot();if not s then return nil;end
 local k=s.memberships[ref];
 for shipId,ship in pairs(s.ships) do if ship.npcs[ref] then k=shipId;end;end
 return k and s.ships[k].recordPath or nil;
end
function enlist(record,ref,join)
 return serialized(function()
  if not path(record,"vehicle") or not (path(ref,"charsheet") or path(ref,"npc")) then return fail("invalid_command");end
  local s=read();
  if not s then
   if DB.findNode(ROOT) then return fail("invalid_state");end
   s={ships={},memberships={},requests={},receipts={},revision=0};
  end
  local target;
  for k,ship in pairs(s.ships) do if ship.recordPath==record then target=k;end;end
  if join and not target then
   target="navio-"..record:match("(%d+)$");
   if s.ships[target] then return fail("duplicate_id");end
   s.ships[target]={recordPath=record,roles={},npcs={}};
  end
  if not target then return fail("unknown_ship");end
  local player=path(ref,"charsheet");
  local now=s.memberships[ref];
  for k,ship in pairs(s.ships) do if ship.npcs[ref] then now=k;end;end
  if join and now==target then return fail("already_member");end
  if not join and now~=target then return fail("not_member");end
  for _,ship in pairs(s.ships) do
   ship.npcs[ref]=nil;
   for role,slot in pairs(ship.roles) do if slot.id==ref then ship.roles[role]={};end;end
  end
  s.memberships[ref]=nil;
  if join and player then s.memberships[ref]=target;
  elseif join then s.ships[target].npcs[ref]=true;end
  for _,r in pairs(s.requests) do
   if r.member==ref and r.status=="pending" then r.status=join and r.ship==target and "approved" or "denied";end
  end
  s.revision=s.revision+1;
  if not valid(s) then return fail("invalid_state");end
  return write(s);
 end);
end
local function signature(cmd)
 if type(cmd)~="table" then return nil; end
 if cmd.kind=="requestShip" and id(cmd.shipId) then return cmd.kind..":"..cmd.shipId;
 elseif cmd.kind=="decideShipRequest" and id(cmd.requestId) and type(cmd.approve)=="boolean" then
  return cmd.kind..":"..cmd.requestId..":"..(cmd.approve and "yes" or "no");
 elseif cmd.kind=="selectRole" and id(cmd.shipId) and id(cmd.roleId) then return cmd.kind..":"..cmd.shipId..":"..cmd.roleId;end
end
-- actor e construido pela ponte local autorizada a partir do perfil/sessao verificados.
-- id de PJ e o caminho da ficha vinculada; id de mestre e literal "master".
function apply(actor,cmd,expectedRevision,commandId)
 return serialized(function()
  if type(actor)~="table" or not ((actor.role=="player" and path(actor.id,"charsheet")) or
     (actor.role=="master" and actor.id=="master")) then return fail("forbidden"); end
  local sig=signature(cmd);
  if not sig or not integer(expectedRevision) or not id(commandId) then return fail("invalid_command");end
  if (cmd.kind=="decideShipRequest")~=(actor.role=="master") then return fail("forbidden");end
  local s=read();if not s then return fail("invalid_state");end
  local prior=s.receipts[commandId];
  if prior then
   if prior.actor~=actor.id or prior.signature~=sig then return fail("duplicate_id");end
   return {ok=true,revision=prior.revision,replayed=true};
  end
  if s.revision~=expectedRevision or not integer(s.revision+1) then return fail("conflict");end
  local ship=s.ships[cmd.shipId];
  if cmd.kind=="requestShip" then
   if not ship then return fail("unknown_ship");end
   if s.memberships[actor.id]==cmd.shipId then return fail("already_member");end
   for _,r in pairs(s.requests) do if r.member==actor.id and r.status=="pending" then return fail("request_pending");end;end
   s.requests[commandId]={member=actor.id,from=s.memberships[actor.id],ship=cmd.shipId,status="pending"};
  elseif cmd.kind=="decideShipRequest" then
   local r=s.requests[cmd.requestId];
   if not r or r.status~="pending" then return fail("not_pending");end
   if cmd.approve then
    if r.from~=s.memberships[r.member] then return fail("stale_request");end
    if r.from then release(s.ships[r.from],r.member);end
    s.memberships[r.member]=r.ship;
   end
   r.status=cmd.approve and "approved" or "denied";
  else
   if not ship then return fail("unknown_ship");end
   if s.memberships[actor.id]~=cmd.shipId then return fail("not_member");end
   local slot=ship.roles[cmd.roleId];
   if not slot then return fail("unknown_role");end
   if slot.kind=="player" and slot.id~=actor.id then return fail("occupied");end
   release(ship,actor.id);
   -- Mantem o NPC em ship.npcs e seu registro npc.* no FG; apenas muda o posto.
   ship.roles[cmd.roleId]={kind="player",id=actor.id};
  end
  s.revision=s.revision+1;s.receipts[commandId]={actor=actor.id,signature=sig,revision=s.revision};
  if not valid(s) then return fail("invalid_state");end
  return write(s);
 end);
end


-- A ponte usa somente linhas J estritamente delimitadas, sem transportar estado.
-- Verifica ficha, chave e codigo da ficha lidos do FG, depois aplica no DB do host.
function receiveLine(line)
 if not host() or type(line)~="string" or #line>640 then return nil; end
 local a={};for x in line:gmatch("[^~]+") do a[#a+1]=x; end
 if #a~=11 or a[1]~="J" or table.concat(a,"~")~=line then return nil; end
 local function hex(v,n) return type(v)=="string" and #v==n and v:match("^[a-f0-9]+$")~=nil;end
 local cid,nonce,kind,role,sheet,link,character,expected,target,arg=a[2],a[3],a[4],a[5],a[6],a[7],a[8],tonumber(a[9]),a[10],a[11];
 if not hex(cid,32) or not hex(nonce,32) or not integer(expected) or not id(target) then return nil; end
 local actor,cmd,r;
 if role=="master" and kind=="decideShipRequest" and sheet=="-" and link=="-" and character=="-" and hex(target,32) and (arg=="yes" or arg=="no") then
  actor={role="master",id="master"};cmd={kind=kind,requestId=target,approve=arg=="yes"};
 elseif role=="player" and (kind=="requestShip" and arg=="-" or kind=="selectRole" and id(arg)) and hex(link,8) and hex(character,32) and sheet:match("^id%-%d+$") then
  local p="charsheet."..sheet;local node=DB.findNode(p);
  if node and DB.getValue(node,"mesapirata.link","")==link and DB.getValue(node,"mesapirata.ficha","")==character then
   actor={role="player",id=p};cmd={kind=kind,shipId=target};if kind=="selectRole" then cmd.roleId=arg;end
  else r=fail("binding_changed");end
 else return nil;end
 if MesaPirataNavio then r=fail("forbidden");end
 if not r then r=apply(actor,cmd,expected,cid);end
 local s=snapshot();
 return table.concat({cid,nonce,r.ok and "ok" or r.code,r.ok and r.revision or s and s.revision or "-",r.replayed and "yes" or "no"},"~");
end

-- Provisionamento manual local. Nada e inferido da lista de veiculos.
-- As escolhas ficam em RAM; "resumo" e "confirmar" sao etapas explicitas.
local draftShips,draftMembers,draftReviewed={},{},false;
local function localMessage(s)
 Comm.addChatMessage({text="[Navios Core] "..s});
end
local function listRecords(kind)
 local ids={};
 for k in pairs(DB.getChildren(kind) or {}) do if path(kind.."."..k,kind) then ids[#ids+1]=k;end;end
 table.sort(ids);localMessage(kind..": "..(#ids>0 and table.concat(ids,", ") or "nenhum"));
end
local function describeDraft()
 for _,k in ipairs(keys(draftShips)) do
  local s=draftShips[k];localMessage(k.." = "..s.recordPath);
  for _,m in ipairs(keys(draftMembers)) do if draftMembers[m]==k then localMessage("  PJ "..m);end;end
  for _,n in ipairs(keys(s.npcs)) do localMessage("  NPC "..n);end
  for _,r in ipairs(keys(s.roles)) do local slot=s.roles[r];localMessage("  "..r..": "..(slot.id or "livre"));end
 end
end
function onCommand(_,params)
 if not host() then return;end
 local a={};for token in tostring(params or ""):gmatch("%S+") do a[#a+1]=token;end
 local op,k,v=a[1],a[2],a[3];
 if op=="listar" and #a==1 then listRecords("vehicle");listRecords("charsheet");listRecords("npc");return;end
 if DB.findNode(ROOT) then localMessage("Ja configurado. Para mudar a tripulacao, use /navio e o botao Tripulacao.");return;end
 local s=draftShips[k];
 if op=="limpar" and #a==1 then draftShips,draftMembers,draftReviewed={},{},false;localMessage("Rascunho descartado.");return;
 elseif op=="resumo" and #a==1 then
  local candidate={ships=draftShips,memberships=draftMembers,requests={},receipts={},revision=0};
  draftReviewed=next(draftShips)~=nil and valid(candidate);
  if draftReviewed then describeDraft();localMessage("Confira e use /navioscore confirmar.");else localMessage("Rascunho vazio ou invalido.");end
  return;
 elseif op=="confirmar" and #a==1 then
  if not draftReviewed then localMessage("Revise com /navioscore resumo antes.");return;end
  local r=configure(draftShips,draftMembers);localMessage(r.ok and "Cadastro inicial persistido no FG." or "Nao confirmado: "..tostring(r.code));
  if r.ok then draftShips,draftMembers,draftReviewed={},{},false;end
  return;
 elseif op=="navio" and #a==3 and id(k) and not s and path("vehicle."..v,"vehicle") then
  for _,x in pairs(draftShips) do if x.recordPath=="vehicle."..v then localMessage("Veiculo ja cadastrado.");return;end;end
  draftShips[k]={recordPath="vehicle."..v,npcs={},roles={}};
 elseif op=="pj" and #a==3 and s and path("charsheet."..v,"charsheet") and not draftMembers["charsheet."..v] then
  draftMembers["charsheet."..v]=k;
 elseif op=="npc" and #a==3 and s and path("npc."..v,"npc") then
  for _,x in pairs(draftShips) do if x.npcs["npc."..v] then localMessage("NPC ja embarcado.");return;end;end
  s.npcs["npc."..v]=true;
 elseif op=="posto" and s and id(v) and not s.roles[v] then
  if #a==4 and a[4]=="livre" then s.roles[v]={};
  elseif #a==5 and a[4]=="npc" and s.npcs["npc."..a[5]] then s.roles[v]={kind="npc",id="npc."..a[5]};
  elseif #a==5 and a[4]=="pj" and draftMembers["charsheet."..a[5]]==k then s.roles[v]={kind="player",id="charsheet."..a[5]};
  else localMessage("Posto invalido; confirme o embarque antes.");return;end
  local candidate={ships=draftShips,memberships=draftMembers,requests={},receipts={},revision=0};
  if not valid(candidate) then s.roles[v]=nil;localMessage("Ocupacao invalida ou duplicada.");return;end
 else
  localMessage("Use listar | navio <chave> <id-veiculo> | pj/npc <navio> <id> | posto <navio> <posto> livre/npc/pj [id] | resumo | confirmar | limpar.");
  return;
 end
 draftReviewed=false;localMessage("Rascunho atualizado; ainda nao gravado.");
end
function onInit()
 if host() then Comm.registerSlashHandler("navioscore",onCommand);end
end

-- Fotografia minima pedida pelo painel mestre pareado; sem recibos, historico ou ficha.
-- O nome e lido agora do registro nativo vehicle. Campo vazio continua vazio.
function minimalExport()
 local s=snapshot();if not s then return nil;end
 local out={"V|"..s.revision..(MesaPirataNavio and "|host" or "")};
 local function line(...) out[#out+1]=table.concat({...},"|");end
 local function nameHex(n)
  if type(n)~="string" then return "";end
  return (n:sub(1,320):gsub(".",function(c)return string.format("%02x",c:byte());end));
 end
 for _,k in ipairs(keys(s.ships)) do
  local v=s.ships[k];local node=DB.findNode(v.recordPath);
  if not node then return nil;end
  line("S",k,nameHex(DB.getValue(node,"name","")));
  if MesaPirataNavio then
   local state=MesaPirataNavio.publicLine(node);if state then line("D",k,state);end
  end
  for _,r in ipairs(keys(v.roles)) do local slot=v.roles[r];line("R",k,r,slot.kind or "-",slot.id or "-");end
 end
 for _,m in ipairs(keys(s.memberships)) do line("M",m,s.memberships[m]);end
 for _,k in ipairs(keys(s.requests)) do local r=s.requests[k];if r.status=="pending" then line("Q",k,r.member,r.from or "-",r.ship);end;end
 local text=table.concat(out,"\n");if #text>LIMIT then return nil;end
 return text;
end
