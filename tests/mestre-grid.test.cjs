'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),G=require('../naval/mestre-grid.js');
const ids=['nara','vitor','lia','duarte','eva','flora'];
for(const [id,start,displaced] of [['vitor',1,'lia'],['lia',1,'vitor']])test(id+' stays on first row; overlaps move below',()=>{
 const base=G.layout(ids,'',null,3),open=G.layout(ids,id,base.get(id),3);
 a.deepEqual([open.get(id).row,open.get(id).col,open.get(id).span],[0,start,2]);
 a.deepEqual([open.get('nara').row,open.get('nara').col],[0,0]);a.equal(open.get(displaced).row,1);
 a.deepEqual(G.layout(ids,'',null,3),base);
});
test('switch to a displaced card anchors its CURRENT visual row, not old logical row',()=>{
 const first=G.layout(ids,'vitor',null,3);a.equal(first.get('lia').row,1);
 const second=G.layout(ids,'lia',first.get('lia'),3);a.equal(second.get('lia').row,1);
});
test('tablet and mobile preserve initial slot; responsive threshold and unique positions',()=>{
 a.equal(G.columns(1440),3);a.equal(G.columns(686),2);a.equal(G.columns(390),1);
 for(const cols of [1,2,3])for(const id of ids){const base=G.layout(ids,'',null,cols),open=G.layout(ids,id,base.get(id),cols),s=open.get(id);
 a.equal(s.row,base.get(id).row);a.equal(s.span,Math.min(2,cols));const occupied=new Set();for(const v of open.values())for(let i=v.col;i<v.col+v.span;i++){const k=v.row+':'+i;a.ok(!occupied.has(k));occupied.add(k);a.ok(i<cols)}
 }
});
test('removing or resizing a displaced character never leaves illegal columns or ghost rows',()=>{
 const out=G.layout(['nara','lia'],'lia',{row:7,col:2,cols:3},3);
 a.equal(out.get('lia').row,0);a.equal(out.get('lia').col,1);
 const resize=G.layout(ids,'lia',{row:1,col:1,cols:3},2);a.equal(resize.get('lia').row,1);a.equal(resize.get('lia').col,0);
});
