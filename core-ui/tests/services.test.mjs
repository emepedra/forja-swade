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
 f.put(a+'/state',{done:{id:'deadbeef',code:'ok'}}); await new Promise(r=>setTimeout(r,6));f.put(a+'/state',{done:{id:q.id,code:'ok',sessionId:q.sessionId}});
 assert.equal((await job).ok,true);assert.equal((await f.api.command('action',p)).ok,true);assert.equal(f.writes.length,1);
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
test('subscribe sessão reflete revogação e unsubscribe não dispara mais',async()=>{
 const f=fixture(),out=[];const stop=f.api.subscribe('session',{},x=>out.push(x));await new Promise(r=>setTimeout(r,9));assert.equal(out.at(-1).data.role,'player');
 f.put('forjaNaval/access/'+uid,null);await new Promise(r=>setTimeout(r,9));assert.ok(!out.at(-1).data);stop();const n=out.length;
 f.put('forjaNaval/access/'+uid,{role:'player'});await new Promise(r=>setTimeout(r,9));assert.equal(out.length,n);
});
