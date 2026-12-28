'use strict';
// Regras e transacoes reais, no emulador: npm run test:emulator
const {test,after}=require('node:test'),a=require('node:assert/strict');
const firebase=require('firebase/compat/app').default||require('firebase/compat/app');require('firebase/compat/auth');require('firebase/compat/database');
const N=require('../naval/sync.js'),M=require('../naval/model.js').createModel(require('../naval/catalog.json'));
const NS='demo-forja-naval-default-rtdb',ROOM='c'.repeat(32),apps=[];
const admin=(path,body)=>fetch('http://127.0.0.1:9000/'+path+'.json?ns='+NS,{method:'PUT',headers:{Authorization:'Bearer owner'},body:JSON.stringify(body)}).then(r=>{if(!r.ok)throw Error(path+' '+r.status)});
async function login(name){
 const app=firebase.initializeApp({apiKey:'demo-key',projectId:'demo-forja-naval',databaseURL:'http://127.0.0.1:9000?ns='+NS},name+Math.random());apps.push(app);
 app.auth().useEmulator('http://127.0.0.1:9099',{disableWarnings:true});const db=app.database();
 const {user}=await app.auth().signInWithCredential(firebase.auth.GoogleAuthProvider.credential(JSON.stringify({sub:name,email:name+'@example.test',email_verified:true})));
 return {uid:user.uid,db,player:uid=>db.ref('forjaNaval/rooms/'+ROOM+'/players/'+uid)};
}
const denied=p=>a.rejects(p,e=>/permission/i.test(e.code||e.message));
const sheet=(wounds,maxWounds=3)=>({name:'Ana',wealth:6,wounds,maxWounds,portrait:''});
after(()=>Promise.all(apps.map(x=>x.delete())));

test('mestre e jogador mexem nos ferimentos sem um apagar o outro',async()=>{
 const owner=await login('dono'),master=await login('mestre'),ana=await login('ana'),beto=await login('beto'),out=await login('fora');
 await admin('forjaNaval',{ownerEmail:'dono@example.test',access:{[master.uid]:{role:'manager'},[ana.uid]:{role:'player'},[beto.uid]:{role:'player'}},rooms:{[ROOM]:{ship:M.initial('escuna'),players:{[ana.uid]:sheet(1)}}}});
 const total=async()=>(await master.player(ana.uid).once('value')).val().wounds;
 a.equal(await N.adjustWounds(master.player(ana.uid),1),2,'mestre altera o jogador');
 a.equal(await N.adjustWounds(owner.player(ana.uid),-1),1,'dono da mesa altera o jogador');
 for(let i=0;i<5;i++){await N.setWounds(master.player(ana.uid),1);await Promise.all([N.adjustWounds(master.player(ana.uid),2),N.adjustWounds(ana.player(ana.uid),-1)]);a.ok([2,3].includes(await total()))}
 await N.setWounds(master.player(ana.uid),0);await Promise.all([1,1,1].map((d,i)=>N.adjustWounds([master,ana,owner][i].player(ana.uid),d)));a.equal(await total(),3,'três mudanças juntas');
 a.equal(await N.adjustWounds(master.player(ana.uid),5),3,'respeita o limite');

 await N.publishProfile(M,ana.player(ana.uid),{name:'Ana Nova',wealth:8,wounds:0,maxWounds:3});a.equal(await total(),3,'ficha antiga não apaga ferimentos');
 a.equal((await N.publishProfile(M,beto.player(beto.uid),{name:'Beto',wealth:6,wounds:2,maxWounds:3})).wounds,2,'primeira publicação leva os ferimentos');

 await denied(N.adjustWounds(beto.player(ana.uid),-1));await denied(out.player(ana.uid).child('wounds').set(0));
 const ref=master.player(ana.uid);await denied(ref.child('name').set('Outro'));await denied(ref.child('wounds').remove());await denied(ref.remove());await denied(ref.child('wounds').set(9));await denied(ref.child('wounds').set(1.5));
 await denied(master.player('ninguem').child('wounds').set(1));await a.rejects(N.adjustWounds(master.player('ninguem'),1),/não encontrada/);
 a.equal(await total(),3);
});
