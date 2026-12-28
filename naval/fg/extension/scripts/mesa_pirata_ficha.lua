-- Ficha inteira: tira um retrato do personagem e aplica as linhas que a ponte manda.
-- Nada de regra aqui. Quem decide o que muda e personagem/ficha-fg.js, no painel do mestre.

local SCALARS = {
	"name", "race", "notes", "advances", "deadbroke",
	"agility", "agilityMod", "smarts", "smartsMod", "spirit", "spiritMod", "strength", "strengthMod", "vigor", "vigorMod",
	"rundie", "wealth.wealth", "wealth.wealthMod",
};
-- Lista e o campo que vai no retrato alem do nome.
local LISTS = {
	skills = "skill", edges = "", hindrances = "", special = "", powerlist = "", arcanebackgrounds = "",
	coins = "amount", invlist = "count", weaponlist = "count", armorlist = "count",
};
local TYPES = { string = true, number = true, dice = true, link = true };

function encode(s)
	return (tostring(s):gsub("[^%w_%./%-]", function(c) return string.format("=%02X", string.byte(c)); end));
end

function decode(s)
	return (s:gsub("=(%x%x)", function(h) return string.char(tonumber(h, 16)); end));
end

local function read(node, sPath)
	local v = DB.getValue(node, sPath);
	if v == nil then
		return "";
	elseif type(v) == "table" then
		local a = {};
		for _, d in ipairs(v) do
			table.insert(a, type(d) == "table" and tostring(d.type or "") or tostring(d));
		end
		return table.concat(a, " ");
	elseif type(v) == "number" then
		return string.format("%d", math.floor(v));
	end
	return tostring(v);
end

local function sorted(t)
	local a = {};
	for k in pairs(t) do
		table.insert(a, k);
	end
	table.sort(a);
	return a;
end

-- ".campo~valor" e "lista/no~chave~valor~registro~nome", separados por virgula. No fim, depois de "!", o ponto de partida.
function snapshot(node)
	local a = {};
	for _, sPath in ipairs(SCALARS) do
		local s = read(node, sPath);
		if s ~= "" then
			table.insert(a, "." .. sPath .. "~" .. encode(s));
		end
	end
	for _, sList in ipairs(sorted(LISTS)) do
		local tItems = DB.getChildren(node, sList) or {};
		for _, sID in ipairs(sorted(tItems)) do
			local nodeItem, sValue = tItems[sID], "";
			if sList == "skills" then
				sValue = read(nodeItem, "skill") .. ":" .. read(nodeItem, "skillmod");
			elseif LISTS[sList] ~= "" then
				sValue = read(nodeItem, LISTS[sList]);
			end
			local _, sRecord = DB.getValue(nodeItem, "link", "", "");
			table.insert(a, table.concat({
				sList .. "/" .. sID, encode(read(nodeItem, "forja")), encode(sValue), encode(sRecord or ""), encode(read(nodeItem, "name")),
			}, "~"));
		end
	end
	return table.concat(a, ",") .. "!" .. DB.getValue(node, "mesapirata.campos", "");
end

function hash(s)
	local h = 5381;
	for i = 1, #s do
		h = (h * 33 + s:byte(i)) % 2147483647;
	end
	return string.format("%d", h);
end

local function put(node, sPath, sType, sValue)
	if not TYPES[sType] then
		return;
	elseif sType == "number" then
		DB.setValue(node, sPath, "number", tonumber(decode(sValue)) or 0);
	elseif sType == "dice" then
		DB.setValue(node, sPath, "dice", { decode(sValue) });
	elseif sType == "link" then
		local sClass, sRecord = sValue:match("^([^!]*)!(.*)$");
		if sClass then
			DB.setValue(node, sPath, "windowreference", decode(sClass), decode(sRecord));
		end
	else
		DB.setValue(node, sPath, "string", decode(sValue));
	end
end

-- Tamanho, armadura, Movimentacao, Aparar e Resistencia: o ruleset refaz a conta ao abrir a ficha,
-- do livro mais as linhas ligadas em "bonuslist". O que a Forja soma por fora (vantagens, raca, armadura)
-- fica em uma linha chamada "Forja", e recount faz a mesma conta com a ficha fechada.
local BONUS = { size = true, armor = true, pace = true, parry = true, toughness = true };

local function bonusList(node, sStat)
	return DB.createChild(DB.createChild(node, "bonuslist"), sStat);
end

local function setBonus(node, sStat, sName, nValue)
	local nodeList, nodeRow = bonusList(node, sStat), nil;
	for _, child in pairs(DB.getChildren(nodeList) or {}) do
		if DB.getValue(child, "name", "") == sName then
			nodeRow = child;
		end
	end
	if nValue ~= 0 then
		nodeRow = nodeRow or DB.createChild(nodeList);
		DB.setValue(nodeRow, "name", "string", sName);
		DB.setValue(nodeRow, "readonly", "number", 1);
		DB.setValue(nodeRow, "enabled", "number", 1);
		DB.setValue(nodeRow, "bonus", "number", nValue);
	elseif nodeRow then
		DB.deleteNode(nodeRow);
	end
end

local function bonus(node, sStat)
	local n = 0;
	for _, child in pairs(DB.getChildren(bonusList(node, sStat)) or {}) do
		if DB.getValue(child, "enabled", 0) == 1 then
			n = n + DB.getValue(child, "bonus", 0);
		end
	end
	return n;
end

local function half(node, sDice, sMod)
	local t = DB.getValue(node, sDice);
	local sDie = type(t) == "table" and (type(t[1]) == "table" and t[1].type or t[1]) or "d4";
	return math.floor(((tonumber(tostring(sDie):match("d(%d+)")) or 4) + DB.getValue(node, sMod, 0)) / 2);
end

local function recount(node)
	local nArmor, nFighting = bonus(node, "armor"), 0;
	if ArmorManager and ArmorManager.isTorsoArmor then
		for _, child in pairs(DB.getChildren(node, "armorlist") or {}) do
			if DB.getValue(child, "carried", 0) == 2 and ArmorManager.isTorsoArmor(child) then
				nArmor = nArmor + DB.getValue(child, "protection", 0);
			end
		end
	end
	for _, child in pairs(DB.getChildren(node, "skills") or {}) do
		if DB.getValue(child, "name", ""):lower() == "fighting" then
			nFighting = half(child, "skill", "skillmod");
		end
	end
	setBonus(node, "toughness", "[Armor]", nArmor);
	local tNew = {
		size = bonus(node, "size"), armor = nArmor, pace = math.max(0, 6 + bonus(node, "pace")),
		parry = math.max(1, 2 + nFighting + bonus(node, "parry")),
		toughness = math.max(1, 2 + half(node, "vigor", "vigorMod") + bonus(node, "toughness")),
	};
	for sStat, n in pairs(tNew) do
		if DB.getValue(node, sStat, 0) ~= n then
			DB.setValue(node, sStat, "number", n);
		end
	end
end

local function allowed(sPath)
	for _, s in ipairs(SCALARS) do
		if s == sPath then
			return true;
		end
	end
	return sPath == "wildcard";
end

local function putItem(node, sList, sTarget, sKey, sFields)
	if not LISTS[sList] then
		return;
	end
	local sTag, nodeItem = decode(sKey), nil;
	for sID, child in pairs(DB.getChildren(node, sList) or {}) do
		if "#" .. sID == sTarget or (sTarget == "" and DB.getValue(child, "forja", "") == sTag) then
			nodeItem = child;
		end
	end
	if not nodeItem then
		if sTarget ~= "" then
			return;
		end
		nodeItem = DB.createChild(DB.createChild(node, sList));
	end
	DB.setValue(nodeItem, "forja", "string", sTag);
	for sName, sType, sValue in sFields:gmatch("(%w+):(%w+):([^;]*)") do
		put(nodeItem, sName, sType, sValue);
	end
	-- O ruleset guarda os dados de dano ja separados do texto.
	if sList == "weaponlist" and sFields:find("damage:string:", 1, true) and WeaponManager and WeaponManager.convertStringToDamageDice then
		WeaponManager.convertStringToDamageDice("pc", node, nodeItem);
	end
end

local function applyLine(node, sLine)
	local sPath, sType, sValue = sLine:match("^S~([%w%.]+)~(%w+)~(.*)$");
	if sPath then
		local sStat = sPath:match("^bonus%.(%w+)$");
		if sStat then
			if BONUS[sStat] then
				setBonus(node, sStat, "Forja", tonumber(decode(sValue)) or 0);
			end
		elseif allowed(sPath) then
			put(node, sPath, sType, sValue);
		end
		return;
	end
	local sList, sTarget, sKey, sFields = sLine:match("^I~(%w+)~([^~]*)~([^~]*)~(.*)$");
	if sList then
		putItem(node, sList, sTarget, sKey, sFields);
		return;
	end
	local sDelete, sID = sLine:match("^X~(%w+)/([%w_%-]+)$");
	if sDelete then
		local nodeItem = LISTS[sDelete] and (DB.getChildren(node, sDelete) or {})[sID];
		if nodeItem then
			DB.deleteNode(nodeItem);
		end
		return;
	end
	local sBase = sLine:match("^B~(.*)$");
	if sBase then
		recount(node);
		DB.setValue(node, "mesapirata.campos", "string", sBase);
	end
end

-- Um pacote so vale para o retrato de onde ele saiu. Se a ficha mudou no meio do caminho, a ponte calcula outro.
function apply(tNodes, sText)
	local nodeNow = nil;
	for sLine in sText:gmatch("[^\n]+") do
		local sID, sHash = sLine:match("^W~([%w_%-]+)~(%d+)$");
		if sID then
			nodeNow = tNodes[sID];
			if nodeNow and hash(snapshot(nodeNow)) ~= sHash then
				nodeNow = nil;
			end
		elseif nodeNow then
			applyLine(nodeNow, sLine);
		end
	end
end

-- Cria o personagem importado, uma vez so por codigo de ficha.
function create(tNodes, sCode)
	for _, node in pairs(tNodes) do
		if DB.getValue(node, "mesapirata.ficha", "") == sCode then
			return false;
		end
	end
	local node = DB.createChild("charsheet");
	DB.setValue(node, "mesapirata.ficha", "string", sCode);
	return true;
end
