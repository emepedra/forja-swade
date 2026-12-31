-- Modo acao: mostra o rastreador de combate ao site e executa os pedidos dos jogadores.
-- Alvo e rolagem usam as mesmas funcoes do ruleset que um clique na ficha usaria.

local ATTRIBUTES = { "agility", "smarts", "spirit", "strength", "vigor" };
local bAim = false; -- so enquanto a rolagem pedida pelo site e montada
local bWrapped = false;

local function enc(s)
	return MesaPirataFicha.encode(s or "");
end

local function sorted(t)
	local a = {};
	for k in pairs(t or {}) do
		table.insert(a, k);
	end
	table.sort(a);
	return a;
end

-- O jogador so recebe o que ja veria no proprio FG: nada escondido, e nome so de quem foi identificado.
local function visible(nodeCT)
	return CombatManager2.isCombatantVisibleToClient(nodeCT);
end

local function shownName(nodeCT)
	if CombatManager2.isPCCombatant(nodeCT) or CombatManager2.getIDState(nodeCT, true) then
		return DB.getValue(nodeCT, "name", "");
	end
	return DB.getValue(nodeCT, "nonid_name", "");
end

local function dice(node, sDice, sMod)
	local v, n = DB.getValue(node, sDice), DB.getValue(node, sMod, 0);
	local d = type(v) == "table" and v[1] or nil;
	local s = tostring(type(d) == "table" and d.type or d or "");
	if s ~= "" and n ~= 0 then
		s = s .. string.format("%+d", n);
	end
	return s;
end

-- Ataques deste personagem que acertaram e ainda nao tiveram dano rolado.
local function hits(node, aCT)
	local a = {};
	for _, nodeCT in ipairs(aCT) do
		if visible(nodeCT) then
			local tPending = DB.getChildren(nodeCT, "pendingattacks") or {};
			for _, sID in ipairs(sorted(tPending)) do
				local nodeHit = tPending[sID];
				if DB.getValue(nodeHit, "attackresult", 0) == 1 and DB.getValue(nodeHit, "damageresult", 0) == 0
						and DB.getValue(nodeHit, "attackernodename", "") == DB.getPath(node) then
					local sAttack = DB.getValue(nodeHit, "attacknodename", "");
					local nodeAttack = sAttack ~= "" and DB.findNode(sAttack) or nil;
					local rResult = AttackManager.attackResultFromPendingResult(nodeHit);
					if nodeAttack and (rResult.bHit or rResult.bRaise) then
						table.insert(a, { node = nodeHit, attack = nodeAttack, target = nodeCT, raise = rResult.bRaise });
					end
				end
			end
		end
	end
	return a;
end

-- Desarmado basico. Nao e um item de inventario: a extensao usa um no proprio
-- persistente APENAS quando o jogador pede ataque, para o FG resolver acerto e dano.
local UNARMED_ITEM = "mp-unarmed";
local function unarmedType(node)
	if not (DB.getChild(node,"strength") and AttackManager and AttackManager.MELEE and WeaponManager and WeaponManager.getWeaponTypeByTitle) then return nil; end
	local sType=AttackManager.MELEE;
	local rType=WeaponManager.getWeaponTypeByTitle(sType);
	if not rType or not rType.sSkill then return nil; end
	for _,x in pairs(DB.getChildren(node,"weaponlist") or {}) do
		if DB.getValue(x,"carried",0)==2 then return nil; end
	end
	local existing=DB.getChild(node,"mesapirata.unarmedattack");
	if existing and DB.getValue(existing,"managed",0)~=1 then return nil; end
	return sType;
end
local function basicUnarmed(node)
	local sType=unarmedType(node);
	if not sType then return nil; end
	local x=DB.getChild(node,"mesapirata.unarmedattack");
	if not x then
		x=DB.createChild(DB.createChild(node,"mesapirata"),"unarmedattack");
		if not x then return nil; end
		DB.setValue(x,"managed","number",1);
	end
	-- Melee seleciona Lutar; o ruleset usa Sem Pericia se necessario e calcula Str no dano.
	-- Unarmed permite os efeitos/caracteristicas nativos configurados no FG. Sem arma equipada ficticia.
	DB.setValue(x,"name","string","Ataque desarmado");
	DB.setValue(x,"traittype","string",sType);
	DB.setValue(x,"damage","string","Str");
	DB.setValue(x,"keywords","string","unarmed");
	DB.setValue(x,"damagetype","string","unarmed");
	return x;
end

local function actions(node, sSheet, aRows, bCombat)
	local function add(sKind, sID, sName, sKey, sNote)
		table.insert(aRows, table.concat({ "A", sSheet, sKind, sID, enc(sName), enc(sKey), enc(sNote) }, "~"));
	end
	MesaPirataBenes.benesActions(node, add);
	MesaPirataPP.ppActions(node,add);
	if bCombat then
		MesaPirataEquipamento.rows(node,sSheet,aRows);
		for _,a in ipairs(MesaPirataDefesa.options(node)) do add(a.kind,a.item,a.name,"",a.note); end
	end
	local tWeapons = bCombat and DB.getChildren(node, "weaponlist") or {};
	for _, sID in ipairs(sorted(tWeapons)) do
		local x = tWeapons[sID];
		if DB.getValue(x, "carried", 0) == 2 then
			add("w", sID, DB.getValue(x, "name", ""), DB.getValue(x, "forja", ""), DB.getValue(x, "damage", ""));
		end
	end
	if bCombat and unarmedType(node) then
		add("w",UNARMED_ITEM,"Ataque desarmado","unarmed","Forca (modificadores do FG)");
	end
	local tPowers = bCombat and DB.getChildren(node, "powerlist") or {};
	for _, sID in ipairs(sorted(tPowers)) do
		local x = tPowers[sID];
		add("p", sID, DB.getValue(x, "name", ""), DB.getValue(x, "forja", ""), tostring(DB.getValue(x, "powerpoints", "")));
	end
	-- Nao cria pericias: usa a entrada Sem Pericia criada pelo proprio ruleset.
	-- O bonus de destreinado, Dado Selvagem, efeitos e modificadores pertencem ao FG.
	local nodeUnskilled = SkillManager and SkillManager.getUnskilledNode and SkillManager.getUnskilledNode(node);
	local tSkills = DB.getChildren(node, "skills") or {};
	for _, sID in ipairs(sorted(tSkills)) do
		local x = tSkills[sID];
		local nodeSkill = DB.getChild(x, "skill");
		if nodeUnskilled and nodeSkill and DB.getPath(nodeSkill) == DB.getPath(nodeUnskilled) then
			add("s", sID, "Teste sem pericia", "unskilled", "");
		elseif dice(x, "skill", "skillmod") ~= "" then
			add("s", sID, DB.getValue(x, "name", ""), DB.getValue(x, "forja", ""), dice(x, "skill", "skillmod"));
		end
	end
	for _, s in ipairs(ATTRIBUTES) do
		if bCombat or dice(node, s, s .. "Mod") ~= "" then add("a", s, s, "", dice(node, s, s .. "Mod")); end
	end
end

-- "R~rodada", "C~no~nome~tipo~lado~vez~ficha", "T~ficha~alvo", "A~ficha~tipo~no~nome~chave~nota" e "D~ficha~no~arma~alvo~ampliacao".
-- Sem rastreador, exporta somente catalogos de atributos/pericias, sem alvos.
function scene()
	local aCT, tSheets, aRows = CombatManager.getSortedCombatantList() or {}, {}, {};
	table.insert(aRows, "R~" .. string.format("%d", DB.getValue("combattracker.round", 0)));
	local tChars = DB.getChildren("charsheet") or {};
	for _, sID in ipairs(sorted(tChars)) do
		local node = tChars[sID];
		local nodeCT = CombatManager.getCTFromNode(node);
		if nodeCT then
			tSheets[DB.getPath(nodeCT)] = sID;
			for _, nodeTarget in ipairs(TargetingManager.getNodeCTTargets(nodeCT) or {}) do
				if visible(nodeTarget) then
					table.insert(aRows, "T~" .. sID .. "~" .. DB.getPath(nodeTarget));
				end
			end
			for _, x in ipairs(hits(node, aCT)) do
				table.insert(aRows, table.concat({ "D", sID, DB.getPath(x.node), enc(DB.getValue(x.attack, "name", "")), DB.getPath(x.target), x.raise and 1 or 0 }, "~"));
			end
		end
		actions(node, sID, aRows, nodeCT ~= nil);
		if nodeCT then MesaPirataTurno.append(nodeCT,sID,aRows); end
	end
	for _, nodeCT in ipairs(aCT) do
		if visible(nodeCT) then
			local sPath = DB.getPath(nodeCT);
			table.insert(aRows, table.concat({ "C", sPath, enc(shownName(nodeCT)), CombatManager2.isPCCombatant(nodeCT) and "pc" or "npc",
				enc(DB.getValue(nodeCT, "friendfoe", "")), DB.getValue(nodeCT, "active", 0) == 1 and 1 or 0, tSheets[sPath] or "" }, "~"));
		end
	end
	if #aRows <= 1 then return ""; end
	return table.concat(aRows, ",");
end

local function findTarget(sPath)
	for _, nodeCT in ipairs(CombatManager.getSortedCombatantList() or {}) do
		if DB.getPath(nodeCT) == sPath and visible(nodeCT) then
			return nodeCT;
		end
	end
	return nil;
end

-- O botao "alvo" da caixa de modificadores do mestre nao pode tirar o alvo escolhido pelo jogador.
local function wrapTargeting()
	if not bWrapped then
		bWrapped = true;
		local fOriginal = ModifierStack.applyTargeting;
		ModifierStack.applyTargeting = function(...)
			return bAim or fOriginal(...);
		end
	end
end

local function shortcut(nodeCT)
	return CharacterManager.getActorShortcut("ct", nodeCT);
end

-- Devolve "ok" ou o motivo de nao ter feito. sTarget: caminho no rastreador, "x" para limpar, "-" para deixar como esta.
-- O dado da resolução pode chegar depois da chamada a rollAttack/rollDamage.
-- O marcador acompanha apenas a rolagem disparada por este pedido.
local pendingResults, resultHooks = {}, {}
local function captureResult(kind, roll, result, source)
 if not Session.IsHost or type(roll) ~= "table" or roll.bSecret ~= false or roll.bTower
   or type(result) ~= "table" or result.bSecret or not source then return end
 local path = ActorManager.getCreatureNodeName(source)
 local record = pendingResults[path]
 if not record or record.kind ~= kind then return end
 local data = RollsManager.getUserDataTable(roll)
 if type(data) ~= "table" or data.mesaOrder ~= record.tag then return end
 local total = kind == "damage" and result.nDamage or result.nTotal
 if type(total) ~= "number" or total ~= math.floor(total) or math.abs(total) > 99999 then return end
 local outcome = "unknown"
 if kind == "damage" then outcome = "damage"
 elseif result.bRaise == true then outcome = "raise"
 elseif result.bHit == true then outcome = "success"
 elseif result.bHit == false or result.bCriticalFailure == true then outcome = "failure" end
 record.wire = record.tag .. ":" .. outcome .. ":" .. string.format("%d",total)
end

function initResults()
 if not Session.IsHost or not RollsManager or not RollsManager.getUserDataTable
   or not ActorManager.getCreatureNodeName then return end
 local function register(kind, hook)
  if hook and not resultHooks[kind] then
   resultHooks[kind] = pcall(hook, nil, function(...) captureResult(kind, ...) end)
  end
 end
 register("trait", RollsManager.registerTraitResolutionSubHandler)
 register("damage", RollsManager.registerResolutionSubHandler)
end

function resultWire(node)
 local record = pendingResults[DB.getPath(node)]
 return record and record.wire or ""
end

local function perform(node,sTarget,sKind,sItem,sID,sessionId)
	if sKind=="t" then MesaPirataBenes.benesInvalidate(node); return MesaPirataTurno.perform(node,sTarget,sItem); end
	if sKind=="j" then return MesaPirataPP.ppPerform(node,sTarget,sItem,sID); end
	if sKind=="b" then return MesaPirataBenes.benesPerform(node,sTarget,sItem,sID); end
	if MesaPirataEquipamento.isKind(sKind) then return MesaPirataEquipamento.perform(node,sTarget,sKind,sItem); end
	if MesaPirataDefesa.isDefense(sKind) then MesaPirataBenes.benesInvalidate(node); return MesaPirataDefesa.perform(node,sTarget,sKind,sItem); end
	local nodeCT = CombatManager.getCTFromNode(node);
	if not nodeCT and (sTarget ~= "x" or (sKind ~= "s" and sKind ~= "a")) then
		return "fora";
	end
	local nodeTarget = nil;
	if sTarget ~= "-" and sTarget ~= "x" then
		nodeTarget = findTarget(sTarget);
		if not nodeTarget then
			return "alvo";
		end
	end

	-- Confere a acao antes de mexer no alvo.
	local nodeItem, rHit = nil, nil;
	if sKind == "w" and sItem == UNARMED_ITEM then
		nodeItem=basicUnarmed(node);
		if not nodeItem then return "acao"; end
	elseif sKind == "w" or sKind == "p" or sKind == "s" then
		nodeItem = (DB.getChildren(node, sKind == "w" and "weaponlist" or sKind == "p" and "powerlist" or "skills") or {})[sItem];
		if not nodeItem or (sKind == "w" and DB.getValue(nodeItem,"carried",0)~=2) or (sKind == "s" and dice(nodeItem, "skill", "skillmod") == "") then
			return "acao";
		end
	elseif sKind == "a" then
		for _, s in ipairs(ATTRIBUTES) do
			nodeItem = nodeItem or (s == sItem and DB.getChild(node, s)) or nil;
		end
		if not nodeItem then
			return "acao";
		end
	elseif sKind == "d" then
		for _, x in ipairs(hits(node, CombatManager.getSortedCombatantList() or {})) do
			if DB.getPath(x.node) == sItem then
				rHit = x;
			end
		end
		if not rHit then
			return "acao";
		end
	end

	if nodeCT and (sTarget == "x" or nodeTarget) then
		TargetingManager.notifyClearTargets(nodeCT);
	end
	if nodeTarget then
		TargetingManager.notifyAddTarget(nodeCT, nodeTarget);
	end
	if sKind == "-" then
		return "ok";
	end

	-- O alvo vai junto na rolagem, sem depender de o aviso acima ja ter sido processado.
	local rActor, rData = CharacterManager.getActorShortcut("pc", node), {};
	if rHit then
		rData.sPendingResultNodeName = DB.getPath(rHit.node);
		rData.aTargets = { shortcut(rHit.target) };
	elseif nodeTarget then
		rData.aTargets = { shortcut(nodeTarget) };
	elseif sTarget == "x" then
		rData.aTargets = {};
	end
	MesaPirataBenes.benesInvalidate(node);
	if (sKind=="s" or sKind=="a") and sTarget=="x" then
		local traitNode=sKind=="s" and DB.getChild(nodeItem,"skill") or nodeItem;
		local unskilled=SkillManager and SkillManager.getUnskilledNode and SkillManager.getUnskilledNode(node);
		if not unskilled or DB.getPath(unskilled)~=DB.getPath(traitNode) then MesaPirataBenes.benesPrepare(node,traitNode,rData,sID); end
	end
	if nodeCT then wrapTargeting(); bAim = true; else rData.bNoTargeting = true; end
	local kind = rHit and "damage" or "trait";
 if resultHooks[kind] and sessionId and #sessionId == 32 then
  local tag = sessionId .. ":" .. sID
  rData.mesaOrder = tag
  pendingResults[DB.getPath(node)] = {tag=tag,kind=kind,wire=tag .. ":pending"}
 end
 if rHit then
		TraitManager.rollDamage(rActor, rHit.attack, rData);
	elseif sKind == "s" then
		TraitManager.rollTrait(rActor, DB.getChild(nodeItem, "skill"), rData);
	elseif sKind == "a" then
		TraitManager.rollTrait(rActor, nodeItem, rData);
	else
		TraitManager.rollAttack(rActor, nodeItem, rData);
	end
	bAim = false;
	return "ok";
end

-- Cada pedido vale uma vez. A resposta fica na ficha, para uma repeticao da ponte nao rolar de novo.
function run(node, sID, sTarget, sKind, sItem, sessionId)
	bAim = false;
	if DB.getValue(node, "mesapirata.acao", ""):sub(1, 8) == sID then
		return;
	end
	pendingResults[DB.getPath(node)] = nil;
	-- Marca antes de rolar: um erro no meio nao pode virar rolagem repetida.
	DB.setValue(node, "mesapirata.acao", "string", sID .. "-erro");
	DB.setValue(node, "mesapirata.acao", "string", sID .. "-" .. perform(node, sTarget, sKind, sItem,sID,sessionId));
end
