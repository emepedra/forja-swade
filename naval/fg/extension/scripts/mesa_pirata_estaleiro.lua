-- Regras puras da ficha. As entradas numericas de mesa vem do catalogo gerado.
local catalog = MesaPirataCatalogo.catalog
local defaults = MesaPirataCatalogo.provisorios
items = {}
for _,group in ipairs({"ships","upgrades","cannons","specialists","repairs"}) do
 for _,item in ipairs(catalog[group]) do items[item.id]=item end
end

function settings()
 local out={}
 for _,code in ipairs({"N1","N2","N3","N4","N5","N6","N7","N8"}) do
  local value=defaults[code].valor
  if type(value)=="table" and code~="N6" then
   for key,v in pairs(value) do out[code.."."..key]=tostring(v) end
  elseif code=="N6" then out[code]=table.concat(value,",")
  else out[code]=tostring(value) end
 end
 return out
end
local fallback=settings()
function setting(s,key)
 return s["config."..key] or fallback[key]
end
function validate(key,raw)
 if not fallback[key] or type(raw)~="string" or #raw>180 then return false end
 if key=="N7" then return raw=="true" or raw=="false" end
 if key=="N6" then
  local seen={}
  for word in (raw..","):gmatch("(.-),") do
   if word=="" or seen[word] or word:find("[%c]") then return false end
   seen[word]=true
  end
  return true
 end
 local n=tonumber(raw)
 if not n or n<0 or n~=n then return false end
 if key=="N3.fracao" then return n<=1 end
 if n~=math.floor(n) then return false end
 if key=="N1" then return n<=1000000000 end
 if key=="N8" then return n>=1 and n<=100 end
 return n<=10000
end

local function quantity(s,key) return tonumber(s[key]) or 0 end
local function contains(list,id)
 for _,v in ipairs(list or {}) do if v==id then return true end end
 return false
end
function view(s)
 local t=items[s.type]
 if not t or not t.idealMin then return {} end
 local quarters=quantity(s,"upgrade.alojamentos-ampliados")
 local cp=(s.baseCp or t.cp)+quarters
 local crew=s.commonCrew or 0
 local ratio=tonumber(setting(s,"N3.fracao"))
 local cpLimit
 if s.morale~=nil then
  cpLimit=(crew==0 or s.morale==0) and 0 or crew>=t.idealMin and cp or crew<=tonumber(setting(s,"N3.zeroAte")) and 0 or math.floor(cp*ratio)
 end
 local d={baseValue=tonumber(setting(s,"N1")),cpMax=cp,cpLimit=cpLimit,
  maxCrew=math.floor((tonumber(setting(s,"N4."..t.id)) or t.maxCrew)*(quarters>0 and 1.2 or 1)),
  woundsMax=(s.baseWounds or t.wounds)+quantity(s,"upgrade.estrutura-reforcada"),
  emMax=(s.nativeEmMax or 0)>0 and s.nativeEmMax or t.em or tonumber(setting(s,"N2."..t.id)),
  emUsed=s.nativeEmUsed or 0,rate=t.rateMin}
 for _,x in ipairs(catalog.upgrades) do
  if x.from and quantity(s,"upgrade."..x.id)>0 then d.rate=d.rate+1 end
 end
 -- O ruleset pode recalcular mods_current: vale o maior entre ele e o que foi instalado aqui.
 local own=0
 for _,x in ipairs(catalog.upgrades) do own=own+x.em*quantity(s,"upgrade."..x.id) end
 d.emUsed=math.max(d.emUsed,own)
 local order={}
 d.cargo=s.baseCargo or t.cargo
 for name in setting(s,"N6"):gmatch("[^,]+") do order[#order+1]=name end
 for i,name in ipairs(order) do
  if name==d.cargo then
   d.cargo=order[math.min(#order,i+quantity(s,"upgrade.porao-ampliado"))]
   break
  end
 end
 return d
end

-- Retorna uma unica alteracao logica e o custo informativo.
function yard(s,group,id,direction)
 local t,x=items[s.type],items[id]
 if not t or not t.idealMin then return nil,"Escolha o tipo do navio." end
 if not x or not (direction==1 or direction==-1) then return nil,"Selecao invalida." end
 local d=view(s)
 if group=="upgrades" and x.max and x.em then
  local key="upgrade."..id
  local q=quantity(s,key)
  if direction<0 then
   if q<1 or x.from and d.rate~=x.to or d.emUsed<x.em then return nil,"Remocao indisponivel. Confira a ordem da CdT e os EM." end
  else
   if q>=x.max then return nil,"Quantidade maxima instalada." end
   if x.only and not contains(x.only,t.id) or contains(x.excluded,t.id) then return nil,"Modelo incompativel." end
   if x.exclusive and quantity(s,"upgrade."..x.exclusive)>0 then return nil,"Incompativel com "..x.exclusive end
   if x.from and (x.from~=d.rate or x.to>t.rateMax) then return nil,"Pre-requisito de CdT nao atendido." end
   if d.emUsed+x.em>d.emMax then return nil,"EM insuficientes." end
  end
  return {key=key,before=q,after=q+direction,em=direction*x.em,
   cost=direction>0 and (1.0*d.baseValue*x.percent)/100 or 0}
 elseif group=="specialists" and x.share then
  local key="specialist."..id
  local q=quantity(s,key)
  local limit=tonumber(setting(s,"N5."..id) or setting(s,"N5.porFuncao"))
  if direction<0 and q<1 or direction>0 and (q>=limit or s.commonCrew>=d.maxCrew) then return nil,"Limite de vagas ou especialistas." end
  return {key=key,before=q,after=q+direction,cost=direction>0 and x.cost or 0}
 elseif group=="cannons" and x.damage then
  if direction<0 then return nil,"Escolha o tipo para equipar." end
  return {key="cannon",before=s.cannon or "",after=id,cost=(1.0*d.baseValue*x.percent*d.rate)/100,config=true}
 elseif group=="repairs" and x.modifier then
  if direction<0 and id=="emergencia" and quantity(s,"ignoredWounds")>0 then
   local n=quantity(s,"ignoredWounds")
   return {key="ignoredWounds",before=n,after=n-1,cost=0}
  end
  if direction<0 or not s.wounds or s.wounds<1 then return nil,"Reparo requer ferimento confirmado." end
  if id=="emergencia" then
   local n=quantity(s,"ignoredWounds")
   if n>=s.wounds then return nil,"Todos os ferimentos ja ignorados." end
   return {key="ignoredWounds",before=n,after=n+1,cost=x.price}
  end
  return {key="wounds",before=s.wounds,after=s.wounds-1,cost=x.price}
 end
 return nil,"Item desconhecido."
end
