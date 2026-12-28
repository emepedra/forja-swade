'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),M=require('../naval/model.js').createModel(require('../naval/catalog.json'));
test('explica bloqueios de melhoria que o modelo realmente aplica, sem mudar a regra',()=>{
 const s=M.initial('fragata');
 a.equal(M.upgradeIssue(s,'ampliacao-cdt-3-4').code,'cadencia');
 a.equal(M.upgradeIssue(s,'ampliacao-cdt-2-3'),null);a.equal(M.addUpgrade(s,'ampliacao-cdt-2-3'),true);a.equal(M.addUpgrade(s,'ampliacao-cdt-3-4'),true);
 a.equal(M.upgradeIssue(s,'ampliacao-cdt-2-3').code,'quantidade');
 a.equal(M.removalIssue(s,'ampliacao-cdt-2-3').code,'cadencia');a.equal(M.removeUpgrade(s,'ampliacao-cdt-2-3'),false);
 a.equal(M.removalIssue(s,'ampliacao-cdt-3-4'),null);
 const n=M.initial('nau');a.equal(M.upgradeIssue(n,'velas-aprimoradas').code,'em-indefinido');
 n.emOverride=0;a.equal(M.upgradeIssue(n,'velas-aprimoradas').code,'em-insuficiente');
 n.emOverride=99;a.equal(M.upgradeIssue(n,'velas-aprimoradas'),null);
 const e=M.initial('escuna');a.equal(M.upgradeIssue(e,'morteiro').code,'modelo');
 for(const t of M.c.ships)for(const x of M.c.upgrades){const ship=M.initial(t.id);a.equal(M.canAdd(ship,x.id),M.upgradeIssue(ship,x.id)===null)}
});
