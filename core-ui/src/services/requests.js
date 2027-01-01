import {rulesAction} from './domain.js';
import {actions,guid,values} from './projections.js';
export const fail=error=>({ok:false,error}),success=data=>({ok:true,data});
const uncertain=()=>({...fail('Sem confirmação do Fantasy Grounds. Confira a mesa antes de tentar outra ação.'),pending:true});
// A ponte desistiu da entrega: o FG pode ou não ter executado, mas nada mais chega. Encerra a espera e a decisão volta ao jogador.
const lost=()=>fail('O Fantasy Grounds não confirmou esta ação. Confira na mesa se ela aconteceu antes de repetir.');
export function ackChannel({t,path,receipt,send,valid,timeout,disconnectPaths=[]}){
 return new Promise(resolve=>{
  let ended=false,sent=false,stops=[],timer;
  const finish=r=>{if(ended)return;ended=true;clearTimeout(timer);for(const stop of stops.splice(0))stop();resolve(r)};
  const observe=(p,fn)=>{const off=t.watch(p,fn,()=>finish(sent?uncertain():fail('Não foi possível observar o recibo.')));if(ended)off();else stops.push(off)};
  const pending=()=>finish(uncertain());
  timer=setTimeout(pending,timeout);
  observe(path,v=>{if(!valid())return pending();const res=receipt(v);if(res)finish(res)});
  for(const [p,accepted] of disconnectPaths)observe(p,v=>{if(!accepted(v))pending()});
  Promise.resolve().then(async()=>{if(ended||!valid())return pending();sent=true;try{await send()}catch(e){finish(e?.uncertain?uncertain():fail(e?.message||'O pedido não foi aceito.'))}});
 });
}
// A resolução já pertence ao recibo privado. Projeta somente os campos públicos.
function actionReceipt(requestId, done){
 const {id:commandId,sessionId,roll}=done;
 const receipt={requestId,commandId,sessionId};
 if(Number.isSafeInteger(roll?.total)&&Math.abs(roll.total)<=99999){
  if(roll.damage===roll.total)receipt.roll={total:roll.total,damage:roll.damage};
  else if(['failure','success','raise','unknown'].includes(roll.outcome))receipt.roll={total:roll.total,outcome:roll.outcome};
 }
 return success(receipt);
}
export async function sendAction({ctx:c,t,kind,p,timeout,requestId,bridge,storage,fingerprint}){
 const [state,scene,online,b]=await Promise.all([t.read(c.a+'/state'),t.read(c.r+'/scene'),t.read('.info/connected'),bridge(t,c)]);
 if(!b.connected||p.sessionId!=null&&p.sessionId!==b.sessionId)return fail('Sem sinal recente da mesma sessão do Fantasy Grounds.');
 if(!storage||typeof requestId!=='string'||!requestId||requestId.length>128)return fail('Não foi possível registrar o pedido neste aparelho.');
 const slot='mesa-pirata-core:acao:'+c.room+':'+c.uid,recordKey=slot+':'+requestId,old=JSON.parse(storage.getItem(recordKey)||'null'),lane=JSON.parse(storage.getItem(slot)||'null');
 const reconcile=j=>{
  const done=state?.done;
  if(j.sessionId!==b.sessionId||done?.id!==j.id||done.sessionId!==b.sessionId)return uncertain();
  if(done.code==='perdida')return lost();
  return done.code==='ok'?actionReceipt(j.requestId,done):fail(rulesAction.ANSWERS[done.code]||'Ação recusada no Fantasy Grounds.');
 };
 if(old)return old.fingerprint!==fingerprint?fail('Identidade de pedido já usada.'):old.result||reconcile(old);
 // Barrada antes do envio não é pendente: se fosse, consultar depois a enviaria sem um novo clique.
 if(lane?.sessionId===b.sessionId&&!(state?.done?.id===lane.id&&state.done.sessionId===lane.sessionId))return fail('A ação anterior ainda espera o Fantasy Grounds. Esta não foi enviada.');
 if(!online||!c.valid())return fail('Sem conexão com a mesa.');
 const rows=values(scene?.list),me=rows.find(x=>x.uid===c.uid),active=rows.filter(x=>x.turn);
 const turn=active.length===1?scene.round+':'+active[0].id:null;
 if(p.turnId!=null&&p.turnId!==turn)return fail('O turno mudou. Confira o mapa.');
 let act, target;
 if(kind==='endTurn'){
  if(!me?.turn||!turn||p.turnId!==turn)return fail('O turno não é mais seu.');
  act=values(state?.acts).find(a=>a.kind==='t'&&a.item==='pass-'+scene.round);target='-';
 }else{
  act=actions(state,scene,c.uid).find(a=>a.id===p.id);
  if(p.targetId!=null&&(!act?.targets.some(x=>x.id===p.targetId)))return fail('Alvo indisponível.');
  target=p.targetId||(rulesAction.SPECIAL.includes(act?.kind)||act?.kind==='d'?'-':'x');
 }
 if(!act)return fail('Esta ação não está disponível no Fantasy Grounds.');
 const id=guid().slice(0,8),q={id,sessionId:b.sessionId,kind:act.kind,item:act.item,target,at:t.stamp};
 if(!rulesAction.valid(q))return fail('Pedido de ação inválido.');
 const record={requestId,id,fingerprint,sessionId:b.sessionId};storage.setItem(recordKey,JSON.stringify(record));storage.setItem(slot,JSON.stringify(record));
 let result=await ackChannel({t,path:c.a+'/state',valid:c.valid,timeout,send:async()=>{const live=await bridge(t,c);if(!live.connected||live.sessionId!==b.sessionId||!c.valid())throw Error('A sessão do FG mudou antes do envio.');await t.write(c.a+'/ask',q)},disconnectPaths:[['.info/connected',v=>v===true],[c.r+'/bridge',v=>v?.sessionId===b.sessionId],['forjaNaval/campaignRoom',v=>v===c.room]],
 receipt:st=>st?.done?.id!==id||st.done.sessionId!==b.sessionId?null:st.done.code==='ok'?actionReceipt(requestId,st.done):st.done.code==='perdida'?lost():fail(rulesAction.ANSWERS[st.done.code]||'A ação foi recusada pelo Fantasy Grounds.')});
 if(result.ok){const live=await bridge(t,c);if(!live.connected||live.sessionId!==b.sessionId||!c.valid())result=uncertain()}
 if(!result.pending){storage.setItem(recordKey,JSON.stringify({...record,result}));if(JSON.parse(storage.getItem(slot)||'null')?.id===id)storage.removeItem(slot)}return result;
}
