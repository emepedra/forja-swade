import {openDraft,review,choices,book,confirmAdvance} from '../character/model.mjs';
import {sheetCodec,shipModel} from './domain.js';
import {validId,digest,stable,unpack,guid} from './projections.js';
import {ackChannel,success,fail} from './requests.js';

const editable=['name','concept','race','heritage','enemyRace','attrs','skills','hinds','edges','edgeOptions','arcane','selectedPowers','money','inventory'];
export function receiptMatches(q,r){
 return validId(q?.id)&&validId(q?.sessionId)&&validId(q?.characterId)&&/^[a-f0-9]{64}$/.test(q?.digest)
   &&Number.isFinite(r?.at)&&['id','sessionId','characterId','digest'].every(k=>q[k]===r[k]);
}
export function prepare(base,input,unlocks,id){
 if(!input||typeof input!=='object'||!validId(id)||input.characterId&&input.characterId!==id)throw Error('Identidade da ficha inválida.');
 const previous=openDraft({sheet:base}),next={...previous,characterId:id};
 for(const k of editable)if(Object.hasOwn(input,k))next[k]=input[k];
 // Não sobrescreve alterações de um progresso, mesmo se a UI estiver desatualizada.
 for(const e of previous.advanceLog||[])for(const p of e.changes||[]){
   if(stable(next[p.field]?.[p.key]??null)!==stable(previous[p.field]?.[p.key]??null))throw Error('A edição alteraria um progresso já confirmado.');
 }
 if(next.race!==previous.race&&!unlocks.races)throw Error('A raça não foi liberada pelo mestre.');
 if(!Object.hasOwn(book.races,next.race))throw Error('Raça desconhecida.');
 const allowedKeys={attrs:new Set(book.catalog.attrs),skills:new Set(book.catalog.skills.map(x=>x.name)),edges:new Set(book.catalog.edges.map(x=>x.id)),hinds:new Set(book.catalog.hinds.map(x=>x.id)),inventory:new Set(book.gear.map(x=>x.id))};
 for(const [group,set] of Object.entries(allowedKeys))for(const k of Object.keys(next[group]||{}))if(!set.has(k)&&next[group][k]!==previous[group]?.[k])throw Error('Escolha desconhecida no catálogo.');
 const avail=choices(previous,unlocks),gear=new Set(avail.gear.map(x=>x.id)),edges=new Set(avail.edges.map(x=>x.id)),skills=new Set(avail.skills.map(x=>x.name));
 for(const [key,allowed] of [['inventory',gear],['edges',edges],['skills',skills]])for(const [k,v] of Object.entries(next[key]||{})){
   if((key==='edges'?Boolean(v)&&!previous.edges?.[k]:Number(v)>Number(previous[key]?.[k]||0))&&!allowed.has(k))throw Error('Há uma escolha não liberada pelo mestre.');
 }
 if(!unlocks.arcane&&(next.arcane&&next.arcane!==previous.arcane||(next.selectedPowers||[]).some(k=>!(previous.selectedPowers||[]).includes(k))))throw Error('A magia não foi liberada pelo mestre.');
 if(!review(next).complete)throw Error('Ficha incompleta: resolva as pendências de criação.');
 return {...next,phase:'play'};
}
// Conjugado do ID no mesmo alfabeto aceito em history; separa a versão anterior da candidata.
export const candidateKey=id=>((parseInt(id[0],16)^8).toString(16))+id.slice(1);
export const masterFields=s=>[{id:'name',label:'Nome do personagem',value:s?.name||'',type:'text',maxLength:80},{id:'concept',label:'Conceito',value:s?.concept||'',type:'text',maxLength:200},{id:'background',label:'História',value:s?.background||'',type:'text',maxLength:9798}];
export const canAdvance=(sheet,unlocks)=>sheet?.phase==='play'&&(Number.isInteger(unlocks?.partyLevel)?(sheet.advances||0)<unlocks.partyLevel:unlocks?.levelUp===true);
// O mestre corrige apenas campos de texto nativamente suportados pelo FG, sem assumir a identidade do alvo.
export async function editExistingCharacter({t,c,p,bridge,timeout}){
 const uid=p.profileId;if(c.session.role!=='master'||p.kind!=='character'||typeof uid!=='string'||!/^mp-link-[a-f0-9]{32}$/.test(uid)||uid===c.uid||!validId(p.id)||!t.transaction)return fail('Ficha de jogador indisponível para edição.');
 const path='forjaNaval/sheets/'+c.room+'/'+uid,receipt='forjaNaval/actions/'+c.room+'/'+uid+'/sheetReceipt';
 const [doc,r,card,b]=await Promise.all([t.read(path),t.read(receipt),t.read(c.r+'/players/'+uid),bridge(t,c)]);
 const previous=doc?.fg?.coreRequest;
 if(!b.connected||!doc?.fields||doc.meta?.active!==true||doc.fields.characterId!==p.id||!card||!receiptMatches(previous,r)||previous.characterId!==p.id||previous.digest!==p.revision||await digest(doc.fields)!==p.revision)return fail('Esta ficha ainda não tem uma revisão confirmada para editar.');
 const allowed=masterFields(doc.fields),keys=Object.keys(p.patch||{});if(!keys.length||keys.some(k=>{const f=allowed.find(x=>x.id===k),v=p.patch[k];return !f||typeof v!=='string'||v.length>f.maxLength||k==='name'&&!v.trim()}))return fail('Apenas nome, conceito e história estão disponíveis nesta edição.');
 const fields={...doc.fields};for(const k of keys)fields[k]=p.patch[k];
 if(String(fields.concept||'').length+String(fields.background||'').length+(fields.concept&&fields.background?2:0)>10000)return fail('O texto da ficha excede o limite do Fantasy Grounds.');
 const hash=await digest(fields);if(hash===p.revision)return fail('A ficha já contém esses valores.');
 const q={id:guid(),sessionId:b.sessionId,characterId:p.id,digest:hash};
 const live=await bridge(t,c);if(!c.valid()||live.sessionId!==q.sessionId)return fail('A sessão do Fantasy Grounds mudou.');
 const tx=await t.transaction(path,old=>{
  if(!c.valid()||old?.meta?.active!==true||stable(old.fields)!==stable(doc.fields)||stable(old.fg?.coreRequest)!==stable(previous))return;
  const h=(data,reason)=>({at:t.stamp,by:c.uid,reason,characterId:q.characterId,name:String(data.name||'').slice(0,80),json:JSON.stringify(sheetCodec.fromTree(data))});
  const history={...old.history,[q.id]:h(old.fields,'Antes da revisão Core'),[candidateKey(q.id)]:h(fields,'Conteúdo da revisão Core')};
  const protectedKeys=[q.id,candidateKey(q.id)],older=Object.entries(history).filter(([k])=>!protectedKeys.includes(k)).sort((a,b)=>(b[1].at||0)-(a[1].at||0));for(const [k] of older.slice(18))delete history[k];
  // asked/go não mudam: a identidade desta ficha já foi confirmada pelo FG.
  return {...old,fields,history,fg:{...old.fg,coreRequest:q},meta:{...old.meta,at:t.stamp,by:c.uid}};
 });
 if(!tx.committed)return fail('A ficha mudou em outro aparelho. Atualize antes de editar.');
 const result=await ackChannel({t,path:receipt,valid:c.valid,timeout,send:async()=>{},disconnectPaths:[['.info/connected',v=>v===true],[c.r+'/bridge',v=>v?.sessionId===q.sessionId],['forjaNaval/campaignRoom',v=>v===c.room]],receipt:v=>receiptMatches(q,v)?success(v):null});
 if(!result.ok)return result;
 const current=await bridge(t,c),final=await t.read(path);
 if(!c.valid()||current.sessionId!==q.sessionId||final?.meta?.active!==true||final?.fg?.coreRequest?.id!==q.id||final?.fields?.characterId!==p.id||await digest(final.fields)!==q.digest)return {...fail('A confirmação chegou, mas a sessão ou ficha mudou. Confira a mesa.'),pending:true};
 return success({id:p.id,profile:{id:uid},revision:q.digest,sheet:unpack(final.fields),requestId:q.id});
}
export async function submit({t,c,p,kind='submitSheet',bridge,timeout,storage,localKey,signal}){
 const beat=await bridge(t,c);if(!beat.connected)return fail('Sem conexão confirmada com o Fantasy Grounds. Salve um rascunho.');
 const doc=await t.read(c.s),existing=doc?.fields?unpack(doc.fields):null,prior=doc?.fg?.coreRequest;
 const priorReceipt=prior?await t.read(c.a+'/sheetReceipt'):null;
 const local=storage?.getItem(localKey),d=local?JSON.parse(local):null;
 let q=prior,fields;
 if(kind==='recheckSheet'&&(!prior||p.requestId!==prior.id||doc.meta?.active!==true||doc.fields?.characterId!==prior.characterId))return fail('O pedido a conferir não corresponde à ficha ativa.');
 if(prior&&!receiptMatches(prior,priorReceipt)){
  // Uma revisão pendente nunca é substituída. Retomar é só observar o mesmo pedido.
  if(kind!=='recheckSheet'&&(prior.sessionId!==beat.sessionId||!d?.submitted||d.submitted.id!==prior.id))return {...fail('Já existe uma revisão sem confirmação. Confira a ficha na ponte.'),pending:true};
  fields=doc.fields;if(await digest(fields)!==prior.digest)return {...fail('O conteúdo mudou enquanto o recibo estava pendente.'),pending:true};
  if(prior.sessionId!==beat.sessionId){
   if(!doc.fg.made||doc.fg.requestedCharacterId!==prior.characterId||doc.fg.made<doc.fg.asked)return {...fail('Peça ao mestre para conferir o vínculo do personagem na ponte; não reimportamos a ficha.'),pending:true};
   q={...prior,sessionId:beat.sessionId};const tx=await t.transaction(c.s,old=>c.valid()&&old?.meta?.active===true&&stable(old?.fields)===stable(fields)&&stable(old?.fg?.coreRequest)===stable(prior)?{...old,fg:{...old.fg,coreRequest:q}}:undefined);
   if(!tx.committed)return fail('A sessão ou a ficha mudou durante a conferência.');
   if(d?.submitted?.id===q.id)storage.setItem(localKey,JSON.stringify({...d,submitted:q}));
  }
 }else{
  if(prior&&receiptMatches(prior,priorReceipt)&&(d?.submitted?.id===prior.id||kind==='recheckSheet')){if(doc?.meta?.active!==true||existing?.characterId!==prior.characterId||!doc.fields||await digest(doc.fields)!==prior.digest)return fail('A ficha mudou após o recibo. Reabra para conferir.');storage.removeItem(localKey);signal();return success({id:prior.characterId,revision:prior.digest,sheet:existing})}
  if(doc?.meta?.active===false)return fail('Esta ficha foi desativada. Peça ao mestre para conferir.');
  const revision=doc?.fields?await digest(doc.fields):null;
  if(existing?(p.revision!==revision||(kind!=='levelUp'&&p.id!==existing.characterId)):(p.revision!=null||p.id!=null))return fail('A ficha mudou em outro aparelho. Reabra antes de confirmar.');
  const id=existing?.characterId||guid(), unlocks=await t.read(c.r+'/unlocks')||{},requestId=guid();let next;
  if(kind==='levelUp'){
   if(!canAdvance(existing,unlocks)||!prior||!receiptMatches(prior,priorReceipt)||prior.digest!==revision)return fail('A ficha não possui um progresso liberado e confirmado.');
   const opt=p.choice||{},allowed=choices(existing,unlocks);
   if(opt.gmApproved||opt.removeMajor||opt.kind==='edge'&&!allowed.edges.some(x=>x.id===opt.id)||opt.kind==='skills'&&(!Array.isArray(opt.ids)||!opt.ids.every(n=>allowed.skills.some(x=>x.name===n))))return fail('Escolha não liberada pelo mestre.');
   const advance=confirmAdvance(existing,opt);if(!advance.ok)return fail(advance.message||'Progresso inválido.');
   next={...advance.sheet,progressRevision:requestId};
  }else next=prepare(existing,p.sheet,unlocks,id);
  fields=sheetCodec.toTree(sheetCodec.flatten(next));
  // O codec entende apenas campos conhecidos; preserve extensões existentes não editáveis.
  if(doc?.fields)for(const [k,v] of Object.entries(doc.fields))if(!editable.includes(k)&&k!=='phase'&&!(kind==='levelUp'&&['advances','advanceLog','progressRevision'].includes(k)))fields[k]=v;
  q={id:requestId,sessionId:beat.sessionId,characterId:id,digest:await digest(fields)};
  const b=await bridge(t,c);if(!c.valid()||b.sessionId!==q.sessionId)return fail('A sessão do Fantasy Grounds mudou.');
  if(!t.transaction||!storage)return fail('Não há armazenamento transacional disponível.');
  const before={sheet:p.sheet||existing,editing:!!existing,id:existing?.characterId??null,revision:p.revision??null,unlocks,submitted:q};
  storage.setItem(localKey,JSON.stringify(before));
  let tx;try{
   tx=await t.transaction(c.s,old=>{
    if(!c.valid()||stable(old?.fields??null)!==stable(doc?.fields??null)||stable(old?.fg?.coreRequest??null)!==stable(prior??null)||old?.meta?.active===false)return;
    const fg={...old?.fg,coreRequest:q,requestedCharacterId:id,asked:t.stamp};
    const history={...old?.history,...(old?.fields?{[q.id]:{at:t.stamp,by:c.uid,reason:'Antes da revisão Core',characterId:id,name:String(existing?.name||'').slice(0,80),json:JSON.stringify(sheetCodec.fromTree(old.fields))}}:{}),[candidateKey(q.id)]:{at:t.stamp,by:c.uid,reason:'Conteúdo da revisão Core',characterId:id,name:String(next.name||'').slice(0,80),json:JSON.stringify(sheetCodec.fromTree(fields))}};
    // Segue a retenção de 20 versões do sync legado, sem apagar a base nem a candidata desta revisão.
    const protectedKeys=[q.id,candidateKey(q.id)],older=Object.entries(history).filter(([k])=>!protectedKeys.includes(k)).sort((a,b)=>(b[1].at||0)-(a[1].at||0));for(const [k] of older.slice(20-protectedKeys.filter(k=>history[k]).length))delete history[k];
    return {...old,...(history?{history}:{}),fields,meta:{...old?.meta,active:true,at:t.stamp,by:c.uid},fg};
   });
  }catch(e){if(local)storage.setItem(localKey,local);else storage.removeItem(localKey);throw e}
  if(!tx.committed){if(local)storage.setItem(localKey,local);else storage.removeItem(localKey);return fail('A revisão mudou durante o envio. Reabra a ficha.')}
 }
 // Só cria o cartão depois do CAS da ficha. Se a conexão cair entre ambos, retomar o MESMO pedido repara o cartão.
 const cardPath=c.r+'/players/'+c.uid;
 if(!await t.read(cardPath)){
  const last=await t.read(c.s);if(last?.fg?.coreRequest?.id!==q.id||last?.meta?.active!==true||last?.fields?.characterId!==q.characterId)return fail('A ficha foi substituída antes do vínculo com a ponte.');
  const next=unpack(fields),card=shipModel.serializePlayer({name:next.name,wealth:next.wealthDie??6,wounds:0,maxWounds:next.edges?.['muito-duro-na-queda']?5:next.edges?.['duro-na-queda']?4:3,portrait:''});
  await t.transaction(cardPath,old=>!old&&c.valid()?card:undefined);
  if(!await t.read(cardPath))return {...fail('O pedido foi guardado, mas a ponte ainda não recebeu o cartão. Confira novamente.'),pending:true};
 }
 const result=await ackChannel({t,path:c.a+'/sheetReceipt',valid:c.valid,timeout,send:async()=>{},disconnectPaths:[['.info/connected',v=>v===true],[c.r+'/bridge',v=>v?.sessionId===q.sessionId],['forjaNaval/campaignRoom',v=>v===c.room]],
 receipt:v=>receiptMatches(q,v)?success(v):null});
 if(!result.ok)return result;
 const b=await bridge(t,c);if(!c.valid()||b.sessionId!==q.sessionId)return {...fail('O recibo chegou depois da troca de sessão. Confira a ficha na mesa.'),pending:true};
 const finalDoc=await t.read(c.s),fresh=finalDoc?.fields;if(finalDoc?.meta?.active!==true||finalDoc?.fg?.coreRequest?.id!==q.id||!fresh||fresh.characterId!==q.characterId||await digest(fresh)!==q.digest)return fail('A ficha mudou após o recibo. Reabra a ficha para conferir.');
 const current=storage?.getItem(localKey);if(current&&JSON.parse(current).submitted?.id===q.id)storage.removeItem(localKey);
 signal();return success({id:q.characterId,revision:q.digest,sheet:unpack(fresh),requestId:q.id});
}
