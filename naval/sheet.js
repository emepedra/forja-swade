(function(root,factory){const m=factory();if(typeof module==='object'&&module.exports)module.exports=m;else root.ForjaSheet=m})(globalThis,function(){
'use strict';
// A ficha vira uma lista plana de campos ("attrs/Vigor": 8). Assim cada lado envia so o que mudou.
// Ferimentos ficam fora: eles moram no cartao do jogador na mesa e entram por diferenca (sync.js).
const SCALARS=['advances','characterId','campaignRules','phase','wealthDie','wealthBaseline','creationBalance','name','concept','portrait','race','heritage','enemyRace','background','gear','armor','baseFunds','spentFunds','powers','money','arcane'];
const MAPS=['attrs','skills','hinds','edges','edgeOptions','manual','notes','inventory','extras'];
const leaf=v=>['string','number','boolean'].includes(typeof v)&&!(typeof v==='number'&&!Number.isFinite(v));
const okKey=k=>k.length>0&&!/[.#$\[\]\/\u0000-\u001f\u007f]/.test(k);
function flatten(s){
 const out={};
 for(const k of SCALARS)if(leaf(s?.[k]))out[k]=s[k];
 for(const m of MAPS)for(const [k,v] of Object.entries(s?.[m]||{})){if(!okKey(k)||v==null)continue;out[m+'/'+k]=leaf(v)?v:JSON.stringify(v)}
 // Um registro por número; regras do banco já aceitam grupos de campos.
 for(const [n,v] of Object.entries(s?.advanceLogForeign||{}))if(okKey(n)&&leaf(v))out['advanceLog/'+n]=v;
 if(Array.isArray(s?.advanceLog))for(const e of s.advanceLog)if(e&&Number.isSafeInteger(e.number)&&e.number>=1)out['advanceLog/'+e.number]=JSON.stringify(e);
 (s?.selectedPowers||[]).forEach((id,i)=>{if(okKey(id))out['selectedPowers/'+id]=i+1});
 return out;
}
function unflatten(flat,initial){
 const s={...initial};for(const m of MAPS)if(m!=='extras')s[m]=['attrs','skills'].includes(m)?{...initial[m]}:{};
 const powers=[],log=[],foreign=Object.create(null);
 for(const [key,v] of Object.entries(flat||{})){
  const i=key.indexOf('/'),group=i<0?key:key.slice(0,i),k=i<0?'':key.slice(i+1);
  if(i<0){if(SCALARS.includes(key)&&leaf(v))s[key]=v}
  else if(group==='advanceLog'){try{const e=JSON.parse(v);if(!Number.isSafeInteger(e?.number)||String(e.number)!==k||e.number<1)throw Error();log.push(e)}catch{foreign[k]=v}}
  else if(group==='selectedPowers')powers.push([k,Number(v)||0]);
  else if(group==='edgeOptions'){try{const o=JSON.parse(v);if(o&&typeof o==='object')s.edgeOptions[k]=o}catch{}}
  else if(MAPS.includes(group))(s[group]??={})[k]=v;
 }
 if(log.length)s.advanceLog=log.sort((a,b)=>a.number-b.number);if(Object.keys(foreign).length)s.advanceLogForeign=foreign;
 s.selectedPowers=powers.sort((a,b)=>a[1]-b[1]||(a[0]<b[0]?-1:1)).map(x=>x[0]);
 return s;
}
// Formato do banco: fields/name e fields/attrs/Vigor.
function fromTree(tree){const out={};for(const [k,v] of Object.entries(tree||{}))if(leaf(v))out[k]=v;else for(const [i,x] of Object.entries(v||{}))if(leaf(x))out[k+'/'+i]=x;return out}
// O que precisa mudar em a para virar b. null apaga.
function diff(a,b){const out={};for(const k of new Set([...Object.keys(a||{}),...Object.keys(b||{})]))if(a?.[k]!==b?.[k])out[k]=b?.[k]??null;return out}
function apply(flat,changes){const out={...flat};for(const [k,v] of Object.entries(changes))if(v===null)delete out[k];else out[k]=v;return out}
// Junta os dois lados campo a campo. No mesmo campo vale o que ainda nao foi enviado daqui, por ser o ultimo a chegar no banco.
const merge=(base,local,remote)=>apply(remote,diff(base,local));
// Codigo e Riqueza inicial sao preenchidos sozinhos, entao nao contam como escolha da pessoa.
const isBlank=(s,initial)=>!Object.keys(diff(flatten(initial),flatten(s))).some(k=>!['characterId','wealthBaseline','wealthDie'].includes(k));

const HISTORY_MAX=20,HISTORY_GAP=10*60*1000,HISTORY_KEYS=15;
// Guarda a ficha como esta antes de uma mudanca. As automaticas respeitam um intervalo.
async function keepVersion({ref,remote,reason,me,stamp,newId,now=Date.now,auto=reason==='Automática'}){
 const hist=ref.child('history'),old=Object.values((await hist.once('value')).val()||{});
 if(auto&&old.some(v=>now()-v.at<HISTORY_GAP))return;
 await hist.child(newId()).set({at:stamp,by:me,reason,characterId:remote.characterId||'',name:String(remote.name||'').slice(0,80),json:JSON.stringify(remote)});
 const all=Object.entries((await hist.once('value')).val()||{}).sort((a,b)=>b[1].at-a[1].at);
 for(const [id] of all.slice(HISTORY_MAX))await hist.child(id).remove();
}
// ref: forjaNaval/sheets/<sala>/<jogador>. local: leitura e gravacao da ficha deste aparelho.
function createSync({ref,me,stamp,now=Date.now,newId,load,save,clean=x=>x,initial,onRemote=()=>{},onState=()=>{},onError=()=>{}}){
 let base=load()||null,remote,chain=Promise.resolve(),meta=null,active=false,closed=false,sending=0,last=0,tick=0;
 const norm=flat=>flatten(clean(unflatten(flat,initial())));
 const state=()=>onState({ready:remote!==undefined,exists:!!remote,active,sending:sending>0,at:meta?.at||0,by:meta?.by||''});
 const onValue=snap=>{if(closed)return;const v=snap.val();meta=v?.meta||null;remote=v?.fields?fromTree(v.fields):null;onRemote(remote,meta);state()};
 const fieldsRef=ref.child('fields'),metaRef=ref.child('meta');let f,m,seenF=false,seenM=false;
 const both=()=>{if(seenF&&seenM)onValue({val:()=>({fields:f,meta:m})})};
 // Os dois ouvintes evitam baixar o historico a cada mudanca.
 const onF=s=>{f=s.val();seenF=true;both()},onM=s=>{m=s.val();seenM=true;both()},fail=e=>{if(!closed)onError(e)};
 // Um envio por vez. Sem internet a fila espera; a ficha continua guardada no aparelho.
 const queue=job=>{const next=chain.then(job);chain=next.catch(()=>{});return next};
 async function snapshot(reason){
  if(!remote)return;last=now();await keepVersion({ref,remote,reason,me,stamp,newId,now});
 }
 async function send(changes,reason,own,clearFG=false){
  const update={'meta/at':stamp,'meta/by':me};if(own)update['meta/active']=true;if(clearFG)update.fg=null;for(const [k,v] of Object.entries(changes))update['fields/'+k]=v;
  const mine=++tick;sending++;state();
  try{
   const copy=reason||(Object.keys(changes).length>HISTORY_KEYS?'Muitas mudanças':now()-last>HISTORY_GAP?'Automática':'');
   if(copy&&remote)await snapshot(copy).catch(e=>{if(reason)throw e});
   base=apply(base||remote||{},changes);await ref.update(update);if(mine===tick)save(base);
  }finally{sending--;state()}
 }
 return {
  // Separado da criacao porque o SDK pode avisar na mesma hora, com o que ja tem em memoria.
  listen(){metaRef.on('value',onM,fail);fieldsRef.on('value',onF,fail)},
  // Liga este aparelho a ficha da conta. A partir daqui as mudancas vao e voltam.
  start(from){active=true;if(from)base=from;state()},
  pause(){active=false;state()},
  isActive:()=>active,remote:()=>remote,base:()=>base,
  // Envia o que mudou aqui desde a ultima vez.
  push:get=>queue(async()=>{if(!active||closed||!remote)return false;const changes=diff(base||norm(remote),flatten(get()));if(!Object.keys(changes).length)return false;await send(changes,'',false);return true}),
  pending:s=>active&&!!Object.keys(diff(base||{},flatten(s))).length,
  // O SDK mostra na hora o que ainda nao chegou ao banco. Por isso o ponto de partida so e gravado sem envio em curso.
  // Recebe o que mudou la, sem perder o que ainda nao foi enviado daqui. Devolve a ficha nova, ou null se nada mudou.
  pull(s){if(!active||!remote)return null;const there=norm(remote),mine=flatten(s),next=merge(base||there,mine,there);base=there;if(!sending&&!Object.keys(diff(there,mine)).length)save(base);return Object.keys(diff(mine,next)).length?clean(unflatten(next,initial())):null},
  // Troca a ficha da conta pela daqui. A anterior fica nas versoes.
  replace:(s,reason='Ficha trocada')=>queue(async()=>{const mine=flatten(s);active=true;base=remote||{};const other=remote&&remote.characterId!==mine.characterId;await send(diff(base,mine),remote?reason:'',true,!!other)}),
  async versions(){return Object.entries((await ref.child('history').once('value')).val()||{}).map(([id,v])=>({id,...v})).sort((a,b)=>b.at-a.at)},
  read:v=>clean(unflatten(JSON.parse(v.json),initial())),
  async retire(){active=false;save(null);base=null;if(remote)await metaRef.update({at:stamp,by:me,active:false});state()},
  close(){closed=true;active=false;metaRef.off('value',onM);fieldsRef.off('value',onF)}
 };
}
return {flatten,unflatten,fromTree,diff,apply,merge,isBlank,keepVersion,createSync,SCALARS,MAPS};
});
