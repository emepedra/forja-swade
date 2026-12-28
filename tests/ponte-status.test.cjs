'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const wait=()=>new Promise(r=>setImmediate(r));
function fixture(){
 let online=true,alive=true,attempts=0,writes=[],warnings=[],pending;
 const refs=[],ctx={window:{},ForjaMestreRegras:{},ForjaFichaFG:{}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../naval/fg/npcs.js'),'utf8'),ctx);
 const api=ctx.window.PonteNpcs;
 const db={ref(path){refs.push(path);return {on(){},off(){},onDisconnect(){return{remove:()=>{attempts++;return attempts===1?Promise.reject(Error('transitório')):Promise.resolve()}}},set(v){writes.push(['set',path,JSON.parse(JSON.stringify(v))]);return Promise.resolve()},remove(){writes.push(['remove',path]);return Promise.resolve()}}}};
 const open=()=>api.open({db,room:'test-room',stamp:123,online:()=>online,alive:()=>alive,post:()=>Promise.resolve(),warn:s=>warnings.push(s)});
 return {api,open,writes,warnings,refs,offline:()=>online=false,connected:()=>online=true,fgOff:()=>alive=false,fgOn:()=>alive=true};
}
test('marca nesta sala apenas apos painel online e FG vivo; tenta novamente em falha transitória',async()=>{
 const x=fixture();x.open();await wait();a.equal(x.writes.length,0);a.ok(x.warnings.length);
 x.api.refresh();await wait();a.deepEqual(x.writes[0],['set','forjaNaval/master/test-room/ponte',{at:123}]);
 x.api.refresh();await wait();a.equal(x.writes.length,1,'sem duplicar heartbeat a cada poll');
 x.fgOff();x.api.refresh();await wait();a.deepEqual(x.writes.at(-1),['remove','forjaNaval/master/test-room/ponte']);
 x.fgOn();x.api.refresh();await wait();a.equal(x.writes.at(-1)[0],'set');
 x.offline();x.api.refresh();x.connected();x.api.refresh();await wait();a.equal(x.writes.at(-1)[0],'set');
 x.api.close();await wait();a.equal(x.writes.at(-1)[0],'remove');
});
