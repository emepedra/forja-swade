'use strict';
const C=require('./contract.cjs');
const {createThrottle,originSet}=require('./http-utils.cjs');
function handler({services,origins,allow=createThrottle({perSource:80,globalLimit:200}),allowPassword=createThrottle({perSource:8,globalLimit:45})}){
 return async(req,res)=>{
  res.set('Cache-Control','no-store, max-age=0');res.set('Pragma','no-cache');res.set('X-Content-Type-Options','nosniff');res.set('Vary','Origin');
  const origin=req.get('origin');
  if(origin&&!origins.has(origin))return res.status(403).json({error:'request_denied'});
  if(origin){res.set('Access-Control-Allow-Origin',origin);res.set('Access-Control-Allow-Methods','GET, POST, OPTIONS');res.set('Access-Control-Allow-Headers','Content-Type, Authorization')}
  if(req.method==='OPTIONS')return res.status(204).end();
  if(!['GET','POST'].includes(req.method))return res.status(405).json({error:'method_not_allowed'});
  if(!allow(req.ip))return res.status(429).json({error:'try_later'});
  try{
   if(req.method==='GET')return res.status(200).json({perfis:C.publicProfiles(await services.readDirectory())});
   if(!req.is('application/json')||Number(req.get('content-length')||0)>1024||req.rawBody?.length>1024||!req.body||typeof req.body!=='object'||Array.isArray(req.body))return res.status(400).json({error:'invalid_request'});
   const {acao,...body}=req.body;
   if(typeof acao!=='string'||!['login','criar','proteger','alterarSenhaMestre','renomear','resetar','apagarPerfil'].includes(acao))return res.status(400).json({error:'invalid_request'});
   if(((acao==='login'&&(body.perfil==='mestre'||typeof body.senha==='string'))||acao==='proteger'||acao==='alterarSenhaMestre')&&!allowPassword((req.ip||'unknown')+'|'+String(acao==='alterarSenhaMestre'?'mestre':body.perfil||acao)))return res.status(429).json({error:'try_later'});
   let result;
   if(acao==='login')result=await C.login(body,services);
   else if(acao==='criar')result=await C.createPlayer(body,services);
   else{
    const header=req.get('authorization')||'';
    if(!/^Bearer [A-Za-z0-9_.-]{1,16000}$/.test(header))return res.status(403).json({error:'request_denied'});
    let u;try{u=await services.verifyIdentity(header.slice(7))}catch{return res.status(403).json({error:'request_denied'})}
    if(acao==='proteger')result=await C.protect(body,u,services);
    else if(acao==='alterarSenhaMestre')result=await C.alterMasterPassword(body,u,services);
    else if(acao==='renomear')result=await C.rename(body,u,services);
    else if(acao==='apagarPerfil')result=await C.deleteProfile(body,u,services);
    else result=await C.resetPassword(body,u,services);
   }
   const {status,...payload}=result;return res.status(status).json(payload);
  }catch{return res.status(503).json({error:'try_later'})}
 }
}
module.exports={handler,originSet};
