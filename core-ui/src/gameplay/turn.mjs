import { context, mapView, marker, permission, samePoint, step } from './map.mjs';

const ledgers=new WeakMap(), cooldowns=new WeakMap();
const stop=message=>{throw new Error(message)};
const msg=e=>e instanceof Error?e.message:'Comando indisponível.';
const aborted='Execução interrompida. Confira a posição confirmada antes de replanejar.';
// O mesmo adaptador sobrevive à navegação. Um ACK perdido não vira outro comando ao reabrir a tela.
function ledger(api){if(!ledgers.has(api))ledgers.set(api,new Map());return ledgers.get(api);}
export function createTurnRunner({api,getLatest,event=()=>{},wait=ms=>new Promise(r=>setTimeout(r,ms)),
  id=()=>globalThis.crypto.randomUUID(),scope=''}) {
  const sent=ledger(api);
  if(!cooldowns.has(api))cooldowns.set(api,new Map());
  const cadence=cooldowns.get(api);
  let active=null;
  const emit=(run,state,extra={})=>{if(active===run&&!run.cancelled)event({state,index:run.index,...extra});};
  function cancel(){
    const r=active;if(!r||r.cancelled)return false;r.cancelled=true;r.release();
    if(r.answer){r.answer(false);r.answer=null;}return true;
  }
  function confirm(){
    const r=active;if(!r||r.cancelled||!r.answer)return false;
    const answer=r.answer;r.answer=null;answer(true);return true;
  }
  function valid(run,m,kind){
    if(active!==run||run.cancelled)stop(aborted);
    if(!m||context(m)!==run.context)stop('A sessão, a peça ou o turno mudou. Refaça o plano.');
    const reason=permission(m,kind);if(reason)stop(reason);
  }
  async function bounded(run,promise){
    const res=await Promise.race([promise,run.stopped]);if(run.cancelled)stop(aborted);return res;
  }
  async function refresh(run,kind){
    valid(run,getLatest(),kind);
    const response=await bounded(run,api.query('map'));
    if(response?.ok!==true||response.pending)stop(response?.error||'Não foi possível verificar o mapa atual.');
    const m=mapView(response.data);
    valid(run,getLatest(),kind);valid(run,m,kind);return m;
  }
  function observe(m){
    if(!active)return;
    try{valid(active,m,active.kind);}
    catch{cancel();}
  }
  async function run(initial,plan){
    if(active)return {ok:false,error:'Já existe um comando em execução.'};
    if(!Array.isArray(plan)||!plan.length)return {ok:false,error:'Plano vazio.'};
    if(plan.some(s=>s?.kind==='endTurn')&&plan.length!==1)return {ok:false,error:'Encerre o turno separadamente.'};
    const r={index:0,kind:plan[0]?.kind,context:context(initial),cancelled:false};
    r.stopped=new Promise(resolve=>{r.release=resolve});active=r;
    let expected=initial.me;
    const slot=JSON.stringify([scope,r.context]);
    try {
      // A cadência vale também para dois cliques independentes no modo Agir!.
      const now=performance.now();
      for(const [key,until] of cadence)if(until<=now)cadence.delete(key);
      if(cadence.has(slot)){emit(r,'interval');await bounded(r,wait(Math.ceil(cadence.get(slot)-now)));}
      for (let i=0;i<plan.length;i++){
        r.index=i;const item=plan[i];r.kind=item?.kind;
        if(!['move','action','endTurn'].includes(r.kind))stop('Comando desconhecido.');
        let m=await refresh(r,r.kind);
        const guard=sent.get(slot);
        if(guard?.ended)stop('Encerramento deste turno já confirmado.');
        if(guard){
          // O ID deve vir de uma confirmação correlacionada, nunca de uma simples escrita no banco.
          if(!guard.inFlight&&m.lastConfirmedRequestId===guard.requestId){
            if(guard.kind==='endTurn')sent.set(slot,{ended:true});else sent.delete(slot);
            stop('Comando anterior confirmado. Revise o estado antes de agir novamente.');
          }
          stop('Aguardando confirmação do comando anterior. Não foi reenviado.');
        }
        if(!samePoint(m.me,expected))stop('Sua posição mudou. Refaça o plano.');
        let payload;
        if(item.kind==='move'){
          const next=step(m,m.me,item.direction);
          if(!samePoint(item.from,next.from)||!samePoint(item.to,next.to))stop('A rota não corresponde à posição atual.');
          payload={from:next.from,to:next.to};
        } else if(item.kind==='action'){
          const action=marker(m,item.id,item.targetId);
          const answer=new Promise(resolve=>{r.answer=resolve});
          emit(r,'confirm',{action});
          if(!await bounded(r,answer))stop(aborted);
          m=await refresh(r,r.kind);marker(m,item.id,item.targetId);
          if(!samePoint(m.me,expected))stop('Sua posição mudou antes da confirmação.');
          payload={id:action.id,...(action.targetId?{targetId:action.targetId}:{})};
        } else payload={};
        payload.sessionId=m.sessionId;
        if(m.mapId)payload.mapId=m.mapId;
        if(m.combat)payload.turnId=m.turnId;
        valid(r,getLatest(),r.kind);
        if(sent.has(slot))stop('Já existe um comando aguardando confirmação.');
        const requestId=id();payload.requestId=requestId;
        const guardNew={requestId,inFlight:true,kind:r.kind};sent.set(slot,guardNew);
        emit(r,'sending',{kind:r.kind});
        // Mesmo se a tela fechar, o ACK pode chegar depois; guardamos a situação sem repetir o envio.
        const delivery=Promise.resolve().then(()=>{
          if(r.cancelled){sent.delete(slot);stop(aborted);}
          return api.command(item.kind,payload);
        }).then(result=>{
          guardNew.inFlight=false;
          if(result?.pending===true||typeof result?.ok!=='boolean'||(result.data?.requestId!=null&&result.data.requestId!==requestId))
            stop('Resultado não confirmado. O comando não será repetido.');
          if(result.ok!==true){sent.delete(slot);stop(result.error||'O comando foi recusado.');}
          // A escrita aceita pelo serviço não é ACK. Exigimos o ID exato e, quando
          // presentes no recibo, as provas de sessão/turno/mapa e posição esperadas.
          const proof=result.data;
          if(proof?.requestId!==requestId||
            ['sessionId','turnId','mapId'].some(key=>Object.hasOwn(proof,key)&&proof[key]!==payload[key])||
            (item.kind==='move'&&Object.hasOwn(proof,'position')&&!samePoint(proof.position,payload.to)))
            stop('Resultado não confirmado. O comando não será repetido.');
          if(item.kind==='endTurn')sent.set(slot,{ended:true});else {sent.delete(slot);cadence.set(slot,performance.now()+200);}
          return result;
        },e=>{guardNew.inFlight=false;throw e});
        await bounded(r,delivery);
        if(item.kind==='move')expected=item.to;
        emit(r,'ack',{kind:item.kind});
        if(i+1<plan.length){
          emit(r,'interval');await bounded(r,wait(200));
        }
      }
      return {ok:true};
    }catch(e){return {ok:false,error:msg(e)};}
    finally{r.answer=null;if(active===r)active=null;}
  }
  return {run,confirm,cancel,observe};
}
