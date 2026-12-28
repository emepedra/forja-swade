-- Ponte Mesa Pirata: junta os ferimentos do FG com os da Forja, nos dois sentidos.
-- O FG informa o total atual e o ultimo total confirmado ("base"). A diferenca e o que mudou aqui.
-- Base, vinculo e contador ficam gravados na ficha, para sobreviver ao fechamento do FG.

local URL = "http://127.0.0.1:47841/fg/sync?f=";
local FIELD = "main.wounds";
local WATCH = "charsheet.*.main.wounds";

local bOn = false;
local nRun = 0;
local nAsked = 0;
local bWaiting = false; -- a ponte ainda nao esta pronta
local ask;

local function say(sText)
	Comm.addChatMessage({ text = "[Mesa Pirata] " .. sText });
end

-- No FG os ferimentos sao negativos; na Forja, positivos.
local function wounds(node)
	local n = tonumber(DB.getValue(node, FIELD, 0)) or 0;
	if n < 0 then
		return math.floor(-n);
	end
	return 0;
end

local function hex(s)
	return (s:sub(1, 40):gsub(".", function(c) return string.format("%02x", string.byte(c)); end));
end

local function pack()
	local aRows = {};
	for sID, node in pairs(DB.getChildren("charsheet")) do
		local sLink = DB.getValue(node, "mesapirata.link", "");
		local nBase = DB.getValue(node, "mesapirata.base", -1);
		table.insert(aRows, table.concat({
			sID, wounds(node), sLink, DB.getValue(node, "mesapirata.n", 0),
			nBase >= 0 and nBase or "x", hex(DB.getValue(node, "name", "")),
		}, "~"));
	end
	table.sort(aRows);
	return table.concat(aRows, ",");
end

local function setLink(node, sLink)
	DB.setValue(node, "mesapirata.link", "string", sLink);
	DB.setValue(node, "mesapirata.base", "number", -1);
	DB.setValue(node, "mesapirata.n", "number", 1);
end

local function merge(node, n, nSeen, nTotal, nMax)
	if DB.getValue(node, "mesapirata.n", 0) ~= n then
		return;
	end
	local nNow = math.min(wounds(node), nMax);
	nSeen = math.min(nSeen, nMax);
	-- O que mudou no FG enquanto a resposta viajava continua valendo.
	local nTarget = math.max(0, math.min(nMax, nTotal + nNow - nSeen));
	local nBase = DB.getValue(node, "mesapirata.base", -1);
	if nBase ~= nTotal or nSeen ~= nBase then
		DB.setValue(node, "mesapirata.base", "number", nTotal);
		DB.setValue(node, "mesapirata.n", "number", n + 1);
	end
	if nTarget ~= nNow then
		local nValue = 0;
		if nTarget > 0 then
			nValue = -nTarget;
		end
		DB.setValue(node, FIELD, "number", nValue);
	end
end

local function receive(sText)
	local bReady = sText:match("^mesapirata2;pronto") ~= nil;
	if not bReady then
		if not bWaiting then
			bWaiting = true;
			say("Esperando o painel do mestre conectar.");
		end
		return;
	end
	if bWaiting then
		bWaiting = false;
		say("Conectado.");
	end
	local tNodes, tLinks = DB.getChildren("charsheet"), {};
	for sID, sLink in sText:gmatch("L~([%w_%-]+)~(%x+)") do
		tLinks[sID] = sLink;
	end
	for sID, node in pairs(tNodes) do
		local sOld = DB.getValue(node, "mesapirata.link", "");
		if (tLinks[sID] or "") ~= sOld then
			setLink(node, tLinks[sID] or "");
		end
	end
	for sID, n, nSeen, nTotal, nMax in sText:gmatch("V~([%w_%-]+)~(%d+)~(%d+)~(%d+)~(%d+)") do
		if tNodes[sID] then
			merge(tNodes[sID], tonumber(n), tonumber(nSeen), tonumber(nTotal), tonumber(nMax));
		end
	end
end

ask = function(nMine)
	nAsked = os.time();
	Interface.openURL(URL .. pack(), function(...)
		if not bOn or nMine ~= nRun then
			return;
		end
		local sText = nil;
		for i = select("#", ...), 1, -1 do
			local v = select(i, ...);
			if type(v) == "string" and v:match("^mesapirata2;") then
				sText = v;
				break;
			end
		end
		if not sText then
			bOn = false;
			say("A ponte respondeu num formato inesperado. Parei.");
			return;
		end
		receive(sText);
		ask(nMine);
	end);
end

local function start()
	nRun = nRun + 1;
	bOn = true;
	bWaiting = false;
	ask(nRun);
end

-- Sem resposta o FG nao avisa. Uma mudanca de ferimentos retoma a conversa parada.
function onWoundsUpdate()
	if bOn and os.time() - nAsked > 15 then
		start();
	end
end

-- /ponte on | off
function onCommand(sCommand, sParams)
	local s = (sParams or ""):match("^%s*(.-)%s*$");
	if s == "on" then
		start();
		say("Ponte ligada.");
	elseif s == "off" then
		bOn = false;
		nRun = nRun + 1;
		say("Ponte desligada.");
	else
		say("Use /ponte on ou /ponte off.");
	end
end

function onInit()
	if Session.IsHost then
		Comm.registerSlashHandler("ponte", onCommand);
		DB.addHandler(WATCH, "onUpdate", onWoundsUpdate);
	end
end

function onClose()
	bOn = false;
	if Session.IsHost then
		DB.removeHandler(WATCH, "onUpdate", onWoundsUpdate);
	end
end
