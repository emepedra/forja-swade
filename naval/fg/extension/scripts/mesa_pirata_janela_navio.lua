-- Literais UTF-8 escapados para preservar a leitura do pacote ISO-8859-1.
local api=MesaPirataNavio
local rules=MesaPirataEstaleiro
local group,index="upgrades",1
local function put(control,s) control.setValue(api.text(s)) end
local pending,state
local occupants,occupant={},1
local sections={upgrades="Melhorias",specialists="Especialistas",repairs="Reparos",cannons="Canh\195\181es",ships="Modelo",settings="Configura\195\167\195\163o",stations="Postos e oficiais",crew="Tripula\195\167\195\163o",events="Di\195\161rio"}
local keys={}
for k in pairs(rules.settings()) do keys[#keys+1]=k end
table.sort(keys)
local function provisional(k)
 return state["config."..k] and " (do mestre)" or " (provis\195\179rio)"
end
local function options()
 if group=="settings" then return keys end
 if group=="stations" then
  local posts
  posts,occupants=api.stations(getDatabaseNode())
  occupant=math.min(occupant,math.max(1,#occupants))
  return posts
 end
 if group=="events" then return state.events end
 if group=="crew" then return api.crew(getDatabaseNode()) end
 return MesaPirataCatalogo.catalog[group]
end
local function value(key)
 if state[key]~=nil then return tostring(state[key]) end
 if not state.map[key] then return "conferir r\195\179tulo" end
 return state.raw[key]~="" and state.raw[key] or "em branco"
end
local function fieldName(key)
 local group,id=key:match("^([^.]+)%.(.+)$")
 if group=="config" then return "Configura\195\167\195\163o "..id end
 if group=="station" then return "Posto "..id end
 if id and rules.items[id] then return rules.items[id].name end
 local labels={morale="Moral",cp="CP",wounds="Ferimentos",type="Modelo",name="Nome",commonCrew="Marinheiros comuns",cannon="Canh\195\181es",ignoredWounds="Penalidades ignoradas"}
 return labels[key] or key
end
local function describe(x)
 local d=state.derived
 if group=="stations" then
  if not x then return "Primeiro embarque algu\195\169m: bot\195\163o Tripula\195\167\195\163o." end
  local current=x.id=="" and "Novo posto \194\183 digite uma chave (ex.: leme)." or x.id.." \194\183 atual: "..x.name
  return current.."\nOcupante proposto: "..occupants[occupant].name.."\nUse Trocar ocupante e depois Aplicar."
 end
 if group=="crew" then
  if x.id=="" then return "Digite o nome exato de um NPC da campanha e use Embarcar." end
  return x.name.." \194\183 "..(x.aboard and "a bordo deste navio" or x.other and "em outro navio: "..x.other or "sem navio").."\nEmbarcar traz para este navio e libera o posto antigo. Desembarcar tira do navio; a ficha da pessoa n\195\163o muda."
 end
 if group=="events" then
  if not x then return "Nenhuma mudan\195\167a registrada." end
  local diff=x.diff=="config" and ((x.old:match("^[^|]*") or x.old).." \226\134\146 "..x.new) or string.format("%+d",tonumber(x.diff))
  local date=os.date and os.date("%d/%m/%Y %H:%M",tonumber(x.at)) or x.at
  return "#"..x.id.." \194\183 "..date.." \194\183 "..x.by.."\n"..fieldName(x.key).."   "..diff.."\n"..x.reason..(x.inverse~="" and " #"..x.inverse or "")
 end
 if group=="settings" then
  local code=x:match("^N%d+")
  return x.." \194\183 "..MesaPirataCatalogo.provisorios[code].duvida.."\n"..rules.setting(state,x)..provisional(x).."\nDigite o valor abaixo e escolha Aplicar."
 end
 if group=="ships" then return x.name.." \194\183 "..x.role.."\nSelecione o modelo desta embarca\195\167\195\163o. Os contadores existentes s\195\163o preservados." end
 if group=="upgrades" then
  local req={"m\195\161x. "..x.max}
  if x.from then req[#req+1]="CdT "..x.from.." \226\134\146 "..x.to end
  if x.only then req[#req+1]="s\195\179 "..table.concat(x.only,", ") end
  if x.excluded then req[#req+1]="exceto "..table.concat(x.excluded,", ") end
  if x.exclusive then req[#req+1]="incompat\195\173vel com "..rules.items[x.exclusive].name end
  local effect=x.effect
  if x.id=="canhoes-frontais" or x.id=="canhoes-traseiros" then
   effect="CdT da bateria: "..rules.setting(state,"N8")..provisional("N8")
  elseif x.id=="porao-ampliado" then
   effect=x.effect.." Carga atual: "..(d.cargo or "?")..provisional("N6")
  end
  return x.name.." \194\183 instaladas "..(state["upgrade."..x.id] or 0).."\n"..effect.."\n"..x.em.." EM \194\183 "..x.percent.."% da base"..provisional("N1").." \194\183 "..table.concat(req," \194\183 ")
 elseif group=="cannons" then
  local old=rules.items[state.cannon]
  return x.name.." \194\183 "..x.damage.." \194\183 PA "..x.ap.."\n"..x.percent.."% da base por CdT"..provisional("N1").."\nAtual: "..(old and old.name or "n\195\163o definido")
 elseif group=="specialists" then
  local limitKey=rules.setting(state,"N5."..x.id) and "N5."..x.id or "N5.porFuncao"
  return x.name.." \194\183 "..(state["specialist."..x.id] or 0).."/"..rules.setting(state,limitKey)..provisional(limitKey).."\n"..x.effect.."\nContrata\195\167\195\163o $"..x.cost.." \194\183 parte do saque "..x.share.."%"
 end
 return x.name.." \194\183 penalidades ignoradas: "..state.ignoredWounds.." \194\183 $"..x.price.." \194\183 "..(x.hours and x.hours.." h" or "uma a\195\167\195\163o").." \194\183 modificador "..x.modifier.."\n"..x.note.."\nAplicar registra um sucesso j\195\161 resolvido pelo mestre (1 ferimento)."
end
function refresh()
 if not Session.IsHost then close();return end
 local err
 state,err=api.inspect(getDatabaseNode())
 if not state then put(status,err);return end
 local d=state.derived
 put(title,"Navio  \194\183  "..state.name)
 put(modelname,(rules.items[state.type] or {}).name or "Selecione Modelo")
 put(woundstext,"Ferimentos     "..value("wounds").." / "..(d.woundsMax or "?"))
 put(cptext,"CP     "..value("cp").." / "..(d.cpLimit or "?").." dispon\195\173veis"..(d.cpLimit and state.morale~=0 and state.commonCrew>0 and state.commonCrew<(rules.items[state.type] or {}).idealMin and provisional(state.commonCrew<=tonumber(rules.setting(state,"N3.zeroAte")) and "N3.zeroAte" or "N3.fracao") or ""))
 put(moraletext,"Moral     "..(state.morale and state.morale.." \194\183 "..api.moraleText(state.morale) or api.moraleText(nil).." ("..value("morale")..")"))
 put(crewtext,"Marinheiros comuns     "..state.commonCrew.." / "..(d.maxCrew or "?")..(rules.setting(state,"N4."..(state.type or "")) and provisional("N4."..state.type) or ""))
 put(emtext,"Estaleiro     "..(d.emUsed or 0).." / "..(d.emMax or "?").." EM"..(state.type=="nau" and not state.nativeEmMax and provisional("N2.nau") or ""))
 local a=options()
 index=math.max(1,math.min(index,#a))
 put(selection,sections[group].."   "..(#a==0 and 0 or index).." / "..#a)
 put(detail,describe(a[index]))
 entry.setVisible(group=="settings" or group=="ships" or (group=="stations" or group=="crew") and a[index]~=nil and a[index].id=="")
 chooseperson.setVisible(group=="stations" and #occupants>0)
 renamebtn.setVisible(group=="ships")
 entrymoral.setVisible(state.morale==nil and state.map.morale~=false)
 local boarding=group=="crew" and a[index]
 embark.setVisible(boarding~=false and not boarding.aboard)
 disembark.setVisible(boarding~=false and boarding.aboard==true)
 additem.setVisible(group~="events" and group~="crew" and (group~="stations" or #a>0))
 removeitem.setVisible(group=="upgrades" or group=="specialists" or group=="repairs" and a[index].id=="emergencia")
 accept.setVisible(pending~=nil)
 cancel.setVisible(pending~=nil)
end
function section(new)
 group=new;index=1;pending=nil
 if group=="events" then index=#state.events end
 put(status,"");put(entry,"");refresh()
end
function step(dir)
 local n=#options()
 if n>0 then index=(index-1+dir)%n+1 end
 pending=nil;put(entry,"");put(status,"");refresh()
end
local function propose(op,now)
 local msg
 pending,msg=api.preview(getDatabaseNode(),op)
 if not pending then put(status,msg)
 elseif now then submit();return
 else
  local p=pending
  local em=p.em and p.em~=0 and " \194\183 EM "..state.derived.emUsed.." \226\134\146 "..(state.derived.emUsed+p.em) or ""
  put(status,fieldName(p.key)..": "..tostring(p.before).." \226\134\146 "..tostring(p.after)..em..(p.cost and " \194\183 custo $"..p.cost or "").."\nConfira e confirme.")
 end
 refresh()
end
function adjust(key,dir)
 if key=="morale" and state.morale==nil then
  propose({key=key,value=entrymoral.getValue()},false)
 else propose({key=key,direction=dir},true) end
end
function chooseOccupant()
 if #occupants==0 then return end
 occupant=occupant%#occupants+1;pending=nil;put(status,"");refresh()
end
function item(dir)
 local x=options()[index]
 if group=="stations" and x then
  propose({station=x.id=="" and entry.getValue() or x.id,value=occupants[occupant].id},false)
 elseif group=="settings" then propose({key="config."..x,value=entry.getValue()},false)
 elseif group=="ships" then propose({key="type",value=x.id},false)
 else propose({group=group,key=x.id,direction=dir},false) end
end
function board(join)
 local x=options()[index]
 if group~="crew" or not x then return end
 local ok,msg=api.enlist(getDatabaseNode(),x.id,join,entry.getValue())
 put(status,ok and (join and "Embarque registrado." or "Desembarque registrado.") or msg)
 refresh()
end
function rename() propose({key="name",value=entry.getValue()},false) end
function undo() propose({undo=true},false) end
function discard() pending=nil;put(status,"Cancelado.");refresh() end
function submit()
 local p=pending
 pending=nil
 if not p then return end
 local ok,msg=api.confirm(getDatabaseNode(),p)
 put(status,ok and "Registrado no di\195\161rio (#"..p.id..")." or msg)
 refresh()
end
function onInit()
 if not Session.IsHost then close();return end
 refresh()
end
