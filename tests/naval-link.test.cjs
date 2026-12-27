const {test}=require('node:test'),assert=require('node:assert/strict');let S=require('../naval/sync.js');
test('links amigáveis usam nome sem acentos e fallback sem expor o ID',()=>{assert.equal(S.shipSlug('A Pérola Negra!'),'a-perola-negra');assert.equal(S.shipSlug('  '),'navio');assert.equal(S.shipSlug('São João / Maré'),'sao-joao-mare')});
