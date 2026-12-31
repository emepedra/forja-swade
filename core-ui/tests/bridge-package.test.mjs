import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {verifyCorePackage} from '../build/bridge-package.js';
const bytes = Buffer.from('fixture candidate');
const meta = file=>({file,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
const m={channel:'core-rc',version:'0.9.5',build:'core-receipt.1',extension:meta('mesa-pirata-ponte-0.9.5-core-rc.ext'),zip:meta('mesa-pirata-ponte-0.9.5-core-rc.zip'),guide:meta('guia-ponte-0.9.5-core-rc.txt'),manifest:'manifesto-ponte-0.9.5-core-rc.json'};
const read = f=>f===m.manifest?Buffer.from(JSON.stringify(m)):bytes;
test('só libera manifesto e quatro artefatos candidatos com hash e versão corretos',()=>{
 assert.deepEqual(verifyCorePackage(m,read),{verified:true,version:'0.9.5-core-rc',files:{zip:'/downloads/'+m.zip.file,ext:'/downloads/'+m.extension.file,guide:'/downloads/'+m.guide.file,manifest:'/downloads/'+m.manifest}});
});
test('bloqueia canal antigo, caminho perigoso e hash inválido',()=>{
 assert.throws(()=>verifyCorePackage({...m,channel:'compat'},read));
 assert.throws(()=>verifyCorePackage({...m,extension:{...m.extension,file:'../x.ext'}},read));
 assert.throws(()=>verifyCorePackage(m,f=>f===m.zip.file?Buffer.from('wrong'):read(f)));
 assert.throws(()=>verifyCorePackage(m,f=>f===m.manifest?Buffer.from('{}'):read(f)));
});
