'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {loadMapImagePayload}=require('../naval/fg/mapa-imagem.cjs');
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
test('FG real: bitmap campaign/images é resolvido somente na campanha correta',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'map-core-prefix-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const base=path.join(root,'campaigns','demo'),dir=path.join(base,'images');fs.mkdirSync(dir,{recursive:true});fs.mkdirSync(path.join(root,'images'),{recursive:true});
 const options={fgDataDir:root,campaignName:'demo',mapPath:'image.id-00001.image'};
 const xml=bitmap=>fs.writeFileSync(path.join(base,'db.xml'),'<root><image><id-00001><image type="image"><layers><layer><bitmap>'+bitmap+'</bitmap></layer></layers></image></id-00001></image></root>');
 xml('campaign/images/core-rc-mapa-teste.png');fs.writeFileSync(path.join(dir,'core-rc-mapa-teste.png'),png);fs.writeFileSync(path.join(root,'images','core-rc-mapa-teste.png'),Buffer.from('not campaign data'));
 const p=loadMapImagePayload(options);a.equal(p.ok,true);a.equal(p.source,'campaign');a.deepEqual(p.buffer,png);
 fs.unlinkSync(path.join(dir,'core-rc-mapa-teste.png'));a.equal(loadMapImagePayload(options).ok,false);
 xml('campaign/images/../../images/core-rc-mapa-teste.png');a.equal(loadMapImagePayload(options).ok,false);
});
