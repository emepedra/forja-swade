'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const G=require('../naval/mestre-grid.js');
const Modal=require('../naval/ui-modal.js');

const ids=['nara','vitor','lia','duarte','eva','flora'];

for(const [id,start,displaced] of [['vitor',1,'lia'],['lia',1,'vitor']]){
 test(`mestre-grid: ${id} ancora linha 0 e empurra ${displaced} para linha 1`,()=>{
  const base=G.layout(ids,'',null,3);
  const open=G.layout(ids,id,base.get(id),3);
  assert.deepEqual([open.get(id).row,open.get(id).col,open.get(id).span],[0,start,2]);
  assert.deepEqual([open.get('nara').row,open.get('nara').col],[0,0]);
  assert.equal(open.get(displaced).row,1);
  assert.deepEqual(G.layout(ids,'',null,3),base);
 });
}

test('mestre-grid: trocar para card deslocado ancora linha visual atual',()=>{
 const first=G.layout(ids,'vitor',null,3);
 assert.equal(first.get('lia').row,1);
 const second=G.layout(ids,'lia',first.get('lia'),3);
 assert.equal(second.get('lia').row,1);
});

test('mestre-grid: breakpoints 390/686/1440 e posições únicas sem sobreposição',()=>{
 assert.equal(G.columns(1440),3);
 assert.equal(G.columns(686),2);
 assert.equal(G.columns(390),1);
 for(const cols of [1,2,3]){
  for(const id of ids){
   const base=G.layout(ids,'',null,cols);
   const open=G.layout(ids,id,base.get(id),cols);
   const s=open.get(id);
   assert.equal(s.row,base.get(id).row);
   assert.equal(s.span,Math.min(2,cols));
   const occupied=new Set();
   for(const v of open.values()){
    for(let i=v.col;i<v.col+v.span;i++){
     const k=`${v.row}:${i}`;
     assert.ok(!occupied.has(k),`Colisão em ${k}`);
     occupied.add(k);
     assert.ok(i<cols);
    }
   }
  }
 }
});

test('mestre-grid: remoção ou resize não deixa colunas ilegais ou linhas fantasma',()=>{
 const out=G.layout(['nara','lia'],'lia',{row:7,col:2,cols:3},3);
 assert.equal(out.get('lia').row,0);
 assert.equal(out.get('lia').col,1);
 const resize=G.layout(ids,'lia',{row:1,col:1,cols:3},2);
 assert.equal(resize.get('lia').row,1);
 assert.equal(resize.get('lia').col,0);
});

test('mestre.js: preserva retrato imageURL e inicia fechado sem auto-expandir',()=>{
 const src=fs.readFileSync(path.resolve(__dirname,'../naval/mestre.js'),'utf8');
 assert.match(src,/window\.ForjaNaval\?\.imageURL\?\.\(u\)/,'Deve preservar ForjaNaval.imageURL para retratos');
 assert.doesNotMatch(src,/matchMedia\(['"]\(min-width:1100px\)['"]\)\.matches\)\s*open=/,'Não deve abrir o primeiro card automaticamente');
 assert.match(src,/ForjaMestreGrid\.create\(root\)/,'Deve instanciar ForjaMestreGrid');
});

test('ui-modal: detecta filtros seguros vs edição suja e fechamento suave 100ms',()=>{
 assert.equal(Modal.CLOSE_MS,100);
 const listeners={};
 const classes=new Set();
 const dlg={
  id:'navalDialog',
  open:true,
  dataset:{},
  classList:{add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c)},
  addEventListener(ev,fn){(listeners[ev]??=[]).push(fn)},
  getBoundingClientRect:()=>({left:100,right:500,top:100,bottom:400}),
  close(){this.open=false;for(const fn of listeners.close||[])fn()}
 };
 Modal.enhance(dlg);
 assert.equal(Modal.isDirty(dlg),false);
 assert.equal(Modal.isSafeToDismiss(dlg),true);

 const searchTarget={id:'glossarySearch',matches:s=>s==='input,textarea,select'};
 for(const fn of listeners.input||[])fn({target:searchTarget});
 assert.equal(Modal.isDirty(dlg),false);
 assert.equal(Modal.isSafeToDismiss(dlg),true);

 const editTarget={id:'navalDialogInput',matches:s=>s==='input,textarea,select'};
 for(const fn of listeners.input||[])fn({target:editTarget});
 assert.equal(Modal.isDirty(dlg),true);
 assert.equal(Modal.isSafeToDismiss(dlg),false);

 let prevented=false;
 for(const fn of listeners.cancel||[])fn({preventDefault(){prevented=true}});
 assert.equal(prevented,true);
 assert.equal(dlg.open,true);

 assert.equal(Modal.isBackdropClick(dlg,{target:dlg,clientX:10,clientY:10}),true);
 assert.equal(Modal.isBackdropClick(dlg,{target:dlg,clientX:200,clientY:200}),false);
 assert.equal(Modal.isBackdropClick(dlg,{target:dlg,clientX:0,clientY:0}),false);

 Modal.resetDirty(dlg);
 assert.equal(Modal.isSafeToDismiss(dlg),true);
 Modal.closeSmooth(dlg,{isReduced:()=>true});
 assert.equal(dlg.open,false);
});
