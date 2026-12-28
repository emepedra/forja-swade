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
 Comm={addChatMessage=function(m) js_chat(m.text) end, registerSlashHandler=function(n,f) slash=f end}
 Interface={openURL=function(u,cb) cbs[#cbs+1]=cb; js_url(u) end}
 DB={getChildren=function() return sheets end,getValue=function(n,p,d) if n[p]==nil then return d end return n[p] end,
 setValue=function(n,p,t,v) n[p]=v; if p=="main.wounds" and onW then onW() end end,addHandler=function(_,_,f) onW=f end,removeHandler=function() end}`);
 for(const [id,name,wounds] of sheets)run(`sheets[${JSON.stringify(id)}]={name=${JSON.stringify(name)},["main.wounds"]=${-wounds}}`);
 if(saved)for(const [id,o] of Object.entries(saved))for(const [k,v] of Object.entries(o))run(`sheets[${JSON.stringify(id)}][${JSON.stringify(k)}]=${JSON.stringify(v)}`);
 run(fs.readFileSync(file,'utf8'));run('onInit()');
 w.wounds=id=>0-get(`sheets[${JSON.stringify(id)}]["main.wounds"]`);
 w.set=(id,n)=>run(`DB.setValue(sheets[${JSON.stringify(id)}],"main.wounds","number",${-n})`);
 w.save=()=>Object.fromEntries(sheets.map(([id])=>[id,Object.fromEntries(['main.wounds','mesapirata.base','mesapirata.n','mesapirata.link'].map(k=>[k,get(`sheets[${JSON.stringify(id)}][${JSON.stringify(k)}]`)]))]));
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
