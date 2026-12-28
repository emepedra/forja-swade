const test=require('node:test'),a=require('node:assert/strict'),X=require('../naval/sheet.js');
const initial=()=>({characterId:'a'.repeat(32),currentWounds:0,campaignRules:true,phase:'creation',wealthDie:6,wealthBaseline:null,name:'',concept:'',race:'human',heritage:'human',background:'',attrs:{Vigor:4,'Força':4},skills:{Lutar:0},hinds:{},edges:{},edgeOptions:{},manual:{},notes:{},inventory:{},selectedPowers:[],money:0});
const full=()=>({...initial(),name:'Ana',attrs:{Vigor:8,'Força':6},skills:{Lutar:6},hinds:{lento:1},edges:{sorte:'free'},edgeOptions:{'arma-predileta':{weapon:'Espada',trait:'Lutar'}},manual:{sorte:true},inventory:{corda:2},selectedPowers:['raio','cura'],wealthBaseline:6});
// Banco minimo: update grava e avisa todos os ouvintes na hora, como o SDK faz.
function db(){
 let root={},subs=[];const at=p=>p.split('/').filter(Boolean).reduce((o,k)=>o?.[k],root)??null;
 const put=(p,v)=>{const ks=p.split('/'),last=ks.pop();let o=root;for(const k of ks)o=o[k]??={};if(v===null)delete o[last];else o[last]=structuredClone(v)};
 const tell=()=>{for(const [p,f] of [...subs])f({val:()=>structuredClone(at(p))})};
 const ref=p=>({child:c=>ref(p+'/'+c),on:(_,f)=>{subs.push([p,f]);f({val:()=>structuredClone(at(p))})},off:(_,f)=>{subs=subs.filter(x=>x[1]!==f)},once:async()=>({val:()=>structuredClone(at(p))}),set:async v=>{put(p,v);tell()},remove:async()=>{put(p,null);tell()},update:async o=>{for(const [k,v] of Object.entries(o))put(p+'/'+k,v);tell()}});
 return {ref:ref('s'),raw:()=>at('s')};
}
let ids=0;
function device(d,sheet,me='u'){
 const v={s:sheet,saved:null};
 v.sync=X.createSync({ref:d.ref,me,stamp:1,now:()=>1e9,newId:()=>'h'+ids++,load:()=>v.saved,save:x=>v.saved=x,initial,onRemote:()=>{if(v.sync?.isActive()){const n=v.sync.pull(v.s);if(n)v.s=n}},onError:e=>{throw e}});
 v.sync.listen();v.push=()=>v.sync.push(()=>v.s);return v;
}
test('ficha vira campos e volta igual',()=>{const s=full(),back=X.unflatten(X.fromTree({name:'Ana',...Object.fromEntries(Object.entries(X.flatten(s)).reduce((m,[k,v])=>{const [g,i]=k.split(/\/(.*)/);if(i===undefined)m.set(g,v);else m.set(g,{...(m.get(g)||{}),[i]:v});return m},new Map()))}),initial());a.deepEqual(back,s)});
test('celular, computador e mestre editam campos diferentes',async()=>{
 const d=db(),one=device(d,full());await one.sync.replace(one.s,'');
 const two=device(d,initial());two.sync.start(two.sync.remote());two.s=two.sync.read({json:JSON.stringify(two.sync.remote())});a.equal(two.s.name,'Ana');
 one.s={...one.s,concept:'Capitã'};two.s={...two.s,attrs:{...two.s.attrs,Vigor:10}};
 await one.push();await two.push();
 for(const x of [one,two]){a.equal(x.s.concept,'Capitã');a.equal(x.s.attrs.Vigor,10)}
});
test('mudança sem internet não apaga a do outro lado',async()=>{
 const d=db(),one=device(d,full());await one.sync.replace(one.s,'');const two=device(d,structuredClone(one.s));two.sync.start(one.sync.remote());
 one.sync.close();one.s={...one.s,edges:{...one.s.edges,rapido:'paid'}};
 two.s={...two.s,name:'Ana Bonny',hinds:{}};await two.push();
 const again=device(d,one.s);again.saved=one.saved;const s2=X.createSync({ref:d.ref,me:'u',stamp:1,now:()=>1e9,newId:()=>'h'+ids++,load:()=>one.saved,save:()=>{},initial});s2.listen();
 s2.start();const n=s2.pull(one.s);a.equal(n.name,'Ana Bonny');a.deepEqual(n.hinds,{});a.equal(n.edges.rapido,'paid');await s2.push(()=>n);a.equal(d.raw().fields.edges.rapido,'paid');a.equal(d.raw().fields.name,'Ana Bonny');
});
test('campo desconhecido do banco não é apagado',async()=>{const d=db(),one=device(d,full());await one.sync.replace(one.s,'');await d.ref.child('fields/novidade').set(3);one.s={...one.s,concept:'x'};await one.push();a.equal(d.raw().fields.novidade,3);a.equal(d.raw().fields.concept,'x')});
test('trocar a ficha guarda a anterior e versões têm limite',async()=>{
 const d=db(),one=device(d,full());await one.sync.replace(one.s,'');a.equal((await one.sync.versions()).length,0);
 const other={...initial(),characterId:'b'.repeat(32),name:'Beto'};one.s=other;await one.sync.replace(other);
 const v=await one.sync.versions();a.equal(v.length,1);a.equal(v[0].name,'Ana');a.deepEqual(one.sync.read(v[0]),full());a.equal(d.raw().fields.name,'Beto');a.equal(d.raw().fields.edges?.sorte,undefined);
 for(let i=0;i<25;i++)await one.sync.replace({...other,concept:'v'+i});a.equal((await one.sync.versions()).length,20);
});
test('ferimentos não entram na ficha da conta',()=>a.equal('currentWounds' in X.flatten({...full(),currentWounds:3}),false));
