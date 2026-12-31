import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {fileURLToPath} from 'node:url';
import {preview} from 'vite';
import {chromium} from 'playwright';
const root=fileURLToPath(new URL('..',import.meta.url));
test('build final sem configuração falha fechado, sem acessar servidor externo', {skip:process.env.CORE_BUILD_SMOKE!=='1',timeout:30000},async t=>{
 const server=await preview({root,preview:{host:'127.0.0.1',port:0,strictPort:false}});
 t.after(()=>server.httpServer.close());
 const opts={headless:true};if(!existsSync(chromium.executablePath())){const exe=[process.env.PROGRAMFILES+'/Google/Chrome/Application/chrome.exe',process.env['PROGRAMFILES(X86)']+'/Google/Chrome/Application/chrome.exe','/usr/bin/chromium'].find(existsSync);if(exe)opts.executablePath=exe;}
 const browser=await chromium.launch(opts); t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:390,height:844}}),external=[],errors=[];
 const base=server.resolvedUrls.local[0]; page.on('request',request=>{if(!request.url().startsWith(base))external.push(request.url());});page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base);await page.getByRole('heading',{name:'Mesa Pirata',exact:true}).waitFor();
 await page.getByText('A conexão da mesa não foi configurada.',{exact:true}).first().waitFor();
 assert.deepEqual(external,[]); assert.deepEqual(errors,[]);assert.equal(await page.locator('#personagemWorkspace,#navalPanel,#pirateLogin').count(),0);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
});
