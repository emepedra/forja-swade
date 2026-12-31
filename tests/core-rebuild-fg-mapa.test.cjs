'use strict';
// Somente API nativa simulada em Lua; nenhuma sessão FG real, nenhum mapa/ator externo.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
let F;try{F=require('fengari')}catch{}
const script=path.resolve(__dirname,'../naval/fg/extension/scripts/mesa_pirata_mapa_core.lua');
function world(){
  const {lua,lauxlib,lualib,to_luastring:s,to_jsstring:j}=F,L=lauxlib.luaL_newstate();lualib.luaL_openlibs(L);
  function run(code){if(lauxlib.luaL_dostring(L,s(code))!==lua.LUA_OK){const err=j(lua.lua_tostring(L,-1));lua.lua_pop(L,1);throw Error(err)}}
  run(fs.readFileSync(script,'utf8'));
  run(`
Session={IsHost=true}; image={}; otherImage={}; zraw=100; grid=50; writes=0; locked=false; allowed=true; phase="exploration"
Image={getGridSize=function(n) assert(n==image); return grid end,
getTokenLockState=function(n) assert(n==image); return locked end}
token={getContainerNode=function() return image end,getId=function() return 1 end,
getHeight=function() return zraw end,setHeight=function(v) writes=writes+1; zraw=v end}
trust=function(t,operation) if t~=token or not allowed then return false end; return true end
ctx={authorize=trust,phase=function() return phase end}
`);
  return run;
}
function caseOf(name,code){test(name,{skip:!F&&'instale fengari'},()=>world()(code));}
caseOf('altura nativa em incrementos reais de tamanho de grade: 100 / 50 = z 2, inclusive abaixo do nível zero',`
local r=readHeight(token,ctx);assert(r.ok and r.z==2 and r.rawHeight==100 and r.gridSize==50)
zraw=-100; r=readHeight(token,ctx);assert(r.ok and r.z==-2 and r.rawHeight==-100)
`);
caseOf('somente host e autorização local explícita podem ler estado do token',`
Session.IsHost=false; assert(not readHeight(token,ctx).ok); assert(not explorationStatus(token,ctx).ok)
assert(not changeHeight(token,2,1,ctx).ok and writes==0)
Session.IsHost=true; allowed=false; assert(not readHeight(token,ctx).ok); assert(not explorationStatus(token,ctx).ok)
`);
caseOf('sem autorização exclusiva, fase explícita ou leitura de lock false não há exploração livre',`
assert(explorationStatus(token,ctx).allowed)
locked=true; assert(not explorationStatus(token,ctx).allowed)
locked=nil; assert(not explorationStatus(token,ctx).allowed)
locked=false; phase="combat";assert(not explorationStatus(token,ctx).allowed)
phase=nil; assert(not explorationStatus(token,ctx).allowed)
phase="exploration"; allowed=false; assert(not explorationStatus(token,ctx).allowed)
`);
caseOf('altitude requer API, grade válida e altura alinhada; não arredonda nem usa 0 por padrão',`
grid=nil;assert(not readHeight(token,ctx).ok)
grid=0;assert(not readHeight(token,ctx).ok)
grid=50;zraw=25;assert(not readHeight(token,ctx).ok)
zraw=0/0;assert(not readHeight(token,ctx).ok)
zraw=100;token.getHeight=nil;assert(not readHeight(token,ctx).ok)
`);
caseOf('comando vertical só uma unidade real, origens esperadas e autorização de movimento; sem projeção concedida não envia',`
assert(not changeHeight(token,2,1,ctx).ok and writes==0)
ctx.projectionReleased=function() return true end
assert(not changeHeight(token,2,2,ctx).ok and writes==0)
assert(not changeHeight(token,1,1,ctx).ok and writes==0)
locked=true;assert(not changeHeight(token,2,1,ctx).ok and writes==0)
locked=false;local r=changeHeight(token,2,1,ctx);assert(r.ok and r.z==3 and zraw==150 and writes==1)
assert(not changeHeight(token,2,1,ctx).ok and writes==1)
`);
caseOf('mudança recusada, erro depois da escrita ou releitura incorreta não viram confirmação',`
ctx.projectionReleased=function() return true end
token.setHeight=function(_) writes=writes+1 end
assert(not changeHeight(token,2,1,ctx).ok and writes==1)
token.setHeight=function(v) writes=writes+1; zraw=v; error("native failure") end
local r=changeHeight(token,2,1,ctx);assert(not r.ok and r.pending and writes==2)
`);
caseOf('em combate exige autorização de vez atual; nega se projeção revogada e se a autorização lançar exceção',`
ctx.projectionReleased=function() return true end
phase="combat";assert(not changeHeight(token,2,1,ctx).ok and writes==0)
ctx.turnAuthorized=function() return true end; assert(changeHeight(token,2,-1,ctx).ok and writes==1)
ctx.projectionReleased=function() return false end;assert(not changeHeight(token,1,-1,ctx).ok and writes==1)
ctx.authorize=function() error("sem vínculo") end;assert(not readHeight(token,ctx).ok and not explorationStatus(token,ctx).allowed)
`);

caseOf('autorização retirada entre checagens não escreve; retirada após alteração não confirma',`
ctx.projectionReleased=function() return true end
local checks=0
ctx.authorize=function(t,op)
 if op=="height_write" then checks=checks+1;return checks==1 end
 return true
end
assert(not changeHeight(token,2,1,ctx).ok and writes==0)
ctx.authorize=trust
token.setHeight=function(v) writes=writes+1;zraw=v; allowed=false end
local r=changeHeight(token,2,1,ctx);assert(not r.ok and r.pending and writes==1)
`);
caseOf('troca do mapa, erro de lock ou token desconectado nega confirmação sem vazar estado do mapa',`
ctx.projectionReleased=function() return true end
Image.getTokenLockState=function() error("off") end
assert(not explorationStatus(token,ctx).allowed)
assert(not changeHeight(token,2,1,ctx).ok and writes==0)
Image.getTokenLockState=function() return false end
token.getContainerNode=function() return nil end
assert(not readHeight(token,ctx).ok)
token.getContainerNode=function() return image end
local r=readHeight(token,ctx);assert(r.ok and r.node==nil and r.id==nil and r.tokens==nil and r.revealed==nil)
token.setHeight=function(v) writes=writes+1;zraw=v;token.getContainerNode=function() return otherImage end end
Image.getGridSize=function() return grid end
r=changeHeight(token,2,1,ctx);assert(not r.ok and r.pending and writes==1)
`);