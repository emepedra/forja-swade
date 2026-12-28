-- Movimento nativo, host somente. Mesmo processo e porta da ponte da ficha.
local HOST="http://127.0.0.1:47841/movimento/fg/poll";
local active=false;
local epoch=0;
local lastReply="";
local seen={};
local function say(s) Comm.addChatMessage({text="[Movimento] "..s}); end
local function pathOK(s) return type(s)=="string" and #s<=180 and s:match("^[%w_.%-]+$")~=nil; end
local function number(v)
 local n=tonumber(v);if not n or n~=n or math.abs(n)>1000000 then return nil;end;return n;
end
local function fmt(v) return number(v) and string.format("%.4f",v) or "-"; end
local function hex(v) return (tostring(v or ""):sub(1,80):gsub(".",function(c) return string.format("%02x",string.byte(c));end));end
local function mapPath(node) return node and DB.getPath(node) or "";end
local function tokenFor(ct) return CombatManager.getTokenFromCT and CombatManager.getTokenFromCT(ct) or nil;end
local function maps()
 local out={};
 for _,ctrl in ipairs(ImageManager.getActiveImages() or {}) do
  if ctrl.getDatabaseNode and ctrl.getImageSize then
   local node=ctrl.getDatabaseNode();local path=mapPath(node);local w,h=ctrl.getImageSize();
   if pathOK(path) and number(w) and number(h) and w>0 and h>0 then
    out[path]={node=node,width=w,height=h,grid=ctrl.getGridSize and ctrl.getGridSize() or nil};
   end
  end
 end
 return out;
end
local function combatants()
 local out={};
 for _,ct in ipairs(CombatManager.getSortedCombatantList() or {}) do
  local p=DB.getPath(ct);
  if pathOK(p) and CombatManager2.isCombatantVisibleToClient(ct) then out[p]=ct;end
 end
 return out;
end
local function position(t) if not t then return nil,nil;end;return t.getPosition();end
function snapshot()
 if not Session.IsHost then return "";end
 local rows={};local open=maps();local cts=combatants();
 for p,m in pairs(open) do table.insert(rows,table.concat({"M",p,fmt(m.width),fmt(m.height),fmt(m.grid)},"~"));end
 for p,ct in pairs(cts) do
  local pc=CombatManager2.isPCCombatant(ct);local token=tokenFor(ct);local x,y=position(token);
  local map=token and mapPath(token.getContainerNode()) or "-";local id=token and tostring(token.getId()) or "-";
  if not pathOK(map) or not id:match("^%d+$") then map="-";id="-";x=nil;y=nil;end
  local name=DB.getValue(ct,"name","");
  -- Local master: every visible CT actor, including NPCs not yet placed.
  table.insert(rows,table.concat({"C",p,hex(name),pc and "1" or "0",map,id,fmt(x),fmt(y),DB.getValue(ct,"token","")~="" and "1" or "0"},"~"));
 end
 table.sort(rows);return table.concat(rows,",");
end
local function near(a,b) return number(a) and number(b) and math.abs(a-b)<0.01;end
local function distance(t,other) if not (t and other) then return nil;end;return Token.getDistanceBetween(t,other);end
local function ack(id,code,bx,by,ax,ay,db,da)
 return table.concat({"A",id,code,fmt(bx),fmt(by),fmt(ax),fmt(ay),fmt(db),fmt(da)},"~");
end
-- cmd = verb~id~CT~map~tokenId~-|fromX~-|fromY~x~y~referenceCT|-
function execute(cmd)
 if type(cmd)~="string" or #cmd>600 then return "";end
 local a={};for part in (cmd.."~"):gmatch("(.-)~") do a[#a+1]=part;end
 if #a~=10 then return "";end
 local verb,id,ctPath,mapPathValue,tokenId,fromX,fromY,destX,destY,refPath=a[1],a[2],a[3],a[4],a[5],a[6],a[7],a[8],a[9],a[10];
 if not id:match("^[0-9a-f]+$") or #id~=16 then return "";end
 if seen[id] then return seen[id];end
 local function done(code,bx,by,ax,ay,db,da) local r=ack(id,code,bx,by,ax,ay,db,da);seen[id]=r;return r;end
 if not Session.IsHost then return done("host");end
 if verb~="move" and verb~="place" and verb~="measure" then return done("invalid");end
 if not pathOK(ctPath) or not pathOK(mapPathValue) or (refPath~="-" and not pathOK(refPath)) then return done("invalid");end
 local open=maps();local map=open[mapPathValue];local cts=combatants();local ct=cts[ctPath];
 if not ct then return done("actor");end
 if not map then return done("map");end
 local t=tokenFor(ct);local other=nil;
 if refPath~="-" then
  if refPath==ctPath or not cts[refPath] then return done("reference");end
  other=tokenFor(cts[refPath]);if not other or mapPath(other.getContainerNode())~=mapPathValue then return done("reference");end
 end
 local x,y=number(destX),number(destY);local bx,by=position(t);
 if verb=="measure" then
  if not t or not other or mapPath(t.getContainerNode())~=mapPathValue then return done("reference");end
  local d=distance(t,other);if d==nil then return done("distance");end;return done("ok",bx,by,bx,by,d,d);
 end
 -- POC só mapas bitmap simples com coordenadas positivas dentro das dimensões nativas.
 if not x or not y or x<0 or y<0 or x>=map.width or y>=map.height then return done("bounds");end
 if verb=="move" then
  if not t or mapPath(t.getContainerNode())~=mapPathValue or tostring(t.getId())~=tokenId then return done("token");end
  if not near(bx,fromX) or not near(by,fromY) then return done("stale",bx,by,bx,by);end
  local db=distance(t,other);
  local ok=pcall(t.setPosition,x,y);
  local ax,ay=position(t);local da=distance(t,other);
  if not ok then return done("nativeerror",bx,by,ax,ay,db,da);end
  if near(bx,ax) and near(by,ay) then return done("unchanged",bx,by,ax,ay,db,da);end
  return done("ok",bx,by,ax,ay,db,da);
 end
 if t or tokenId~="-" or fromX~="-" or fromY~="-" then return done("exists");end
 if DB.getValue(ct,"token","")=="" or not CombatManager.addTokenFromCT or not TokenManager.linkToken then return done("asset");end
 -- A chamada nativa addTokenFromCT monta os dados de Token.addToken a partir do CT.
 local ok,newToken=pcall(CombatManager.addTokenFromCT,map.node,ct,x,y);
 if not ok or not newToken then return done("nativeerror");end
 local linked=pcall(TokenManager.linkToken,ct,newToken);
 local verified=tokenFor(ct);
 if not linked or not verified or tostring(verified.getId())~=tostring(newToken.getId()) or mapPath(verified.getContainerNode())~=mapPathValue then
  -- Nunca removemos token anterior. Somente o criado por este pedido, e se não vinculado.
  if not verified then pcall(newToken.delete);end;return done("linkerror");
 end
 if TokenManager.updateVisibility then TokenManager.updateVisibility(ct);end
 if TargetingManager.updateTargetsFromCT then TargetingManager.updateTargetsFromCT(ct,newToken);end
 local ax,ay=position(newToken);return done("ok",nil,nil,ax,ay,nil,distance(newToken,other));
end
local function urlEncode(s) return (s:gsub("[^%w%-_.~]",function(c) return string.format("%%%02X",string.byte(c));end));end
local function poll(n,session)
 if not active or n~=epoch then return;end
 Interface.openURL(HOST.."?s="..urlEncode(snapshot()).."&a="..urlEncode(lastReply)..(session and "&sid="..session or ""),function(...)
  if not active or n~=epoch then return;end
  local body=nil;for i=select("#",...),1,-1 do local v=select(i,...);if type(v)=="string" and v:sub(1,5)=="MPM1;" then body=v:sub(6);break;end;end
  if not body then active=false;say("Movimento indisponível nesta versão da ponte; a ficha continua sincronizando.");return;end
  if body~="" then local ok,r=pcall(execute,body);if ok then lastReply=r;else lastReply="";say("Erro nativo; confira o token antes de repetir.");end end
  poll(n,session);
 end);
end
function start(session)
 if not (Session.IsHost and CombatManager2 and CombatManager2.isCombatantVisibleToClient and ImageManager and ImageManager.getActiveImages and Token and Token.getDistanceBetween and CombatManager and CombatManager.getTokenFromCT) then return false;end
 epoch=epoch+1;active=true;poll(epoch,session);return true;
end
function stop() epoch=epoch+1;active=false;lastReply="";end
function onClose() stop();end
