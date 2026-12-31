import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveInitialRoute, allowedRoute, safeProfileList } from '../src/navigation.js';

test('sem sessão, nenhuma tela privada pode ser aberta', () => {
  assert.equal(resolveInitialRoute(null,{ok:true,data:null}), 'login');
  for(const name of ['sheet','creation','map','ship','master']) assert.equal(allowedRoute(null,name),'login');
});
test('jogador com ficha abre ficha; sem ficha abre criação', () => {
  const s={uid:'u1',role:'player'};
  assert.equal(resolveInitialRoute(s,{ok:true,data:{id:'a'}}),'sheet');
  assert.equal(resolveInitialRoute(s,{ok:true,data:null}),'creation');
  assert.equal(allowedRoute(s,'master'),'sheet');
  assert.equal(allowedRoute(s,'creation'),'creation');
});
test('falha ao consultar ficha nunca é confundida com ficha inexistente', () => {
  assert.equal(resolveInitialRoute({uid:'u1',role:'player'},{ok:false,error:'offline'}),'unavailable');
});
test('mestre só entra no painel, jogador não pode elevar papel por rota', () => {
  const s={uid:'host',role:'master'};
  assert.equal(resolveInitialRoute(s,{ok:false}),'master');
  assert.equal(allowedRoute(s,'sheet'),'master');
  assert.equal(allowedRoute({uid:'u1',role:'player'},'master'),'sheet');
  assert.equal(allowedRoute({uid:'x',role:'superuser'},'master'),'login');
});
test('lista usa identidades do servidor sem duplicar; PIN do mestre obrigatório',()=>{
  const p=safeProfileList([{id:'mestre',role:'master',name:'Mestre',requiresPin:false},{id:'u1',role:'player',name:'Jogador 1'},{id:'u1',role:'player',name:'Duplicado'},{id:'',role:'master',name:'Invasor'}]);
  assert.equal(p.length,2); assert.equal(p[0].requiresPin,true); assert.equal(p[1].name,'Jogador 1');
});

test('confirmação pendente na primeira ficha abre recuperação de criação, não nova ficha',()=>{assert.equal(resolveInitialRoute({uid:'u1',role:'player'},{ok:false,pending:true}),'creation');});
