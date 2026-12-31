import {createClient} from './access-client.js';

export async function openTransport(settings) {
  if (!settings?.config?.projectId || !settings.config.databaseURL) throw Error('A conexão da mesa não foi configurada.');
  const mod=await import('../../../naval/sync.js');
  const sync=globalThis.ForjaNavalSync||Reflect.get(mod,'default');
  const session=await sync.connectAuth(settings), {auth,db,sdk}=session;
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
