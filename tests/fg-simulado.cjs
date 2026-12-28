'use strict';
// Executa o Lua real da extensao com um Fantasy Grounds simulado. Precisa do pacote fengari.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
let fengari=null;try{fengari=require('fengari')}catch{}
const dir=path.join(__dirname,'../naval/fg/extension/scripts/');
// Banco em arvore, como o do FG: cada no tem tipo fixo, e o caminho usa pontos.
const DB=`
 local function new(p,name,t) local n={n=name,t=t,c=(t=='node') and {} or nil,p=p}; if p then p.c[name]=n end return n end
 root=new(nil,'root','node'); charsheet=new(root,'charsheet','node')
 local function find(n,path) if type(n)=='string' then path=n..(path and '.'..path or ''); n=root end
  for part in (path or ''):gmatch('[^%.]+') do if not n or not n.c then return nil end n=n.c[part] end return n end
 local function path(n) local s=n.n; while n.p and n.p~=root do n=n.p; s=n.n..'.'..s end return s end
 local function make(n,p,t) if type(n)=='string' then p=n..'.'..p; n=root end
  local parts={}; for x in p:gmatch('[^%.]+') do parts[#parts+1]=x end
  for i,x in ipairs(parts) do local last=i==#parts; n=n.c[x] or new(n,x,last and t or 'node') end return n end
 DB={getPath=path,getName=function(n) return n.n end,getType=function(n) return n.t end,getChild=find,
 getChildren=function(n,p) local x=find(n,p); return x and x.c or {} end,
 findNode=function(p) return find(root,p) end,createNode=function(p) return find(root,p) or make(root,p,'node') end,
 getValue=function(n,p,d,d2) if type(n)=='string' and (p==nil or type(p)=='number') then d=p; p=nil end local x=find(n,p); if not x or x.v==nil then return d,d2 end if x.t=='windowreference' then return x.v,x.r end return x.v end,
 setValue=function(n,p,t,v,r) local x=make(n,p,t); if x.t~=t then error('tipo diferente em '..path(x)) end
  if t=='dice' and type(v)~='table' then error('dado precisa ser tabela') end x.v=v; x.r=r
  local q=path(x):gsub('^charsheet%.[^%.]+%.',''); if onW and (q:match('^main%.') or q=='shaken' or q=='inc') then onW() end end,
 createChild=function(n,name,t) n=type(n)=='string' and find(n) or n; if not name then local i=1; repeat name=string.format('id-%05d',i); i=i+1 until not n.c[name] end return n.c[name] or new(n,name,t or 'node') end,
 deleteNode=function(n) n.p.c[n.n]=nil end,addHandler=function(_,_,f) onW=f end,removeHandler=function() end}
 function dump(n,out) for _,c in pairs(n.c) do if c.c then dump(c,out) else local v=c.v; if type(v)=='table' then v='{"'..table.concat(v,'","')..'"}' elseif type(v)=='string' then v=string.format('%q',v) else v=tostring(v) end
  out[#out+1]=string.format('DB.setValue(%q,%q,%q,%s%s)',path(n),c.n,c.t,v,c.r and ','..string.format('%q',c.r) or '') end end return out end`;
function world(port,sheets,saved){
 const {lua,lauxlib,lualib,to_luastring:s,to_jsstring:j}=fengari,L=lauxlib.luaL_newstate();lualib.luaL_openlibs(L);
 const calls=[],chat=[],q=JSON.stringify,w={calls,chat};
 const run=code=>{if(lauxlib.luaL_dostring(L,s(code)))throw Error(j(lua.lua_tostring(L,-1)))};
 const get=code=>{run('return '+code);const v=lua.lua_type(L,-1)===lua.LUA_TNUMBER?lua.lua_tonumber(L,-1):j(lauxlib.luaL_tolstring(L,-1));lua.lua_settop(L,0);return v};
 lua.lua_register(L,s('js_url'),l=>{calls.push(j(lua.lua_tostring(l,1)));return 0});
 lua.lua_register(L,s('js_chat'),l=>{chat.push(j(lua.lua_tostring(l,1)));return 0});
 run(DB);run(`cbs={}; ct={}; Session={IsHost=true}
 CombatManager={getCTFromNode=function(n) return ct[n.n] end}; ActorManager={resolveActor=function(n) return n end}
 ActionEffect={applyEffect=function(_,n,e) local x=DB.createChild(DB.createChild(n,'effects')); DB.setValue(x,'label','string',e); DB.setValue(x,'isactive','number',1) end,removeEffectByNode=function(e) DB.deleteNode(e) end}
 for _,v in ipairs({'Distracted [Trait -2]','Vulnerable [@Attack +2]','Entangled [#Vulnerable] (Cannot move)','Bound [#Distracted, #Vulnerable] (Cannot move)','Stunned [#Vulnerable] { Check Vigor }'}) do ActionEffect[v:match('^%a+'):lower()..'Effect']=function() return v end end
 Comm={addChatMessage=function(m) js_chat(m.text) end, registerSlashHandler=function(n,f) slash=f end}
 Interface={getString=function(s) local w=s:match('^effect_(.+)$'); return w:sub(1,1):upper()..w:sub(2) end,openURL=function(u,cb) cbs[#cbs+1]=cb; js_url(u) end}`);
 if(saved)run(saved);else for(const [id,name,wounds] of sheets)run(`DB.setValue('charsheet.${id}','name','string',${q(name)});DB.setValue('charsheet.${id}','main.wounds','number',${-wounds})`);
 // Modo acao: rastreador, alvo e rolagem do ruleset. rolls guarda cada rolagem que o FG faria.
 run(`rolls={}; order={}; root.c.combattracker=nil
 CombatManager.getSortedCombatantList=function() return order end
 CombatManager2={isPCCombatant=function(n) return DB.getValue(n,'kind','')=='pc' end,isCombatantVisibleToClient=function(n) return DB.getValue(n,'kind','')=='pc' or DB.getValue(n,'tokenvis',0)==1 end,getIDState=function(n) return DB.getValue(n,'isidentified',1)==1 end}
 AttackManager={attackResultFromPendingResult=function(n) local d=DB.getValue(n,'attackscore',0)-DB.getValue(n,'defensescore',0) return {bHit=d>=0 and d<4,bRaise=d>=4} end}
 CharacterManager={getActorShortcut=function(c,n) return {class=c,recordname=DB.getPath(n)} end}
 SkillManager={getUnskilledNode=function(n) for _,x in pairs(DB.getChildren(n,'skills')) do if DB.getValue(x,'name','')=='(Unskilled)' then return DB.getChild(x,'skill') end end end}
 ModifierStack={applyTargeting=function() return false end}
 TargetingManager={getNodeCTTargets=function(n) local r={} for _,x in pairs(DB.getChildren(n,'targets')) do r[#r+1]=DB.findNode(DB.getValue(x,'noderef')) end return r end,
  notifyClearTargets=function(n) DB.createChild(n,'targets').c={} end,notifyAddTarget=function(n,t) DB.setValue(DB.createChild(DB.createChild(n,'targets')),'noderef','string',DB.getPath(t)) end}
 local function throw(kind) return function(a,n,u) if n==boom then error('boom') end local t={} for _,x in ipairs(u.aTargets or {}) do t[#t+1]=DB.getValue(DB.findNode(x.recordname),'name') end
  if not u.aTargets then for _,x in ipairs(TargetingManager.getNodeCTTargets(CombatManager.getCTFromNode(DB.findNode(a.recordname)))) do t[#t+1]=DB.getValue(x,'name') end end
  if not ModifierStack.applyTargeting('attackdice') then t={} end
  if u.sPendingResultNodeName then DB.setValue(DB.findNode(u.sPendingResultNodeName),'damageresult','number',1) end
  rolls[#rolls+1]=kind..':'..DB.getPath(n):gsub('^charsheet%.','')..'>'..table.concat(t,'+') end end
 TraitManager={rollAttack=throw('ataque'),rollTrait=throw('teste'),rollDamage=throw('dano')}`);
 // Cada script da extensao vira um pacote com o nome dado no extension.xml.
 for(const [file,name] of [['mesa_pirata_ficha.lua','MesaPirataFicha'],['mesa_pirata_benes.lua','MesaPirataBenes'],['mesa_pirata_defesa.lua','MesaPirataDefesa'],['mesa_pirata_equipamento.lua','MesaPirataEquipamento'],['mesa_pirata_turno.lua','MesaPirataTurno'],['mesa_pirata_pp.lua','MesaPirataPP'],['mesa_pirata_acao.lua','MesaPirataAcao'],['mesa_pirata_npc.lua','MesaPirataNpc'],['mesa_pirata_movimento.lua','MesaPirataMovimento'],['mesa_pirata_ponte.lua','MesaPirataPonte']]){run(`${name}=setmetatable({},{__index=_G})`);if(lauxlib.luaL_loadstring(L,s(`local _ENV=${name}\n`+fs.readFileSync(dir+file,'utf8'))))throw Error(j(lua.lua_tostring(L,-1)));if(lua.lua_pcall(L,0,0,0))throw Error(j(lua.lua_tostring(L,-1)))}
 run('MesaPirataPonte.onInit()');
 const node=id=>q('charsheet.'+id);
 w.run=run;w.eval=get;
 w.get=(id,p)=>get(`(DB.getValue(${node(id)},${q(p)}) or 0)`);w.put=(id,p,n)=>run(`DB.setValue(${node(id)},${q(p)},"number",${n})`);
 w.wounds=id=>0-w.get(id,'main.wounds');w.set=(id,n)=>w.put(id,'main.wounds',-n);
 w.text=(id,p,v)=>run(`DB.setValue(${node(id)},${q(p)},"string",${q(v)})`);w.die=(id,p,v)=>v===undefined?get(`(DB.getValue(${node(id)},${q(p)}) or {''})[1]`):run(`DB.setValue(${node(id)},${q(p)},"dice",{${q(v)}})`);
 w.ids=()=>get(`(function() local r={} for k in pairs(charsheet.c) do r[#r+1]=k end table.sort(r) return table.concat(r,',') end)()`).split(',').filter(Boolean);
 // Itens de uma lista: {chave da Forja ou nome: no}.
 w.items=(id,list)=>Object.fromEntries(get(`(function() local r={} for k,v in pairs(DB.getChildren(${node(id)},${q(list)})) do r[#r+1]=DB.getValue(v,'forja',DB.getValue(v,'name',''))..'='..k end return table.concat(r,'|') end)()`).split('|').filter(Boolean).map(x=>x.split('=')));
 w.drop=(id,list,name,record)=>run(`local x=DB.createChild(DB.createChild(DB.getChild(${node(id)}),${q(list)})); DB.setValue(x,'name','string',${q(name)}); ${record?`DB.setValue(x,'link','windowreference','sw_referencefeat',${q(record)})`:''}`);
 w.remove=(id,list,item)=>run(`DB.deleteNode(DB.getChild(${node(id)},${q(list+'.'+item)}))`);
 w.save=()=>get(`table.concat(dump(charsheet,{}),'\\n')`);
 // Coloca a ficha no rastreador de combate e mexe nos efeitos como o mestre faria.
 w.fight=id=>run(`ct[${q(id)}]=DB.createChild(DB.createChild(root,'ct'),${q(id)})`);w.leave=id=>run(`ct[${q(id)}]=nil`);
 w.effect=(id,label)=>run(`ActionEffect.applyEffect(nil,ct[${q(id)}],${q(label)})`);w.clear=id=>run(`DB.createChild(ct[${q(id)}],'effects').c={}`);
 w.effects=id=>get(`(function() local r={} for _,e in pairs(DB.getChildren(ct[${q(id)}],'effects')) do r[#r+1]=DB.getValue(e,'label') end table.sort(r) return table.concat(r,'|') end)()`);
 w.arcane=(id,pp)=>w.put(id,'arcanebackgrounds.id-00001.powerpoints',pp);w.pp=id=>w.get(id,'arcanebackgrounds.id-00001.powerpoints');
 // Combatente no rastreador, no caminho que o ruleset usa. sheet liga o combatente a uma ficha.
 w.combatant=(id,name,{sheet,side='foe',vis=1,known=1,nick=''}={})=>run(`local n=DB.createChild(DB.createChild(DB.createChild(DB.createChild(DB.createChild(root,'combattracker'),'combatantgroups'),'id-00001'),'combatants'),${q(id)}); order[#order+1]=n; ${sheet?`ct[${q(sheet)}]=n`:''}
  DB.setValue(n,'name','string',${q(name)}); DB.setValue(n,'nonid_name','string',${q(nick)}); DB.setValue(n,'kind','string',${q(sheet?'pc':'npc')}); DB.setValue(n,'friendfoe','string',${q(side)}); DB.setValue(n,'tokenvis','number',${vis}); DB.setValue(n,'isidentified','number',${known})`);
 w.ctPath=id=>'combattracker.combatantgroups.id-00001.combatants.'+id;w.ctSet=(id,p,n)=>run(`DB.setValue(${q('combattracker.combatantgroups.id-00001.combatants.'+id)},${q(p)},'number',${n})`);
 w.weapon=(id,item,name,carried=2)=>run(`DB.setValue(${node(id)},${q('weaponlist.'+item+'.name')},'string',${q(name)});DB.setValue(${node(id)},${q('weaponlist.'+item+'.carried')},'number',${carried})`);
 w.hit=(target,sheet,weapon,score)=>run(`local n=DB.createChild(DB.createChild(DB.findNode(${q('combattracker.combatantgroups.id-00001.combatants.'+target)}),'pendingattacks')); DB.setValue(n,'attackernodename','string',${node(sheet)}); DB.setValue(n,'attacknodename','string',${q('charsheet.'+sheet+'.weaponlist.'+weapon)}); DB.setValue(n,'attackscore','number',${score}); DB.setValue(n,'defensescore','number',5); DB.setValue(n,'attackresult','number',1)`);
 w.rolls=()=>get(`table.concat(rolls,'|')`);w.endFight=()=>run('order={}; ct={}');
 w.aims=id=>get(`(function() local r={} for _,x in ipairs(TargetingManager.getNodeCTTargets(ct[${q(id)}])) do r[#r+1]=DB.getValue(x,'name') end return table.concat(r,'+') end)()`);
 // Tudo o que ha em uma parte do banco, uma linha por valor.
 w.tree=p=>get(`(function() local n=DB.findNode(${q(p)}); return n and table.concat(dump(n,{}),'\\n') or '' end)()`);
 w.command=c=>run(`slash("ponte",${q(c)})`);
 // Uma ida e volta. before roda com a resposta ainda a caminho; drop simula a resposta perdida.
 w.turn=async({before,drop}={})=>{const url=calls.shift();if(!url)throw Error('o FG nao perguntou');
  const body=await new Promise((ok,no)=>http.get(url.replace(':47841',':'+port),{agent:false},r=>{let b='';r.setEncoding('utf8');r.on('data',d=>b+=d);r.on('end',()=>ok(b))}).on('error',no));
  await before?.();if(drop){calls.push(url);return body}
  run(`table.remove(cbs,1)(${q(body)})`);return body};
 w.retry=()=>{calls.length=0;run('cbs={}');w.command('on')};
 return w;
}
module.exports={available:!!fengari,world};
