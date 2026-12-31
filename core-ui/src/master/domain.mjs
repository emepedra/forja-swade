// A tela prepara intenções; nem mesmo o mestre confirma uma mudança em nome da ponte.
export const list = v => Array.isArray(v) ? v : [];
export function requireThat(condition,message){ if(!condition) throw new Error(message); }
export const has = (source,cap) => source?.capabilities?.[cap] === true;
export const byId = (items,id) => typeof id==='string' && id.length>0 && list(items).find(i=>i?.id===id);
export const pendingRequest = r => r?.status === 'pending' || r?.status === 'pendente';
const asMaster = (room,session,cap) => requireThat(session?.role === 'master' && has(room,cap),'Este comando não está disponível para esta sessão.');
export function verdict(result){
 if(result?.pending === true) return {state:'pending',text:'Aguardando confirmação. Não repita o comando até conferir o resultado na mesa.'};
 if(result?.ok !== true) return {state:'error',text:typeof result?.error === 'string' ? result.error : 'Não foi possível confirmar a operação.'};
 return {state:'done',text:'Operação confirmada.'};
}
export function decisionCommand(room,id,approve,session){
 asMaster(room,session,'decideShipRequest');
 requireThat(pendingRequest(byId(room.requests,id)) && typeof approve==='boolean','Este pedido não está mais pendente.');
 return {kind:'decideShipRequest',payload:{requestId:id,approve}};
}
// O serviço declara quais campos são graváveis. Em particular, zero não significa “sem valor”.
export function parseField(f,raw){
 requireThat(f && typeof f.id==='string' && !['__proto__','prototype','constructor'].includes(f.id),'Campo inválido.');
 if(f.type==='boolean'){requireThat([true,false,'true','false'].includes(raw),'Escolha sim ou não.');return raw===true || raw==='true';}
 if(f.type==='select'){
  requireThat(list(f.options).some(o=>(typeof o==='object'?o.value:o)===raw),'Escolha uma opção disponível.');return raw;
 }
 if(f.type==='number'){
  requireThat(raw!==null && raw!==undefined && String(raw).trim()!=='','Informe um número.');
  const value=Number(raw);requireThat(Number.isFinite(value) && (f.min==null || value>=f.min) && (f.max==null || value<=f.max) && (!f.integer || Number.isInteger(value)),'Número fora dos limites permitidos.');return value;
 }
 requireThat((!f.type || f.type==='text') && typeof raw==='string' && (!f.required || raw.trim()) && (f.maxLength==null || raw.length<=f.maxLength),'Confira o valor informado.');return raw.trim();
}
export function fieldParams(fields,values){
 return Object.fromEntries(list(fields).filter(f=>f.required || (values[f.id]!==undefined && values[f.id]!=='')).map(f=>[f.id,parseField(f,values[f.id])]));
}
export function editCommand(room,kind,detail,id,value,session){
 asMaster(room,session,'masterEdit');requireThat(['character','ship'].includes(kind) && !!detail?.id,'Detalhe indisponível.');
 const field=byId(detail.editableFields,id);requireThat(field,'Campo indisponível para edição.');return {kind:'masterEdit',payload:{kind,id:detail.id,patch:{[id]:parseField(field,value)},...(detail.revision!=null?{revision:detail.revision}:{})}};
}
export function releaseCommand(room,detail,id,value,session){
 asMaster(room,session,'masterRelease');
 const feature=byId(detail?.releases,id);requireThat(detail?.id && feature && feature.enabled!==false && typeof feature.value==='boolean' && typeof value==='boolean' && value!==feature.value,'Liberação indisponível ou já alterada.');
 return {kind:'masterRelease',payload:{characterId:detail.id,feature:id,value}};
}
export function profileCommand(room,id,operation,params,session){
 asMaster(room,session,'manageProfile');const profile=[...list(room.profiles),...list(room.players)].find(p=>(p.profileId||p.id)===id);
 const op=byId(profile?.profileOperations,operation);requireThat(op && op.enabled!==false,'Operação de acesso não disponível.');
 return {kind:'manageProfile',payload:{operation,profileId:id,params:fieldParams(op.fields,params)}};
}
export function tableCommand(room,id,params,session){
 const action=byId(room?.commands,id);
 requireThat(session?.role==='master' && action?.enabled===true,'Controle da mesa indisponível.');
 return {kind:'masterCommand',payload:{kind:id,params:{...fieldParams(action.fields,params),...(room.turnId!=null?{turnId:room.turnId}:{})}}};
}
