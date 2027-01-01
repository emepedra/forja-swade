import test from 'node:test';
import assert from 'node:assert/strict';
import {createApi} from '../src/services/api.js';

const room='1'.repeat(32),uid='mp-link-'+'2'.repeat(32),cid='3'.repeat(32),a='forjaNaval/actions/'+room+'/'+uid,
r='forjaNaval/rooms/'+room,s='forjaNaval/sheets/'+room+'/'+uid;
function fixture({owner=false,...options}={}) {
 const rows=new Map([['forjaNaval/campaignRoom',room],['.info/connected',true],['.info/serverTimeOffset',0],
 ['forjaNaval/access/'+uid,{role:'player',name:'Sintético'}],['forjaNaval/ownerReady',owner],
 [r+'/bridge',{at:Date.now(),sessionId:'a'.repeat(32)}],[s+'/fields',{characterId:cid,attrs:{Vigor:6},name:'Sintético',phase:'play'}],[s+'/meta',{active:true,at:5}],
 [a+'/state',{acts:[{kind:'a',item:'vigor',name:'Vigor'}]}]]);
 const listeners=new Map(),writes=[],disk=new Map();
 const put=(path,value)=>{rows.set(path,value);for(const f of listeners.get(path)||[])f(value);};
 const user={uid,getIdTokenResult:async()=>({signInProvider:'custom',claims:{mesaPirataLink:true}})};
 const t={user:()=>user,authChanged:()=>()=>{},read:async p=>rows.get(p)??null,watch:(p,f)=>{const fs=listeners.get(p)||new Set();listeners.set(p,fs);fs.add(f);queueMicrotask(()=>fs.has(f)&&f(rows.get(p)??null));return()=>fs.delete(f)},
 write:async(p,v)=>{writes.push([p,v]);put(p,v)},stamp:{'.sv':'timestamp'},client:{list:async()=>({ok:true,perfis:[{id:uid,name:'Sintético'},{id:'mestre',name:'Mestre'}]})}};
 const storage={getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)};
 return {api:createApi({transport:t,storage,ackTimeoutMs:80,...options}),rows,put,t,writes,disk};
}
test('sem configuração não há simulação nem tráfego para listagem',async()=>{
 const api=createApi(); assert.equal((await api.query('profiles')).ok,false);assert.equal((await api.command('login',{profileId:'mestre'})).ok,false);
});
test('papel vem da sessão autorizada, não da entrada; revogação bloqueia leituras',async()=>{
 const f=fixture(); assert.equal((await f.api.query('session',{role:'master'})).data.role,'player');
 assert.equal((await f.api.query('master')).ok,false); f.put('forjaNaval/access/'+uid,null);
 assert.equal((await f.api.query('sheet')).ok,false);assert.equal(f.writes.length,0);
});
test('rascunho e cancelar edição não alteram original, recursos ou identidade',async()=>{
 const f=fixture(),d=(await f.api.query('draft')).data;assert.equal(d.sheet.characterId,cid);assert.equal(d.editing,true);
 assert.equal((await f.api.command('saveDraft',{sheet:{...d.sheet,characterId:'4'.repeat(32)},id:d.id,revision:d.revision})).ok,false);
 assert.equal((await f.api.command('saveDraft',{sheet:{...d.sheet,name:'Outro'},id:d.id,revision:d.revision})).ok,true);
 assert.equal((await f.api.query('draft')).data.sheet.name,'Outro');assert.equal((await f.api.query('sheet')).data.sheet.name,'Sintético');
 assert.equal((await f.api.command('submitSheet',{sheet:d.sheet})).ok,false);assert.equal((await f.api.command('cancelEdit',{id:d.id})).ok,true);
 assert.equal((await f.api.query('draft')).data.sheet.name,'Sintético'); assert.deepEqual(f.writes,[]);
});
test('sem ficha é null; sem visibilidade não vaza mapa ou nome',async()=>{
 const f=fixture();f.put(s+'/fields',null);f.put(a+'/movement',{at:Date.now(),me:{},map:{mapImageUrl:'privado'},tokens:[{name:'Segredo'}]});
 assert.deepEqual(await f.api.query('sheet'),{ok:true,data:null});const m=await f.api.query('map');assert.equal(JSON.stringify(m).includes('Segredo'),false);
 assert.notEqual(m.data?.revealed,true);assert.equal((await f.api.command('move',{to:{x:2,y:0}})).ok,false);
});
test('escrita nativa não é ACK: ignora ID incorreto, confirma só done correto e não repete',async()=>{
 const f=fixture(), p={id:'a:vigor',requestId:'client-1'},job=f.api.command('action',p);
 await new Promise(r=>setTimeout(r,8));assert.equal(f.writes.length,1);const [path,q]=f.writes[0];assert.equal(path,a+'/ask');assert.equal(q.target,'x');
 f.put(a+'/state',{done:{id:'deadbeef',code:'ok'}}); await new Promise(r=>setTimeout(r,6));f.put(a+'/state',{done:{id:q.id,code:'ok',sessionId:q.sessionId,roll:{total:9,outcome:'raise',parry:4}}});
 assert.deepEqual((await job).data,{commandId:q.id,requestId:p.requestId,sessionId:q.sessionId,roll:{total:9,outcome:'raise'}});assert.equal((await f.api.command('action',p)).ok,true);assert.equal(f.writes.length,1);
});
test('fim de turno é ligado a vez, rodada e sessão do FG; recibo sem sessão nunca basta',async()=>{
 const f=fixture(),sid='a'.repeat(32),actor={id:'combattracker.list.id-1',turn:true,pc:true,uid},turnId='3:'+actor.id;
 f.put(r+'/scene',{round:3,list:[actor]});f.put(a+'/state',{acts:[{kind:'t',item:'pass-3',name:'Passar'}]});
 assert.equal((await f.api.query('map')).data.capabilities.endTurn,true);
 assert.equal((await f.api.command('endTurn',{requestId:'wrong',turnId:'2:'+actor.id,sessionId:sid})).ok,false);
 const j=f.api.command('endTurn',{requestId:'turno',turnId,sessionId:sid});await new Promise(r=>setTimeout(r,12));const q=f.writes[0][1];assert.equal(q.item,'pass-3');assert.equal(q.sessionId,sid);
 f.put(a+'/state',{done:{id:q.id,code:'ok'}});assert.equal((await j).pending,true);
});
test('sem heartbeat ou com troca de sessão nunca confirma ação nativa',async()=>{
 const f=fixture();f.put(r+'/bridge',{at:Date.now()-20000,sessionId:'a'.repeat(32)});assert.equal((await f.api.command('action',{id:'a:vigor'})).ok,false);assert.equal(f.writes.length,0);
 f.put(r+'/bridge',{at:Date.now(),sessionId:'a'.repeat(32)});const job=f.api.command('action',{id:'a:vigor',requestId:'troca'});await new Promise(r=>setTimeout(r,10));
 const id=f.writes[0][1].id;f.put(r+'/bridge',{at:Date.now(),sessionId:'b'.repeat(32)});f.put(a+'/state',{done:{id,code:'ok'}});assert.equal((await job).pending,true);
});
test('ACK perdido e reconexão não repetem comando',async()=>{
 const f=fixture(),p={id:'a:vigor',requestId:'client-2'};const res=await f.api.command('action',p);
 assert.equal(res.ok,false);assert.equal(res.pending,true);assert.equal((await f.api.command('action',p)).pending,true);assert.equal(f.writes.length,1);
 f.put('.info/connected',false);assert.equal((await f.api.command('action',{...p,requestId:'client-3'})).ok,false); assert.equal(f.writes.length,1);
});
test('consultar uma ação barrada pela anterior nunca a envia; só um novo clique envia',async()=>{
 const f=fixture(),p={id:'a:vigor'},sid='a'.repeat(32);
 assert.equal((await f.api.command('action',{...p,requestId:'primeira'})).pending,true);
 const blocked=await f.api.command('action',{...p,requestId:'barrada'});
 // Não foi enviada: a tela não pode guardá-la como pendente e reenviá-la ao consultar.
 assert.equal(blocked.ok,false);assert.notEqual(blocked.pending,true);assert.equal(f.writes.length,1);
 f.put(a+'/state',{acts:f.rows.get(a+'/state').acts,done:{id:f.writes[0][1].id,sessionId:sid,code:'ok'}});
 assert.equal((await f.api.command('action',{...p,requestId:'primeira'})).ok,true);assert.equal(f.writes.length,1);
});
test('ação perdida encerra a espera, avisa para conferir no FG e libera uma nova intenção',async()=>{
 const f=fixture(),p={id:'a:vigor'},sid='a'.repeat(32),acts=f.rows.get(a+'/state').acts;
 const job=f.api.command('action',{...p,requestId:'some'});await new Promise(r=>setTimeout(r,8));
 f.put(a+'/state',{acts,done:{id:f.writes[0][1].id,sessionId:sid,code:'perdida'}});
 const lost=await job;assert.equal(lost.ok,false);assert.notEqual(lost.pending,true);assert.match(lost.error,/Confira/);
 const again=await f.api.command('action',{...p,requestId:'some'});
 assert.notEqual(again.pending,true);assert.equal(f.writes.length,1,'consultar não reenvia');
 const next=f.api.command('action',{...p,requestId:'nova'});await new Promise(r=>setTimeout(r,8));
 assert.equal(f.writes.length,2);f.put(a+'/state',{acts,done:{id:f.writes[1][1].id,sessionId:sid,code:'ok'}});assert.equal((await next).ok,true);
});
test('ação que expirou e depois foi perdida também libera ao consultar',async()=>{
 const f=fixture(),p={id:'a:vigor',requestId:'tarde'},sid='a'.repeat(32);
 assert.equal((await f.api.command('action',p)).pending,true);
 f.put(a+'/state',{acts:f.rows.get(a+'/state').acts,done:{id:f.writes[0][1].id,sessionId:sid,code:'perdida'}});
 const seen=await f.api.command('action',p);assert.equal(seen.ok,false);assert.notEqual(seen.pending,true);assert.equal(f.writes.length,1);
});
test('cadastro com PIN aplica proteção separada e informa falha parcial sem recadastrar',async()=>{
 const f=fixture();let count=0,protectedCount=0;f.t.client.create=async()=>{count++;return {ok:true}};f.t.client.protect=async()=>{protectedCount++;return {ok:false,error:'try_later'}};
 const r=await f.api.command('createProfile',{name:'Teste',pin:'1234'});assert.equal(r.code,'profile_created_unprotected');assert.equal(r.data.uid,uid);assert.equal(count,1);assert.equal(protectedCount,1);
 f.t.client.protect=async()=>({ok:true});assert.equal((await f.api.command('protectProfile',{pin:'5678'})).ok,true);assert.equal(count,1);
});
test('CAS recusado não cria nem altera cartão; recibo antigo não valida campos novos',async()=>{
 const f=fixture();f.put(r+'/bridge',{at:Date.now(),sessionId:'a'.repeat(32)});
 const {openDraft,choose}=await import('../src/character/model.mjs');let x=openDraft({});for(const [name,value] of Object.entries({Agilidade:8,Astúcia:6,Espírito:6,Vigor:6}))x=choose(x,{type:'attribute',name,value}).sheet;
 for(const [name,value] of Object.entries({Lutar:8,Atirar:8,Navegar:8,Furtividade:6,Perceber:6,Persuadir:6}))x=choose(x,{type:'skill',name,value}).sheet;
 const calls=[];f.t.transaction=async(path)=>{calls.push(path);return {committed:false}};
 assert.equal((await f.api.command('submitSheet',{sheet:{...choose(x,{type:'edge',id:'ambidestro'}).sheet,name:'Nova'}})).ok,false);assert.deepEqual(calls,[s]);
 const req={id:'1'.repeat(32),characterId:cid,sessionId:'a'.repeat(32),digest:'b'.repeat(64)};f.put(s+'/fg/coreRequest',req);f.put(a+'/sheetReceipt',{...req,at:123});const surf=await f.api.query('sheet');assert.equal(surf.ok,false);
});
test('retrato é lido somente por referência autorizada; upload exige persistência explícita',async()=>{
 const f=fixture(),key='5'.repeat(32),ref='forjaNaval/'+key+'/'+'6'.repeat(32)+'.jpg';
 const path=r+'/players/'+uid;f.put(path,{name:'Sintético',portrait:ref,wounds:2,maxWounds:3});let reads=0, uploads=0;
 f.t.readPortrait=async received=>{assert.equal(received,ref);reads++;return new Blob(['test'],{type:'image/jpeg'})};
 f.t.uploadPortrait=async()=>{uploads++;return ref};
 f.t.transaction=async(p,fn)=>{assert.equal(p,path);const v=fn(f.rows.get(p));if(!v)return{committed:false};f.put(p,v);return{committed:true,value:v}};
 assert.equal((await f.api.query('portrait',{id:'mp-link-'+'1'.repeat(32)})).ok,false);assert.equal(reads,0);
 assert.equal((await f.api.query('portrait',{id:uid})).data.ref,ref);assert.equal(reads,1);
 assert.equal((await f.api.command('uploadPortrait',{file:new Blob(['x'],{type:'text/plain'})})).ok,false);assert.equal(uploads,0);
 assert.equal((await f.api.command('uploadPortrait',{file:new Blob(['jpg'],{type:'image/jpeg'})})).ok,true);assert.equal(uploads,1);assert.equal(f.rows.get(path).wounds,2);
 f.t.transaction=async()=>({committed:false});assert.equal((await f.api.command('uploadPortrait',{file:new Blob(['jpg'],{type:'image/jpeg'})})).ok,false);
});
test('naval projeção exige sessão e revisão; pedido não muda embarque sem recibo+projeção',async()=>{
 const f=fixture(),sid='a'.repeat(32),base='forjaNaval/coreNaval/'+room,path=base+'/players/'+uid;
 const projection={configured:true,sessionId:sid,revision:3,at:Date.now(),ships:[{id:'ship-a',name:'A',roles:[]}],requests:[]};
 f.put(path,projection);
 const ship=(await f.api.query('ship')).data;assert.equal(ship.id,null);assert.equal(ship.capabilities.requestShip,true);
 assert.equal((await f.api.command('requestShip',{shipId:'ship-a',sessionId:sid,revision:2})).ok,false);
 f.t.transaction=async(p,fn)=>{const v=fn(f.rows.get(p));if(!v)return {committed:false};f.put(p,v);f.writes.push([p,v]);return {committed:true,value:v}};
 const job=f.api.command('requestShip',{shipId:'ship-a',sessionId:sid,revision:3});await new Promise(r=>setTimeout(r,9));
 const ask=f.writes[0][1];assert.equal(ask.shipId,'ship-a');assert.equal((await f.api.query('ship')).data.id,null);
 let done=false;job.then(()=>done=true);
 // Mesmo ID e sessão não comprovam commit se código/revisão não correspondem.
 f.put(base+'/receipts/'+uid,{id:ask.id,sessionId:sid,ok:true,code:'ok',revision:3,at:Date.now()});await new Promise(r=>setTimeout(r,6));assert.equal(done,false);
 f.put(base+'/receipts/'+uid,{id:ask.id,sessionId:sid,ok:true,code:'invalido',revision:4,at:Date.now()});f.put(path,{...projection,revision:4});await new Promise(r=>setTimeout(r,6));assert.equal(done,false);
 f.put(path,projection);f.put(base+'/receipts/'+uid,{id:ask.id,sessionId:sid,ok:true,code:'ok',revision:4,at:Date.now()});await new Promise(r=>setTimeout(r,8));assert.equal(done,false);
 f.put(path,{...projection,revision:4,requests:[{id:ask.id,shipId:'ship-a',status:'pending'}]});assert.equal((await job).ok,true);assert.equal((await f.api.query('ship')).data.id,null);
});
test('navio não revela ocupação como livre se identidade não veio; vagas de outro jogador não são assumidas',async()=>{
 const f=fixture(),sid='a'.repeat(32),base='forjaNaval/coreNaval/'+room,path=base+'/players/'+uid;
 f.put(path,{configured:true,sessionId:sid,revision:3,at:Date.now(),shipId:'ship-a',ships:[{id:'ship-a',name:'A',roles:[{id:'r1',name:'Função',occupant:{kind:'player',id:'outro'}}]}],requests:[]});
 assert.equal((await f.api.query('ship')).data.membershipKnown,true);
 assert.equal((await f.api.command('selectRole',{shipId:'ship-a',roleId:'r1',sessionId:sid,revision:3})).ok,false);
 assert.equal(f.writes.length,0);
});
test('mestre decide embarque; concorrente perde sem criar novo vínculo até ACK',async()=>{
 const f=fixture({owner:true}),sid='a'.repeat(32),base='forjaNaval/coreNaval/'+room,path=base+'/master';
 const req='8'.repeat(32),v={configured:true,sessionId:sid,revision:9,at:Date.now(),ships:[{id:'navio',name:'Navio',roles:[]}],requests:[{id:req,shipId:'navio',profileId:uid,status:'pending'}],memberships:[]};f.put(path,v);
 f.t.transaction=async(p,fn)=>{const x=fn(f.rows.get(p));if(!x)return {committed:false};f.put(p,x);f.writes.push([p,x]);return {committed:true,value:x}};
 const d=f.api.command('decideShipRequest',{sessionId:sid,revision:9,requestId:req,approve:true});await new Promise(r=>setTimeout(r,9));const ask=f.writes[0][1];
 assert.equal((await f.api.command('decideShipRequest',{sessionId:sid,revision:9,requestId:req,approve:false})).pending,true);
 f.put(base+'/masterReceipt',{id:ask.id,sessionId:sid,revision:10,ok:true,code:'ok',at:Date.now()});f.put(path,{...v,revision:10,requests:[],memberships:[{profileId:uid,shipId:'navio'}]});assert.equal((await d).ok,true);
 assert.equal((await f.api.command('decideShipRequest',{sessionId:sid,revision:9,requestId:req,approve:false})).ok,false);
});
test('conflito naval correlacionado só desbloqueia após recibo terminal e snapshot atual; timeout não autoriza retry',async()=>{
 const f=fixture(),sid='a'.repeat(32),base='forjaNaval/coreNaval/'+room,path=base+'/players/'+uid,receipts=base+'/receipts/'+uid;
 const proj={configured:true,sessionId:sid,revision:3,at:Date.now(),ships:[{id:'ship-a',name:'A'}],requests:[]};
 f.put(path,proj);f.t.transaction=async(p,fn)=>{const x=fn(f.rows.get(p));if(!x)return{committed:false};f.put(p,x);f.writes.push([p,x]);return{committed:true,value:x}};
 const p={shipId:'ship-a',revision:3,sessionId:sid},job=f.api.command('requestShip',p);await new Promise(r=>setTimeout(r,9));const id=f.writes[0][1].id;
 f.put(receipts,{id,sessionId:sid,ok:false,code:'conflict',revision:4,at:Date.now()});
 let done=false;job.then(()=>done=true);await new Promise(r=>setTimeout(r,7));assert.equal(done,false);
 assert.equal((await f.api.command('requestShip',p)).pending,true);assert.equal(f.writes.length,1);
 f.put(path,{...proj,revision:4});const rejected=await job;assert.equal(rejected.ok,false);assert.equal(rejected.pending,undefined);
 assert.equal((await f.api.command('requestShip',p)).ok,false);assert.equal(f.writes.length,1);
 const fresh={...p,revision:4},lost=await f.api.command('requestShip',fresh);assert.equal(lost.pending,true);assert.equal(f.writes.length,2);
 f.put(path,{...proj,revision:5});assert.equal((await f.api.command('requestShip',{...fresh,revision:5})).pending,true);assert.equal(f.writes.length,2);
 // Nem o ID correto de uma sessão diferente, nem código de resultado incerto podem liberar a fila.
 const second=f.writes[1][1].id;f.put(receipts,{id:second,sessionId:'b'.repeat(32),ok:false,code:'conflict',revision:5,at:Date.now()});
 assert.equal((await f.api.command('requestShip',{...fresh,revision:5})).pending,true);f.put(receipts,{id:second,sessionId:sid,ok:false,code:'uncertain',revision:5,at:Date.now()});
 assert.equal((await f.api.command('requestShip',{...fresh,revision:5})).pending,true);assert.equal(f.writes.length,2);
 f.put(r+'/bridge',{at:Date.now(),sessionId:'b'.repeat(32)});f.put(path,{...proj,sessionId:'b'.repeat(32),revision:6});
 assert.equal((await f.api.command('requestShip',{...fresh,revision:6})).ok,false);assert.equal(f.writes.length,2);
});
test('liberações globais são próprias do mestre e usam CAS com confirmação; não fingem liberação individual',async()=>{
 const f=fixture({owner:true}),path=r+'/unlocks';f.put(path,{levelUp:true,partyLevel:2});
 const m=(await f.api.query('master')).data;assert.equal(m.capabilities.masterGlobalRelease,true);assert.equal(m.globalReleases.find(a=>a.id==='partyLevel').value,2);assert.equal(m.globalReleases.find(a=>a.id==='arcane').value,false);
 f.t.transaction=async(p,fn)=>{assert.equal(p,path);const next=fn(f.rows.get(p));if(next===undefined)return{committed:false};f.put(p,next);f.writes.push([p,next]);return{committed:true,value:next}};
 let result=await f.api.command('masterRelease',{scope:'party',feature:'arcane',value:true,expectedValue:false});assert.equal(result.ok,true);assert.equal(f.rows.get(path).arcane,true);
 assert.equal((await f.api.command('masterRelease',{scope:'party',feature:'arcane',value:false,expectedValue:false})).ok,false);
 assert.equal((await f.api.command('masterRelease',{scope:'party',feature:'partyLevel',value:21,expectedValue:2})).ok,false);
 assert.equal((await f.api.command('masterRelease',{scope:'character',feature:'arcane',value:true})).ok,false);
 assert.equal((await f.api.command('masterRelease',{scope:'party',feature:'partyLevel',value:null,expectedValue:2})).ok,true);assert.equal(f.rows.get(path).partyLevel,undefined);
 assert.equal((await f.api.command('masterRelease',{scope:'party',feature:'levelUp',value:false,expectedValue:true})).ok,true);assert.equal(f.rows.get(path).levelUp,undefined);
 const player=fixture();assert.equal((await player.api.command('masterRelease',{scope:'party',feature:'arcane',value:true})).ok,false);assert.equal(player.writes.length,0);
});
test('mestre edita descrição de ficha Core existente e só confirma via recibo correlacionado; ator é mestre real',async()=>{
 const {digest}=await import('../src/services/projections.js');const f=fixture({owner:true}),target='mp-link-'+'7'.repeat(32),targetS='forjaNaval/sheets/'+room+'/'+target,targetA='forjaNaval/actions/'+room+'/'+target;
 const fields={characterId:cid,name:'Teste',phase:'play',attrs:{Vigor:6},skills:{Curar:4},advances:1},rev=await digest(fields),sid='a'.repeat(32),q={id:'2'.repeat(32),characterId:cid,sessionId:sid,digest:rev},old={fields,meta:{active:true,by:target,at:1},fg:{coreRequest:q,asked:1,made:1,requestedCharacterId:cid}};
 const card={name:'Teste',wounds:2,maxWounds:3};f.put(targetS,old);f.put(targetS+'/fields',fields);f.put(targetS+'/meta',old.meta);f.put(targetS+'/fg/coreRequest',q);f.put(targetA+'/sheetReceipt',{...q,at:2});f.put(r+'/players/'+target,card);
 const detail=await f.api.query('characterDetail',{id:target});assert.ok(detail.data.editableFields.some(x=>x.id==='name'));
 f.t.transaction=async(p,fn)=>{assert.equal(p,targetS);const row=fn(f.rows.get(p));if(!row)return {committed:false};f.put(p,row);f.put(p+'/fields',row.fields);f.put(p+'/meta',row.meta);f.put(p+'/fg/coreRequest',row.fg.coreRequest);f.writes.push([p,row]);return {committed:true,value:row}};
 const payload={kind:'character',profileId:target,id:cid,revision:rev,patch:{name:'Nova'}};
 assert.equal((await f.api.command('masterEdit',{...payload,profileId:'mp-link-'+'0'.repeat(32)})).ok,false);
 assert.equal((await f.api.command('masterEdit',{...payload,patch:{advances:99}})).ok,false);
 const job=f.api.command('masterEdit',payload);await new Promise(r=>setTimeout(r,10));const row=f.writes[0][1];assert.equal(row.meta.by,uid);assert.equal(row.fields.characterId,cid);assert.equal(row.fields.advances,1);assert.equal(row.fields.name,'Nova');assert.equal(row.history[row.fg.coreRequest.id].by,uid);
 f.put(targetA+'/sheetReceipt',{...row.fg.coreRequest,at:4});assert.equal((await job).ok,true);assert.deepEqual(f.rows.get(r+'/players/'+target),card);
});
test('subscribe sessão reflete revogação e unsubscribe não dispara mais',async()=>{
 const f=fixture(),out=[];const stop=f.api.subscribe('session',{},x=>out.push(x));await new Promise(r=>setTimeout(r,9));assert.equal(out.at(-1).data.role,'player');
 f.put('forjaNaval/access/'+uid,null);await new Promise(r=>setTimeout(r,9));assert.ok(!out.at(-1).data);stop();const n=out.length;
 f.put('forjaNaval/access/'+uid,{role:'player'});await new Promise(r=>setTimeout(r,9));assert.equal(out.length,n);
});
test('combate projeta iniciativa revelada, vez e permissão sem dados do mapa',async()=>{
 const f=fixture(),id='combattracker.list.pc',sid='a'.repeat(32);
 f.put(r+'/scene',{round:3,list:[{id:'npc',name:'Desconhecido',parry:8},{id,name:'PJ',uid,turn:true}]});
 f.put(a+'/state',{acts:[{kind:'t',item:'pass-3'}]});
 assert.deepEqual((await f.api.query('combat')).data,{
  initiative:['Desconhecido','PJ'],active:'PJ',myTurn:true,canEndTurn:true,turnId:'3:'+id,sessionId:sid
 });
 f.put(r+'/bridge',null);
 assert.deepEqual((await f.api.query('combat')).data.initiative,[]);
});
test('queda após envio: a nova sessão aceita nova intenção sem reenviar a incerta',async()=>{
 const f=fixture(),p={id:'a:vigor',requestId:'primeira'};
 assert.equal((await f.api.command('action',p)).pending,true);
 f.put(r+'/bridge',{at:Date.now(),sessionId:'c'.repeat(32)});
 assert.equal((await f.api.command('action',p)).pending,true);
 assert.equal(f.writes.length,1);
 f.t.write=async(path,q)=>{
  f.writes.push([path,q]);
  f.put(a+'/state',{done:{id:q.id,sessionId:q.sessionId,code:'ok'}});
 };
 const next=await f.api.command('action',{...p,requestId:'segunda'});
 assert.equal(next.ok,true);assert.equal(f.writes.length,2);
 assert.notEqual(f.writes[0][1].id,f.writes[1][1].id);
});
test('ficha FG somente leitura, sem fallback de navio para jogador desconectado',async()=>{
 const f=fixture(),sid='a'.repeat(32),path='forjaNaval/coreNaval/'+room+'/players/'+uid;
 f.put(path,{hostOnly:true,configured:true,at:Date.now(),sessionId:sid,revision:3,shipId:'um',ships:[{id:'um',name:'Teste',state:{cp:2,wounds:1,woundsMax:4,commonCrew:8,notes:'texto privado'},roles:[{id:'leme'}]}]});
 const result=(await f.api.query('ship')).data;
 assert.equal(result.cp,2);assert.equal(result.hull,3);assert.equal(result.notes,undefined);assert.equal(result.hostOnly,true);
 assert.equal(result.capabilities.selectRole,false);
 assert.equal((await f.api.command('selectRole',{shipId:'um',roleId:'leme',sessionId:sid,revision:3})).ok,false);
 assert.equal(f.writes.length,0);
 f.put(r+'/bridge',null);f.put(r+'/ship',{name:'Navio de outra tripulação'});
 assert.equal((await f.api.query('ship')).data,null);
});
