-- Acoes que o cliente SWADE pode iniciar, relay exclusivamente para o seu proprio PJ ativo.
-- Nao manipula cartas, grupos, iniciativa ou rodada via DB; o ruleset resolve.
local VALUES={two="2",three="3",four="4",five="5",six="6",seven="7",eight="8",nine="9",ten="10",jack="Valete",queen="Dama",king="Rei",ace="Ás",joker="Coringa"};
local SUITS={clubs="Paus",diamonds="Ouros",hearts="Copas",spades="Espadas"};
local function groupOf(nodeCT)
 if nodeCT and CombatManager2.getGroupFromCombatant then return CombatManager2.getGroupFromCombatant(nodeCT); end
end
local function currentRound()
 return tonumber(DB.getValue("combattracker.round",0)) or 0;
end
local function allowed(nodeCT,group)
 if not (Session.IsHost and nodeCT and group and CombatManager2.isPCCombatant(nodeCT) and CombatManager.getActiveCT and CombatManager.getActiveCT()==nodeCT) then return false; end
 if DB.getValue(nodeCT,"active",0)~=1 or currentRound()<1 or currentRound()>999 then return false; end
 if not (CombatManager2.getGroupCombatantNodes and CombatManager2.isGroupOnHold and QuickChaseManager and QuickChaseManager.isAnyChaseActive) then return false; end
 local members=CombatManager2.getGroupCombatantNodes(group) or {};
 return #members==1 and members[1]==nodeCT and not CombatManager2.isGroupOnHold(group) and not QuickChaseManager.isAnyChaseActive();
end
local function card(group)
 if not group then return ""; end
 local rank=VALUES[DB.getValue(group,"initiative.value","")];
 local suit=SUITS[DB.getValue(group,"initiative.suit","")];
 if rank=="Coringa" then return suit and rank.." de "..suit or rank; end
 if rank and suit then return rank.." de "..suit; end
 return "";
end
function append(nodeCT,sSheet,aRows)
 if not nodeCT or not CombatManager2.isPCCombatant(nodeCT) then return; end
 local group=groupOf(nodeCT);
 if not group then return; end
 local function row(item,name,note) table.insert(aRows,table.concat({"A",sSheet,"t",item,MesaPirataFicha.encode(name),"",MesaPirataFicha.encode(note or "")},"~")); end
 local holding=CombatManager2.isGroupOnHold and CombatManager2.isGroupOnHold(group);
 local title=holding and "Aguardando" or DB.getValue(nodeCT,"active",0)==1 and "Sua vez" or "Aguardando a sua vez";
 row("status",title,card(group));
 if not allowed(nodeCT,group) then return; end
 local round=string.format("%d",currentRound());
 if CombatManager2.deliverEndTurnMessage and CombatManager2.nextActor then row("pass-"..round,"Encerrar meu turno"); end
 if CombatManager2.performOnHoldToggle then row("hold-"..round,"Ficar em espera (On Hold)"); end
end
function perform(node,target,item)
 if target~="-" or type(item)~="string" then return "turno"; end
 local verb,round=item:match("^(%a+)%-(%d+)$");
 if (verb~="pass" and verb~="hold") or tonumber(round)~=currentRound() then return "turno"; end
 local nodeCT=CombatManager.getCTFromNode(node);
 local group=groupOf(nodeCT);
 if not allowed(nodeCT,group) then return "turno"; end
 -- Em grupos compartilhados, perseguição ou fora de turno, a ação fica no FG.
 if verb=="pass" and CombatManager2.deliverEndTurnMessage and CombatManager2.nextActor then
  CombatManager2.deliverEndTurnMessage(nodeCT);
  CombatManager2.nextActor();
 elseif verb=="hold" and CombatManager2.performOnHoldToggle then
  CombatManager2.performOnHoldToggle(group);
 else return "turno"; end
 return "ok";
end

