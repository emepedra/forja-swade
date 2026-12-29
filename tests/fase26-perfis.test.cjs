'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../naval/access.js'),'utf8');
const uid=n=>'mp-link-'+String(n).repeat(32);
async function panel(confirmDelete){
 const profiles={[uid(1)]:{name:'Um',active:true},[uid(2)]:{name:'Dois',active:true},[uid(3)]:{name:'Pendente',active:false}};
 const grants={[uid(1)]:{name:'Um',role:'player'}};
 const writes=[],nodes={},buttons=[];
 const rows={
  insertAdjacentHTML(_,html){for(const m of html.matchAll(/data-delete-profile="([^"]+)"/g))buttons.push({dataset:{deleteProfile:m[1]}})},
  querySelectorAll(selector){return selector==='[data-delete-profile]'?buttons:[]}
 };
 nodes.pirateAdminRows=rows;
 const append=(...children)=>children.forEach(c=>nodes[c.id]=c);
 const document={
  getElementById:id=>id==='pirateLogin'?nodes[id]:nodes[id]??={replaceChildren(){},parentElement:{append}},
  createElement:()=>({addEventListener(){},showModal(){this.open=true}}),
  body:{append,classList:{add(){},remove(){}}}
 };
 const auth={currentUser:{uid:'gestor'},onAuthStateChanged(cb){cb(this.currentUser)}};
 const db={ref(p){return{
  on(_,cb){cb({val:()=>p.endsWith('/directory')?profiles:p.endsWith('/access')?grants:p.endsWith('/gestor')?{role:'manager'}:null})},
  once:async()=>({val:()=>false}),
  child(id){assert.equal(p,'forjaNaval/profileAuth/directory');return{transaction:async update=>{
   writes.push(id);
   if(update(profiles[id])!==null)return{committed:false};
   delete profiles[id];return{committed:true};
  }}}
 }}};
 const context={document,ForjaRoomAccess:{createClient:()=>({})},ForjaSheet:{confirmDelete},
  ForjaNavalSync:{connectAuth:async()=>({auth,db}),takeAccessLink(){},isLinkUser:async()=>true}};
 vm.runInNewContext(code,context);
 await context.ForjaAccess.start({});
 await new Promise(resolve=>setImmediate(resolve));
 nodes.pirateAccessButton.onclick();
 return {profiles,writes,buttons,grants,nodes};
}
test('Permissões oferece exclusão só para revogado e cancelar não grava',async()=>{
 const dialogs=[];
 const {profiles,writes,buttons}=await panel((...args)=>{dialogs.push(args);return false});
 assert.deepEqual(buttons.map(b=>b.dataset.deleteProfile),[uid(2)]);
 await buttons[0].onclick();
 assert.equal(dialogs.length,1);
 assert.match(dialogs[0][1],/Dois/);
 assert.deepEqual(writes,[]);
 assert.equal(profiles[uid(2)].name,'Dois');
});
test('Confirmar apaga só a entrada revogada do diretório',async()=>{
 const {profiles,writes,buttons,grants}=await panel(()=>true);
 await buttons[0].onclick();
 assert.deepEqual(writes,[uid(2)]);
 assert.deepEqual(Object.keys(profiles),[uid(1),uid(3)]);
 assert.equal(grants[uid(1)].role,'player');
});
test('Acesso restaurado durante a confirmação impede a exclusão',async()=>{
 const state=await panel(()=>{state.grants[uid(2)]={role:'player'};return true});
 await state.buttons[0].onclick();
 assert.deepEqual(state.writes,[]);
});
