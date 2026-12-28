-- NPCs preparados no site do mestre: cria o registro de NPC e o coloca, com a quantidade, no encontro da cena.
-- A chave da Forja fica gravada no registro, entao a mesma linha repetida pela ponte nao cria outro.

local FIELDS = {
	name = true, wildcard = true, parry = true, toughness = true, pace = true,
	agility = true, smarts = true, spirit = true, strength = true, vigor = true,
};
local aDone = {}; -- chaves para confirmar na proxima pergunta

local function find(sPath, sField, sValue)
	for _, node in pairs(DB.getChildren(sPath) or {}) do
		if DB.getValue(node, sField, "") == sValue then
			return node;
		end
	end
	return nil;
end

local function dec(s)
	return MesaPirataFicha.decode(s);
end

local function addSkills(node, sSkills)
	local nodeList = DB.createChild(node, "skills");
	for sName, sDie, sMod, sRecord in sSkills:gmatch("([^:;]+):(d%d+):(%d+):([^:;]*)") do
		local nodeSkill = DB.createChild(nodeList);
		DB.setValue(nodeSkill, "name", "string", dec(sName));
		DB.setValue(nodeSkill, "skill", "dice", { sDie });
		DB.setValue(nodeSkill, "skillmod", "number", tonumber(sMod));
		if sRecord ~= "" then
			DB.setValue(nodeSkill, "link", "windowreference", "sw_referenceskill", dec(sRecord));
		end
	end
end

-- No ruleset SavageWorlds o encontro fica em "combat", com os participantes em "actorlist".
local function addToScene(node, sKey, sScene, sName, nCount, sFaction)
	local nodeScene = find("combat", "mesapirata.cena", sScene);
	if not nodeScene then
		nodeScene = DB.createChild(DB.createNode("combat"));
		DB.setValue(nodeScene, "mesapirata.cena", "string", sScene);
		DB.setValue(nodeScene, "name", "string", sName);
	end
	local nodeEntry = nil;
	for _, child in pairs(DB.getChildren(nodeScene, "actorlist") or {}) do
		if DB.getValue(child, "forja", "") == sKey then
			nodeEntry = child;
		end
	end
	nodeEntry = nodeEntry or DB.createChild(DB.createChild(nodeScene, "actorlist"));
	DB.setValue(nodeEntry, "forja", "string", sKey);
	DB.setValue(nodeEntry, "name", "string", DB.getValue(node, "name", ""));
	DB.setValue(nodeEntry, "count", "number", nCount);
	DB.setValue(nodeEntry, "faction", "string", sFaction);
	DB.setValue(nodeEntry, "link", "windowreference", "npc", DB.getPath(node));
end

local function create(sKey, sScene, sName, nCount, sFields, sSkills)
	local nodeOld = find("npc", "mesapirata.npc", sKey);
	if nodeOld then
		if DB.getValue(nodeOld, "mesapirata.pronto", 0) == 1 then
			return false;
		end
		DB.deleteNode(nodeOld); -- parou no meio da outra vez
	end
	local node = DB.createChild(DB.createNode("npc"));
	DB.setValue(node, "mesapirata.npc", "string", sKey);
	for sField, sType, sValue in sFields:gmatch("(%w+):(%w+):([^;]*)") do
		if FIELDS[sField] then
			if sType == "number" then
				DB.setValue(node, sField, "number", tonumber(dec(sValue)) or 0);
			elseif sType == "dice" then
				DB.setValue(node, sField, "dice", { dec(sValue) });
			elseif sType == "string" then
				DB.setValue(node, sField, "string", dec(sValue));
			end
		end
	end
	addSkills(node, sSkills);
	local sFaction = (";" .. sFields .. ";"):find(";faction:string:friend;", 1, true) and "friend" or "foe";
	addToScene(node, sKey, sScene, sName, nCount, sFaction);
	DB.setValue(node, "mesapirata.pronto", "number", 1);
	return true;
end

-- Devolve quantos registros novos entraram.
function receive(sText)
	local nNew = 0;
	for sKey, sScene, sName, sCount, sFields, sSkills in sText:gmatch("\nP~(%x+)~(%x+)~([^~\n]*)~(%d+)~([^~\n]*)~([^~\n]*)") do
		if create(sKey, sScene, dec(sName), tonumber(sCount), sFields, sSkills) then
			nNew = nNew + 1;
		end
		table.insert(aDone, sKey);
	end
	return nNew;
end

function done()
	return table.concat(aDone, ",");
end

function confirmed()
	aDone = {};
end
