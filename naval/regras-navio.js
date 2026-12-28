/* Regras puras P5a. Fonte: Navios Savage Worlds, seções indicadas em refs.
   O chamador injeta naval/provisorios.json do PR21; nenhum placeholder vai à ficha. */
(function(root,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else root.ForjaRegrasNavio=api})(globalThis,function(){
'use strict';
const copy=x=>JSON.parse(JSON.stringify(x)), entries=o=>Object.entries(o||{}), own=(o,k)=>Object.hasOwn(o,k);
const need=(b,m)=>{if(!b)throw new Error(m)};
const num=(n,min,max,label)=>{need(Number.isSafeInteger(n)&&n>=min&&n<=max,label);return n};
const id=(v,label)=>{need(typeof v==='string'&&v.trim()===v&&/^[\p{L}\p{N}_ -]{1,96}$/u.test(v)&&!['__proto__','constructor','prototype'].includes(v),label);return v};
const sorted=x=>Array.isArray(x)?x.map(sorted):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,sorted(x[k])])):x;
const serial=x=>JSON.stringify(sorted(x));
const traitsByType={escuna:['segunda-posicao'],brig:['ignorar-contratempo'],'navio-pirata':['atracar-apos-ram','segunda-posicao'],fragata:['recarga-com-cp'],galeao:['recarga-com-cp','absorcao'],nau:['absorcao','ignorar-contratempo','carga-provisoes']};
const refs={trait:'Estatísticas dos Navios',cp:'Crew Points',rest:'Recuperando Crew Points',casualty:'Perdas de Tripulação; Tripulantes Especiais',voyage:'Perdendo Moral; Moral 0',morale:'Recuperando Moral',fire:'Recarga; Estatísticas dos Navios',reload:'Recarga',upgrade:'Melhorias Navais',hire:'Tripulantes Especiais; Recrutamento e Saque',loot:'Recrutamento e Saque',capture:'P5/N7',command:'Sendo Comandantes',undo:'Diário — reversão operacional'};
function create({catalog:c,provisorios:ps,model:m}){
 need(c&&ps&&m,'Catálogo, provisórios e modelo necessários');
 function active(log){const undone=new Set(log.filter(e=>e.kind==='undo').map(e=>e.result.target));return log.filter(e=>e.kind!=='undo'&&!undone.has(e.id))}
 function values(code,ctx){
  const v=ps[code]?.valor;need(v!==undefined,'Falta '+code);const o=ctx.overrides?.[code];
  const mixed=v&&typeof v==='object'&&!Array.isArray(v)?{...v,...o}:o??v;
  if(code==='N1')num(mixed,0,1e9,'Valor base inválido');
  if(['N2','N4','N5'].includes(code))for(const n of Object.values(mixed))num(n,0,10000,'Valor inválido para '+code);
  if(code==='N3'){num(mixed.zeroAte,0,10000,'Limite inválido');need(Number.isFinite(mixed.fracao)&&mixed.fracao>=0&&mixed.fracao<=1,'Fração inválida')}
  if(code==='N6')need(Array.isArray(mixed)&&mixed.length&&mixed.every(k=>typeof k==='string')&&new Set(mixed).size===mixed.length,'Ordem de carga inválida');
  if(code==='N7')need(typeof mixed==='boolean','N7 deve ser booleano');
  if(code==='N8')num(mixed,1,100,'CdT inválida');return mixed;
 }
 function view(S,ctx={}){
  const s=S.ship,players=ctx.players||{},t=m.shipMap[s.type];need(t,'Tipo de navio desconhecido');
  const d=m.derive(s,players),u=s.upgrades||{},marks=new Set(),mo=ctx.overrides||{};
  function provisional(k,sub){if(!own(mo,k)||(sub!==undefined&&!own(mo[k]||{},sub)))marks.add(k)}
  const baseValue=s.baseValue>=0?s.baseValue:(provisional('N1'),values('N1',ctx));
  const emMax=s.emOverride>=0?s.emOverride:t.em??(provisional('N2',t.id),values('N2',ctx)[t.id]);
  const n3=values('N3',ctx);if(d.crew<t.idealMin){if(!(s.minOperational>=0))provisional('N3','zeroAte');if(d.crew>n3.zeroAte)provisional('N3','fracao')}
  const enough=s.minOperational>=0?d.crew>=s.minOperational:d.crew>n3.zeroAte;
  const cpLimit=!d.crew||!s.morale||!enough?0:d.crew>=t.idealMin?d.cpMax:Math.floor(d.cpMax*n3.fracao);
  let n4=values('N4',ctx),maxBase=t.maxCrew;if(own(n4,t.id)){provisional('N4',t.id);maxBase=n4[t.id]}
  const maxCrew=Math.floor(maxBase*(u['alojamentos-ampliados']?1.2:1));
  const order=values('N6',ctx),bonus=u['porao-ampliado']||0,i=order.indexOf(t.cargo);if(bonus)provisional('N6');
  const cargo=bonus&&i>=0?order[Math.min(i+bonus,order.length-1)]:t.cargo;
  const commands={};for(const e of active(S.log||[]))if(e.kind==='command'){
   if(e.result.role==='capitao')for(const k of Object.keys(commands))if(commands[k]==='capitao')delete commands[k];
   if(e.result.role==='remover')delete commands[e.result.member];else commands[e.result.member]=e.result.role;
  }
  for(const k of Object.keys(commands))if(!own(players,k)&&!own(s.npcs||{},k))delete commands[k];
  const reload={lateral:0,proa:0,popa:0};
  for(const e of active(S.log||[]))if(e.kind==='fire'||e.kind==='reload')reload[e.result.battery]=e.result.left;
  return {...d,traits:[...(traitsByType[t.id]||[])],commands,baseValue,emMax,cpLimit,availableCP:Math.min(s.cp,cpLimit),maxCrew,cargo,reload,provisional:[...marks]};
 }
 function preview(S,op,ctx={}){
  const {ship:s,log=[]}=S,d=view(S,ctx),t=m.shipMap[s.type],history=active(log),u=s.upgrades||{},npcs=s.npcs||{},q=op.kind;
  need(own(refs,q),'Operação não reconhecida');let changes={},result={},flags=new Set();
  const note=(k,sub)=>{if(!own(ctx.overrides||{},k)||(sub!==undefined&&!own(ctx.overrides[k]||{},sub)))flags.add(k)};
  const has=role=>Object.values(npcs).some(n=>n.specialty===role);
  const once=(code,key,val)=>!history.some(e=>e.kind===code&&e.result[key]===val);
  const cp=(x)=>{need(x<=d.availableCP,'CP insuficientes');changes.cp=d.availableCP-x};
  const losses=(n)=>{const assigned=Math.min(s.commonCrew,n);changes.commonCrew=s.commonCrew-assigned;result.loss=n;result.unassigned=n-assigned};
  const mutiny=()=>{if(s.morale!==0&&changes.morale===0){changes.cp=0;result.mutiny=true;losses(4+num(op.desertionDie,1,6,'Informe 1d6 de deserção do FG'))}};
  if(q==='cp'){
   const k=id(op.testId,'Identifique o teste do FG'),n=num(op.amount,1,3,'Gaste de 1 a 3 CP');
   const prior=history.filter(e=>e.kind==='cp'&&e.result.testId===k).reduce((sum,e)=>sum+e.result.amount,0);
   need(prior+n<=3,'Máximo de 3 CP no mesmo teste');cp(n);result={testId:k,amount:n,bonus:n};
  }else if(q==='trait'){
   const trait=op.trait;need(d.traits.includes(trait),'Característica não disponível para este modelo');
   need(!['carga-provisoes','recarga-com-cp'].includes(trait),'Informativo ou já aplicado no fluxo de recarga');
   if(trait==='segunda-posicao'){const k=id(op.round,'Identifique combate e rodada');need(once('trait','secondMoveRound',k),'Segunda mudança já usada nesta rodada');result.secondMoveRound=k;result.modifier=t.id==='navio-pirata'?-2:0;result.freeAction=t.id==='escuna'}
   if(trait==='atracar-apos-ram')need(op.ramSucceeded===true,'Confirme o sucesso de Ram no FG');
   if(trait==='absorcao')result.dieSides=8;
   cp(1);result.trait=trait;result.resolveInFG=true;
  }else if(q==='rest'){need(op.calm===true,'Confirme descanso tranquilo de aproximadamente uma hora');changes.cp=d.cpLimit}
  else if(q==='casualty'){
   need(['wound','crew','boarding'].includes(op.reason),'Motivo da baixa');let n;
   if(op.reason==='boarding')n=num(op.resolvedLoss,0,10000,'Informe baixas brutas de abordagem já resolvidas no FG');
   else{need(Array.isArray(op.dice)&&op.dice.length===2,'Informe os 2d4 sem Ases do FG');n=op.dice.reduce((a,b)=>a+num(b,1,4,'d4 sem Ases'),0)}
   if(op.reason==='wound'){need(s.wounds<d.woundsMax,'Navio já no limite; resolução manual');changes.wounds=s.wounds+1}
   if(op.veteran){const k=id(op.combat,'Identifique o combate');need(has('veterano-de-guerra')&&op.reason==='wound'&&once('casualty','veteranCombat',k),'Veterano ausente, gasto ou sem Ferimento');result.veteranCombat=k;n=0}
   const doctor=has('medico-de-bordo')?(op.reason==='boarding'?1:2):0;result.doctor=doctor;losses(Math.max(0,n-doctor));
  }else if(q==='voyage'){
   const k=id(op.voyage,'Identifique a viagem');need(once(q,'voyage',k),'Viagem já encerrada');need(typeof op.stress==='boolean','Mestre deve indicar desgaste');
   if(op.prevent)need(op.stress&&has('mestre-dos-marinheiros'),'Prevenção indisponível');result={voyage:k,prevented:!!op.prevent};changes.morale=Math.max(0,s.morale-(op.stress&&!op.prevent?1:0));mutiny();
  }else if(q==='morale'){
   let delta;if(op.method==='speech'){const outcomes={critical:-1,fail:0,success:1,raise:2};need(own(outcomes,op.outcome),'Informe o resultado do FG');delta=outcomes[op.outcome]}
   else{need(op.method==='reward'&&op.approved===true,'Recompensa decidida pelo mestre');delta=num(op.gain,0,3,'Ganho decidido pelo mestre');result.price=op.cost==null?null:num(op.cost,0,1e9,'Custo')}
   changes.morale=Math.max(0,Math.min(3,s.morale+delta));mutiny();
  }else if(q==='upgrade'){
   const item=op.item,x=c.upgrades.find(e=>e.id===item);need(x&&op.shipyard===true,'Melhoria conhecida e estaleiro necessários');
   const draft=copy(s);draft.emOverride=d.emMax;need(op.remove?m.removeUpgrade(draft,item):m.addUpgrade(draft,item),'EM, limite, pré-requisito ou incompatibilidade');
   changes.upgrades=draft.upgrades;result={item,removed:!!op.remove,price:op.remove?null:Math.round(d.baseValue*x.percent)/100};
   for(const k of ['N1','N2'])if(d.provisional.includes(k))flags.add(k);
  }else if(q==='hire'){
   const k=id(op.key,'ID do tripulante');need(/^[a-f0-9]{32}$/.test(k),'ID de tripulante precisa de 32 hexadecimais');const role=op.specialty,x=c.specialists.find(n=>n.id===role);need(x&&!own(npcs,k),'Especialidade ou identidade inválida');need(typeof op.name==='string'&&op.name.trim()&&op.name.length<=80,'Nome obrigatório');
   const limits=values('N5',ctx),rk=own(limits,role)?role:'porFuncao';note('N5',rk);need(Object.values(npcs).filter(n=>n.specialty===role).length<limits[rk],'Limite provisório de especialistas');need(d.crew<d.maxCrew,'Sem vaga na tripulação');
   changes.npcs={...npcs,[k]:{name:op.name,role:'',specialty:role,portrait:''}};result={key:k,specialty:role,price:x.cost};
  }else if(q==='loot'){
   const cash=num(op.totalCents,0,1e10,'Saque em centavos inteiros'),shares=entries(npcs).map(([key,n])=>{let x=c.specialists.find(x=>x.id===n.specialty);need(x||!n.specialty,'Especialidade desconhecida');return {key,percent:x?.share||0}});
   need(shares.reduce((a,x)=>a+x.percent,0)<=100,'Partes excedem 100%; mestre precisa resolver');
   // Expor frações de centavo; não inventar política de arredondamento.
   const fractional=shares.some(x=>(cash*x.percent)%100!==0);for(const x of shares)x.exactHundredthsOfCent=cash*x.percent;
   result={shares,totalCents:cash,remainingCents:fractional?null:cash-shares.reduce((a,x)=>a+x.exactHundredthsOfCent/100,0),manualRounding:fractional};
  }else if(q==='fire'||q==='reload'){
   const b=op.battery;need(['lateral','proa','popa'].includes(b),'Bateria desconhecida');let left=d.reload[b];
   if(q==='fire'){
    need(!Object.values(d.reload).some(n=>n>0),'Recarga pendente');let cap=d.rate;
    if(b!=='lateral'){need(u[b==='proa'?'canhoes-frontais':'canhoes-traseiros'],'Bateria não instalada');cap=values('N8',ctx);note('N8')}
    const rate=num(op.rate,1,cap,'CdT efetivamente usada inválida'),boost=num(op.spendCP??0,0,3,'Máximo 3 CP');
    if(boost){need(['fragata','galeao'].includes(t.id),'Modelo não pode acelerar recarga com CP');cp(boost)}
    left=Math.max(1,rate+1-(u['recarga-aprimorada']?1:0)-2*boost);result={rate,spentCP:boost};
   }else left-=num(op.actions,1,left,'Ações de recarga inválidas');
   result={...result,battery:b,left};
  }else if(q==='capture'){
   need(typeof op.note==='string'&&op.note.trim()&&op.note.length<=400,'Informe uma nota curta');note('N7');result={note:op.note,manualSecondShip:!!values('N7',ctx)};
  }else if(q==='command'){
   const k=id(op.member,'Identifique o tripulante');need(own(ctx.players||{},k)||own(npcs,k),'Tripulante não encontrado');need(['capitao','oficial','remover'].includes(op.role),'Função inválida');result={member:k,role:op.role};
  }else if(q==='undo'){
   const e=history.at(-1);need(e&&e.id===op.target,'Desfaça o evento ativo mais recente primeiro');for(const [k,v] of entries(e.after))need(serial(s[k])===serial(v),'Ficha editada desde o evento; reconcilie antes de desfazer');changes=copy(e.before);result={target:e.id};
  }
  if(q!=='undo'&&own(changes,'commonCrew')){const l=view({ship:{...s,...changes},log},ctx).cpLimit;if((changes.cp??s.cp)>l)changes.cp=l}
  const before=Object.fromEntries(Object.keys(changes).map(k=>[k,copy(s[k])]));
  return {kind:q,input:copy(op),before,after:copy(changes),result:copy(result),provisional:[...flags],source:refs[q],guard:serial([S,ctx])};
 }
 function confirm(S,p,ctx,meta){
  need(meta&&typeof meta.id==='string'&&meta.id.trim()&&meta.id.length<=128&&!S.log.some(e=>e.id===meta.id),'ID de evento ausente ou repetido');need(typeof ctx?.by==='string'&&ctx.by.trim(),'Informe o autor');need(typeof meta.at==='string'&&Number.isFinite(Date.parse(meta.at)),'Data inválida');
  const current=preview(S,p.input,ctx);need(serial(current)===serial(p),'Prévia mudou; abra uma nova');
  const {guard,...event}=current;return { ...S,ship:{...S.ship,...copy(event.after)},log:[...S.log,{...event,id:meta.id,at:meta.at,by:ctx.by}]};
 }
 return {view,preview,confirm};
}
return {create};
});
