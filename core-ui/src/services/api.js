import {readNaval,navalShip,navalMaster,sendNaval} from './naval.js';
import {openTransport} from './transport.js';
import {sheetCodec} from './domain.js';
import {values,validId,validProfile,digest,stable,unpack,infoResources,actions,projectShip,profileOperations,guid} from './projections.js';
import {fail,success,sendAction} from './requests.js';
import {submit,receiptMatches,canAdvance,candidateKey,masterFields,editExistingCharacter} from './submission.js';

const errText={password_required:'Este perfil tem PIN.',invalid_credentials:'PIN incorreto ou perfil indisponível.',invalid_name:'Nome inválido.',invalid_password:'O PIN precisa ter quatro dígitos.',profile_exists:'Já existe um perfil com esse nome.',request_denied:'Acesso negado.',try_later:'A mesa não respondeu. Tente novamente.'};
const fromClient=r=>r?.ok?success(null):{...fail(errText[r?.error]||'O servidor recusou a operação.'),code:r?.error};
const missing=()=>fail('Esta operação ainda não possui confirmação autorizada do Fantasy Grounds.');
const toError=e=>fail(e?.message||'A mesa está indisponível.');
const packageMeta=()=>{const p=globalThis.FORJA_CORE_BRIDGE_PACKAGE;if(p?.verified!==true||typeof p.version!=='string'||!p.files||!['zip','ext','guide','manifest'].every(k=>typeof p.files[k]==='string'&&/^\/downloads\/[\w.-]+$/.test(p.files[k])))return {};return {package:{verified:true,version:p.version,files:Object.fromEntries(['zip','ext','guide','manifest'].map(k=>[k,p.files[k]]))}}};
const own=(o,k)=>Object.hasOwn(o||{},k);
const releaseLabels={arcane:'Magia e antecedentes arcanos',races:'Raças alternativas',offEraEquipment:'Equipamentos fora da época',movement:'Solicitação de movimento',levelUp:'Level Up',partyLevel:'Teto de progresso do grupo'};
const releaseValue=(flags,key)=>key==='partyLevel'?(Number.isInteger(flags?.[key])?flags[key]:null):flags?.[key]===true;
const globalReleases=flags=>Object.entries(releaseLabels).map(([id,label])=>({id,label,value:releaseValue(flags,id),enabled:true,type:id==='partyLevel'?'integer':'boolean',...(id==='partyLevel'?{min:0,max:20}:{} )}));
export function createApi(options={}){
 let opening=null,cache=null;const jobs=new Map(),active=new Map(),updates=new Set(),timeout=options.ackTimeoutMs??25000;
 const transport=()=>options.transport|| (opening??=openTransport(options.config?options:globalThis.FORJA_NAVAL_FIREBASE).catch(e=>{opening=null;throw e}));
 const storage=()=>options.storage||globalThis.localStorage;
 const signal=()=>{for(const fn of updates)fn()};
 const same=(t,user)=>t.user()===user;
 async function context(t,{local=false}={}){
  const user=t.user();if(!user)return null;
  if(t.ready&&cache?.user!==user)await t.ready(user.uid);
  if((await t.read('.info/connected'))!==true){if(local&&cache?.user===user)return {...cache,offline:true};throw Error('Sem conexão com a mesa.')}
  const token=await user.getIdTokenResult();
  if(token?.signInProvider!=='custom'||token.claims?.mesaPirataLink!==true||token.claims?.mesaPirataIssuer===true)return null;
  const uid=user.uid;if(!/^[A-Za-z0-9_-]{1,128}$/.test(uid))return null;
  const [owner,grant]=await Promise.all([t.read('forjaNaval/ownerReady').catch(()=>false),t.read('forjaNaval/access/'+uid).catch(()=>null)]);
  if(!same(t,user)||(owner!==true&&grant?.role!=='player')){cache=null;return null}
  const room=await t.read('forjaNaval/campaignRoom');
  if(!same(t,user))return null;
  const role=owner===true?'master':'player',session={uid,role,profileId:role==='master'?'mestre':uid,name:role==='master'?'Mestre':grant?.name||'Jogador'};
  const c={user,uid,room,session,valid:()=>same(t,user),r:'forjaNaval/rooms/'+room,a:'forjaNaval/actions/'+room+'/'+uid,s:'forjaNaval/sheets/'+room+'/'+uid};
  if(cache?.user===user&&cache.room===room)c.lastBase=cache.lastBase;cache=c;return c;
 }
 const serverDraftPath=c=>'forjaNaval/coreDrafts/'+c.room+'/'+c.uid;
 function localKey(c){return ['mesa-pirata-core','draft',c.room,c.uid].join(':')}
 function localDraft(c){const raw=storage()?.getItem(localKey(c));return raw?JSON.parse(raw):null}
 function saveLocal(c,obj){const st=storage();if(!st)throw Error('Não há armazenamento local para salvar o rascunho.');st.setItem(localKey(c),JSON.stringify(obj));signal()}
 async function sheetData(t,c,who=c.uid){
  const s='forjaNaval/sheets/'+c.room+'/'+who,a='forjaNaval/actions/'+c.room+'/'+who;
  const [fields,meta]=await Promise.all([t.read(s+'/fields'),t.read(s+'/meta')]);
  if(!fields||meta?.active===false)return null;
  let sheet=unpack(fields);const request=await t.read(s+'/fg/coreRequest');
  let fieldDigest=await digest(fields);const hasReceipt=request&&receiptMatches(request,await t.read(a+'/sheetReceipt')),matched=hasReceipt&&request.characterId===sheet.characterId&&request.digest===fieldDigest;
  if(request&&!matched){
   // A projeção em trânsito não é uma ficha confirmada. A última versão publicada fica legível.
   const version=validId(request.id)?await t.read(s+'/history/'+(hasReceipt?candidateKey(request.id):request.id)):null;
   if(version?.reason!==(hasReceipt?'Conteúdo da revisão Core':'Antes da revisão Core')||version.characterId!==request.characterId)throw Object.assign(Error('A ficha tem uma revisão aguardando confirmação do Fantasy Grounds.'),{pending:true});
   const old=sheetCodec.toTree(JSON.parse(version.json));if(old.characterId!==request.characterId)throw Error('Versão anterior indisponível.');
   sheet=unpack(old);fieldDigest=await digest(old);if(hasReceipt&&fieldDigest!==request.digest)throw Error('O conteúdo arquivado não confere com o recibo.');
  }
  const [card,state,scene,unlocks]=await Promise.all([t.read(c.r+'/players/'+who),t.read(a+'/state'),t.read(c.r+'/scene'),t.read(c.r+'/unlocks')]);
  return {id:sheet.characterId,revision:fieldDigest,sheet,...(matched?{confirmedSubmission:request}:request?{...(hasReceipt?{confirmedSubmission:request,confirmationState:'lastConfirmedSnapshot'}:{pendingRevision:request,confirmationState:'previouslyPublished'}),readOnly:true}:{}),profile:{id:who,name:card?.name||sheet.name},resources:infoResources(card),actions:request&&!matched?[]:actions(state,scene,who),
    levelUp:{allowed:!!matched&&canAdvance(sheet,unlocks),unlocks:unlocks||{}},unlocks:unlocks||{}};
 }
 async function bridge(t,c){
  if(c.offline||await t.read('.info/connected')!==true)return {...packageMeta(),connected:false,status:'Sem conexão com a mesa.'};
  const [v,offset]=await Promise.all([t.read(c.r+'/bridge'),t.read('.info/serverTimeOffset')]);
  const dt=Date.now()+(Number(offset)||0)-v?.at;
  return validId(v?.sessionId)&&Number.isFinite(dt)&&dt>=-1000&&dt<=15000?{...packageMeta(),connected:true,status:'Fantasy Grounds conectado.',sessionId:v.sessionId}:{...packageMeta(),connected:false,status:'Sem sinal recente da ponte do Fantasy Grounds.'};
 }
 async function draft(t,c){
  let d=localDraft(c);
  let remote=null;if(!c.offline&&!d?.submitted){remote=await t.read(serverDraftPath(c)).catch(()=>null);if(remote?.sheetJson&&remote.sheetJson!=='null'&&!d?.offlineUnsaved){try{const sheet=JSON.parse(remote.sheetJson);if(sheet&&typeof sheet==='object'&&!Array.isArray(sheet))d={sheet,id:remote.baseCharacterId??null,revision:remote.baseRevision??null,editing:!!remote.baseCharacterId,draftRevision:remote.revision??remote.at}}catch{}}
   if(d){const req=await t.read(c.s+'/fg/coreRequest');if(validId(req?.id)){const received=await t.read(c.a+'/sheetReceipt');if(!receiptMatches(req,received))d={...d,submitted:req};}}
  }
  if(d){
    if(!c.offline&&d.submitted){const r=await t.read(c.a+'/sheetReceipt');if(r?.id===d.submitted.id&&r?.characterId===d.submitted.characterId&&r?.digest===d.submitted.digest){const data=await sheetData(t,c);if(!data?.readOnly&&data?.revision===d.submitted.digest&&receiptMatches(data?.confirmedSubmission,r)&&data.confirmedSubmission.id===d.submitted.id){storage()?.removeItem(localKey(c));return {...data,editing:true}}}}
    return c.offline?d:{...d,draftRevision:d.draftRevision??remote?.revision??remote?.at??null,unlocks:await t.read(c.r+'/unlocks')||{}};
  }
  if(c.offline){if(c.lastBase)return c.lastBase;throw Error('Abra o rascunho conectado antes de editar sem rede.')}
  let base;try{base=await sheetData(t,c)}catch(e){if(!e.pending)throw e;const q=await t.read(c.s+'/fg/coreRequest');if(!validId(q?.id)||!validId(q.characterId))throw e;return {sheet:null,id:q.characterId,revision:null,editing:false,submitted:q,unlocks:{}}}
  const unlocks=base?.unlocks??await t.read(c.r+'/unlocks')??{};
  const v={draftRevision:remote?.revision??remote?.at??null,sheet:base?.sheet??null,editing:!!base,id:base?.id??null,revision:base?.revision??null,unlocks,...(base?.pendingRevision?{submitted:base.pendingRevision}:{}),...(base?.readOnly?{readOnly:true}:{}),...(base?.confirmedSubmission?{confirmedSubmission:base.confirmedSubmission}:{})};
  c.lastBase=v;if(cache?.room===c.room&&cache?.user===c.user)cache.lastBase=v;return v;
 }
 async function master(t,c){
  const [players,ship,scene,b,grants,directory,naval,unlocks]=await Promise.all([t.read(c.r+'/players'),t.read(c.r+'/ship'),t.read(c.r+'/scene'),bridge(t,c),t.read('forjaNaval/access'),t.read('forjaNaval/profileAuth/directory'),readNaval(t,c,bridge),t.read(c.r+'/unlocks')]);
  const ids=Object.keys(grants||{}).filter(id=>validProfile(id)&&grants[id]?.role==='player'),profiles=Object.entries(directory||{}).filter(([id,p])=>validProfile(id)&&p.active===true&&!ids.includes(id)&&!own(grants,id)).map(([id,p])=>({id,profileId:id,name:p.name,profileOperations:profileOperations(false)}));
  return {players:[...new Set([...Object.keys(players||{}),...ids])].map(id=>{const p=players?.[id];return {id,profileId:id,shipId:naval?.memberships.find(m=>m.profileId===id)?.shipId,name:p?.name||grants?.[id]?.name,portrait:p?.portrait,wounds:p?.wounds,maxWounds:p?.maxWounds,resources:infoResources(p),profileOperations:ids.includes(id)?profileOperations(true):[]}}),
  ships:ship?[projectShip(c.room,ship,players)]:[],profiles,initiative:values(scene?.list),requests:[],commands:[],bridge:b,...(naval?navalMaster(naval):{}),globalReleases:globalReleases(unlocks),capabilities:{masterEdit:b.connected===true,masterRelease:false,masterGlobalRelease:true,manageProfile:true,decideShipRequest:!!naval&&!naval.hostOnly}};
 }
 async function query(kind,p={}){
  try{
   const t=await transport();
   if(kind==='profiles'){const r=await t.client.list();return r.ok?success({profiles:r.perfis.map(x=>({id:x.id,name:x.name,role:x.id==='mestre'?'master':'player',requiresPin:x.id==='mestre',pinKnown:x.id==='mestre'}))}):fromClient(r)}
   const c=await context(t,{local:['session','draft','bridge'].includes(kind)});
   if(kind==='session')return success(c?.session??null);
   if(!c)return fail('Entre com um perfil autorizado da mesa.');
   if(!validId(c.room))return fail('A sala da campanha ainda não foi configurada.');
   if(['master','characterDetail','shipDetail'].includes(kind)&&c.session.role!=='master')return fail('Somente o mestre pode acessar.');
   let v;
   switch(kind){
   case 'portrait':v=await portrait(t,c,p);break;
   case 'bridge':v=await bridge(t,c);break;
   case 'draft':v=await draft(t,c);break;
   case 'sheet':v=await sheetData(t,c);break;
   case 'characterDetail':if(!/^[\w-]{1,128}$/.test(p.id)||!p.id)throw Error('Perfil inválido.');v=await sheetData(t,c,p.id);if(!v)throw Error('Ficha não encontrada.');v={...v,editableFields:!v.readOnly&&v.confirmedSubmission&&validProfile(p.id)&&(await bridge(t,c)).connected&&await t.read(c.r+'/players/'+p.id)?masterFields(v.sheet):[]};break;
   case 'master':v=await master(t,c);break;
   case 'shipDetail': {const n=await readNaval(t,c,bridge);if(n){v=navalShip(n,c,p.id);if(!v)throw Error('Navio indisponível.');break}if(p.id!==c.room)throw Error('Navio indisponível.');/* legado */}
   case 'ship': {const n=await readNaval(t,c,bridge);v=n?navalShip(n,c):c.session.role==='master'?projectShip(c.room,await t.read(c.r+'/ship'),{}):null;break;}
   case 'combat':v=await combatView(t,c);break;
   case 'map':v=await mapView(t,c);break;
   default:return fail('Consulta indisponível.');
   }
   return c.valid()?success(v):fail('A sessão mudou.');
  }catch(e){return {...toError(e),...(e.pending?{pending:true}:{})}}
 }
 const portraitRef=path=>typeof path==='string'&&/^forjaNaval\/[a-f0-9]{32}\/[a-f0-9]{32}\.jpg$/.test(path);
 async function portrait(t,c,p){
  const who=p.id??c.uid;if(typeof who!=='string'||!/^[\w-]{1,128}$/.test(who)||who!==c.uid&&c.session.role!=='master')throw Error('Retrato de outro perfil indisponível.');
  const card=await t.read(c.r+'/players/'+who);
  if(who===c.uid){const draft=await t.read(serverDraftPath(c)).catch(()=>null),ref=draft?.portrait;if(privatePortraitRef(ref,c)){const blob=await t.readPortrait(ref,{room:c.room,uid:c.uid,draft:true});if(!c.valid())throw Error('A sessão mudou.');return {ref,blob}}}
  const ref=card?.portrait||await t.read('forjaNaval/sheets/'+c.room+'/'+who+'/fields/portrait');
  if(!ref)return null;if(!portraitRef(ref)||!t.readPortrait)throw Error('Retrato privado indisponível.');
  const blob=await t.readPortrait(ref);if(!c.valid())throw Error('A sessão mudou.');return {ref,blob};
 }
 const privatePortraitRef=(ref,c)=>typeof ref==='string'&&ref.startsWith('forjaNavalCore/'+c.room+'/'+c.uid+'/')&&/^[a-f0-9]{32}\.jpg$/.test(ref.split('/').at(-1));
 async function uploadPortrait(t,c,file){
  if(!file||typeof file.size!=='number'||!/^image\/(png|jpeg|webp|gif)$/.test(file.type)||file.size<=0||file.size>12*1024*1024)return fail('Escolha uma imagem JPEG, PNG, WebP ou GIF de até 12 MB.');
  if(!t.uploadPortrait||!t.transaction)return fail('O armazenamento de retratos está indisponível.');
  const path=c.r+'/players/'+c.uid,card=await t.read(path);
  if(!card){const dpath=serverDraftPath(c),existing=await t.read(dpath),ref=await t.uploadPortrait(file,{room:c.room,uid:c.uid,draft:true});if(!c.valid()||!privatePortraitRef(ref,c))return fail('Retrato de rascunho indisponível.');
   const tx=await t.transaction(dpath,old=>c.valid()&&(old?.portrait??null)===(existing?.portrait??null)?{sheetJson:'null',...old,portrait:ref,at:old?.sheetJson&&old.sheetJson!=='null'?old.at:t.stamp}:undefined);
   if(!tx.committed||tx.value?.portrait!==ref)return fail('O perfil mudou e a referência do retrato não foi gravada.');signal();return success({ref})}
  const ref=await t.uploadPortrait(file);if(!portraitRef(ref)||!c.valid())return fail('O armazenamento não confirmou o retrato.');
  const tx=await t.transaction(path,old=>old&&c.valid()&&old.portrait===card.portrait?{...old,portrait:ref}:undefined);
  if(!tx.committed||tx.value?.portrait!==ref||!c.valid())return fail('A foto foi enviada, mas o perfil mudou. O retrato não foi confirmado.');
  if(t.transaction){const dpath=serverDraftPath(c),draft=await t.read(dpath);if(privatePortraitRef(draft?.portrait,c))await t.transaction(dpath,old=>{if(!c.valid()||old?.portrait!==draft.portrait)return;const {portrait,...rest}=old;return old.sheetJson==='null'?null:rest})}
  signal();return success({ref});
 }
 async function promoteDraftImage(t,c,expectedRevision){
  const dpath=serverDraftPath(c),saved=await t.read(dpath),oldRef=saved?.portrait;
  if(!privatePortraitRef(oldRef,c))return;
  const cardPath=c.r+'/players/'+c.uid,card=await t.read(cardPath);if(!card)throw Error('Cartão ainda indisponível.');
  const blob=await t.readPortrait(oldRef,{room:c.room,uid:c.uid,draft:true}),ref=await t.uploadPortrait(blob,{compressed:true});
  const tx=await t.transaction(cardPath,old=>old&&c.valid()&&old.portrait===card.portrait?{...old,portrait:ref}:undefined);
  if(!tx.committed||tx.value?.portrait!==ref)throw Error('A referência final do retrato mudou.');
  // Só remova a referência privada quando a pública da mesa for confirmada.
  await t.transaction(dpath,old=>{if(!c.valid()||old?.portrait!==oldRef)return;if(old.sheetJson==='null'||(old.revision??old.at)===expectedRevision)return null;const {portrait,...rest}=old;return rest});
 }
 async function combatView(t,c){
  const b=await bridge(t,c);
  const [scene,state]=b.connected?await Promise.all([t.read(c.r+'/scene'),t.read(c.a+'/state')]):[];
  // A cena já vem na ordem nativa e com nomes filtrados pela extensão.
  const rows=values(scene?.list),active=rows.filter(row=>row.turn===true);
  const actor=active.length===1?active[0]:null,myTurn=!!actor&&actor.uid===c.uid;
  return {initiative:rows.map(row=>row.name),active:actor?.name??null,myTurn,turnId:actor?scene.round+':'+actor.id:null,
   sessionId:b.sessionId??null,canEndTurn:myTurn&&values(state?.acts).some(a=>a.kind==='t'&&a.item==='pass-'+scene.round)};
 }
 async function mapView(t,c){
  const b=await bridge(t,c),[scene,state]=await Promise.all([t.read(c.r+'/scene'),t.read(c.a+'/state')]);
  const list=values(scene?.list),active=list.filter(x=>x.turn),actor=active.length===1?active[0]:null,myTurn=!!actor&&actor.uid===c.uid;
  // O mapa legado não comprova visibilidade de tokens, imagem ou trechos do mapa. Não o lemos.
  return {...b,combat:!!list.length,turnId:actor?scene.round+':'+actor.id:null,myTurn,blocked:true,grid:null,me:null,tokens:[],revealed:false,
    movement:{used:null,available:null},capabilities:{height:false,exploration:false,endTurn:b.connected&&myTurn&&values(state?.acts).some(x=>x.kind==='t'&&x.item==='pass-'+scene.round)},actions:[]};
 }
 async function changeGlobalRelease(t,c,p){
  if(c.session.role!=='master'||!own(releaseLabels,p.feature)||!t.transaction)return fail('Somente o mestre pode alterar liberações do grupo.');
  const k=p.feature,v=p.value,validValue=x=>k==='partyLevel'?x===null||Number.isInteger(x)&&x>=0&&x<=20:typeof x==='boolean';
  if(!validValue(v)||own(p,'expectedValue')&&!validValue(p.expectedValue))return fail('Valor de liberação inválido.');
  // São parâmetros de permissão da sala, não comandos de combate ou mutações de ficha.
  const path=c.r+'/unlocks',before=await t.read(path),previous=releaseValue(before,k),expected=own(p,'expectedValue')?p.expectedValue:previous;
  if(previous!==expected)return fail('A liberação mudou em outro aparelho. Atualize a mesa.');
  const sameRoom=async()=>{const latest=await context(t);return latest?.user===c.user&&latest.room===c.room&&latest.session.role==='master'};
  if(!await sameRoom())return fail('A sessão do mestre ou a sala mudou.');
  const tx=await t.transaction(path,old=>{
    if(!c.valid()||releaseValue(old,k)!==expected)return;
    const next={...old};if(v===false||v===null)delete next[k];else next[k]=v;return Object.keys(next).length?next:null;
  });
  if(!tx.committed||!await sameRoom()||releaseValue(await t.read(path),k)!==v)return fail('O servidor não confirmou a nova liberação. Atualize a mesa.');
  signal();return success({scope:'party',feature:k,value:v});
 }
 async function command(kind,p={}){
  try{
   const t=await transport();
   if(kind==='logout'){await t.logout();cache=null;signal();return success(null)}
   if(kind==='login'||kind==='createProfile'){
    if(kind==='createProfile'&&p.pin&&!/^\d{4}$/.test(p.pin))return fromClient({error:'invalid_password'});
    const r=kind==='login'?await t.client.login(p.profileId,p.pin||undefined):await t.client.create(p.name);
    if(!r.ok)return fromClient(r);
    const c=await context(t);if(!c)return fail('Perfil sem autorização.');
    if(kind==='createProfile'&&p.pin){let protectedResult;try{protectedResult=await t.client.protect(p.pin)}catch{}if(!protectedResult?.ok){signal();return {ok:false,code:'profile_created_unprotected',data:c.session,error:'Perfil criado, mas ficou sem PIN. Proteja este perfil sem refazer o cadastro.'}}}
    signal();return success(c.session);
   }
   const c=await context(t,{local:['saveDraft','cancelEdit'].includes(kind)});if(!c||!validId(c.room))return fail('Entre com um perfil autorizado da mesa.');
   if(['requestShip','selectRole','decideShipRequest'].includes(kind))return await sendNaval({t,c,kind,p,bridge,timeout,storage:storage()});
   if(kind==='masterEdit'){const result=await editExistingCharacter({t,c,p,bridge,timeout});signal();return result}
   if(kind==='masterRelease'&&p.scope==='party')return await changeGlobalRelease(t,c,p);
   if(kind==='uploadPortrait')return await uploadPortrait(t,c,p.file);
   if(kind==='protectProfile'){if(!/^\d{4}$/.test(p.pin)||c.session.role==='master'&&!/^\d{4}$/.test(p.currentPin))return fromClient({error:'invalid_password'});return fromClient(c.session.role==='master'?await t.client.alterMaster(p.pin,p.currentPin):await t.client.protect(p.pin,p.currentPin))}
   if(kind==='saveDraft'||kind==='cancelEdit'){
    const d=await draft(t,c);if((p.id!=null&&d.id!==p.id)||(p.revision!=null&&d.revision!==p.revision))return fail('A revisão do rascunho mudou.');
    if(!c.valid())return fail('A sessão mudou.');
    if(kind==='cancelEdit'){if(d.submitted)return {...fail('Há um envio já pendente; não é possível cancelá-lo localmente.'),pending:true};if(!c.offline&&t.transaction){const prior=await t.read(serverDraftPath(c));if(prior?.sheetJson&&prior.sheetJson!=='null'&&p.draftRevision!=null&&(prior.revision??prior.at)!==p.draftRevision)return fail('O rascunho mudou em outro aparelho. Reabra antes de descartá-lo.');const tx=await t.transaction(serverDraftPath(c),old=>c.valid()&&stable(old??null)===stable(prior??null)?(old?.portrait?{sheetJson:'null',portrait:old.portrait,at:t.stamp}:null):undefined);if(!tx.committed&&prior)return fail('O rascunho mudou em outro aparelho.')}storage()?.removeItem(localKey(c));signal();return success(null)}
    if(!p.sheet||typeof p.sheet!=='object'||Array.isArray(p.sheet)||d.id&&p.sheet.characterId&&p.sheet.characterId!==d.id)return fail('Identidade de ficha inválida.');
    if(d.submitted)return {...fail('Já há uma revisão pendente.'),pending:true};const saved={...d,sheet:p.sheet};const json=JSON.stringify(p.sheet);if(json.length>200000)return fail('O rascunho excede o limite de armazenamento.');
    if(c.offline||!t.transaction){saveLocal(c,{...saved,offlineUnsaved:true});return {...success(saved),localOnly:true}}
    const cpath=serverDraftPath(c),prior=await t.read(cpath);if(prior?.sheetJson&&prior.sheetJson!=='null'&&p.draftRevision!==(prior.revision??prior.at)){saveLocal(c,{...saved,draftRevision:p.draftRevision,offlineUnsaved:true});return fail('O rascunho foi alterado em outro aparelho. Sua edição foi preservada somente aqui.')}const remote={revision:guid(),sheetJson:json,...(validId(saved.id)?{baseCharacterId:saved.id}:{}),...(typeof saved.revision==='string'?{baseRevision:saved.revision}:{}),at:t.stamp};
    let tx;try{tx=await t.transaction(cpath,old=>c.valid()&&stable(old??null)===stable(prior??null)?{...remote,...(old?.portrait?{portrait:old.portrait}:{})}:undefined)}catch(e){saveLocal(c,{...saved,offlineUnsaved:true});return fail('Sua edição foi guardada somente neste aparelho: '+(e?.message||'o servidor não confirmou o rascunho.'))}
    if(!tx.committed){saveLocal(c,{...saved,offlineUnsaved:true});return fail('O rascunho remoto mudou. Sua edição foi preservada neste aparelho, mas não sincronizada.')}
    const committed={...saved,draftRevision:tx.value?.revision??null,offlineUnsaved:false};saveLocal(c,committed);return success(committed);
   }
   if(kind==='manageProfile'){
    if(c.session.role!=='master'||!validProfile(p.profileId)||p.profileId===c.uid)return fail('Somente o mestre pode alterar este perfil.');
    if(p.operation==='revoke'){
     const tx=await t.transaction('forjaNaval/access/'+p.profileId,v=>c.valid()&&v?.role==='player'?null:undefined);
     return tx.committed?success(null):fail('O perfil mudou.');
    }
    if(!['resetPin','rename','deleteRevoked'].includes(p.operation))return fail('Operação de perfil indisponível.');
    return fromClient(await t.profile(p.operation,p.profileId,p.params));
   }
   if(['submitSheet','recheckSheet','levelUp'].includes(kind)){
    const path=serverDraftPath(c),remote=kind!=='levelUp'?await t.read(path).catch(()=>null):null;
    if(kind==='submitSheet'&&remote?.sheetJson&&remote.sheetJson!=='null'&&p.draftRevision!==(remote.revision??remote.at))return fail('O rascunho remoto mudou. Reabra a ficha antes de confirmar.');
    const asked=kind==='recheckSheet'?await t.read(c.s+'/fg/asked'):null,canClear=kind!=='recheckSheet'||Number.isFinite(remote?.at)&&remote.at<=asked;
    const r=await submit({t,c,p,kind,bridge,timeout,storage:storage(),localKey:localKey(c),signal});if(r.ok&&kind!=='levelUp'&&t.transaction){try{const d=await t.read(path);if(privatePortraitRef(d?.portrait,c))await promoteDraftImage(t,c,canClear?(remote?.revision??remote?.at):undefined);else if(canClear&&d&&stable(d)===stable(remote))await t.transaction(path,v=>c.valid()&&stable(v)===stable(d)?null:undefined)}catch{return {...r,warning:'Ficha confirmada; o retrato ou rascunho remoto ainda precisa ser reconciliado.'}}signal()}return r;
   }
   if(kind!=='action'&&kind!=='endTurn')return missing();
   if(kind==='endTurn'&&!validId(p.sessionId))return fail('A sessão do turno precisa ser confirmada.');
   const id=p.requestId||guid(),key=[c.room,c.uid,id].join('/'),fingerprint=stable([kind,p.id??null,p.targetId??null,p.turnId??null]),other=jobs.get(key),lane=c.room+'/'+c.uid;
   if(other){if(other.fingerprint!==fingerprint)return fail('O pedido já identifica outra ação.');const previous=await other.job;if(!previous.pending)return previous;jobs.delete(key)}
   if(active.has(lane))return fail('Há uma ação aguardando confirmação.');if(jobs.size>=2048)return fail('Limite de pedidos desta sessão atingido. Reabra a mesa.');
   active.set(lane,key);const run=()=>sendAction({ctx:c,t,kind,p,requestId:id,timeout,bridge,storage:storage(),fingerprint});
   // Abas do mesmo navegador não disputam o único slot ask do jogador.
   const work=globalThis.navigator?.locks?.request?navigator.locks.request('mesa-pirata-acao:'+lane,{ifAvailable:true},lock=>lock?run():fail('Outra aba está enviando uma ação.')):run();
   const job=work.finally(()=>active.delete(lane));jobs.set(key,{fingerprint,job});return await job;
  }catch(e){return toError(e)}
 }
 function subscribe(kind,p={},callback){
  let dead=false,run=0,queued=false,offs=[],watched='',offAuth=()=>{},timer;
  const refresh=()=>{if(dead||queued)return;queued=true;queueMicrotask(async()=>{
    queued=false;const seq=++run;const result=await query(kind,p);if(dead||seq!==run)return;
    try{const t=await transport(),u=t.user(),c=cache?.user===u?cache:null,paths=['.info/connected'];
     if(u)paths.push('forjaNaval/access/'+u.uid,'forjaNaval/ownerReady','forjaNaval/campaignRoom');
     if(c&&validId(c.room)&&kind!=='session'){
      if(['sheet','draft','characterDetail'].includes(kind)){const who=kind==='characterDetail'&&c.session.role==='master'&&/^[\w-]+$/.test(p.id)?p.id:c.uid,s='forjaNaval/sheets/'+c.room+'/'+who,a='forjaNaval/actions/'+c.room+'/'+who;
       paths.push(serverDraftPath(c),s+'/fields',s+'/meta',s+'/fg/coreRequest',a+'/sheetReceipt',c.r+'/unlocks',c.r+'/players/'+who,a+'/state')}
      if(['master','combat','map','bridge','sheet','characterDetail'].includes(kind))paths.push(c.r+'/bridge',c.r+'/scene');
      if(kind==='portrait'){const who=c.session.role==='master'&&typeof p.id==='string'&&/^[\w-]{1,128}$/.test(p.id)?p.id:c.uid;paths.push(serverDraftPath(c),c.r+'/players/'+who,'forjaNaval/sheets/'+c.room+'/'+who+'/fields/portrait')}
      if(kind==='map'||kind==='combat')paths.push(c.a+'/state');
      if(['ship','shipDetail','master'].includes(kind))paths.push(...(c.session.role==='master'?[c.r+'/ship']:[]),c.r+'/bridge','forjaNaval/coreNaval/'+c.room+(c.session.role==='master'?'/master':'/players/'+c.uid));
      if(kind==='master'&&c.session.role==='master')paths.push(c.r+'/players',c.r+'/unlocks','forjaNaval/access','forjaNaval/profileAuth/directory');
     }
     if(dead||seq!==run)return;
     const sig=JSON.stringify(paths);if(sig!==watched){offs.forEach(f=>f());watched=sig;offs=paths.map(path=>t.watch(path,refresh,refresh))}
    }catch{}
    if(!dead&&seq===run)callback(result);
  })};
  updates.add(refresh);Promise.resolve().then(transport).then(t=>{if(!dead)offAuth=t.authChanged(refresh)}).catch(()=>{});refresh();
  if(['bridge','master','combat','map','ship','shipDetail','characterDetail'].includes(kind)){timer=setInterval(refresh,5000);timer.unref?.()}
  return ()=>{dead=true;run++;offAuth?.();offs.forEach(f=>f());updates.delete(refresh);clearInterval(timer)};
 }
 return {query,command,subscribe};
}
