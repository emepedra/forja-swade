import {createClient} from './access-client.js';

export async function openTransport(settings) {
  if (!settings?.config?.projectId || !settings.config.databaseURL) throw Error('A conexão da mesa não foi configurada.');
  const mod=await import('../../../naval/sync.js');
  const sync=globalThis.ForjaNavalSync||Reflect.get(mod,'default');
  const session=await sync.connectAuth(settings), {auth,db,sdk,storage}=session;
  const verifiedPath=async path=>{const key=(await db.ref('forjaNaval/mediaKey').once('value')).val();if(!sync.validRoom(key)||!sync.validPortrait(path)||!path.startsWith('forjaNaval/'+key+'/'))throw Error('Retrato não pertence a esta mesa.');return path};
  // setPersistence não garante por si só que o usuário anteriormente conectado foi restaurado.
  await new Promise((yes,no)=>{let off;off=auth.onAuthStateChanged(()=>{queueMicrotask(()=>off?.());yes()},no)});
  const endpoint=new URL(settings.accessEndpoint||'/api/mesa-pirata/acesso',location.href).href;
  const client=createClient({endpoint,session});
  return {
    client,stamp:sdk.database.ServerValue.TIMESTAMP,user:()=>auth.currentUser,
    authChanged:f=>auth.onAuthStateChanged(f),logout:()=>auth.signOut(),
    ready(uid){const ref=db.ref('forjaNaval/access/'+uid);return new Promise((resolve,reject)=>{let timer;const done=()=>{clearTimeout(timer);ref.off('value',done);resolve()};timer=setTimeout(()=>{ref.off('value',done);reject(Error('Sem conexão com a mesa.'))},7000);ref.on('value',done,done)})},
    read:async path=>(await db.ref(path).once('value')).val(),
    watch(path,fn,bad){const ref=db.ref(path),cb=snap=>fn(snap.val());ref.on('value',cb,bad);return()=>ref.off('value',cb)},
    write:(path,value)=>db.ref(path).set(value),
    async uploadPortrait(file,{room,uid,draft=false,compressed=false}={}){
      const user=auth.currentUser;if(!user)throw Error('Entre novamente.');
      const blob=compressed?file:await sync.imageBlob(file);if(auth.currentUser!==user||blob.type!=='image/jpeg'||blob.size>1048576)throw Error('Imagem inválida ou sessão alterada.');
      let path;if(draft){if(!sync.validRoom(room)||user.uid!==uid)throw Error('Rascunho de outro perfil.');path='forjaNavalCore/'+room+'/'+uid+'/'+sync.roomId()+'.jpg'}else{const key=(await db.ref('forjaNaval/mediaKey').once('value')).val();if(!sync.validRoom(key))throw Error('Imagens ainda não foram configuradas para a mesa.');path='forjaNaval/'+key+'/'+sync.roomId()+'.jpg'}
      if(auth.currentUser!==user)throw Error('A sessão mudou.');
      const snap=await storage.ref(path).put(blob,{contentType:'image/jpeg',cacheControl:'private, max-age=3600'});
      if(auth.currentUser!==user||snap.metadata?.fullPath!==path)throw Error('O armazenamento não confirmou o retrato.');
      return path;
    },
    async readPortrait(path,{room,uid,draft=false}={}){
      const user=auth.currentUser;if(draft){if(user?.uid!==uid||!sync.validRoom(room)||!path.startsWith('forjaNavalCore/'+room+'/'+uid+'/')||!/^[a-f0-9]{32}\.jpg$/.test(path.split('/').at(-1)))throw Error('Retrato privado de outra ficha.')}else await verifiedPath(path);
      const bucket=settings.config.storageBucket;if(!user||typeof bucket!=='string'||! /^[a-zA-Z0-9._-]+$/.test(bucket))throw Error('Imagens ainda não foram configuradas.');
      const token=await user.getIdToken(),host=settings.emulator?'http://127.0.0.1:9199':'https://firebasestorage.googleapis.com';
      if(auth.currentUser!==user)throw Error('Sessão alterada.');
      const res=await fetch(host+'/v0/b/'+encodeURIComponent(bucket)+'/o/'+encodeURIComponent(path)+'?alt=media',{headers:{Authorization:'Firebase '+token},cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
      if(!res.ok||Number(res.headers.get('Content-Length')||0)>1048576)throw Error('O retrato não pôde ser carregado.');
      const blob=await res.blob();if(auth.currentUser!==user||blob.type!=='image/jpeg'||blob.size>1048576)throw Error('Retrato indisponível.');return blob;
    },
    async transaction(path,change){
      const ref=db.ref(path); let cb;
      try {
        // Uma transação com applyLocally=false não produz recibo otimista.
        await new Promise((ok,no)=>{cb=()=>ok();ref.on('value',cb,no)});
        const tx=await ref.transaction(change,undefined,false);return {committed:tx.committed,value:tx.snapshot.val()};
      }finally{if(cb) ref.off('value',cb)}
    },
    async profile(operation,id,params){
      const actions={rename:'renomear',deleteRevoked:'apagarPerfil'};
      if(operation==='resetPin')return client.reset(id);
      if(!Object.hasOwn(actions,operation))throw Error('Operação de perfil indisponível.');
      const current=auth.currentUser,token=await current?.getIdToken();if(!token||auth.currentUser!==current)throw Error('A sessão mudou.');
      // O construtor do client já verificou protocolo e origem deste mesmo endpoint.
      const res=await fetch(endpoint,{method:'POST',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',
        headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({acao:actions[operation],perfil:id,...(operation==='rename'?{nome:params?.name}:{})})});
      const v=await res.json();return {ok:res.ok&&v.ok===true,error:v.error};
    }
  };
}
