-- Bene operations using the native SWADE host managers.
-- Only a resolved, un-targeted simple trait roll may be rerolled by this module.
local last, history, installed = {}, {}, false

local function key(node)
 return node and DB.getPath(node) or ""
end

local function isHex(id)
 return type(id) == "string" and #id == 8 and id:match("^%x+$") ~= nil
end

local function hasBenny(node)
 return (tonumber(DB.getValue(node, "main.bennies", 0)) or 0) > 0
end

local function already(key, id)
 local h = history[key]
 if not h then h = {seen={}, list={}}; history[key] = h end
 if h.seen[id] then return true end
 h.seen[id] = true
 table.insert(h.list, id)
 if #h.list > 64 then h.seen[table.remove(h.list, 1)] = nil end
 return false
end

function benesInvalidate(node)
 last[key(node)] = nil
end

function benesPrepare(node, trait, data, id)
 local path = key(node)
 last[path] = nil
 if path == "" or not trait or not data or not isHex(id) or not installed then return end
 local tp = key(trait)
 if tp:sub(1, #path + 1) ~= path .. "." then return end
 data.mesapirataBeneToken = id
 last[path] = {id=id, trait=tp, ready=false}
end

local function onResult(rRoll, result, source, targets)
 local path = source and ActorManager.getCreatureNodeName(source)
 if not path then return end
 local record = last[path]
 if not record then return end
 local data = RollsManager.getUserDataTable(rRoll) or {}
 if data.mesapirataBeneToken ~= record.id or type(result) ~= "table" or result.bCriticalFailure or (targets and next(targets)) then
  last[path] = nil
  return
 end
 -- Unknown result metadata is not evidence of a normal noncritical roll.
 record.ready = result.bCriticalFailure == false or result.bCriticalFailure == nil and result.nTraitNaturalResult ~= nil
 if not record.ready then last[path] = nil end
end

function benesInit()
 if installed then return true end
 if not RollsManager or not RollsManager.registerTraitResolutionSubHandler then return false end
 RollsManager.registerTraitResolutionSubHandler(nil, onResult)
 installed=true
 return true
end

function benesActions(node, add)
 if not Session.IsHost or not hasBenny(node) or not BennyManager then return end
 add("b", "spend", "Gastar bene", "", "1 bene")
 local record=last[key(node)]
 if record and record.ready then
  add("b", "r" .. record.id, "Rerrolar teste anterior", "", "1 bene")
 end
end

function benesPerform(node, target, item, id)
 if target ~= "-" then return "alvo" end
 if not Session.IsHost or not isHex(id) or not hasBenny(node) or not BennyManager then return "acao" end
 local path=key(node)
 if path == "" then return "acao" end
 local actor=CharacterManager.getActorShortcut("pc", node)
 if not actor then return "acao" end
 if item == "spend" then
  if not BennyManager.consumeOneBenny or already(path,id) then return "acao" end
  local before=DB.getValue(node,"main.bennies",0)
  BennyManager.consumeOneBenny(actor)
  return DB.getValue(node,"main.bennies",0) < before and "ok" or "acao"
 end
 local record=last[path]
 if not record or not record.ready or item ~= "r" .. record.id or not BennyManager.consumeBennyToReRoll or not ModifierManagerSW or not ModifierManagerSW.applyTraitModifiers or not TraitManager or not TraitManager.rollTrait then return "acao" end
 local trait=DB.findNode(record.trait)
 if not trait or key(trait):sub(1,#path+1) ~= path .. "." or already(path,id) then return "acao" end
 last[path]=nil -- consume the right before calling a native operation.
 if not BennyManager.consumeBennyToReRoll(actor) then return "acao" end
 local data={reroll=true,bNoTargeting=true}
 ModifierManagerSW.applyTraitModifiers("pc", node, "reroll", data)
 benesPrepare(node,trait,data,id)
 TraitManager.rollTrait(actor,trait,data)
 return "ok"
end
