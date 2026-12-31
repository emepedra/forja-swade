-- Consulta nativa de veiculo Savage Worlds. Nao importa a ficha naval customizada,
-- nao calcula casco, nao modifica registros, nao resolve/rola acoes.
local function integer(v) return type(v)=="number" and v==math.floor(v) and v>=0 and v<2147483647;end
local function failure(code) return {ok=false,code=code};end
local function stats(node)
 local raw=DB.getValue(node,"vehicletoughness","");
 -- O gerenciador nativo retorna zeros ate se o campo nao estiver definido.
 -- Nao apresentar esses zeros como estatistica de uma ficha nao configurada.
 if type(raw)~="string" or not raw:match("%d") then return nil;end
 local ok,t,a=pcall(function() return VehicleManager.getToughness(node);end);
 if not ok or not integer(t) or not integer(a) then return nil;end
 return {toughness=t,armor=a};
end
local function wounds(node)
 local ok,w,threshold=pcall(function()
  local actor=CharacterManager.getActorShortcut("ct",node);
  if not actor or not VehicleManager.isVehicle(actor) then return nil;end
  -- Mesma convencao assinada e mesmo gerenciador que a rotina nativa de dano.
  return DB.getValue(node,"main.wounds",0),DamageTypeManager.getDamageThreshold(actor,"main.wounds");
 end);
 if not ok or type(w)~="number" or not integer(-w) or not integer(threshold) then return nil;end
 return {signed=w,taken=-w,threshold=threshold};
end
local function inspect(recordPath)
 local node=DB.findNode(recordPath);
 if not node or DB.getPath(node)~=recordPath then return failure("unknown_vehicle");end
 local result={ok=true,record=stats(node),combatStatus="unavailable"};
 if not CombatManager or type(CombatManager.getCombatantNodes)~="function" or
  not CombatManager2 or type(CombatManager2.isVehicleCombatant)~="function" then return result;end
 local ok,list=pcall(CombatManager.getCombatantNodes);
 if not ok or type(list)~="table" then return result;end
 local match,count=nil,0;
 for _,ct in ipairs(list) do
  local _,linked=DB.getValue(ct,"link","","");
  if linked==recordPath then match=ct;count=count+1;end
 end
 if count==0 then result.combatStatus="not_in_tracker";return result;end
 -- Nao escolher arbitrariamente um dos combatentes quando o mesmo registro
 -- foi inserido mais de uma vez; nunca confundir PC ou NPC com veiculo.
 if count~=1 then result.combatStatus="ambiguous_tracker";return result;end
 if not CombatManager2.isVehicleCombatant(match) then result.combatStatus="invalid_tracker";return result;end
 result.combatStatus="available";
 local nativeWounds=wounds(match);
 result.combat={stats=stats(match),wounds=nativeWounds,woundsStatus=nativeWounds and "available" or "unavailable"};
 return result;
end
-- Usar somente no host, com caminho do registro verificado pelo dominio naval.
-- Dados nativos do CT sao outra coisa que os limites de casco da campanha.
function readNativeVehicle(recordPath)
 if not Session or Session.IsHost~=true then return failure("forbidden");end
 if type(recordPath)~="string" or #recordPath>96 or not recordPath:match("^vehicle%.id%-%d+$") then return failure("invalid_vehicle");end
 local ok,result=pcall(inspect,recordPath);return ok and result or failure("read_error");
end
