-- Ponte Mesa Pirata: junta os recursos do FG com os da Forja, nos dois sentidos.
-- O FG informa os totais atuais e os ultimos totais confirmados ("base"). A diferenca e o que mudou aqui.
-- Base, vinculo e contador ficam gravados na ficha, para sobreviver ao fechamento do FG.

local HOST = "http://127.0.0.1:47841/fg/";
local PART = 1500; -- tamanho de cada pedaco do retrato no endereco

-- Mesma ordem de naval/recursos.js. Nomes conferidos no ruleset SavageWorlds e na campanha de teste.
-- "effect" e uma condicao que o FG guarda como efeito no rastreador de combate.
local FIELDS = {
	{ id = "wounds", path = "main.wounds", sign = -1 },
	{ id = "fatigue", path = "main.fatigue", sign = -1 },
	{ id = "bennies", path = "main.bennies", sign = 1 },
	{ id = "pp", arcane = "powerpoints", sign = 1 },
	{ id = "shaken", path = "shaken", sign = 1, flag = true },
	{ id = "distracted", effect = "distracted", flag = true },
	{ id = "vulnerable", effect = "vulnerable", flag = true },
	{ id = "stunned", effect = "stunned", flag = true },
	{ id = "entangled", effect = "entangled", flag = true },
	{ id = "bound", effect = "bound", flag = true },
	{ id = "incapacitated", path = "inc", sign = 1, flag = true },
};

local bOn = false;
local nRun = 0;
local nAsked = 0;
local bWaiting = false; -- a ponte ainda nao esta pronta
local ask;
local sNavalAck; -- recibo temporario, nunca persiste na ficha.
local aParts = {}; -- pedacos de retrato que a ponte pediu

local function say(sText)
	Comm.addChatMessage({ text = "[Mesa Pirata] " .. sText });
end

-- Efeitos ativos daquela condicao. Outros efeitos que so a citam, como "Bound [#Distracted]", nao contam.
local function findEffects(nodeCT, tField)
	local sName = Interface.getString("effect_" .. tField.effect):lower();
	local aFound = {};
	for _, nodeEffect in pairs(DB.getChildren(nodeCT, "effects")) do
		local sLabel = DB.getValue(nodeEffect, "label", ""):lower():gsub("^[%s%[#]+", ""):gsub("%s*[%[%(%{%]].*$", ""):gsub("%s+$", "");
		if sLabel == sName and DB.getValue(nodeEffect, "isactive", 1) == 1 then
			table.insert(aFound, nodeEffect);
		end
	end
	return aFound;
end

-- Os Pontos de Poder ficam no Antecedente Arcano. Com mais de um, nao da para saber qual, entao nao acompanha.
local function arcaneNode(node)
	local nodeFound = nil;
	for _, nodeAB in pairs(DB.getChildren(node, "arcanebackgrounds")) do
		if nodeFound then
			return nil;
		end
		nodeFound = nodeAB;
	end
	return nodeFound;
end

-- Onde o recurso mora agora: no e caminho, ou o personagem no rastreador. nil = o FG nao tem onde guardar.
local function place(node, tField)
	if tField.effect then
		return CombatManager.getCTFromNode(node);
	elseif tField.arcane then
		return arcaneNode(node), tField.arcane;
	end
	return node, tField.path;
end

-- No FG ferimentos e fadiga sao negativos; na Forja tudo e positivo.
local function amount(node, tField)
	local nodeAt, sPath = place(node, tField);
	if not nodeAt then
		return nil;
	elseif tField.effect then
		return #findEffects(nodeAt, tField) > 0 and 1 or 0;
	end
	local n = (tonumber(DB.getValue(nodeAt, sPath, 0)) or 0) * tField.sign;
	if n <= 0 then -- "<=" tambem troca o -0 que o FG real escreve como "-0"
		n = 0;
	end
	n = math.min(99, math.floor(n));
	if tField.flag and n > 0 then
		n = 1;
	end
	return n;
end

local function setAmount(node, tField, n)
	local nodeAt, sPath = place(node, tField);
	if not nodeAt then
		return;
	elseif tField.effect then
		if n > 0 then
			ActionEffect.applyEffect(nil, ActorManager.resolveActor(nodeAt), ActionEffect[tField.effect .. "Effect"]());
		else
			for _, nodeEffect in ipairs(findEffects(nodeAt, tField)) do
				ActionEffect.removeEffectByNode(nodeEffect);
			end
		end
		return;
	end
	local nValue = 0;
	if n > 0 then
		nValue = n * tField.sign;
	end
	DB.setValue(nodeAt, sPath, "number", nValue);
end

local function totals(node)
	local a = {};
	for i, tField in ipairs(FIELDS) do
		a[i] = tostring(amount(node, tField) or "-");
	end
	return table.concat(a, ".");
end

local function split(s)
	local a = {};
	for v in s:gmatch("[^%.]+") do
		table.insert(a, tonumber(v) or false);
	end
	return a;
end

local function hex(s)
	return (s:sub(1, 40):gsub(".", function(c) return string.format("%02x", string.byte(c)); end));
end

local function pack()
	local aRows = {};
	for sID, node in pairs(DB.getChildren("charsheet")) do
		local sLink = DB.getValue(node, "mesapirata.link", "");
		local sBase = DB.getValue(node, "mesapirata.totais", "");
		local sFicha = DB.getValue(node, "mesapirata.ficha", "");
		table.insert(aRows, table.concat({
			sID, totals(node), sLink, DB.getValue(node, "mesapirata.n", 0),
			sBase ~= "" and sBase or "x", hex(DB.getValue(node, "name", "")),
			sFicha, sFicha ~= "" and MesaPirataFicha.hash(MesaPirataFicha.snapshot(node)) or "",
			DB.getValue(node, "mesapirata.acao", ""), MesaPirataAcao.resultWire(node),
		}, "~"));
	end
	table.sort(aRows);
	return table.concat(aRows, ",");
end

local function setLink(node, sLink)
	DB.setValue(node, "mesapirata.link", "string", sLink);
	DB.setValue(node, "mesapirata.totais", "string", "");
	DB.setValue(node, "mesapirata.n", "number", 1);
end

local function merge(node, n, sSeen, sTotal, sMax)
	if DB.getValue(node, "mesapirata.n", 0) ~= n then
		return;
	end
	local aSeen, aTotal, aMax = split(sSeen), split(sTotal), split(sMax);
	local aTarget, aSaw = {}, {};
	for i, tField in ipairs(FIELDS) do
		aSaw[i] = "-";
		local nNow = amount(node, tField);
		if nNow and aTotal[i] and aMax[i] then
			local nMax = aMax[i];
			nNow = math.min(nNow, nMax);
			local nSeen = math.min(aSeen[i] or nNow, nMax);
			aSaw[i] = tostring(nSeen);
			-- O que mudou no FG enquanto a resposta viajava continua valendo.
			local nTarget = aTotal[i];
			if tField.flag then
				if nNow ~= nSeen then
					nTarget = nNow;
				end
			else
				nTarget = math.max(0, math.min(nMax, nTarget + nNow - nSeen));
			end
			if nTarget ~= nNow then
				aTarget[i] = nTarget;
			end
		end
	end
	local sBase = DB.getValue(node, "mesapirata.totais", "");
	if sBase ~= sTotal or table.concat(aSaw, ".") ~= sBase then
		DB.setValue(node, "mesapirata.totais", "string", sTotal);
		DB.setValue(node, "mesapirata.n", "number", n + 1);
	end
	for i, nTarget in pairs(aTarget) do
		setAmount(node, FIELDS[i], nTarget);
	end
end

-- Corta o retrato em pedacos, porque ele nao cabe em um endereco so.
local function queueParts(sID, s, proof)
	local route = proof and ('prova?k=' .. proof .. '&i=') or 'ficha?i=';
	local sHash, nParts = MesaPirataFicha.hash(s), math.ceil(#s / PART);
	for i = 1, nParts do
		table.insert(aParts, table.concat({ route, sID, "&h=", sHash, "&p=", i, "&t=", nParts, "&d=", s:sub((i - 1) * PART + 1, i * PART) }));
	end
end

local function receive(sText, bNaval)
	local bReady = sText:match("^mesapirata4;pronto") ~= nil;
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
	for sID, n, sSeen, sTotal, sMax in sText:gmatch("V~([%w_%-]+)~(%d+)~([%d%.%-]+)~([%d%.%-]+)~([%d%.]+)") do
		if tNodes[sID] then
			merge(tNodes[sID], tonumber(n), sSeen, sTotal, sMax);
		end
	end
	for sID, sCode in sText:gmatch("\nT~([%w_%-]+)~(%x+)") do
		if tNodes[sID] and DB.getValue(tNodes[sID], "mesapirata.ficha", "") ~= sCode then
			DB.setValue(tNodes[sID], "mesapirata.ficha", "string", sCode);
			DB.setValue(tNodes[sID], "mesapirata.campos", "string", "");
		end
	end
	MesaPirataFicha.apply(tNodes, sText);
	for sCode in sText:gmatch("\nN~(%x+)") do
		if MesaPirataFicha.create(tNodes, sCode) then
			say("Personagem importado da Forja.");
		end
	end
	for sID in sText:gmatch("\nQ~([%w_%-]+)") do
		if tNodes[sID] then
			queueParts(sID, MesaPirataFicha.snapshot(tNodes[sID]));
		elseif sID == "_cena" then
			queueParts(sID, MesaPirataAcao.scene());
		end
	end
	-- Rele o no vinculado; exige o mesmo personagem e a mesma concessao.
	for id, link, personagem, nonce in sText:gmatch("\nK~([%w_%-]+)~(%x+)~(%x+)~(%x+)") do
		local node=tNodes[id];
		if node and #nonce == 32 and DB.getValue(node,"mesapirata.link","")==link and DB.getValue(node,"mesapirata.ficha","")==personagem then
			queueParts(id,MesaPirataFicha.snapshot(node),nonce);
		end
	end
	-- Somente no polling de uma sessao de campanha liberada.
	if bNaval and MesaPirataNaviosCore then
		local sLine = sText:match("\n(J~[^\n]+)");
		if sLine then sNavalAck = MesaPirataNaviosCore.receiveLine(sLine); end
		local rid, nonce = sText:match("\nY~([a-f0-9]+)~([a-f0-9]+)");
		if rid and #rid == 32 and #nonce == 32 then
			local photo = MesaPirataNaviosCore.minimalExport();
			if photo then
				local wire = MesaPirataFicha.encode(photo);
				local nParts = math.ceil(#wire / PART);
				if nParts <= 200 then
					for i=1,nParts do
						table.insert(aParts, table.concat({"navios-core?i=",rid,"&k=",nonce,"&p=",i,"&t=",nParts,"&d=",wire:sub((i-1)*PART+1,i*PART)}));
					end
				end
			end
		end
	end
	local nNpcs = MesaPirataNpc.receive(sText);
	if nNpcs > 0 then
		say("NPCs importados da Forja: " .. nNpcs .. ". Estao na lista de NPCs e no encontro da cena.");
	end
	-- Pedidos do modo acao por ultimo, com a ficha ja atualizada.
	for sID, sAction, sTarget, sKind, sItem, sessionId in sText:gmatch("\nR~([%w_%-]+)~(%x+)~([%w_%.%-]+)~([%a%-])~([%w_%.%-]+)~?(%x*)") do
		if tNodes[sID] then
			MesaPirataAcao.run(tNodes[sID], sAction, sTarget, sKind, sItem, sessionId);
		end
	end
end

-- Somente nesta execucao de /ponte on. Nunca gravar na ficha nem no vinculo.
local sSession, sShown, bMoving, bReleased;
local function movement(enabled)
	if enabled == bMoving then return; end
	bMoving = enabled;
	if not MesaPirataMovimento then return; end
	if enabled then MesaPirataMovimento.start(sSession); else MesaPirataMovimento.stop(); end
end

local function disconnect()
	local old = sSession;
	bOn = false;
	nRun = nRun + 1;
	sSession, sShown, aParts, bReleased = nil, nil, {}, false; sNavalAck = nil;
	movement(false);
	if old then
		MesaPirataNpc.confirmed();
		-- Fechamento pode perder a chamada. A ponte tambem expira por inatividade.
		pcall(Interface.openURL, HOST .. "off?sid=" .. old, function() end);
	end
end

ask = function(nMine, bHello)
	nAsked = os.time();
	local sPart = table.remove(aParts, 1);
	local sAsk = sPart;
	if bHello then sAsk = "sync?hello=1";
	elseif sSession and not bReleased then sAsk = "sync?aguarda=1";
	elseif not sAsk then
		local sScene = MesaPirataAcao.scene();
		sAsk = "sync?c=" .. (sScene ~= "" and MesaPirataFicha.hash(sScene) or "") .. "&p=" .. MesaPirataNpc.done() .. "&f=" .. pack();
	end
	if sSession and bReleased and not sPart and MesaPirataNaviosCore then
		local naval = MesaPirataNaviosCore.snapshot();
		if naval then sAsk = sAsk .. "&nv=" .. naval.revision; end
		if sNavalAck then sAsk = sAsk .. "&na=" .. sNavalAck; end
	end
	if sSession then sAsk = sAsk .. "&sid=" .. sSession; end
	Interface.openURL(HOST .. sAsk, function(...)
		if not bOn or nMine ~= nRun or not Session.IsHost then
			return;
		end
		local sText = nil;
		for i = select("#", ...), 1, -1 do
			local v = select(i, ...);
			if type(v) == "string" and v:match("^mesapirata4;") then
				sText = v;
				break;
			end
		end
		local id = sText and sText:match("^mesapirata4;sessao~([0-9a-f]+)$");
		local code = sText and sText:match("^mesapirata4;codigo~(%d+)$");
		if bHello and id and #id == 32 then
			sSession = id;
		elseif bHello and sText == "mesapirata4;teste" then
			movement(true);
		elseif sSession and sText == "mesapirata4;liberado" then
			bReleased = true;
		elseif sSession and code and #code == 8 then
			movement(false);
			if code ~= sShown then
				sShown = code;
				say("Confira a campanha aberta. Codigo temporario para o painel do mestre: " .. code);
			end
		elseif not sText or sText == "mesapirata4;fim" or sText:match("^mesapirata4;sessao") or sText:match("^mesapirata4;codigo") then
			disconnect();
			say("Sessao encerrada. Confira a ponte e digite /ponte on novamente.");
			return;
		elseif sSession and not bReleased then
			if sText ~= "mesapirata4;espera" then disconnect(); return; end
		elseif not sPart then
			movement(not sSession or sText:match("^mesapirata4;pronto") ~= nil);
			MesaPirataNpc.confirmed();
			if sText:match("^mesapirata4;pronto") then sNavalAck = nil; end
			receive(sText, sSession and bReleased);
		end
		ask(nMine);
	end);
end

local function start()
	disconnect();
	if not Session.IsHost then return; end
	bOn = true;
	bWaiting = false;
	ask(nRun, true);
end

-- Sem resposta o FG nao avisa. Uma mudanca de recurso retoma a conversa parada.
function onResourceUpdate()
	if bOn and os.time() - nAsked > 15 then
		start();
	end
end

-- Mostra como esta versao do FG guarda os recursos, para conferir a tabela FIELDS.
local WORDS = { "benn", "fatig", "wound", "shak", "distr", "vulner", "stun", "entang", "bound", "incap", "power", "advance", "prone", "status", "condition" };
local function showFields()
	local nShown = 0;
	local function walk(node, sPath, nDepth)
		for sName, child in pairs(DB.getChildren(node)) do
			local sChild = sPath .. sName;
			local sType = DB.getType(child);
			if sType == "node" then
				if nDepth < 4 then
					walk(child, sChild .. ".", nDepth + 1);
				end
			elseif nShown < 60 then
				for _, sWord in ipairs(WORDS) do
					if sChild:lower():find(sWord, 1, true) then
						nShown = nShown + 1;
						say(sChild .. " (" .. tostring(sType) .. ") = " .. tostring(DB.getValue(child)):sub(1, 30));
						break;
					end
				end
			end
		end
	end
	for _, node in pairs(DB.getChildren("charsheet")) do
		say("Ficha: " .. DB.getValue(node, "name", ""));
		walk(node, "", 1);
		return;
	end
	say("Nenhuma ficha na campanha.");
end

-- /ponte on | off | campos
function onCommand(sCommand, sParams)
	if not Session.IsHost then return; end
	local s = (sParams or ""):match("^%s*(.-)%s*$");
	if s == "on" then
		start();
		say("Ponte ligada.");
	elseif s == "off" then
		disconnect();
		say("Ponte desligada.");
	elseif s == "campos" then
		showFields();
	else
		say("Use /ponte on, /ponte off ou /ponte campos.");
	end
end

function onInit()
	if bOn then disconnect(); end
	if Session.IsHost then
		MesaPirataBenes.benesInit();
		MesaPirataAcao.initResults();
		Comm.registerSlashHandler("ponte", onCommand);
		for _, tField in ipairs(FIELDS) do
			if tField.path then
				DB.addHandler("charsheet.*." .. tField.path, "onUpdate", onResourceUpdate);
			end
		end
	end
end

function onClose()
	disconnect();
	if Session.IsHost then
		for _, tField in ipairs(FIELDS) do
			if tField.path then
				DB.removeHandler("charsheet.*." .. tField.path, "onUpdate", onResourceUpdate);
			end
		end
	end
end
