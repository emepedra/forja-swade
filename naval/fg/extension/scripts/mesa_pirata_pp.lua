-- Native SWADE power point controls; manual spend, no automatic power cost.
local seen = {}

local function available()
 return Session.IsHost and OptionsManager and OptionsManager.isOption("NOPP","off") and ArcaneManager and ArcaneManager.nodeToEntity
end

local function validId(id)
 return type(id)=="string" and #id>0 and #id<=62 and id:match("^[%w_%-]+$")~=nil
end

local function pool(node,id)
 if not available() or not validId(id) then return nil end
 local entry=(DB.getChildren(node,"arcanebackgrounds") or {})[id]
 if not entry or DB.getPath(entry)~=DB.getPath(node)..".arcanebackgrounds."..id then return nil end
 local info=ArcaneManager.nodeToEntity(entry)
 if not info or not info.bPowerPoints or info.bIndividualPowerPoints then return nil end
 local points=tonumber(DB.getValue(entry,"powerpoints",nil))
 local max=tonumber(DB.getValue(entry,"powerpointsmax",nil))
 local field=DB.getChild(entry,"powerpoints")
 if not field or not points or not max or max<=0 or points<0 or points>max or math.floor(points)~=points or math.floor(max)~=max then return nil end
 return entry,points,max,field,info.sName or DB.getValue(entry,"name","")
end

local function duplicate(path,id)
 if type(id)~="string" or #id~=8 or not id:match("^%x+$") then return true end
 if not seen[path] then seen[path]={ids={},list={}} end
 local h=seen[path]
 if h.ids[id] then return true end
 h.ids[id]=true
 table.insert(h.list,id)
 if #h.list>64 then h.ids[table.remove(h.list,1)]=nil end
 return false
end

function ppActions(node,add)
 if not available() then return end
 local pools=DB.getChildren(node,"arcanebackgrounds") or {}
 local keys={}
 for id in pairs(pools) do if validId(id) then table.insert(keys,id) end end
 table.sort(keys)
 local bennies=tonumber(DB.getValue(node,"main.bennies",0)) or 0
 for _,id in ipairs(keys) do
  local entry,points,max,_,name=pool(node,id)
  if entry then
   local note=tostring(points).."/"..tostring(max).." PP"
   if points>0 and ActionConsumables and ActionConsumables.changeAmount then
    add("j","s-"..id,"Gastar 1 PP: "..name,"",note)
   end
   if points<max and bennies>0 and BennyManager and BennyManager.consumeBennyToRegainPowerPoints then
    add("j","r-"..id,"Recuperar PP: "..name.." (1 bene)","",note)
   end
  end
 end
end

function ppPerform(node,target,item,nonce)
 if target~="-" then return "alvo" end
 if type(item)~="string" then return "acao" end
 local action,id=item:match("^([sr])%-([%w_%-]+)$")
 if not action then return "acao" end
 local entry,points,max,field=pool(node,id)
 if not entry then return "acao" end
 if action=="s" then
  if points<=0 or not ActionConsumables or not ActionConsumables.changeAmount or duplicate(DB.getPath(node),nonce) then return "acao" end
  local unit=Interface.getString("common_powerpoints")
  ActionConsumables.changeAmount(field,-1,unit)
  return DB.getValue(entry,"powerpoints",0)==points-1 and "ok" or "acao"
 end
 local bennies=tonumber(DB.getValue(node,"main.bennies",0)) or 0
 if points>=max or bennies<=0 or not BennyManager or not BennyManager.consumeBennyToRegainPowerPoints then return "acao" end
 local actor=CharacterManager.getActorShortcut("pc",node)
 if not actor or duplicate(DB.getPath(node),nonce) then return "acao" end
 BennyManager.consumeBennyToRegainPowerPoints(actor,nil,entry)
 local after=tonumber(DB.getValue(entry,"powerpoints",0)) or 0
 local remaining=tonumber(DB.getValue(node,"main.bennies",0)) or 0
 return after>points and after<=max and remaining==bennies-1 and "ok" or "acao"
end
