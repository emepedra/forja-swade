-- Defesa: consulta e despacha apenas acoes nativas do SWADE.
-- Nao altera ferimentos, dados, efeitos ou alvos diretamente.
local function ct(node)
 return CombatManager.getCTFromNode(node)
end

local function bene(node)
 local b=DB.getChild(node,"main.bennies")
 if b and (DB.getValue(b) or 0)>0 then return b end
end

local function challenge(ctNode,trait)
 if not ChallengeManager or not trait then return false end
 local n=ChallengeManager.getMatchingChallengeByTraitType(ctNode,trait)
 return n and DB.getValue(n,"process",0)==0
end

local function pending(ctNode)
 local rows={}
 if not DamageTypeManager or not DamageTypeManager.damageResultFromPendingResult then return rows end
 for _,n in pairs(DB.getChildren(ctNode,"pendingattacks") or {}) do
  if DB.getValue(n,"damageresult",0)==1 then
   local r=DamageTypeManager.damageResultFromPendingResult(n)
   -- Resultado nativo, nao recalcular dano anterior nem aplicar ferimentos.
   local waiting=DB.getValue(n,"mesapirata.soakwait",-1)
   local count=DB.getValue(n,"soakcount",0)
   if r and not r.bSoaked and not r.bUnaffected and (r.nActualWounds or 0)>0 and waiting~=count then
    rows[DB.getPath(n)]=true
   end
  end
 end
 return rows
end

function options(node)
 local c=ct(node)
 local a={}
 if not c or not CharacterManager or not CharacterManager.isShaken or not CharacterManager.isIncapacitated then return a end
 if CharacterManager.isIncapacitated(c) then
  if ChallengeManager and challenge(c,TraitManager.sIncapacitation) then
   a[#a+1]={kind="i",item="self",name="Teste de Incapacitação",note="Somente desafio pendente"}
  end
  return a
 end
 if CharacterManager.isShaken(c) then
  -- O FG cria o desafio na vez do personagem; nao criar um novo apos resultado.
  if DB.getValue(c,"active",0)==1 and ChallengeManager and challenge(c,TraitManager.sShakenRecovery) then
   a[#a+1]={kind="k",item="self",name="Recuperar Abalado",note="Teste nativo de Espírito"}
  end
  if bene(node) and BennyManager and BennyManager.consumeBennyToRecoverShaken then
   a[#a+1]={kind="h",item="self",name="Sair de Abalado com bene",note="Custa 1 bene"}
  end
 end
 if bene(node) and BennyManager and BennyManager.consumeBennyToSoak then
  local ids={}
  for id in pairs(pending(c)) do ids[#ids+1]=id end
  table.sort(ids)
  for x,id in ipairs(ids) do
   a[#a+1]={kind="o",item=id,name="Absorver dano pendente "..x,note="Custa 1 bene; mestre aplica o dano no FG"}
  end
 end
 return a
end

function isDefense(kind)
 return kind=="o" or kind=="k" or kind=="h" or kind=="i"
end

function perform(node,target,kind,item)
 if target~="-" then return "acao" end
 local c=ct(node)
 if not c then return "fora" end
 local found=false
 for _,a in ipairs(options(node)) do if a.kind==kind and a.item==item then found=true end end
 if not found then return "acao" end
 local actor=CharacterManager.getActorShortcut("ct",c)
 if kind=="k" then
  CombatManager2.applyShakenRecovery(c,true)
 elseif kind=="i" then
  CombatManager2.applyIncapacitationRoll(c,true)
 elseif kind=="h" or kind=="o" then
  local b=bene(node)
  if not b then return "acao" end
  local source={nodeBenny=b,sConsumerName=DB.getValue(node,"name","")}
  if kind=="h" then BennyManager.consumeBennyToRecoverShaken(actor,source)
  else
   local n=DB.findNode(item)
   if not n then return "acao" end
   -- Se houver atraso no resultado, nem outro pedido pode gastar um bene de novo.
   -- A contagem e incrementada pelo proprio FG ao resolver a absorcao.
   DB.setValue(n,"mesapirata.soakwait","number",DB.getValue(n,"soakcount",0))
   BennyManager.consumeBennyToSoak(actor,source,{sPendingEntryNodeName=item})
  end
 else return "acao" end
 -- ok = aceito pelo FG; resolucao e sincronizacao podem ocorrer depois.
 return "ok"
end
