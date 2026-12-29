'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const X=require('../naval/sheet.js'),rules=require('../naval/database.rules.json').rules.forjaNaval;
const room='a'.repeat(32),cid='b'.repeat(32);
test('Modal inicia em Cancelar e somente o botão destrutivo autoriza a exclusão',async()=>{
 let dialog,focus;
 const document={body:{append(d){dialog=d}},createElement:()=>({
  children:[],append(n){this.children.push(n)},setAttribute(){},showModal(){},remove(){},
  focus(){focus=this},addEventListener(_,f){this.done=f},close(v){this.returnValue=v;this.done()}
 })};
 const ctx={document};
 vm.runInNewContext(fs.readFileSync(require.resolve('../naval/sheet.js'),'utf8'),ctx);
 for(const action of ['sair','Cancelar','Apagar ficha']){
  const result=ctx.ForjaSheet.confirmDelete('Excluir?','Teste','Apagar ficha');
  a.equal(focus.textContent,'Cancelar');
  if(action==='sair')dialog.close();else dialog.children.find(n=>n.textContent===action).onclick();
  a.equal(await result,action==='Apagar ficha');
 }
});
test('Mestre cancela, rejeita versão trocada e apaga só a ficha confirmada com histórico',async()=>{
 const data={alvo:{fields:{name:'Maré',characterId:cid},meta:{at:1},history:{old:1}},outra:{fields:{name:'Vento'},meta:{at:2}}};
 let accept=false,button,holds=0;
 const ref={on(_,cb){holds++;cb()},off(){holds--},async transaction(change){
  if(change(data.alvo)!==null)return {committed:false};
  delete data.alvo;return {committed:true};
 }};
 const table={id:room,read:()=>({players:{}}),db:{ref:path=>{
  if(path==='forjaNaval/sheets/'+room)return {on:(_,cb)=>cb({val:()=>structuredClone(data)})};
  a.equal(path,'forjaNaval/sheets/'+room+'/alvo');return ref;
 }}};
 const node=()=>({append(){if(this.textContent==='Apagar ficha'&&!button)button=this},replaceChildren(){},showModal(){this.open=true},setAttribute(){},addEventListener(){}});
 const ctx={fixture:table,addEventListener(){},document:{getElementById(){},createElement:node,body:node()},ForjaAccess:{isAdmin:()=>true},
 ForjaSheet:{...X,confirmDelete:async(_,msg)=>{a.match(msg,/Maré/);return accept}}};
 const src=fs.readFileSync(require.resolve('../naval/ficha.js'),'utf8');
 await vm.runInNewContext(src.replace('async function openList(){','table=fixture;online=true;globalThis.show=openList;async function openList(){')+'\nshow()',ctx);
 await button.onclick();a.ok(data.alvo);accept=true;data.alvo.meta.at=3;
 await button.onclick();a.ok(data.alvo);data.alvo.meta.at=1;
 await button.onclick();a.deepEqual(Object.keys(data),['outra']);a.equal(holds,0);
});
function snap(value){return {val:()=>value,exists:()=>value!=null,child:path=>snap(path.split('/').reduce((x,k)=>x?.[k],value))}}
function allowed(expr,role,who,{active=false,pending=false,next=null}={}){
 const auth={uid:'me',token:{firebase:{sign_in_provider:'custom'},mesaPirataLink:true}};
 const root=snap({forjaNaval:{ownerLinkUid:role==='owner'?'me':'owner',access:{me:{role},other:active?{role:'player'}:null},rooms:{[room]:{ship:{}}},profileAuth:{records:{other:{role:'player',pendingGrant:pending||null}}}}});
 return vm.runInNewContext(expr.replace(/\$room\.matches\((\/[^\n]*?\/)\)/g,'$1.test($room)'),{auth,root,$room:room,$uid:who,data:snap({active:true}),newData:snap(next)});
}
test('Regras RTDB simuladas limitam exclusão ao titular ou mestre e protegem perfis ativos e pendentes',()=>{
 const sheet=rules.sheets.$room.$uid['.write'],profile=rules.profileAuth.directory.$uid['.write'];
 a.ok(allowed(sheet,'player','me'));a.ok(!allowed(sheet,'player','other'));a.ok(!allowed(sheet,null,'me'));
 a.ok(!allowed(profile,'player','other'));
 for(const role of ['owner','manager']){
  a.ok(allowed(sheet,role,'other'));a.ok(allowed(profile,role,'other'));
  for(const opts of [{active:true},{pending:true},{next:{active:true}}])a.ok(!allowed(profile,role,'other',opts));
 }
});

