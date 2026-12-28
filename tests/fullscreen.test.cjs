const test=require('node:test'),a=require('node:assert/strict'),{createController}=require('../naval/fullscreen.js');
const make=({available=true,standalone=false,deny=false}={})=>{
 const doc=new EventTarget(),root={};doc.documentElement=root;doc.fullscreenEnabled=available;doc.fullscreenElement=null;
 let requests=0,exits=0,changes=[];
 root.requestFullscreen=()=>{requests++;if(deny)return Promise.reject(Error('denied'));doc.fullscreenElement=root;doc.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve()};
 doc.exitFullscreen=()=>{exits++;doc.fullscreenElement=null;doc.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve()};
 const controller=createController({doc,win:{navigator:{standalone},matchMedia:()=>({matches:standalone})},onChange:x=>changes.push(x)});
 return {doc,root,controller,changes,requests:()=>requests,exits:()=>exits};
};
test('entrada explícita, saída e Escape refletem fullscreenchange',async()=>{let f=make();a.equal(f.controller.state().active,false);a.equal(f.requests(),0);await f.controller.toggle();a.equal(f.requests(),1);a.equal(f.controller.state().active,true);f.doc.fullscreenElement=null;f.doc.dispatchEvent(new Event('fullscreenchange'));a.equal(f.changes.at(-1).active,false);await f.controller.toggle();await f.controller.toggle();a.equal(f.exits(),1);a.equal(f.controller.state().active,false);});
test('API indisponível não aciona requestFullscreen e abre orientação',async()=>{let f=make({available:false});a.equal(f.controller.state().supported,false);a.equal((await f.controller.toggle()).status,'help');a.equal(f.requests(),0);});
test('já em PWA não solicita fullscreen',async()=>{let f=make({standalone:true});a.equal(f.controller.state().installed,true);a.equal((await f.controller.toggle()).status,'installed');a.equal(f.requests(),0);});
test('erro de permissão volta ao estado original e orienta',async()=>{let f=make({deny:true});a.equal((await f.controller.toggle()).status,'error');a.equal(f.controller.state().active,false);a.equal(f.requests(),1);});
test('fullscreen ativo iniciado por outro elemento não entra em conflito',async()=>{let f=make();f.doc.fullscreenElement={video:true};a.equal(f.controller.state().foreign,true);a.equal((await f.controller.toggle()).status,'foreign');a.equal(f.requests(),0);a.equal(f.exits(),0);});
test('vendor webkit só se habilitado, método de página inteira e saída existem',async()=>{let d=new EventTarget();d.documentElement={webkitRequestFullscreen(){d.webkitFullscreenElement=this;}};d.webkitExitFullscreen=()=>{d.webkitFullscreenElement=null};d.webkitFullscreenEnabled=true;let c=createController({doc:d,win:{}});a.equal(c.state().supported,true);await c.toggle();a.equal(c.state().active,true);await c.toggle();a.equal(c.state().active,false);d.webkitFullscreenEnabled=false;a.equal(c.state().supported,false);});
