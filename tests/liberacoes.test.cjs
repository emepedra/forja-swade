const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const rules=require('../naval/database.rules.json').rules.forjaNaval.rooms.$room.unlocks;

test('races e offEraEquipment exigem liberação individual e conexão',()=>{
 let refresh=0,access=true;
 const ctx={ForjaAccess:{isAllowed:()=>access},ForjaCriacao:{refreshUnlocks:()=>refresh++},
  document:{querySelector:()=>null,querySelectorAll:()=>[]}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../naval/nivel.js'),'utf8'),ctx);
 const n=ctx.ForjaNivel;
 function check(unlocks,r,e,online=true){
  n.update({mode:'firebase'},{unlocks},online);
  assert.deepEqual([n.races(),n.offEraEquipment()],[r,e]);
 }
 check({},false,false);
 check({races:true},true,false);
 check({races:true},true,false);
 assert.equal(refresh,1);
 check({races:1,offEraEquipment:true},false,true);
 const both={races:true,offEraEquipment:true};
 check(both,true,true);
 check(both,false,false,false);
 access=false;
 check(both,false,false);
});

test('simulação RTDB executa write e validate para dono, gerente e jogador',()=>{
 const values={'forjaNaval/ownerLinkUid':'owner','forjaNaval/access/admin/role':'manager'};
 const ref=path=>({child:k=>ref(path?path+'/'+k:k),val:()=>values[path]});
 function permit(uid,key,value,linked=true){
  const auth=uid?{uid,token:{firebase:{sign_in_provider:'custom'},mesaPirataLink:linked}}:null;
  const context={auth,root:ref(''),$room:{matches:r=>r.test('a'.repeat(32))},newData:{val:()=>value}};
  const rule=rules[key]||rules.$other;
  return vm.runInNewContext(rules['.write'],context)&&(value===null||vm.runInNewContext(String(rule['.validate']),context));
 }
 for(const key of ['levelUp','arcane','races','offEraEquipment']){
  for(const uid of ['owner','admin']){
   for(const v of [true,null])assert.equal(permit(uid,key,v),true);
   for(const v of [false,1,'true',{}])assert.equal(permit(uid,key,v),false);
   assert.equal(permit(uid,key,true,false),false);
  }
  for(const uid of ['player',null])for(const v of [true,null])assert.equal(permit(uid,key,v),false);
 }
 assert.equal(permit('owner','unknown',true),false);
});
