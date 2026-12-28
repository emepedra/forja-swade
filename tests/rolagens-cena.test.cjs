const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const load=()=>{const ctx={window:{},ForjaAcao:require('../naval/acao.js'),ForjaFichaFG:require('../personagem/ficha-fg.js'),Date};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../naval/fg/cena.js'),'utf8'),ctx);return ctx.window.PonteCena};
test('publica catalogo fora do rastreador apenas para vinculos ativos e aceita so pedido permitido',async()=>{
 const c=load(),writes=[],posts=[],subs={},disconnects=[];
 const room='0'.repeat(32),base='forjaNaval/actions/'+room;
 let alive=true,online=true;
 class Ref {constructor(path){this.path=path}child(p){return new Ref(this.path+'/'+p)}set(v){writes.push([this.path,JSON.parse(JSON.stringify(v))]);return Promise.resolve()}remove(){writes.push([this.path,null]);return Promise.resolve()}onDisconnect(){return {remove:()=>{disconnects.push(this.path);return Promise.resolve()},cancel:()=>Promise.resolve()}}on(e,fn){subs[this.path+':'+e]=fn}off(){}}
 c.open({room,db:{ref:p=>new Ref(p)},stamp:0,links:()=>[{uid:'own',id:'id-1'},{uid:'orphan',id:'id-3'}],players:()=>({own:{}}),online:()=>online,alive:()=>alive,post:async(p,q)=>posts.push([p,{...q}]),warn:()=>{}});
 c.show('R~0,A~id-1~a~agility~agility~~d6,A~id-1~s~id-00001~Teste~unskilled~,A~id-2~s~id-00001~Other~~d6,A~id-3~a~spirit~spirit~~d6');
 assert.ok(writes.some(([p,v])=>p===base+'/own/state'&&v?.acts.length===2));assert.ok(!writes.some(([p,v])=>p===base+'/orphan/state'&&v));assert.ok(!writes.some(([p,v])=>p===base+'/other/state'&&v));
 assert.ok(!writes.some(([p,v])=>p==='forjaNaval/rooms/'+room+'/scene'&&v));
 let id=0;const ask=(uid,kind,item,target='x')=>{const q={id:String(++id).padStart(8,'0'),at:Date.now(),target,kind,item};subs[base+':child_changed']({key:uid,child:()=>({val:()=>q})});return q};
 assert.ok(disconnects.includes(base+'/own/state'));const n=writes.length;online=false;c.refresh();online=true;c.refresh();assert.ok(writes.slice(n).some(([p,v])=>p===base+'/own/state'&&v));const good=ask('own','s','id-00001');await new Promise(r=>setImmediate(r));assert.equal(posts.length,1);assert.equal(posts[0][1].sheet,'id-1');assert.equal(posts[0][1].target,'x');
 subs[base+':child_changed']({key:'own',child:()=>({val:()=>good})});ask('own','w','id-00001');ask('own','a','foo');ask('own','s','id-00001','-');ask('other','s','id-00001');ask('orphan','a','spirit');
 await new Promise(r=>setImmediate(r));assert.equal(posts.length,1,'não executa ações inválidas, duplicadas ou de vínculo sem jogador');
 alive=false;c.refresh();assert.ok(writes.some(([p,v])=>p===base+'/own/state'&&v===null));c.close();
});
