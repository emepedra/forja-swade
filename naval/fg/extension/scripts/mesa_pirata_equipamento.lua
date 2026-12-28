-- Equipment explicit state, controlled by FG. Only weaponlist of linked PC.
local function enc(s) return MesaPirataFicha.encode(tostring(s or "")) end
local function nativeName(x)
 if DB.getValue(x,"isidentified",1)==0 then return DB.getValue(x,"nonid_name","Item não identificado"), "" end
 return DB.getValue(x,"name","Arma"),DB.getValue(x,"forja","")
end
local function ammo(x)
 local max=DB.getValue(x,"ammo.max",0)
 local current=DB.getValue(x,"ammo.used")
 if type(max)~="number" or max<=0 or type(current)~="number" or current<0 or current>max then return "Munição não rastreada" end
 return string.format("Munição %d/%d",current,max)
end
function isKind(k) return k=="e" or k=="g" end
function rows(node,sSheet,aRows)
 local t=DB.getChildren(node,"weaponlist") or {}
 local keys={}; for k in pairs(t) do keys[#keys+1]=k end; table.sort(keys)
 for _,k in ipairs(keys) do
  local v=t[k]; local carried=DB.getValue(v,"carried",0)
  if carried==1 or carried==2 then
   local name,key=nativeName(v)
   local note=(carried==2 and "Em uso · " or "Guardada · ")..ammo(v)
   local rof=DB.getValue(v,"rof","")
   if rof~="" then note=note.." · CdT "..tostring(rof):sub(1,12) end
   aRows[#aRows+1]=table.concat({"A",sSheet,carried==2 and "g" or "e",k,enc(name),enc(key),enc(note)},"~")
  end
 end
end
function perform(node,target,kind,id)
 if target~="-" or not isKind(kind) or type(id)~="string" or not id:match("^[%w_%-]+$") or #id>64 then return "acao" end
 if not CombatManager.getCTFromNode(node) then return "fora" end
 local x=(DB.getChildren(node,"weaponlist") or {})[id]
 if not x then return "acao" end
 local old=DB.getValue(x,"carried",0)
 if old~=1 and old~=2 then return "acao" end
 local next=kind=="e" and 2 or 1
 if old~=next then DB.setValue(x,"carried","number",next) end
 return "ok"
end
