'use strict';
// Regras e transacoes reais, no emulador: npm run test:emulator
const {test,after}=require('node:test'),a=require('node:assert/strict');
const firebase=require('firebase/compat/app').default||require('firebase/compat/app');require('firebase/compat/auth');require('firebase/compat/database');
const N=require('../naval/sync.js'),M=require('../naval/model.js').createModel(require('../naval/catalog.json'));
const {customToken}=require('./link-auth-fixture.cjs');
const NS='demo-forja-naval-default-rtdb',ROOM='c'.repeat(32),apps=[];
const admin=(path,body)=>fetch('http://127.0.0.1:9000/'+path+'.json?ns='+NS,{method:'PUT',headers:{Authorization:'Bearer owner'},body:JSON.stringify(body)}).then(r=>{if(!r.ok)throw Error(path+' '+r.status)});
async function login(name){
 const app=firebase.initializeApp({apiKey:'demo-key',projectId:'demo-forja-naval',databaseURL:'http://127.0.0.1:9000?ns='+NS},name+Math.random());apps.push(app);
 app.auth().useEmulator('http://127.0.0.1:9099',{disableWarnings:true});const db=app.database();
 const {user}=await app.auth().signInWithCustomToken(customToken(name));
 return {uid:user.uid,db,player:uid=>db.ref('forjaNaval/rooms/'+ROOM+'/players/'+uid)};
}
const denied=p=>a.rejects(p,e=>/permission/i.test(e.code||e.message));
const sheet=(wounds,maxWounds=3)=>({name:'Ana',wealth:6,wounds,maxWounds,portrait:''});
after(()=>Promise.all(apps.map(x=>x.delete())));

test('mestre e jogador mexem nos ferimentos sem um apagar o outro',async()=>{
 const owner=await login('dono'),master=await login('mestre'),ana=await login('ana'),beto=await login('beto'),out=await login('fora');
 await admin('forjaNaval',{ownerLinkUid:'dono',ownerReady:true,access:{[master.uid]:{role:'manager'},[ana.uid]:{role:'player'},[beto.uid]:{role:'player'}},rooms:{[ROOM]:{ship:M.initial('escuna'),players:{[ana.uid]:sheet(1)}}}});
 const total=async()=>(await master.player(ana.uid).once('value')).val().wounds;
 a.equal(await N.adjustWounds(master.player(ana.uid),1),2,'mestre altera o jogador');
 a.equal(await N.adjustWounds(owner.player(ana.uid),-1),1,'dono da mesa altera o jogador');
 for(let i=0;i<5;i++){await N.setWounds(master.player(ana.uid),1);await Promise.all([N.adjustWounds(master.player(ana.uid),2),N.adjustWounds(ana.player(ana.uid),-1)]);a.ok([2,3].includes(await total()))}
 await N.setWounds(master.player(ana.uid),0);await Promise.all([1,1,1].map((d,i)=>N.adjustWounds([master,ana,owner][i].player(ana.uid),d)));a.equal(await total(),3,'três mudanças juntas');
 a.equal(await N.adjustWounds(master.player(ana.uid),5),3,'respeita o limite');

 await N.publishProfile(M,ana.player(ana.uid),{name:'Ana Nova',wealth:8,wounds:0,maxWounds:3});a.equal(await total(),3,'ficha antiga não apaga ferimentos');
 a.equal((await N.publishProfile(M,beto.player(beto.uid),{name:'Beto',wealth:6,wounds:2,maxWounds:3})).wounds,2,'primeira publicação leva os ferimentos');

 await denied(N.adjustWounds(beto.player(ana.uid),-1));await denied(out.player(ana.uid).child('wounds').set(0));
 const ref=master.player(ana.uid);await ref.child('name').set('Nome pelo mestre');await denied(beto.player(ana.uid).child('name').set('Outro'));await denied(ref.child('wounds').remove());await denied(ref.remove());await denied(ref.child('wounds').set(9));await denied(ref.child('wounds').set(1.5));
 await denied(master.player('ninguem').child('wounds').set(1));await a.rejects(N.adjustWounds(master.player('ninguem'),1),/não encontrada/);
 a.equal(await total(),3);
});

test('benes e condições: mestre e jogador mudam, os outros não',async()=>{
 const R=require('../naval/recursos.js'),master=await login('mestre3'),ana=await login('ana3'),beto=await login('beto3');
 await admin('forjaNaval',{ownerLinkUid:'dono',ownerReady:true,access:{[master.uid]:{role:'manager'},[ana.uid]:{role:'player'},[beto.uid]:{role:'player'}},rooms:{[ROOM]:{ship:M.initial('escuna'),players:{[ana.uid]:sheet(1)}}}});
 const gm=master.player(ana.uid),me=ana.player(ana.uid);await R.change(gm,{set:{bennies:3,shaken:1}});
 await Promise.all([R.change(gm,{add:{bennies:1}}),R.change(me,{add:{bennies:-2},set:{shaken:0}})]);const c=(await gm.once('value')).val();a.deepEqual([c.play.bennies,c.play.shaken,c.wounds],[2,0,1]);
 const mark={link:'aaaaaaaa',n:1,seen:'2.0.0'};await R.change(gm,{add:{wounds:1},mark});await R.change(gm,{add:{wounds:1},mark});a.equal((await gm.once('value')).val().wounds,2,'a mesma mudança do FG conta uma vez');
 await denied(R.change(beto.player(ana.uid),{add:{bennies:1}}));for(const [k,v] of [['bennies',21],['fatigue',3],['shaken',2],['pp',-1],['intruso',1]])await denied(gm.child('play/'+k).set(v));await denied(gm.child('fg/link').set('x'));
});
test('ficha inteira: dono e mestre editam, os outros nem leem',async()=>{
 const X=require('../naval/sheet.js'),stamp=firebase.database.ServerValue.TIMESTAMP,master=await login('mestre2'),ana=await login('ana2'),beto=await login('beto2'),out=await login('fora2');
 await admin('forjaNaval',{ownerLinkUid:'dono',ownerReady:true,access:{[master.uid]:{role:'manager'},[ana.uid]:{role:'player'},[beto.uid]:{role:'player'}},rooms:{[ROOM]:{ship:M.initial('escuna')}}});
 const at=(who,uid)=>who.db.ref('forjaNaval/sheets/'+ROOM+'/'+uid),initial=()=>({characterId:'a'.repeat(32),name:'',concept:'',attrs:{Vigor:4},skills:{Lutar:0},hinds:{},edges:{},inventory:{},selectedPowers:[]});
 const sync=who=>{let s={...initial(),name:'Ana',attrs:{Vigor:8}},x;const o={get s(){return s},set s(v){s=v},ready:null};o.ready=new Promise(ok=>{x=o.sync=X.createSync({ref:at(who,ana.uid),me:who.uid,stamp,newId:N.roomId,load:()=>null,save(){},initial,onRemote:()=>{ok();if(x?.isActive()){const n=x.pull(s);if(n)s=n}}});x.listen()});return o};
 const mine=sync(ana);await mine.ready;await mine.sync.replace(mine.s,'');
 const gm=sync(master);await gm.ready;gm.sync.start(gm.sync.remote());a.equal(gm.s.name,'Ana');
 gm.s={...gm.s,attrs:{Vigor:10}};mine.s={...mine.s,concept:'Capitã',edges:{sorte:'free'}};await Promise.all([gm.sync.push(()=>gm.s),mine.sync.push(()=>mine.s)]);
 // Direto no banco: o aparelho da Ana responderia com o que tem em memoria, talvez antes de receber a mudanca do mestre.
 const f=await fetch('http://127.0.0.1:9000/forjaNaval/sheets/'+ROOM+'/'+ana.uid+'/fields.json?ns='+NS,{headers:{Authorization:'Bearer owner'}}).then(r=>r.json());a.equal(f.attrs.Vigor,10);a.equal(f.concept,'Capitã');a.equal(f.edges.sorte,'free');
 for(let i=0;i<50&&(mine.s.attrs.Vigor!==10||gm.s.concept!=='Capitã');i++)await new Promise(r=>setTimeout(r,50));a.equal(mine.s.attrs.Vigor,10);a.equal(gm.s.concept,'Capitã');
 await mine.sync.replace({...mine.s,name:'Outra'});a.equal((await mine.sync.versions()).at(-1).name,'Ana');
 await master.db.ref('forjaNaval/sheets/'+ROOM).once('value');
 for(const w of [beto,out]){await denied(at(w,ana.uid).once('value'));await denied(at(w,ana.uid).child('fields/name').set('X'));await denied(w.db.ref('forjaNaval/sheets/'+ROOM).once('value'))}
 await denied(at(master,'ninguem').set({fields:{characterId:'a'.repeat(32),name:'X',attrs:{Vigor:4},skills:{Lutar:0}},meta:{at:stamp,by:master.uid,active:true}}));
 // Apagar a propria ficha e permitido desde a Fase 2.6 (28/12); a de outro jogador, nunca.
 const ref=at(ana,ana.uid);for(const w of [beto,out])await denied(at(w,ana.uid).remove());await denied(ref.child('meta/by').set(master.uid==='x'?'':'outro'));await denied(ref.child('fields/name').set('x'.repeat(10001)));await denied(ref.child('intruso').set(1));await denied(ref.child('fields/attrs').remove());
 // Exportar e do jogador; importar e marcar como criado e do mestre.
 await ref.child('fg').update({asked:stamp,requestedCharacterId:'a'.repeat(32)});await denied(ref.child('fg').update({asked:stamp,requestedCharacterId:'b'.repeat(32)}));await denied(at(beto,ana.uid).child('fg/asked').set(stamp));await denied(ref.child('fg/error').set('identidade'));await denied(ref.child('fg/go').set(stamp));await denied(ref.child('fg/made').set(stamp));const gmRef=at(master,ana.uid);await gmRef.child('fg/go').set(stamp);await gmRef.child('fg/made').set(stamp);await ref.child('fg/asked').set(stamp);await denied(ref.child('fg/outro').set(1));await denied(ref.child('fg/go').set(stamp));await ref.child('fields/extras/invlist-id-00001').set('["invlist","Mapa",1]');
 mine.sync.close();gm.sync.close();
 await ref.remove();a.equal((await ref.once('value')).val(),null);
});
test('modo ação: só o painel do mestre publica o combate, e cada um só pede pelo seu personagem',async()=>{
 const stamp=firebase.database.ServerValue.TIMESTAMP,master=await login('mestre4'),ana=await login('ana4'),beto=await login('beto4'),out=await login('fora4');
 await admin('forjaNaval',{ownerLinkUid:'dono',ownerReady:true,access:{[master.uid]:{role:'manager'},[ana.uid]:{role:'player'},[beto.uid]:{role:'player'}},rooms:{[ROOM]:{ship:M.initial('escuna')}}});
 const scene=w=>w.db.ref('forjaNaval/rooms/'+ROOM+'/scene'),act=(w,uid,k)=>w.db.ref('forjaNaval/actions/'+ROOM+'/'+uid+(k?'/'+k:'')),id='combattracker.combatantgroups.id-00001.combatants.id-00001';
 const now={at:stamp,round:1,list:[{id,name:'Ana',pc:true,side:'aliado',turn:true,uid:ana.uid}]},state={at:stamp,targets:[id],acts:[{kind:'w',item:'id-00001',name:'Sabre',key:'',note:'Str+d6'}],hits:[{item:id+'.pendingattacks.id-00001',name:'Sabre',target:id,raise:true}],done:{id:'0a0a0a0a',code:'ok'}},ask={id:'0a0a0a0a',at:stamp,target:id,kind:'w',item:'id-00001'};
 await scene(master).set(now);await act(master,ana.uid,'state').set(state);a.equal((await scene(ana).once('value')).val().round,1);a.equal((await act(ana,ana.uid,'state').once('value')).val().acts.length,1);
 await act(ana,ana.uid,'ask').set(ask);await act(master,ana.uid,'ask').set(ask);await master.db.ref('forjaNaval/actions/'+ROOM).once('value');
 await denied(scene(ana).set(now));await denied(act(ana,ana.uid,'state').set(state));for(const w of [beto,out]){await denied(act(w,ana.uid,'ask').set(ask));await denied(act(w,ana.uid).once('value'))}await denied(scene(out).once('value'));await denied(beto.db.ref('forjaNaval/actions/'+ROOM).once('value'));
 for(const bad of [{kind:'z'},{item:'a~b'},{target:'a b'},{id:'x'},{at:Date.now()+9e6},{intruso:1}])await denied(act(ana,ana.uid,'ask').set({...ask,...bad}));await denied(scene(master).set({...now,intruso:1}));await scene(master).remove();
});
test('área do mestre: cenas e NPCs só o mestre e o dono leem e mudam',async()=>{
 const stamp=firebase.database.ServerValue.TIMESTAMP,owner=await login('dono'),master=await login('mestre5'),ana=await login('ana5'),out=await login('fora5');
 await admin('forjaNaval',{ownerLinkUid:'dono',ownerReady:true,access:{[master.uid]:{role:'manager'},[ana.uid]:{role:'player'}},rooms:{[ROOM]:{ship:M.initial('escuna')}}});
 const at=(w,p='')=>w.db.ref('forjaNaval/master/'+ROOM+p),scene='/scenes/'+'a'.repeat(32),npc=scene+'/npcs/'+'b'.repeat(32);
 const attrs={agility:6,smarts:6,spirit:6,strength:6,vigor:8},one={name:'Guarda',wild:false,count:6,attrs,skills:'Lutar d6',at:stamp};
 await at(master,scene).set({name:'Cais',notes:'',at:stamp});await at(master,npc).set(one);await at(owner,scene+'/notes').set('Foge se perder metade.');await at(master,npc+'/go').set(stamp);await at(master,npc+'/made').set(stamp);await at(master,'/ponte').set({at:stamp});
 a.equal((await at(owner).once('value')).val().scenes['a'.repeat(32)].npcs['b'.repeat(32)].count,6);
 for(const w of [ana,out])for(const p of ['',scene,npc+'/name','/ponte']){await denied(at(w,p).once('value'));await denied(at(w,p).set(p.endsWith('name')?'X':one));await denied(at(w,p).remove())}
 await denied(ana.db.ref('forjaNaval/master').once('value'));await denied(master.db.ref('forjaNaval/master').once('value'));
 for(const bad of [{count:0},{count:31},{count:1.5},{name:''},{name:'x'.repeat(81)},{wild:1},{skills:'x'.repeat(301)},{attrs:{...attrs,vigor:7}},{attrs:{vigor:6}},{attrs:{...attrs,sorte:6}},{go:Date.now()+9e6},{intruso:1}])await denied(at(master,npc).set({...one,...bad}));
 await denied(at(master,scene+'/notes').set('x'.repeat(5001)));await denied(at(master,'/scenes/curta').set({name:'X',at:stamp}));await denied(at(master,'/intruso').set(1));await denied(master.db.ref('forjaNaval/master/'+'e'.repeat(32)+scene).set({name:'X',at:stamp}));
 await at(master,npc).remove();await at(master,scene).remove();
});
test('liberações da criação: a mesa lê, só o mestre muda',async()=>{
 const master=await login('mestre6'),ana=await login('ana6'),out=await login('fora6'),at=w=>w.db.ref('forjaNaval/rooms/'+ROOM+'/unlocks');
 await admin('forjaNaval',{ownerLinkUid:'dono',ownerReady:true,access:{[master.uid]:{role:'manager'},[ana.uid]:{role:'player'}},rooms:{[ROOM]:{ship:M.initial('escuna')}}});
 await denied(at(ana).child('arcane').set(true));await at(master).child('arcane').set(true);a.equal((await at(ana).once('value')).val().arcane,true);
 for(const key of ['races','offEraEquipment']){
  await denied(at(ana).child(key).set(true));
  await denied(at(master).child(key).set(false));
  await at(master).child(key).set(true);
  await denied(at(ana).child(key).remove());
  await at(master).child(key).remove();
 }
 await denied(at(ana).child('levelUp').set(true));
 await denied(at(master).child('levelUp').set(false));
 await at(master).child('levelUp').set(true);
 a.deepEqual((await at(ana).once('value')).val(),{arcane:true,levelUp:true});
 await denied(at(ana).child('levelUp').remove());
 await at(master).child('levelUp').remove();
 a.deepEqual((await at(ana).once('value')).val(),{arcane:true});
 await denied(at(ana).remove());await denied(at(out).once('value'));for(const bad of [{arcane:1},{arcane:false},{outro:true}])await denied(at(master).set(bad));await at(master).child('arcane').remove();
});

test('adapters de ação: UID, alvo preservado e item estritamente validado',async()=>{
 const stamp=firebase.database.ServerValue.TIMESTAMP,master=await login('mestre-adapt'),ana=await login('ana-adapt'),beto=await login('beto-adapt'),out=await login('fora-adapt');
 await admin('forjaNaval',{ownerLinkUid:'dono',ownerReady:true,access:{[master.uid]:{role:'manager'},[ana.uid]:{role:'player'},[beto.uid]:{role:'player'}},rooms:{[ROOM]:{ship:M.initial('escuna')}}});
 const req=(w,uid)=>w.db.ref('forjaNaval/actions/'+ROOM+'/'+uid+'/ask');
 const own=req(ana,ana.uid),mk=(kind,item,target='-')=>({id:'deadbeef',at:stamp,target,kind,item});
 for(const [kind,item] of [['e','id-1'],['g','id-1'],['b','spend'],['b','r0123abcd'],['o','ct.a.pendingattacks.b'],['k','self'],['h','self'],['i','self'],['t','pass-12'],['t','hold-999'],['j','s-id-1'],['j','r-id-2']]){
 await own.set(mk(kind,item));await denied(own.set(mk(kind,item,'x')));await denied(req(beto,ana.uid).set(mk(kind,item)));await denied(req(out,ana.uid).set(mk(kind,item)));
 }
 for(const [kind,item] of [['e','other.id'],['g','x'.repeat(65)],['b','bad'],['b','r123'],['k','other'],['h','other'],['i','other'],['t','status'],['t','pass-0'],['t','hold-1000'],['j','s-'],['j','s-other.item'],['o','x~y']])await denied(own.set(mk(kind,item)));
});
