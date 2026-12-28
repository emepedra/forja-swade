(function(root,factory){const m=factory(root);if(typeof module==='object'&&module.exports)module.exports=m;else root.ForjaNavalSync=m})(globalThis,function(root){
'use strict';

 // Link individual: credenciais ficam apenas na memoria temporaria; o fragmento nunca chega ao servidor.
 function parseAccessLink(input){
  try{
   const raw=String(input||'').trim();const fragment=raw.startsWith('#')?raw:new URL(raw).hash;
   if(/^#convite=[A-Za-z0-9_-]{43}$/.test(fragment))return {convite:fragment.slice(9)};
   if(!/^#acesso=[A-Za-z0-9_.-]{1,8192}$/.test(fragment))return null;
   const token=fragment.slice(8);
   if(!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token))return null;
   return {token};
  }catch{return null}
 }
 let incoming=null;
 if(root.location?.hash?.startsWith('#acesso=')||root.location?.hash?.startsWith('#convite=')){
  const fragment=root.location.hash;
  // Se o navegador impedir limpar a URL, nao efetue login automatico.
  try{root.history.replaceState(null,'',root.location.pathname+root.location.search);incoming=parseAccessLink(fragment)}catch{}
 }
 function takeAccessLink(){const link=incoming;incoming=null;return link}
 async function isLinkUser(user){if(!user)return false;try{const t=await user.getIdTokenResult();return t.signInProvider==='custom'&&t.claims.mesaPirataLink===true}catch{return false}}
 async function signInLink(auth,link,endpoint){
  if(!link)throw Error('Link inválido.');
  try{
   let token=link.token;
   if(link.convite){
    if(typeof endpoint!=='string'||!endpoint)throw Error('config');
    const u=new URL(endpoint,root.location.href);
    if(u.protocol!=='https:'&&!(u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))throw Error('endpoint');
    const r=await fetch(u.href,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({convite:link.convite}),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
    if(!r.ok)throw Error('convite');
    token=(await r.json()).token;if(typeof token!=='string'||!parseAccessLink('#acesso='+token))throw Error('token');
   }
   await auth.signInWithCustomToken(token);
  }catch{throw Error('O link não funcionou. Confira se ele ainda está válido.')}finally{link.token='';link.convite=''}
 }

const shipSlug=n=>String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80).replace(/-$/,'')||'navio';
const validPortrait=v=>typeof v==='string'&&/^forjaNaval\/[a-f0-9]{32}\/[a-f0-9]{32}\.jpg$/.test(v);
const validRoom=v=>typeof v==='string'&&/^[a-f0-9]{32}$/.test(v);
function roomId(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')}
const clone=v=>JSON.parse(JSON.stringify(v));
const normalize=(M,v)=>({ship:{...M.initial(),...(v?.ship||{}),upgrades:v?.ship?.upgrades||{},npcs:v?.ship?.npcs||{}},players:v?.players||{},unlocks:v?.unlocks||{}});
function localStore(M,storage,uid,key='forja-naval-local-v1'){
 const listeners=new Set();let current=normalize(M,null);
 function read(){try{let v=storage.getItem(key);if(v)current=normalize(M,JSON.parse(v))}catch{}return clone(current)}
 function write(v){storage.setItem(key,JSON.stringify(v));current=v;notify()}
 function notify(){let v=read();for(let fn of listeners)fn(v,true)}
 function changed(e){if(e.key===key)notify()}
 root.addEventListener?.('storage',changed);
 return {uid,mode:'local',read,subscribe(fn){listeners.add(fn);fn(read(),true);return()=>listeners.delete(fn)},close(){root.removeEventListener?.('storage',changed);listeners.clear()},
 async change(fn){let v=read();if(fn(v.ship,v.players)===false)return false;write(v);return true},
 async publish(p){let v=read();v.players[uid]=M.serializePlayer(p);write(v);return true},
 async unlink(){let v=read();delete v.players[uid];write(v);return true},
 async upload(blob){return new Promise((res,rej)=>{let reader=new FileReader();reader.onload=()=>res(reader.result);reader.onerror=rej;reader.readAsDataURL(blob)})}};
}
let sdkPromise;
function loadSDK(){if(root.firebase?.storage)return Promise.resolve(root.firebase);if(sdkPromise)return sdkPromise;sdkPromise=(async()=>{for(let n of ['app','auth','database','storage'])await new Promise((resolve,reject)=>{let s=document.createElement('script');s.src='/naval/vendor/firebase-'+n+'-compat.js';s.onload=resolve;s.onerror=()=>reject(Error('SDK Firebase não encontrado. Execute a preparação de hospedagem.'));document.head.append(s)});return root.firebase})();return sdkPromise}
const resolveAuthDomain=(configured,host)=>host==='mesa-pirata-agghhhh.web.app' ? host : configured;
const authMode=(ua='',platform='',touchPoints=0)=>/iPhone|iPad|iPod|Android/i.test(ua)||(platform==='MacIntel'&&touchPoints>1)?'redirect':'popup';
async function connectAuth(settings){
 let sdk=await loadSDK(),cfg=settings.config;if(!cfg?.projectId||!cfg?.databaseURL)throw Error('Configure o projeto Firebase antes de conectar.');
 const em=settings.emulator;if(em&&!['localhost','127.0.0.1'].includes(location.hostname))throw Error('Emulador permitido apenas localmente.');
 let app=sdk.apps.find(a=>a.name==='forja-naval')||sdk.initializeApp({...cfg,authDomain:resolveAuthDomain(cfg.authDomain,location.hostname)},'forja-naval'),auth=app.auth(),db=app.database(),storage=app.storage();
 if(em&&!root.__forjaEmulators){auth.useEmulator('http://127.0.0.1:9099',{disableWarnings:true});db.useEmulator('127.0.0.1',9000);storage.useEmulator('127.0.0.1',9199);root.__forjaEmulators=true}
 await auth.setPersistence(sdk.auth.Auth.Persistence.LOCAL);return {sdk,app,auth,db,storage}
}
async function firebaseStore(M,settings,id,{create=false,draft=null}={}){
 if(!validRoom(id))throw Error('Convite inválido.');
 const {auth,db,storage}=await connectAuth(settings);let user=auth.currentUser;if(!await isLinkUser(user))throw Error('Entre com seu perfil da mesa.');
 let uid=user.uid;
 const base=db.ref('forjaNaval/rooms/'+id),shipRef=base.child('ship'),playerRef=base.child('players/'+uid);
 if(create){let init=normalize(M,{ship:draft}).ship;init.portrait='';for(let v of Object.values(init.npcs))v.portrait='';let tx=await shipRef.transaction(old=>old===null?init:undefined);if(!tx.committed)throw Error('Sala já existe; gere outro convite.')}
 let snap=await base.once('value');if(!snap.child('ship').exists())throw Error('Navio não encontrado. Confira o convite.');
 let current=normalize(M,snap.val()),connected=false,closed=false,listeners=new Set();
 function notify(){if(!closed)for(let f of listeners)f(clone(current),connected)}
 const onValue=s=>{current=normalize(M,s.val());notify()},onConn=s=>{connected=s.val()===true;notify()},conn=db.ref('.info/connected');
 base.on('value',onValue,e=>{connected=false;notify();console.error('Forja Naval: ',e.message)});conn.on('value',onConn);
 function requireOnline(){if(closed||!connected)throw Error('Sem conexão. Aguarde antes de editar o navio compartilhado.')}
 const cardRef=who=>base.child('players/'+(who||uid));
 return {uid,mode:'firebase',id,db,stamp:root.firebase.database.ServerValue.TIMESTAMP,read:()=>clone(current),subscribe(f){listeners.add(f);f(clone(current),connected);return()=>listeners.delete(f)},close(){closed=true;base.off('value',onValue);conn.off('value',onConn);listeners.clear()},
 async change(fn){requireOnline();let tx=await shipRef.transaction(v=>{if(!v)return;let s=normalize(M,{ship:v}).ship;if(fn(s,current.players)===false)return;return s},undefined,false);return tx.committed},
 async publish(p){requireOnline();await playerRef.set(M.serializePlayer(p));return true},
 async publishProfile(p,who){requireOnline();return publishProfile(M,cardRef(who),p)},
 async changeResources(what,who){requireOnline();return recursos().change(cardRef(who),what)},
 // Igual, mas devolve o cartao de antes e o de depois, para quem oferece desfazer.
 async tradeResources(what,who){requireOnline();return recursos().trade(cardRef(who),what)},
 async unlink(){requireOnline();await playerRef.remove();return true},
 async upload(blob){requireOnline();let media=(await db.ref('forjaNaval/mediaKey').once('value')).val();if(!validRoom(media))throw Error('Imagens ainda não configuradas para a mesa.');let path='forjaNaval/'+media+'/'+roomId()+'.jpg';let ref=storage.ref(path);await ref.put(blob,{contentType:'image/jpeg',cacheControl:'private, max-age=3600'});return ref.getDownloadURL()},
 async uploadPortrait(blob){
  requireOnline();const media=(await db.ref('forjaNaval/mediaKey').once('value')).val();if(!validRoom(media))throw Error('Imagens ainda não configuradas para a mesa.');
  if(!blob||blob.type!=='image/jpeg'||blob.size>1024*1024)throw Error('Imagem inválida.');
  const path='forjaNaval/'+media+'/'+roomId()+'.jpg',ref=storage.ref(path);await ref.put(blob,{contentType:'image/jpeg',cacheControl:'private, max-age=3600'});return path;
 },
 async readPortrait(path){
  requireOnline();if(!validPortrait(path))throw Error('Retrato inválido.');
  const media=(await db.ref('forjaNaval/mediaKey').once('value')).val();if(!validRoom(media)||!path.startsWith('forjaNaval/'+media+'/'))throw Error('Retrato de outra mesa.');
  const user=auth.currentUser;if(!user||user.uid!==uid)throw Error('Sessão indisponível.');
  const bucket=settings.config.storageBucket;if(typeof bucket!=='string'||! /^[a-zA-Z0-9._-]+$/.test(bucket))throw Error('Imagens ainda não configuradas para a mesa.');
  const token=await user.getIdToken(),host=settings.emulator?'http://127.0.0.1:9199':'https://firebasestorage.googleapis.com';
  if(closed||auth.currentUser?.uid!==uid)throw Error('Sessão alterada.');
  const r=await fetch(host+'/v0/b/'+encodeURIComponent(bucket)+'/o/'+encodeURIComponent(path)+'?alt=media',{headers:{Authorization:'Firebase '+token},cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
  if(!r.ok||Number(r.headers.get('Content-Length')||0)>1024*1024)throw Error('Não foi possível carregar o retrato.');
  const blob=await r.blob();if(closed||auth.currentUser?.uid!==uid||blob.type!=='image/jpeg'||blob.size>1024*1024)throw Error('Retrato indisponível.');return blob;
 }};
}
// Ferimentos e recursos entram como mudanca sobre o total atual do banco, nunca como total copiado de um aparelho.
const recursos=()=>typeof require==='function'&&typeof module==='object'?require('./recursos.js'):root.ForjaRecursos;
const adjustWounds=(playerRef,delta)=>recursos().change(playerRef,{add:{wounds:delta}}).then(c=>c.wounds),setWounds=(playerRef,total)=>recursos().change(playerRef,{set:{wounds:total}}).then(c=>c.wounds);
// Atualiza nome, riqueza, limite e retrato sem tocar nos recursos que ja estao na mesa. Os que faltam comecam pelo valor da ficha.
async function publishProfile(M,playerRef,p){let n=M.serializePlayer(p),tx=await playerRef.transaction(old=>{let v=old?{...old,...n,wounds:Math.min(old.wounds,n.maxWounds)}:n;return p.play?{...v,play:{...p.play,...old?.play}}:v},undefined,false);if(!tx.committed)throw Error('A ficha não foi gravada.');return tx.snapshot.val()}
async function imageBlob(file){if(!file||!/^image\/(jpeg|png|webp|gif)$/.test(file.type)||file.size>12*1024*1024)throw Error('Escolha JPEG, PNG, WebP ou GIF de até 12 MB.');let obj=URL.createObjectURL(file);
 try{let i=new Image();await new Promise((r,j)=>{i.onload=r;i.onerror=()=>j(Error('Imagem inválida'));i.src=obj});let ratio=Math.min(1,640/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(i.width*ratio));c.height=Math.max(1,Math.round(i.height*ratio));let ctx=c.getContext('2d');ctx.fillStyle='#0d1822';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(i,0,0,c.width,c.height);let b=await new Promise(r=>c.toBlob(r,'image/jpeg',.82));if(!b||b.size>1024*1024)throw Error('Não foi possível compactar a imagem.');return b}finally{URL.revokeObjectURL(obj)}
}
return {validPortrait,parseAccessLink,takeAccessLink,isLinkUser,signInLink,validRoom,roomId,localStore,firebaseStore,imageBlob,normalize,connectAuth,shipSlug,resolveAuthDomain,authMode,adjustWounds,setWounds,publishProfile};
});
