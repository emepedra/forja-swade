-- Candidato isolado (nao registrado em extension.xml, sem HTTP/Firebase).
-- APIs verificadas em CoreRPG release 8 (2026-10-06), importado por SWADE 5.20.5:
-- tokeninstance.getHeight/setHeight/getContainerNode/getId;
-- Image.getGridSize(node), Image.getTokenLockState(node).
-- O passo nativo de Alt+roda em manager_token.lua:262-268 e o proprio
-- getGridSize. z e uma contagem inteira de passos verticais; rawHeight
-- fica na unidade nativa. Nao deduzimos metros, pes ou polegadas.
--
-- ctx e um objeto PRIVADO criado por um futuro adaptador DO HOST.
-- NUNCA interpretar autorizacao, fase, turno ou revelacao do JSON remoto:
-- authorize(token, operation) comprova vinculo exclusivo e permissao atual;
-- phase(token) resolve explicitamente exploracao/combate na fonte autorizada;
-- projectionReleased(token) verifica a concessao atual do mestre para
-- esse jogador/token/mapa (nenhuma concessao existe ainda no candidato);
-- turnAuthorized(token) verifica vez/turno e identidade atuais.
-- O helper nao publica imagem, celulas, coordenadas, nomes ou visibilidade.
-- getTokenLockState e um limite global: false NAO prova direito de mover.

local LIMIT = 1000000;
local function no(code,pending)
 return {ok=false,allowed=false,code=code,pending=pending==true};
end
local function host() return Session and Session.IsHost == true; end
local function number(n) return type(n)=="number" and n==n and math.abs(n)<=LIMIT; end
local function integer(n) return number(n) and n==math.floor(n); end
local function callback(ctx,name,token,arg)
 if type(ctx)~="table" or type(ctx[name])~="function" then return nil; end
 local ok,out=pcall(ctx[name],token,arg);
 if ok then return out; end
 return nil;
end
local function allowed(token,ctx,operation)
 return host() and token~=nil and callback(ctx,"authorize",token,operation)==true;
end
-- Diferenciamos ausencia de capacidade de um valor valido zero/false.
local function readNative(token)
 if not token.getContainerNode or not token.getId or not Image or not Image.getGridSize or not token.getHeight then
  return nil,"native";
 end
 local node=token.getContainerNode();
 local id=token.getId();
 if not node or not integer(id) or id<0 then return nil,"token"; end
 local grid=Image.getGridSize(node);
 local raw=token.getHeight();
 if not number(grid) or grid<=0 or not number(raw) then return nil,"height"; end
 local z=raw/grid;
 if not integer(z) then return nil,"unaligned_height"; end
 return {node=node,id=id,gridSize=grid,rawHeight=raw,z=z};
end
local function native(token)
 local ok,result,reason=pcall(readNative,token);
 if not ok then return nil,"native"; end
 return result,reason;
end
local function lockState(token)
 if not Image or not Image.getTokenLockState or not token.getContainerNode then return nil; end
 local node=token.getContainerNode();
 if not node then return nil; end
 local lock=Image.getTokenLockState(node);
 if type(lock)=="boolean" then return lock; end
 return nil;
end
local function lock(token)
 local ok,state=pcall(lockState,token);
 if ok then return state; end
 return nil;
end
local function publicHeight(n)
 return {ok=true,z=n.z,rawHeight=n.rawHeight,gridSize=n.gridSize};
end
function readHeight(token,ctx)
 if not allowed(token,ctx,"height_read") then return no("authorization"); end
 local n,reason=native(token);
 if not n then return no(reason); end
 return publicHeight(n);
end
function explorationStatus(token,ctx)
 if not allowed(token,ctx,"exploration") then return no("authorization"); end
 if callback(ctx,"phase",token)~="exploration" then return no("phase"); end
 local locked=lock(token);
 if locked==nil then return no("lock_unavailable"); end
 if locked then return no("locked"); end
 -- Resultado local, nao uma autorizacao de projecao ou comando web.
 return {ok=true,allowed=true,locked=false};
end
local function movementAllowed(token,ctx)
 if not allowed(token,ctx,"height_write") or callback(ctx,"projectionReleased",token)~=true then return false; end
 local phase=callback(ctx,"phase",token);
 if phase=="exploration" then return explorationStatus(token,ctx).allowed==true; end
 if phase=="combat" then return callback(ctx,"turnAuthorized",token)==true and lock(token)==false; end
 return false;
end
function changeHeight(token,expectedZ,delta,ctx)
 if not integer(expectedZ) or (delta~=1 and delta~=-1) then return no("step"); end
 if not movementAllowed(token,ctx) then return no("authorization"); end
 local before,reason=native(token);
 if not before then return no(reason); end
 if before.z~=expectedZ then return no("stale"); end
 local desired=before.rawHeight+delta*before.gridSize;
 if not number(desired) then return no("bounds"); end
 -- Revalida no mesmo fluxo antes de alterar. A leitura da fonte nativa
 -- evita aceitar reenvio do degrau anterior quando a posicao ja mudou.
 if not movementAllowed(token,ctx) then return no("authorization"); end
 local current=native(token);
 if not current or current.node~=before.node or current.id~=before.id or current.gridSize~=before.gridSize or current.z~=before.z then
  return no("stale");
 end
 if not token.setHeight then return no("native"); end
 local wrote=pcall(token.setHeight,desired);
 -- Mesmo se a chamada falha, a API pode ter alterado estado antes do erro.
 if not wrote then return no("native_write_uncertain",true); end
 local after=native(token);
 if not after or after.node~=before.node or after.id~=before.id or after.gridSize~=before.gridSize or
   after.rawHeight~=desired or after.z~=expectedZ+delta then return no("native_readback_uncertain",true); end
 if not movementAllowed(token,ctx) then return no("authorization_changed",true); end
 return publicHeight(after);
end
