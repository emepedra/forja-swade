import {list,byId,has,pendingRequest,fieldParams,requireThat,navalGuard,navalVersion} from '../master/domain.mjs';
const player = s => s?.role==='player' && !!s.profileId;
const ownPending = (ship,session) => list(ship?.requests).some(r=>pendingRequest(r) && (!r.profileId || r.profileId===session?.profileId));
export function roleOption(ship,role,session){
 const occ=role?.occupant, mine=!!role?.id && (ship?.myRoleId===role.id || (occ?.kind==='player' && !!occ.id && occ.id===session?.profileId));
 const replaceable=!occ || occ.kind==='npc';
 const enabled=Boolean(ship?.membershipKnown===true && navalVersion(ship) && ship?.id && role?.id && player(session) && has(ship,'selectRole') && !mine && replaceable);
 const label=mine?'Sua função':!occ?'Vaga livre':occ.kind==='npc'?'NPC: '+(occ.name||'tripulante'):occ.kind==='player'?'Jogador: '+(occ.name||'ocupada'):'Ocupação não identificada';
 return {enabled,label,mine};
}
// A exclusividade só pode ser garantida pela transação no servidor. Não há escrita local de tripulantes.
export function roleCommand(ship,id,session){
 const role=byId(ship?.roles,id);requireThat(role && roleOption(ship,role,session).enabled,'Esta função não pode ser escolhida.');
 return {kind:'selectRole',payload:{shipId:ship.id,roleId:id,...navalGuard(ship)}};
}
export function canRequest(ship,session){return player(session) && ship?.membershipKnown===true && navalVersion(ship) && has(ship,'requestShip') && !ownPending(ship,session);}
export function boardingCommand(ship,id,session){
 requireThat(canRequest(ship,session) && id!==ship.id && byId(ship.eligibleShips,id),'Navio indisponível ou solicitação já pendente.');
 return {kind:'requestShip',payload:{shipId:id,...navalGuard(ship)}};
}
export function navalCommand(ship,id,params,session,requestId){
 const action=byId(ship?.actions,id);requireThat(player(session) && ship?.membershipKnown===true && navalVersion(ship) && ship?.id && has(ship,'navalAction') && action?.enabled===true && typeof requestId==='string' && requestId.length>0,'Manobra indisponível para esta função.');
 return {kind:'navalAction',payload:{shipId:ship.id,actionId:id,params:fieldParams(action.fields,params),requestId,...navalGuard(ship)}};
}
