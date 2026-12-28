const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),N=require('../naval/sync.js');
test('link aceita apenas fragmento JWT ou convite e jamais query',()=>{
 a.deepEqual(N.parseAccessLink('https://example.test/#acesso=a.b.c'),{token:'a.b.c'});
 a.equal(N.parseAccessLink('https://example.test/?acesso=a.b.c'),null);
 a.equal(N.parseAccessLink('#acesso=a.b'),null);a.equal(N.parseAccessLink('#acesso=a.b.c&secret=x'),null);
 a.deepEqual(N.parseAccessLink('#convite='+'B'.repeat(43)),{convite:'B'.repeat(43)});
});
test('fragmento sai no bootstrap, o objeto só é consumido uma vez',()=>{
 let cleared=false;const ctx={location:{hash:'#acesso=a.b.c',pathname:'/',search:'?navio=abc'},history:{replaceState(_,__,url){a.equal(url,'/?navio=abc');cleared=true}},URL};
 vm.runInNewContext(fs.readFileSync(require.resolve('../naval/sync.js'),'utf8'),ctx);
 a.equal(cleared,true);a.equal(ctx.ForjaNavalSync.takeAccessLink().token,'a.b.c');a.equal(ctx.ForjaNavalSync.takeAccessLink(),null);
});
test('auth custom usa token diretamente, limpa após sucesso ou erro e nunca aparece na mensagem',async()=>{
 const x={token:'a.b.c'};let received;
 await N.signInLink({signInWithCustomToken:async t=>{received=t}},x);a.equal(received,'a.b.c');a.equal(x.token,'');
 const y={token:'a.b.c'};await a.rejects(N.signInLink({signInWithCustomToken:async()=>{throw Error('a.b.c')}},y), e=>!e.message.includes('a.b.c'));a.equal(y.token,'');
});

test('convite persistente envia apenas JSON POST para endpoint configurado, sem segredos na URL',async()=>{
 let captured;
 const ctx={location:{hash:'',href:'https://example.test/'},URL,fetch:async(url,opts)=>{captured={url,opts};return {ok:true,json:async()=>({token:'a.b.c'})}}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../naval/sync.js'),'utf8'),ctx);
 const link={convite:'B'.repeat(43)};let token;
 await ctx.ForjaNavalSync.signInLink({signInWithCustomToken:async t=>{token=t}},link,'https://example.test/api/mesa-pirata/acesso');
 a.equal(token,'a.b.c');a.equal(captured.url,'https://example.test/api/mesa-pirata/acesso');a.equal(captured.opts.method,'POST');a.equal(captured.opts.cache,'no-store');a.equal(captured.opts.referrerPolicy,'no-referrer');a.equal(JSON.parse(captured.opts.body).convite,'B'.repeat(43));a.equal(link.convite,'');
 captured=null;await a.rejects(ctx.ForjaNavalSync.signInLink({}, {convite:'B'.repeat(43)},''));a.equal(captured,null);
});
