const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{spawnSync}=require('node:child_process');
test('index.html traz a versão atual dos arquivos que o build junta',()=>{
 const r=spawnSync(process.execPath,[path.join(__dirname,'..','naval','build.cjs'),'--check'],{encoding:'utf8'});
 assert.equal(r.status,0,r.stderr);
});
