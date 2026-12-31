// Cliente puro de naval/room-access.js, isolado para não empacotar o login antigo. Paridade verificada em teste.
const root=globalThis;
const profileId=/^mp-link-[a-f0-9]{32}$/;
const validName=n=>typeof n==='string'&&n.trim().length>=1&&n.trim().length<=80&&!/[\x00-\x1f\x7f]/.test(n);
const validPassword=p=>typeof p==='string'&&/^\d{4}$/.test(p);
export function createClient({endpoint,session,fetcher=root.fetch}){
 const u=new URL(endpoint||'/api/mesa-pirata/acesso',root.location?.href||'https://mesa-pirata-agghhhh.web.app/');
 if(u.protocol!=='https:'&&!(u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))throw Error('endpoint');
 if(['http:','https:'].includes(root.location?.protocol)&&u.origin!==root.location.origin){const local=['localhost','127.0.0.1'];if(!local.includes(root.location.hostname)||!local.includes(u.hostname))throw Error('cross-origin endpoint')}
 if(u.username||u.password||u.search||u.hash)throw Error('endpoint');
 async function call(body,authenticated=false){
  const headers={Accept:'application/json'};if(body)headers['Content-Type']='application/json';
  try{
   if(authenticated){const user=session?.auth?.currentUser;if(!user)return{ok:false,error:'request_denied'};headers.Authorization='Bearer '+await user.getIdToken();}
   const r=await fetcher(u.href,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
   const data=await r.json();if(!data||typeof data!=='object')return{ok:false,error:'try_later'};
   return {...data,ok:r.ok};
  }catch{return {ok:false,error:'try_later'}}
 }
 async function sign(result){
  if(!result.ok)return result;
  if(typeof result.token!=='string'||result.token.length>8192||!/^[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+$/.test(result.token))return{ok:false,error:'try_later'};
  try{await session.auth.signInWithCustomToken(result.token);return{ok:true}}catch{return{ok:false,error:'try_later'}}finally{result.token=''}
 }
 return {
  async list(){const r=await call(null);if(!r.ok||!Array.isArray(r.perfis))return{ok:false,error:r.error||'try_later'};const seen=new Set();return {ok:true,perfis:r.perfis.filter(p=>p&&validName(p.name)&&(p.id==='mestre'||profileId.test(p.id))&&!seen.has(p.id)&&seen.add(p.id))};},
  async login(perfil,senha){if(perfil!=='mestre'&&!profileId.test(perfil))return{ok:false,error:'invalid_request'};const body={acao:'login',perfil,...(senha===undefined?{}:{senha})};try{return await sign(await call(body))}finally{body.senha=''}},
  async create(nome){if(!validName(nome))return{ok:false,error:'invalid_name'};return sign(await call({acao:'criar',nome:nome.trim()}))},
  async protect(senha,senhaAtual){if(!validPassword(senha))return{ok:false,error:'invalid_password'};const body={acao:'proteger',senha,...(senhaAtual?{senhaAtual}:{})};try{return await call(body,true)}finally{body.senha='';body.senhaAtual=''}},
  async alterMaster(senha,senhaAtual){if(!validPassword(senha)||!validPassword(senhaAtual))return{ok:false,error:'invalid_password'};const body={acao:'alterarSenhaMestre',senha,senhaAtual};try{return await call(body,true)}finally{body.senha='';body.senhaAtual=''}},
  async reset(perfil){if(!profileId.test(perfil))return{ok:false,error:'invalid_request'};return call({acao:'resetar',perfil},true)}
 };
}
