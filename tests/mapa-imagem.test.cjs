'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const zlib = require('node:zlib');
const {resolveMapImage,loadMapImagePayload:load,setManualMapImage:set,getManualMapImage:get} =
  require('../naval/fg/mapa-imagem.cjs');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
function fixture(t,bitmap,layers=false) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'map-test-'));
  t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
  const fgDataDir = path.join(tmp,'fg');
  const options = {fgDataDir,campaignName:'demo',mapPath:'image.id-00001.image'};
  function write(name,data) {
    const file = path.join(fgDataDir,name);
    fs.mkdirSync(path.dirname(file),{recursive:true});
    fs.writeFileSync(file,data);
    return file;
  }
  const tag = '<bitmap>'+bitmap+'</bitmap>';
  write('campaigns/demo/db.xml','<root><image><id-00002><image><bitmap>wrong.jpg</bitmap></image></id-00002>'+
    '<id-00001><image type="image">'+(layers?'<layers><layer>'+tag+'</layer></layers>':tag)+
    '<gridsize>50</gridsize><gridoffset>-3, 7</gridoffset><occluders><occluder/><occluder/></occluders>'+
    '</image></id-00001></image></root>');
  return {options,write,tmp};
}
test('ponte autoriza somente o bitmap escolhido enquanto o mapa estiver aberto',async t=>{
  const {options,write}=fixture(t,'a.png');
  write('images/a.png',png);
  const {createMovement}=require('../naval/fg/movimento.cjs');
  let state;
  const movement=createMovement({...options,delay:0,activePanel:id=>id==='teste',publish:s=>{state=s}});
  function call(method,url,panel){
    return new Promise(resolve=>{
      const req={method,url,headers:{host:'localhost:1'},socket:{remoteAddress:'127.0.0.1'}};
      movement.handle(req,{writeHead(status){this.status=status},end(){resolve(this.status)}},1,panel);
    });
  }
  const map=options.mapPath,route='/movimento/mapa-imagem?map='+map+'&action=on';
  const poll=()=>call('GET','/movimento/fg/poll?s=M~'+map+'~60~60~10,M~image.id-00002.image~50~50~10');
  await poll();
  assert.equal(state.maps[0].mapImageUrl,undefined);
  assert.equal(await call('POST',route,'teste'),200);
  await poll();
  assert.equal(state.maps[0].mapImageUrl,'data:image/png;base64,'+png.toString('base64'));
  assert.equal(state.maps[1].mapImageUrl,undefined);
});
function zip(entry,content,method) {
  const name = Buffer.from(entry);
  const packed = method ? zlib.deflateRawSync(content) : content;
  const h = Buffer.alloc(30), c = Buffer.alloc(46), end = Buffer.alloc(22);
  h.writeUInt32LE(0x04034b50);
  h.writeUInt16LE(20,4);
  h.writeUInt16LE(method,8);
  h.writeUInt32LE(zlib.crc32(content),14);
  h.writeUInt32LE(packed.length,18);
  h.writeUInt32LE(content.length,22);
  h.writeUInt16LE(name.length,26);
  c.writeUInt32LE(0x02014b50);
  h.copy(c,6,4);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(1,8);
  end.writeUInt16LE(1,10);
  end.writeUInt32LE(c.length+name.length,12);
  end.writeUInt32LE(h.length+name.length+packed.length,16);
  return Buffer.concat([h,name,packed,c,name,end]);
}
test('bitmap direto, prioridade da campanha e metadados',t=>{
  const {options,write} = fixture(t,'images/a&amp;b.png');
  write('images/a&b.png',Buffer.from('outro'));
  write('campaigns/demo/images/a&b.png',png);
  const p = load(options);
  assert.equal(p.source,'campaign');
  assert.equal(p.gridSize,50);
  assert.deepEqual(p.gridOffset,{x:-3,y:7});
  assert.equal(p.occludersCount,2);
  assert.equal(p.widthHint,1);
  assert.deepEqual(p.buffer,png);
});
test('layers e biblioteca global',t=>{
  const {options,write} = fixture(t,'map.png',true);
  write('images/map.png',png);
  assert.equal(load(options).source,'global');
});
for (const method of [0,8]) test('ZIP método '+method,t=>{
  const {options,write} = fixture(t,'images/map.png@Demo');
  write('modules/Demo.mod',zip('images/map.png',png,method));
  assert.equal(load({...options,maxBytes:1}).reason,'too-large');
  assert.deepEqual(resolveMapImage(options).buffer,png);
  assert.equal(load(options).source,'module');
  assert.deepEqual(load(options).buffer,png);
  assert.equal(load({...options,maxBytes:1}).reason,'too-large');
});
test('rejeita caminhos perigosos e extensões',t=>{
  for (const name of ['../../secret.png','..\\..\\secret.png','a.png@../x','C:\\a.png']) {
    assert.equal(load(fixture(t,name).options).reason,'invalid-path');
  }
  assert.equal(load(fixture(t,'x.svg').options).reason,'unsupported-type');
});
test('junction para fora do FG',t=>{
  const {options,tmp} = fixture(t,'secret.png');
  fs.writeFileSync(path.join(tmp,'secret.png'),png);
  fs.symlinkSync(tmp,path.join(options.fgDataDir,'images'),'junction');
  assert.equal(load(options).reason,'invalid-path');
});
test('ausente, Vault e override manual',t=>{
  const {options,write} = fixture(t,'map.png@Demo');
  const {mapPath} = options;
  assert.deepEqual(load(options),{ok:false,reason:'not-found',fallbackManual:true});
  write('vault/Demo.dat','');
  assert.deepEqual(load(options),{ok:false,reason:'vault-encrypted',fallbackManual:true});
  t.after(()=>set(mapPath,null));
  assert.equal(set(mapPath,{buffer:png,mime:'text/html'}).ok,false);
  assert.equal(set(mapPath,{buffer:png,mime:'image/jpeg'}).ok,false);
  set(mapPath,{buffer:png,mime:'image/png'});
  assert.deepEqual(get(mapPath).buffer,png);
  assert.equal(load(options).source,'manual');
  assert.equal(load({...options,maxBytes:1}).reason,'too-large');
  set(mapPath,null);
  assert.equal(get(mapPath),null);
});
test('cache evita reabertura, protege bytes e invalida por mtime e tamanho',t=>{
  const {options,write} = fixture(t,'a.png');
  const file = write('images/a.png',png);
  const a = load(options);
  a.buffer.fill(0);
  const spy = t.mock.method(fs,'openSync');
  assert.deepEqual(load(options).buffer,png);
  assert.equal(spy.mock.callCount(),0);
  assert.equal(load({...options,maxBytes:1}).reason,'too-large');
  const changed = Buffer.from(png);
  changed[changed.length-1] ^= 1;
  fs.writeFileSync(file,changed);
  fs.utimesSync(file,100,100);
  const b = load(options);
  assert.equal(b.ok,true);
  assert.notEqual(b.etag,a.etag);
  fs.appendFileSync(file,'x');
  fs.utimesSync(file,100,100);
  assert.notEqual(load(options).etag,b.etag);
});
