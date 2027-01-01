local rules=MesaPirataEstaleiro
local data="mesapirata_naval.ficha"
local capacity=64
local busy={}
local labels={carga="cargo",["cp atual"]="cp",ferimentos="wounds",moral="morale",["cp max"]="baseCp",["ferim max"]="baseWounds"}
local mirrored={cp=true,wounds=true,morale=true}
local moraleNames={[0]="Amotinados","Descontentes","Confi\195\161veis","Leais"}
local function host() return Session.IsHost==true end
local function valid(node)
 return host() and node and DB.getPath(node):match("^vehicle%.id%-%d+$")
end
local function fold(s)
 -- Aceita os bytes do modulo UTF-8 e os mesmos caracteres Latin-1.
 for ascii,bytes in pairs({a={161,163,162,160},c={167},e={169,170},i={173},o={179,181},u={186}}) do
  for _,b in ipairs(bytes) do
   s=s:gsub(string.char(195,b),ascii):gsub(string.char(195,b-32),ascii)
  end
 end
 for ascii,bytes in pairs({a={225,227,226,224},c={231},e={233,234},i={237},o={243,245},u={250}}) do
  for _,b in ipairs(bytes) do s=s:gsub(string.char(b),ascii):gsub(string.char(b-32),ascii) end
 end
 return (s:lower():gsub("[%.:]",""):gsub("^%s+",""):gsub("%s+$",""):gsub("%s+"," "))
end
local function slots(node)
 local map={}
 for name in pairs(DB.getChildren(node)) do
  local i=name:match("^label(%d+)$")
  if i then
   local key=labels[fold(tostring(DB.getValue(node,name,"")))]
   if key then map[key]=map[key]==nil and "field"..i or false end
  end
 end
 for key,path in pairs(map) do
  local child=path and DB.getChild(node,path)
  if not child or DB.getType(child)~="string" then map[key]=false end
 end
 return map
end
local function number(key,raw)
 if not raw then return nil end
 local text=fold(tostring(raw))
 if key=="morale" then
  for i=0,3 do if text==fold(moraleNames[i]) then return i end end
 end
 if not text:match("^%d+$") then return nil end
 local n=tonumber(text)
 if n>1000000000 or key=="morale" and n>3 then return nil end
 return n
end
function moraleText(value)
 return moraleNames[value] or "n\195\163o definida"
end
-- Os literais daqui sao UTF-8. A sonda do XML mostra se o FG entrega um acento em
-- um byte (Latin-1); so nesse caso o texto e convertido antes de chegar a tela.
function text(s)
 local probe=Interface.getString and Interface.getString("mp_navio_sonda") or ""
 if #probe~=1 then return s end
 return (s:gsub("\226\134\146","->"):gsub("\226\128[\147\148]","-"):gsub("([\194\195])([\128-\191])",function(a,b)
  return string.char(b:byte()+(a=="\195" and 64 or 0))
 end))
end
local function esc(s)
 return (tostring(s):gsub("([^%w._-])",function(c) return string.format("%%%02X",c:byte()) end))
end
local function unesc(s)
 return (s:gsub("%%(%x%x)",function(h) return string.char(tonumber(h,16)) end))
end
local function row(...)
 local a={...}
 for i=1,#a do a[i]=esc(a[i]) end
 return table.concat(a,"|")
end
local function keys(t)
 local a={}
 for k in pairs(t) do a[#a+1]=k end
 table.sort(a)
 return a
end
-- Um checkpoint e os ultimos eventos em uma escrita. A sequencia nunca recicla IDs.
-- Uma linha so: a gravacao em disco do FG pode alterar quebras de linha e espacos.
local function encode(b)
 local lines={row("v1",b.seq)}
 for _,k in ipairs(keys(b.values)) do lines[#lines+1]=row("v",k,b.values[k]) end
 for _,e in ipairs(b.events) do lines[#lines+1]=row("e",e.id,e.at,e.by,e.key,e.diff,e.reason,e.old,e.new,e.inverse,e.em) end
 for _,p in ipairs(b.pending) do lines[#lines+1]=row("p",p.path,p.kind,p.old,p.new) end
 return table.concat(lines,";")
end
local function read(node)
 local b={seq=0,values={},events={},pending={}}
 local raw=DB.getValue(node,data,"")
 if raw=="" then return b end
 for line in raw:gmatch("[^;]+") do
  local a={}
  for cell in (line.."|"):gmatch("(.-)|") do a[#a+1]=unesc(cell) end
  if a[1]=="v1" then b.seq=tonumber(a[2])
  elseif a[1]=="v" then b.values[a[2]]=a[3]
  elseif a[1]=="p" then table.insert(b.pending,{path=a[2],kind=a[3],old=a[4],new=a[5]})
  elseif a[1]=="e" then table.insert(b.events,{id=tonumber(a[2]),at=a[3],by=a[4],key=a[5],diff=a[6],reason=a[7],old=a[8],new=a[9],inverse=a[10],em=tonumber(a[11])})
  else error("Formato desconhecido da ficha.") end
 end
 assert(b.seq and encode(b)==raw,"Diario ilegivel. Preserve o registro.")
 return b
end
local function save(node,b)
 local raw=encode(b)
 assert(#raw<=196608,"Diario muito grande.")
 DB.setValue(node,data,"string",raw)
 assert(DB.getValue(node,data,"")==raw,"Gravacao nao confirmada.")
end
-- Se o veiculo mudou por fora, vale o que esta no veiculo: a ficha nunca fica presa.
local function settle(node,b)
 local refused={}
 if #b.pending==0 then return refused end
 for _,p in ipairs(b.pending) do
  if p.kind=="station" then
   local result=MesaPirataNaviosCore.setStation(DB.getPath(node),p.path,p.old,p.new)
   assert(result.ok or result.code=="conflict","Posto nao gravado: "..p.path)
   if not result.ok then refused[#refused+1]=p.path end
  else
   local path,kind=p.path,p.kind
   if kind=="mirror" then
    path=slots(node)[p.path]
    kind="string"
   end
   if path then
    local current=tostring(DB.getValue(node,path,""))
    if current==p.old and current~=p.new then
     DB.setValue(node,path,kind,kind=="number" and tonumber(p.new) or p.new)
    end
   end
   if not path or tostring(DB.getValue(node,path,""))~=p.new then refused[#refused+1]=p.path end
  end
 end
 b.pending={}
 save(node,b)
 return refused
end
local function append(b,key,old,new,reason,config,inverse,em)
 b.seq=b.seq+1
 local e={id=b.seq,at=tostring(os.time()),by=(Session.UserName and Session.UserName~="" and Session.UserName or "mestre"),key=key,reason=reason,inverse=inverse or "",em=em or 0}
 if config then e.old=tostring(old);e.new=tostring(new);e.diff="config"
 else e.old="";e.new="";e.diff=tostring(new-old) end
 table.insert(b.events,e)
 if #b.events>capacity then table.remove(b.events,1) end
end
local function detectType(name)
 for _,t in ipairs(MesaPirataCatalogo.catalog.ships) do if fold(t.name)==fold(name) then return t.id end end
 return ""
end
local function vessel(node)
 return valid(node) and (fold(DB.getValue(node,"group",""))=="navios" or fold(DB.getValue(node,"catname",""))=="embarcacao" or DB.getChild(node,data)~=nil)
end
-- O FG pode avisar a cada tecla. Edicoes seguidas do mesmo campo viram um evento so.
local function external(b,key,old,new,config)
 local e=b.events[#b.events]
 local reason="editado na ficha de ve\195\173culo"
 if e and e.key==key and e.reason==reason and (e.diff=="config")==config and os.time()-(tonumber(e.at) or 0)<=10 then
  if config then e.new=tostring(new) else e.diff=tostring(tonumber(e.diff)+new-old) end
  e.at=tostring(os.time())
 else append(b,key,old,new,reason,config) end
end
local function reconcile(node,b)
 local map=slots(node)
 local dirty=false
 for _,key in ipairs({"cp","wounds","morale","name"}) do
  local shadow="seen."..key
  if map[key] or key=="name" then
   local raw=DB.getValue(node,map[key] or "name","")
   local old=b.values[shadow]
   if raw~=old then
    if old~=nil then
     local n,m=number(key,old),number(key,raw)
     if key~="name" and n and m then external(b,key,n,m,false)
     else external(b,key,old,raw,true) end
    end
    b.values[shadow]=raw
    dirty=true
   end
  end
 end
 if b.values.type==nil then
  local id=detectType(DB.getValue(node,"name",""))
  if id~="" then b.values.type=id;dirty=true end
 end
 if dirty then save(node,b) end
 return map
end
-- A bateria nativa conserva dados, scripts e identificador. So a categoria
-- catalogada e a PA mudam quando o mestre confirma a troca.
local function battery(node)
 local id,path
 for _,w in pairs(DB.getChildren(node,"weaponlist")) do
  local name=fold(DB.getValue(w,"name",""))
  if name:match("^bateria naval") then
   if path then return nil,nil,"Ha mais de uma bateria naval." end
   path="weaponlist."..DB.getName(w)
   if name:match("canhao padrao$") then id="canhoes-padrao" end
   for _,item in ipairs(MesaPirataCatalogo.catalog.cannons) do
    local label=fold(item.name)
    if name:sub(-#label)==label then id=item.id end
   end
   if not id then return nil,nil,"Categoria da bateria nativa desconhecida." end
  end
 end
 return id,path
end
local function snapshot(node,b,map)
 local s={name=DB.getValue(node,"name",""),commonCrew=0,ignoredWounds=0,seq=b.seq,raw={},map=map}
 for k,v in pairs(b.values) do
  if not k:match("^seen%.") then s[k]=v end
 end
 s.cannon,s.batteryPath,s.batteryIssue=battery(node)
 if not s.cannon then s.cannon=b.values.cannon end
 s.commonCrew=tonumber(s.commonCrew)
 s.ignoredWounds=tonumber(s.ignoredWounds)
 for k,path in pairs(map) do
  if path then s.raw[k]=DB.getValue(node,path,"");s[k]=number(k,s.raw[k]) end
 end
 if s.wounds then s.ignoredWounds=math.min(s.ignoredWounds,s.wounds) end
 s.nativeEmMax=DB.getValue(node,"mods_max",nil)
 s.nativeEmUsed=DB.getValue(node,"mods_current",nil)
 if s.raw.cargo and s.raw.cargo~="" then
  s.baseCargo=s.raw.cargo
  for name in rules.setting(s,"N6"):gmatch("[^,]+") do
   if fold(s.raw.cargo)==fold(name) then s.baseCargo=name;break end
  end
 end
 s.derived=rules.view(s)
 return s
end
local function guarded(node,fn)
 if not vessel(node) then return nil,"Somente navio local do mestre." end
 local path=DB.getPath(node)
 if busy[path] then return nil,"Ficha ocupada." end
 busy[path]=true
 local ok,a,b=pcall(function()
  local book=read(node)
  settle(node,book)
  return fn(book,reconcile(node,book))
 end)
 busy[path]=nil
 if not ok then return nil,tostring(a) end
 return a,b
end
function inspect(node)
 return guarded(node,function(b,map)
  local s=snapshot(node,b,map)
  s.events=b.events
  return s
 end)
end
local function missing(s,key)
 if not s.map[key] then return "Confira o rotulo e seu campo de texto na ficha de veiculo (ausente ou duplicado)." end
 return "Confira o texto na ficha de veiculo."
end
local function plan(s,op)
 local key=op.key
 if op.group then return rules.yard(s,op.group,key,op.direction) end
 if key=="name" and type(op.value)=="string" and op.value:match("%S") and #op.value<=80 and not op.value:find("[%c]") then
  return {key=key,before=s.name,after=op.value,config=true}
 elseif key=="type" and rules.items[op.value] and rules.items[op.value].idealMin then
  for k,v in pairs(s) do
   if k:match("^upgrade%.") and tonumber(v)>0 then return nil,"Remova as melhorias instaladas antes de trocar o modelo." end
  end
  return {key=key,before=s.type or "",after=op.value,config=true}
 elseif key and key:match("^config%.") and rules.validate(key:sub(8),op.value) then
  return {key=key,before=s[key] or "",after=op.value,config=true}
 elseif key=="morale" and s.map.morale and (fold(s.raw.morale)=="" or fold(s.raw.morale)=="a definir") and number(key,op.value) then
  return {key=key,before=s.raw.morale,after=tostring(number(key,op.value)),config=true}
 end
 if op.direction~=1 and op.direction~=-1 then return nil,"Valor invalido." end
 local d=s.derived
 local limits={wounds=d.woundsMax,cp=d.cpLimit,morale=3,commonCrew=10000,ignoredWounds=s.wounds}
 if not limits[key] then return nil,"Defina tipo, moral e tripulacao para calcular o limite." end
 if s[key]==nil then return nil,missing(s,key) end
 local value=s[key]+op.direction
 if value<0 or op.direction>0 and value>limits[key] then return nil,"Limite do campo atingido." end
 return {key=key,before=s[key],after=value}
end
-- Monta a inversao de um evento, ou nil se o campo ja mudou por outro caminho.
local function invert(s,node,e)
   local config=e.diff=="config"
   local current=mirrored[e.key] and (config and s.raw[e.key] or s[e.key]) or s[e.key]
   local station=e.key:match("^station%.(.+)$")
   if station then current=MesaPirataNaviosCore.checkStation(DB.getPath(node),station,e.old)
    if current==nil then return nil end
   end
   if current==nil and mirrored[e.key] then return nil end
   current=current or (config and "" or 0)
   if config and tostring(current)~=e.new then return nil end
   if e.key=="cannon" and (s.batteryIssue or s.batteryPath and DB.getValue(node,s.batteryPath..".armorpiercing","")~=rules.items[e.new].ap) then return nil end
   local after
   local restoreName,restoreAp
   if config then
    after=e.old
    if e.key=="cannon" then
     local old,name,ap=e.old:match("^([^|]+)|([^|]*)|([^|]*)$")
     if old then after=unesc(old);restoreName=unesc(name);restoreAp=unesc(ap) end
    end
   else after=tonumber(current)-tonumber(e.diff) end
   if tostring(after)==tostring(current) or not config and after<0 then return nil end
   return {key=e.key,before=current,after=after,config=config,inverse=e.id,em=-e.em,restoreName=restoreName,restoreAp=restoreAp}
end
local function inverse(s,b,node)
 local undone={}
 for i=#b.events,1,-1 do
  local e=b.events[i]
  if e.inverse~="" then undone[tonumber(e.inverse)]=true
  elseif not undone[e.id] then
   local p=invert(s,node,e)
   if p then return p end
  end
 end
 return nil,"Nao ha evento disponivel para desfazer."
end
local function prepare(node,b,map,op)
 local s=snapshot(node,b,map)
 local p,msg
 if op.undo then p,msg=inverse(s,b,node)
 elseif op.station then
  local old=MesaPirataNaviosCore.checkStation(DB.getPath(node),op.station,op.value)
  if old==nil then return nil,"Confira o posto, o embarque e se a pessoa ja ocupa outro posto." end
  p={key="station."..op.station,before=old,after=op.value,config=true}
 else p,msg=plan(s,op) end
 if not p then return nil,msg end
 if tostring(p.before)==tostring(p.after) then return nil,"Esse valor ja esta registrado." end
 if p.key=="cannon" then
  if s.batteryIssue then return nil,s.batteryIssue end
  p.batteryPath=s.batteryPath
  p.batteryName=p.batteryPath and DB.getValue(node,p.batteryPath..".name","")
  p.batteryAp=p.batteryPath and DB.getValue(node,p.batteryPath..".armorpiercing","")
  if p.batteryPath and type(p.batteryAp)~="number" then return nil,"Confira a PA numerica da bateria." end
 end
 if mirrored[p.key] and not map[p.key] then return nil,missing(s,p.key) end
 p.id=b.seq+1
 p.reason=op.undo and "desfazer" or op.group and op.group.."/"..op.key or "janela Navio"
 p.op=op
 p.guard=row(DB.getPath(node),p.id,p.key,p.before,p.after,p.cost or "",p.em or 0,s.nativeEmUsed or "",map[p.key] or "",s.derived.emMax or "",s.derived.cpLimit or "",p.batteryName or "",p.batteryAp or "")
 return p
end
function preview(node,op) return guarded(node,function(b,map) return prepare(node,b,map,op) end) end
function confirm(node,previewed)
 return guarded(node,function(b,map)
  if type(previewed)~="table" or type(previewed.id)~="number" then return nil,"Previa invalida." end
  if previewed.id<=b.seq then return nil,"Evento ja consumido ou previa antiga." end
  local p,msg=prepare(node,b,map,previewed.op)
  if not p or p.guard~=previewed.guard then return nil,msg or "A previa mudou. Confira novamente." end
  append(b,p.key,p.before,p.after,p.reason,p.config,p.inverse,p.em)
  if p.batteryPath and not p.inverse then
   local event=b.events[#b.events]
   event.old=row(p.before,p.batteryName,p.batteryAp)
  end
  local station=p.key:match("^station%.(.+)$")
  if station then
   table.insert(b.pending,{path=station,kind="station",old=p.before,new=p.after})
  elseif mirrored[p.key] or p.key=="name" then
   local path=map[p.key] or "name"
   table.insert(b.pending,{path=p.key,kind=mirrored[p.key] and "mirror" or "string",old=DB.getValue(node,path,""),new=tostring(p.after)})
   b.values["seen."..p.key]=tostring(p.after)
  elseif p.key=="cannon" and p.batteryPath then
   local x=rules.items[p.after]
   local nextName=text("Bateria naval - "..x.name)
   table.insert(b.pending,{path=p.batteryPath..".name",kind="string",old=p.batteryName,new=p.restoreName or nextName})
   table.insert(b.pending,{path=p.batteryPath..".armorpiercing",kind="number",old=tostring(p.batteryAp),new=p.restoreAp or tostring(x.ap)})
  else
   b.values[p.key]=tostring(p.after)
   if p.after=="" then b.values[p.key]=nil end
  end
  if p.em and p.em~=0 then
   local old=DB.getValue(node,"mods_current","")
   table.insert(b.pending,{path="mods_current",kind="number",old=tostring(old),new=tostring(math.max(0,(tonumber(old) or 0)+p.em))})
  end
  save(node,b)
  local refused=settle(node,b)
  reconcile(node,b)
  if #refused>0 then return nil,"O veiculo manteve outro valor em: "..table.concat(refused,", ")..". Confira a ficha." end
  return true
 end)
end
function stations(node)
 if not valid(node) then return {},{} end
 local roles,roster=MesaPirataNaviosCore.stationRoster(DB.getPath(node))
 if not roles then return {},{} end
 local members={{id="-",name="Livre"}}
 for _,ref in ipairs(roster) do
  members[#members+1]={id=ref,name=DB.getValue(DB.findNode(ref),"name",ref)}
 end
 local posts={}
 for _,key in ipairs(keys(roles)) do
  local ref=roles[key].id
  posts[#posts+1]={id=key,name=ref and DB.getValue(DB.findNode(ref),"name",ref) or "Livre"}
 end
 posts[#posts+1]={id="",name="Novo posto"}
 return posts,members
end
-- Todos os PJs da campanha e os NPCs ja embarcados neste navio. Outros NPCs entram pelo nome.
function crew(node)
 if not valid(node) then return {} end
 local here,list=DB.getPath(node),{}
 for _,kind in ipairs({"charsheet","npc"}) do
  for _,k in ipairs(keys(DB.getChildren(kind) or {})) do
   local ref=kind.."."..k
   local at=MesaPirataNaviosCore.shipOf(ref)
   if kind=="charsheet" or at==here then
    local other=at and at~=here and DB.findNode(at)
    list[#list+1]={id=ref,name=DB.getValue(DB.findNode(ref),"name",ref),aboard=at==here,other=other and DB.getValue(other,"name",at) or nil}
   end
  end
 end
 list[#list+1]={id="",name="NPC pelo nome"}
 return list
end
function enlist(node,ref,join,name)
 if not vessel(node) then return nil,"Somente navio local do mestre." end
 if ref=="" then
  local wanted,found=fold(name or ""),{}
  for k,n in pairs(DB.getChildren("npc") or {}) do
   if wanted~="" and fold(DB.getValue(n,"name",""))==wanted then found[#found+1]="npc."..k end
  end
  if #found~=1 then return nil,#found==0 and "Nenhum NPC da campanha com esse nome exato." or "Ha mais de um NPC com esse nome. Renomeie um deles." end
  ref=found[1]
 end
 local r=MesaPirataNaviosCore.enlist(DB.getPath(node),ref,join)
 if r.ok then return true end
 return nil,({already_member="Essa pessoa ja esta a bordo.",not_member="Essa pessoa nao esta neste navio.",unknown_ship="Este navio ainda nao tem tripulantes."})[r.code] or "Embarque nao gravado: "..tostring(r.code)
end
function publicLine(node)
 local s=inspect(node)
 if not s then return nil end
 local d=s.derived
 return table.concat({s.type or "-",s.cp or "-",s.wounds or "-",s.morale or "-",s.commonCrew,d.woundsMax or "-",d.cpLimit or "-"},"|")
end
function open(node)
 if vessel(node) then return Interface.openWindow("mp_navio",node) end
end
function onCommand(_,params)
 if not host() then return end
 local id=(params or ""):match("^%s*(id%-%d+)%s*$")
 if id and open(DB.findNode("vehicle."..id)) then return end
 local count=0
 for _,k in ipairs(keys(DB.getChildren("vehicle") or {})) do
  local n=DB.findNode("vehicle."..k)
  if vessel(n) then
   count=count+1
   Comm.addChatMessage({text=DB.getValue(n,"name",k).."   /navio "..k,shortcuts={{description="Abrir Navio",class="mp_navio",recordname=DB.getPath(n)}}})
  end
 end
 if count==0 then Comm.addChatMessage({text="Nenhum navio da campanha. Copie uma embarcacao para Veiculos."}) end
end
local function changed(field)
 local p=DB.getPath(field)
 local record,key=p:match("^(vehicle%.id%-%d+)%.([^%.]+)$")
 if not record or busy[record] then return end
 if not (key:match("^field%d+$") or key:match("^label%d+$") or key=="name" or key=="mods_current" or key=="mods_max") then return end
 local n=DB.findNode(record)
 if not vessel(n) then return end
 local s,err=inspect(n)
 if not s then Comm.addChatMessage({text=err});return end
 local w=Interface.findWindow("mp_navio",record)
 if w then w.refresh() end
end
function onInit()
 if not host() then return end
 Comm.registerSlashHandler("navio",onCommand)
 DB.addHandler("vehicle.*.*","onUpdate",changed)
 for _,n in pairs(DB.getChildren("vehicle") or {}) do if vessel(n) then inspect(n) end end
end
