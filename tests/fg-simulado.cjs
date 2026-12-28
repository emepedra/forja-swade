'use strict';
// Executa o Lua real da extensao com um Fantasy Grounds simulado. Precisa do pacote fengari.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
let fengari=null;try{fengari=require('fengari')}catch{}
const file=path.join(__dirname,'../naval/fg/extension/scripts/mesa_pirata_ponte.lua');
function world(port,sheets,saved){
 const {lua,lauxlib,lualib,to_luastring:s,to_jsstring:j}=fengari,L=lauxlib.luaL_newstate();lualib.luaL_openlibs(L);
 const calls=[],chat=[],w={calls,chat,drop:false};
 const run=code=>{if(lauxlib.luaL_dostring(L,s(code)))throw Error(j(lua.lua_tostring(L,-1)))};
 const get=code=>{run('return '+code);const v=lua.lua_type(L,-1)===lua.LUA_TNUMBER?lua.lua_tonumber(L,-1):j(lauxlib.luaL_tolstring(L,-1));lua.lua_settop(L,0);return v};
 lua.lua_register(L,s('js_url'),l=>{calls.push(j(lua.lua_tostring(l,1)));return 0});
 lua.lua_register(L,s('js_chat'),l=>{chat.push(j(lua.lua_tostring(l,1)));return 0});
 run(`sheets={}; cbs={}; Session={IsHost=true}
 CombatManager={getCTFromNode=function(n) return n.ct end}; ActorManager={resolveActor=function(n) return n end}
 ActionEffect={applyEffect=function(_,n,e) local id=#n.effects+1; while n.effects[id] do id=id+1 end; n.effects[id]={label=e,isactive=1} end,
  removeEffectByNode=function(e) for _,s in pairs(sheets) do if s.ct then for k,v in pairs(s.ct.effects) do if v==e then s.ct.effects[k]=nil end end end end end}
 for _,v in ipairs({'Distracted [Trait -2]','Vulnerable [@Attack +2]','Entangled [#Vulnerable] (Cannot move)','Bound [#Distracted, #Vulnerable] (Cannot move)','Stunned [#Vulnerable] { Check Vigor }'}) do ActionEffect[v:match('^%a+'):lower()..'Effect']=function() return v end end
 Comm={addChatMessage=function(m) js_chat(m.text) end, registerSlashHandler=function(n,f) slash=f end}
 Interface={getString=function(s) local w=s:match('^effect_(.+)$'); return w:sub(1,1):upper()..w:sub(2) end,openURL=function(u,cb) cbs[#cbs+1]=cb; js_url(u) end}
 DB={getChildren=function(n,p) if type(n)=="string" then return sheets end if p then return n[p] or {} end
  local r={}; for k,v in pairs(n) do local a,b=k:match("^(%w+)%.(.+)$"); if a then r[a]=r[a] or {}; r[a][b]=v else r[k]=v end end return r end,
 getType=function(v) return type(v)=="table" and "node" or type(v) end,getValue=function(n,p,d) if p==nil then return n end if n[p]==nil then return d end return n[p] end,
 setValue=function(n,p,t,v) n[p]=v; if (p:match("^main%.") or p=="shaken" or p=="inc") and onW then onW() end end,addHandler=function(_,_,f) onW=f end,removeHandler=function() end}`);
 for(const [id,name,wounds] of sheets)run(`sheets[${JSON.stringify(id)}]={name=${JSON.stringify(name)},["main.wounds"]=${-wounds}}`);
 if(saved)for(const [id,o] of Object.entries(saved))for(const [k,v] of Object.entries(o))run(`sheets[${JSON.stringify(id)}][${JSON.stringify(k)}]=${JSON.stringify(v)}`);
 run(fs.readFileSync(file,'utf8'));run('onInit()');
 w.wounds=id=>0-get(`sheets[${JSON.stringify(id)}]["main.wounds"]`);
 w.set=(id,n)=>run(`DB.setValue(sheets[${JSON.stringify(id)}],"main.wounds","number",${-n})`);
 w.get=(id,p)=>get(`(sheets[${JSON.stringify(id)}][${JSON.stringify(p)}] or 0)`);w.put=(id,p,n)=>run(`DB.setValue(sheets[${JSON.stringify(id)}],${JSON.stringify(p)},"number",${n})`);
 w.save=()=>Object.fromEntries(sheets.map(([id])=>[id,Object.fromEntries(['main.wounds','mesapirata.totais','main.fatigue','main.bennies','mesapirata.n','mesapirata.link'].map(k=>[k,get(`sheets[${JSON.stringify(id)}][${JSON.stringify(k)}]`)]))]));
 // Coloca a ficha no rastreador de combate e mexe nos efeitos como o mestre faria.
 w.fight=id=>run(`sheets[${JSON.stringify(id)}].ct={effects={}}`);w.leave=id=>run(`sheets[${JSON.stringify(id)}].ct=nil`);
 w.effect=(id,label)=>run(`table.insert(sheets[${JSON.stringify(id)}].ct.effects,{label=${JSON.stringify(label)},isactive=1})`);w.clear=id=>run(`sheets[${JSON.stringify(id)}].ct.effects={}`);
 w.effects=id=>get(`(function() local r={} for _,e in pairs(sheets[${JSON.stringify(id)}].ct.effects) do r[#r+1]=e.label end table.sort(r) return table.concat(r,'|') end)()`);
 w.arcane=(id,pp)=>run(`sheets[${JSON.stringify(id)}].arcanebackgrounds={{powerpoints=${pp}}}`);w.pp=id=>get(`sheets[${JSON.stringify(id)}].arcanebackgrounds[1].powerpoints`);
 w.command=c=>run(`slash("ponte",${JSON.stringify(c)})`);
 // Uma ida e volta. before roda com a resposta ainda a caminho; drop simula a resposta perdida.
 w.turn=async({before,drop}={})=>{const url=calls.shift();if(!url)throw Error('o FG nao perguntou');
  const body=await new Promise((ok,no)=>http.get(url.replace(':47841',':'+port),{agent:false},r=>{let b='';r.setEncoding('utf8');r.on('data',d=>b+=d);r.on('end',()=>ok(b))}).on('error',no));
  await before?.();if(drop){calls.push(url);return body}
  run(`table.remove(cbs,1)(${JSON.stringify(body)})`);return body};
 w.retry=()=>{calls.length=0;run('cbs={}');w.command('on')};
 return w;
}
module.exports={available:!!fengari,world};
