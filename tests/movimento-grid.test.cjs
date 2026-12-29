'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function setup(){
 const listeners={},writes=[];
 function element(){
  return {children:[],style:{},classList:{toggle(){},add(){}},append(e){this.children.push(e)},
   setAttribute(k,v){this[k]=v},replaceChildren(){this.children=[]},showModal(){}};
 }
 const body=element(),ctx={S:{},ForjaFicha:{viewing:()=>false},document:{body,createElement:element},setInterval(){}};
 for(const file of ['movimento-regras','movimento-grid'])
  vm.runInNewContext(fs.readFileSync(require.resolve('../naval/'+file+'.js'),'utf8'),ctx);
 const ref=path=>({child:k=>ref(path+'/'+k),on:(_,fn)=>{listeners[path]=fn},off(){},set:v=>{writes.push(v);return Promise.resolve()}});
 const base='forjaNaval/actions/r/u/movement';
 const me={ct:'p',pc:true,x:125,y:125,map:'m'};
 const send=(revision,extra={})=>{
  const b={me,tokens:[me],map:{map:'m',width:1000,height:1000,grid:50},turn:'1:p',at:Date.now(),revision,...extra};
  listeners[base]({val:()=>b});
 };
 const nodes=n=>[n,...n.children.flatMap(nodes)];
 const find=q=>nodes(body).find(e=>e['aria-label']===q||e.textContent?.startsWith(q));
 const click=q=>{const e=find(q);assert.ok(e&&!e.disabled,q);e.onclick()};
 return {send,writes,click,find,image:()=>nodes(body).find(e=>e.src),open:()=>ctx.MovimentoGrid.open(),connect:()=>ctx.MovimentoGrid.connect({mode:'firebase',id:'r',uid:'u',db:{ref}},true)};
}
test('Grade local soma pontos, desfaz prévia, simula e recentraliza sem gravar',()=>{
 const t=setup();t.open();t.click('Casa 11,12');t.click('Casa 10,12');
 assert.ok(t.find('Custo 2'));t.click('Desfazer passo');t.click('Mover agora');
 assert.ok(t.find('Casa 11,12 você'));assert.ok(t.find('Deslocamento: 5 / 6'));assert.equal(t.writes.length,0);
});
test('Grade conectada espera ACK, preserva saldo na recusa e renova na rodada seguinte',()=>{
 const t=setup();t.connect();
 const mapImageUrl='data:image/jpeg;base64,/9j/';
 t.send('a',{map:{map:'m',width:1000,height:1000,grid:50,mapImageUrl}});t.open();
 assert.equal(t.image().src,mapImageUrl);
 assert.equal(t.image().style.width,100*1000/(13*50)+'%');
 t.click('Casa 3,2');t.click('Mover agora');
 assert.equal(t.writes[0].revision,'a');assert.ok(t.find('Deslocamento: 6 / 6'));
 t.send('b',{result:{revision:'a',ok:false}});assert.ok(t.find('Deslocamento: 6 / 6'));
 assert.equal(t.image(),undefined);
 t.click('Casa 3,2');t.click('Mover agora');
 t.send('c',{me:{ct:'p',pc:true,x:175,y:125,map:'m'},result:{revision:'b',ok:true}});
 assert.ok(t.find('Deslocamento: 5 / 6'));t.send('d',{turn:'2:p'});assert.ok(t.find('Deslocamento: 6 / 6'));
});
