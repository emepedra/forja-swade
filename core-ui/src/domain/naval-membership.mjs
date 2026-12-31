// Domínio para uso dentro da transação da autoridade da sala; não autentica o navegador.
// O estado é a projeção normalizada das ocupações, não uma segunda ficha de navio.
const own = (obj, key) => obj != null && Object.hasOwn(obj, key);
const record = v => v != null && typeof v === 'object' && !Array.isArray(v);
const validId = v => typeof v === 'string' && v.length > 0 && v.length <= 128
  && !/[.#$\[\]/\u0000-\u001F\u007F]/u.test(v) && v.trim() === v
  && !['__proto__','prototype','constructor'].includes(v);
const trustedRole = a => validId(a?.profileId) && ['player','master'].includes(a.role);
const failure = (state, code) => ({ok:false, state, code});

function normalizedState(s) {
  if (!Number.isSafeInteger(s?.revision) || s.revision < 0 ||
      ![s.ships,s.memberships,s.requests,s.receipts].every(record)) return false;
  const crew = new Set();
  for (const [person, shipId] of Object.entries(s.memberships)) {
    if (!validId(person) || !validId(shipId) || !own(s.ships, shipId)) return false;
  }
  for (const [shipId,ship] of Object.entries(s.ships)) {
    if (!validId(shipId) || !record(ship?.roles) || !record(ship.npcs)) return false;
    const npcPosts = new Set();
    for (const [role,slot] of Object.entries(ship.roles)) {
      if (!validId(role) || !record(slot)) return false;
      const occ = slot.occupant;
      if (occ == null) continue;
      if (!validId(occ.id)) return false;
      if (occ.kind === 'npc') {
        if (!own(ship.npcs,occ.id) || npcPosts.has(occ.id)) return false;
        npcPosts.add(occ.id);
      } else if (occ.kind === 'player') {
        if (s.memberships[occ.id] !== shipId || crew.has(occ.id)) return false;
        crew.add(occ.id);
      } else return false;
    }
  }
  return true;
}

const fields = {
  requestShip:['shipId'], decideShipRequest:['requestId','approve'],
  selectRole:['shipId','roleId']
};
function signature(command) {
  if (!record(command) || !own(fields, command.kind)) return null;
  const keys = fields[command.kind];
  if (Object.keys(command).length !== keys.length+1 || !own(command,'kind') ||
      !keys.every(k => own(command,k) &&
        (k === 'approve' ? typeof command[k] === 'boolean' : validId(command[k])))) return null;
  return JSON.stringify([command.kind,...keys.map(k=>command[k])]);
}

function release(ship, profileId) {
  for (const slot of Object.values(ship.roles)) {
    if (slot.occupant?.kind === 'player' && slot.occupant.id === profileId) delete slot.occupant;
  }
}

/** actor vem do serviço autenticado, nunca do corpo HTTP. O CAS é verificado outra vez no commit. */
export function reduceNavalMembership(state, actor, cmd, meta={}) {
  const fail = code => failure(state,code);
  if (!normalizedState(state)) return fail('invalid_state');
  if (!trustedRole(actor)) return fail('forbidden');
  const key = meta?.commandId, expected = meta?.expectedRevision, fingerprint = signature(cmd);
  if (!validId(key) || !Number.isSafeInteger(expected) || expected < 0 || !fingerprint)
    return fail('invalid_command');
  const {profileId,role} = actor;
  if ((cmd.kind === 'decideShipRequest') !== (role === 'master')) return fail('forbidden');
  // ACK perdido: o mesmo ator/comando reaproveita o recibo mesmo se a revisão já avançou.
  if (own(state.receipts,key)) {
    const r=state.receipts[key];
    return r?.profileId === profileId && r.signature === fingerprint
      ? {ok:true,state,replayed:true} : fail('duplicate_id');
  }
  if (state.revision !== expected || !Number.isSafeInteger(state.revision+1)) return fail('conflict');
  const member = id => own(state.memberships,id) ? state.memberships[id] : null;
  if (cmd.shipId && !own(state.ships,cmd.shipId)) return fail('unknown_ship');
  let next;
  if (cmd.kind === 'requestShip') {
    if (member(profileId) === cmd.shipId) return fail('already_member');
    if (own(state.requests,key)) return fail('duplicate_id');
    if (Object.values(state.requests).some(r=>r?.profileId===profileId && r.status==='pending'))
      return fail('request_pending');
    next=structuredClone(state);
    next.requests[key]={profileId,fromShipId:member(profileId),shipId:cmd.shipId,status:'pending'};
  } else if (cmd.kind === 'decideShipRequest') {
    const req=own(state.requests,cmd.requestId) && state.requests[cmd.requestId];
    if (!req || req.status !== 'pending') return fail('not_pending');
    if (!validId(req.profileId) || !validId(req.shipId)) return fail('invalid_state');
    if (cmd.approve && (!own(state.ships,req.shipId) || member(req.profileId)!==(req.fromShipId??null)))
      return fail('stale_request');
    next=structuredClone(state);
    if (cmd.approve) {
      const old=member(req.profileId);
      if (old) release(next.ships[old],req.profileId);
      next.memberships[req.profileId]=req.shipId;
    }
    Object.assign(next.requests[cmd.requestId],{status:cmd.approve?'approved':'denied',decidedBy:profileId});
  } else {
    if (member(profileId)!==cmd.shipId) return fail('not_member');
    const {roles}=state.ships[cmd.shipId];
    if (!own(roles,cmd.roleId)) return fail('unknown_role');
    const occupant=roles[cmd.roleId].occupant;
    if (occupant?.kind==='player' && occupant.id!==profileId) return fail('occupied');
    next=structuredClone(state);
    const ship=next.ships[cmd.shipId];
    release(ship,profileId);
    // Somente o apontador do posto muda. O registro, a especialidade e a presença do NPC ficam intactos.
    ship.roles[cmd.roleId].occupant={kind:'player',id:profileId};
  }
  next.revision++;
  next.receipts[key]={profileId,signature:fingerprint,revision:next.revision};
  return {ok:true,state:next,replayed:false};
}

/** A lista é filtrada pela autoridade para ESTE navio e sessão. Não executa ações nem substitui o ACK do FG. */
export function authorizeNavalAction(state,actor,op,allowedActions) {
  const no = code => ({ok:false,code});
  if (!normalizedState(state) || !trustedRole(actor)) return no('forbidden');
  if (!validId(op?.shipId) || !own(state.ships,op.shipId) || !validId(op.actionId)) return no('unknown_action');
  const matching=Array.isArray(allowedActions) ? allowedActions.filter(a=>a?.id===op.actionId) : [];
  if (matching.length!==1 || !Array.isArray(matching[0].roleIds)) return no('unavailable');
  if (actor.role==='master') return {ok:true};
  if (state.memberships[actor.profileId]!==op.shipId) return no('not_member');
  const roles=state.ships[op.shipId].roles;
  const permitted=matching[0].roleIds.some(k=>validId(k) && own(roles,k) &&
    roles[k].occupant?.kind==='player' && roles[k].occupant.id===actor.profileId);
  return permitted ? {ok:true} : no('role_required');
}
