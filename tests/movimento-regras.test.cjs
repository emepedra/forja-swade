'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {pace,createTurnMovement,applyStep,rollRun,standUp,undoStep,reachableCells,planPath}=require('../naval/movimento-regras.js');
const fast={edges:{ligeiro:'free'}};
test('Pace usa o total informado antes dos modificadores da ficha',()=>{
 assert.equal(pace(),6);
 assert.equal(pace(fast),8);
 assert.equal(pace({hinds:{manco:true}}),4);
 assert.equal(pace({...fast,pace:0}),0);
 assert.equal(pace({...fast,derived:{pace:7}}),7);
 assert.equal(pace({r:{pace:1,edges:['ligeiro']},hinds:{idoso:1,lento:2,obeso:1}}),5);
});
test('Deslocamento fracionado respeita o saldo e reinicia no turno seguinte',()=>{
 const first=createTurnMovement({},'1:A');
 const spent=applyStep(applyStep(first,2),4);
 assert.equal(first.remaining,6);
 assert.equal(spent.remaining,0);
 for(const n of [0,-1,NaN,1,1.2])assert.equal(applyStep(spent,n),spent);
 assert.equal(createTurnMovement({},'1:A',spent),spent);
 assert.equal(createTurnMovement({},'2:A',spent).remaining,6);
 assert.equal(undoStep(spent).remaining,4);
 assert.deepEqual(undoStep(undoStep(spent)),first);
 assert.equal(undoStep(first),first);
});
test('Corrida sem Ás só rola uma vez e não é revertida ao desfazer um passo',()=>{
 for(const [sheet,die] of [[{},6],[fast,8]]){
  const start=createTurnMovement(sheet,1);
  let calls=0;
  const random=()=>{calls++;return .99999};
  const state=rollRun(applyStep(start,3),random);
  assert.equal(state.run,die);
  assert.equal(state.remaining,start.pace-3+die);
  assert.equal(state.runningPenalty,-2);
  assert.equal(rollRun(state,random),state);
  assert.equal(calls,1);
  assert.equal(undoStep(state).remaining,start.pace+die);
  assert.equal(createTurnMovement(sheet,2,state).runningPenalty,0);
  assert.equal(rollRun(start,()=>0).run,1);
 }
});
test('Levantar custa dois e exige estar caído com saldo suficiente',()=>{
 const start=createTurnMovement({prone:true});
 const low=applyStep(start,5);
 assert.equal(standUp(low),low);
 const up=standUp(start);
 assert.equal(up.prone,false);
 assert.equal(up.remaining,4);
 assert.equal(standUp(up),up);
});
const cell=(gx,gy)=>({gx,gy});
const me={x:25,y:25,map:'m',pc:true};
const enemy={...me,x:35,pc:false};
const opts={me,map:'m',width:50,height:50,grid:10,remaining:2};
test('Alcance usa diagonais, limites do mapa e custo dobrado sem acumular',()=>{
 assert.equal(reachableCells(opts).length,24);
 assert.equal(reachableCells({...opts,remaining:0}).length,0);
 for(const flags of [{difficult:true},{crawl:true},{difficult:true,crawl:true}]){
  const o={...opts,...flags};
  assert.equal(reachableCells(o).length,8);
  assert.equal(planPath(o,[cell(3,3)]).cost,2);
  assert.equal(planPath(o,[cell(4,4)]),null);
 }
 assert.equal(reachableCells({...opts,me:{...me,x:5,y:5},remaining:1}).length,3);
});
test('Inimigos visíveis bloqueiam a passagem, aliados e outros mapas não',()=>{
 const wall=Array.from({length:5},(_,i)=>({...enemy,y:i*10+5}));
 const o={...opts,tokens:wall,remaining:6};
 assert.equal(reachableCells(o).length,14);
 assert.equal(planPath(o,[cell(4,2)]),null);
 for(const token of [{...enemy,map:'n'},{...enemy,pc:true},{...enemy,visible:false},{...enemy,x:null}]){
  const plan=planPath({...opts,tokens:[token]},[cell(4,2)]);
  assert.deepEqual(plan.cells,[cell(3,2),cell(4,2)]);
  assert.equal(plan.warning,false);
 }
 const detour=planPath({...opts,tokens:[enemy]},[cell(4,2)]);
 assert.equal(detour.cost,2);
 assert.notDeepEqual(detour.cells[0],cell(3,2));
});
test('Pontos intermediários acumulam custo e centralizam o destino em pixels',()=>{
 const goals=[cell(1,1),cell(0,2)];
 assert.deepEqual(planPath(opts,goals),{cells:goals,cost:2,warning:false,x:5,y:25});
 assert.equal(planPath(opts,[...goals,cell(1,3)]),null);
});
test('Retirada considera a ameaça de cada inimigo a cada passo e as duas vantagens',()=>{
 const o={...opts,tokens:[enemy]};
 assert.equal(planPath(o,[cell(2,3)]).warning,false);
 assert.equal(planPath(o,[cell(1,3)]).warning,true);
 assert.equal(planPath({...o,me:{...me,x:15}},[cell(2,2),cell(1,2)]).warning,true);
 for(const id of ['retirada','retirada-aprimorada']){
  assert.equal(planPath({...o,sheet:{edges:[id]}},[cell(1,3)]).warning,false);
 }
});
test('Grade incompleta e coordenadas inválidas falham sem produzir destino',()=>{
 for(const grid of [null,0,-1,Infinity]){
  assert.deepEqual(reachableCells({...opts,grid}),[]);
  assert.equal(planPath({...opts,grid},[cell(1,1)]),null);
 }
 for(const goal of [null,cell(2,2),cell(5,2),cell(-1,2),cell(1.5,2),cell(1,Infinity)])
  assert.equal(planPath(opts,[goal]),null);
});
