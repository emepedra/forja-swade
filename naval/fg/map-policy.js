(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.ForjaCoreMapPolicy=v})(globalThis,function(){
'use strict';
// O marcador monotônico é a barreira de autorização. Limpeza vem depois: mesmo que
// a conexão caia durante ela, Rules Core já negam leituras/escritas de mapa legado.
async function lockCoreMap({db,room,valid=()=>true}){
 if(!/^[a-f0-9]{32}$/.test(room)||!valid())throw Error('Sessão Core indisponível.');
 const marker=db.ref('forjaNaval/coreMapPolicy/'+room),base=db.ref('forjaNaval/actions/'+room);
 await marker.set(true);
 if((await marker.once('value')).val()!==true||!valid())throw Error('Política de mapa Core não confirmada.');
 const rows=(await base.once('value')).val()||{},clear={};
 if(!valid())throw Error('Sessão Core encerrada.');
 for(const [uid,row] of Object.entries(rows)){
  if(!uid||/[.#$\[\]/]/.test(uid)||typeof row!=='object'||row===null)continue;
  if(Object.hasOwn(row,'movement'))clear[uid+'/movement']=null;
  if(Object.hasOwn(row,'moveAsk'))clear[uid+'/moveAsk']=null;
 }
 if(Object.keys(clear).length)await base.update(clear);
 if(!valid())throw Error('Sessão Core encerrada.');
 return true;
}
return {lockCoreMap};
});
