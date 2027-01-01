// Apenas o RTDB fica em memória. Os serviços Core, o painel de ações, a ponte HTTP e o Lua são os do projeto.
const fs=require('node:fs'),vm=require('node:vm');
const ForjaAcao=require('../naval/acao.js'),ForjaFichaFG=require('../personagem/ficha-fg.js');

async function players(table){
 const {createApi}=await import('../core-ui/src/services/api.js');
 const room='c'.repeat(32),base='forjaNaval/actions/'+room,roomPath='forjaNaval/rooms/'+room;
 const links=[{id:'id-1',uid:'u1'},{id:'id-2',uid:'u2'}],rows=new Map(),listeners=new Map();
 const write=(p,v)=>{rows.set(p,v);for(const f of listeners.get(p)||[])f(v)};
 const watch=(p,f)=>{
  const group=listeners.get(p)||new Set();listeners.set(p,group);group.add(f);
  queueMicrotask(()=>{if(group.has(f))f(rows.get(p)??null)});
  return ()=>group.delete(f);
 };
 let onAsk;
 function ref(p){
  return {child:key=>ref(p+'/'+key),set:async v=>write(p,v),remove:async()=>write(p,null),
   onDisconnect:()=>({remove:async()=>{},cancel:async()=>{}}),
   on:(event,fn)=>{if(p===base&&event==='child_changed')onAsk=fn},off(){}};
 }
 const ctx={window:{},ForjaAcao,ForjaFichaFG,Date};
 vm.runInNewContext(fs.readFileSync(require.resolve('../naval/fg/cena.js'),'utf8'),ctx);
 const panel=ctx.window.PonteCena;
 panel.open({room,db:{ref},alive:()=>true,online:()=>true,players:()=>({u1:true,u2:true}),
  links:()=>links,coreSession:()=>table.sessionId,get stamp(){return Date.now()},
  warn:msg=>{throw Error(msg)},post:async(p,v)=>{if(await table.post(p,v)!==200)throw Error('Pedido recusado')}});
 const beat=id=>write(roomPath+'/bridge',{sessionId:id,at:Date.now()});
 table.onEvent=(event,data)=>{
  if(event==='cena')panel.show(data.text);
  if(event==='acao')panel.answer(data);
  if(event==='vivo')beat(data.sessionId);
 };
 beat(table.sessionId);panel.show(table.texts.at(-1));
 write('forjaNaval/campaignRoom',room);write('.info/connected',true);
 return links.map(({uid})=>{
  write('forjaNaval/access/'+uid,{role:'player'});
  const user={uid,getIdTokenResult:async()=>({signInProvider:'custom',claims:{mesaPirataLink:true}})};
  const disk=new Map(),storage={getItem:k=>disk.get(k),setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)};
  const transport={user:()=>user,stamp:Date.now(),read:async p=>rows.get(p)??null,watch,
   write:async(p,q)=>{
    if(p!==base+'/'+uid+'/ask')throw Error('Caminho inesperado');
    await onAsk({key:uid,child:()=>({val:()=>q})});
   }};
  return createApi({transport,storage,ackTimeoutMs:4000});
 });
}
module.exports={players};
