'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),R=require('../naval/recursos.js');
const card=(play)=>({name:'Ana',wounds:1,maxWounds:3,...(play&&{play})});
test('contadores somam dentro dos limites e condições trocam',()=>{
 const c=R.apply(card({bennies:1,shaken:0}),{add:{wounds:5,bennies:-3,fatigue:1},set:{shaken:1}});
 a.deepEqual([c.wounds,c.play],[3,{bennies:0,shaken:1,fatigue:1}]);
});
test('a mudança repetida do FG não conta de novo',()=>{
 const mark={link:'aaaaaaaa',n:4,seen:'2'},once=R.apply(card(),{add:{wounds:1},mark});
 a.equal(once.wounds,2);a.equal(R.apply(once,{add:{wounds:1},mark}),once);a.equal(R.apply(once,{add:{wounds:1},mark:{...mark,n:5}}).wounds,3);
 a.equal(R.apply(once,{add:{wounds:1},mark:{...mark,link:'bbbbbbbb',n:1}}).wounds,3,'vínculo novo recomeça a conta');
});
test('ignora recurso desconhecido e valor inválido',()=>{
 const c=card({bennies:2});a.deepEqual(R.apply(c,{add:{intruso:1,shaken:1,bennies:.5},set:{pp:-1,outro:3}}),c);
 a.deepEqual(R.totals(c).slice(0,4),[1,null,2,null]);
});
