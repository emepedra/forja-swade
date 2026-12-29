const test=require('node:test');
const assert=require('node:assert/strict');
const {availableGear,gearAllowed}=require('../personagem/liberacao.js');
const gear=require('../equipamentos.json');

test('1710 mantém armas de pólvora negra, escudos antigos e suprimentos',()=>{
 const names=availableGear(gear).map(item=>item.name);
 for(const name of ['Bacamarte','Pistola Flintlock','Escudo Grande','Lamparina (4 horas, 4 quadros de raio)','Rapieira']){
  assert.ok(names.includes(name),name);
 }
});

test('1710 oculta modernos e futuristas e impede compras por ID antigo',()=>{
 const items=availableGear(gear);
 for(const pattern of [/MP5/,/Polímero/,/M - 1 6/,/Laser/,/Laptop/,/GPS/,/Kevlar/,/Câmera/,/Springfield/,/Glock/]){
  const hidden=gear.filter(x=>pattern.test(x.name));
  assert.ok(hidden.length,String(pattern));
  for(const item of hidden){
   assert.ok(!items.includes(item),item.name);
   assert.equal(gearAllowed(item),false,item.name);
  }
 }
});

test('offEraEquipment libera o catálogo completo sem alterar a fonte',()=>{
 const level={offEraEquipment:()=>true};
 assert.deepEqual(availableGear(gear,level),gear);
 assert.ok(gear.every(item=>gearAllowed(item,level)));
 assert.ok(availableGear(gear,{offEraEquipment:()=>false}).length<gear.length);
});
