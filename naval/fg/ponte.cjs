'use strict';
// Ponte entre o Fantasy Grounds e a mesa no Firebase. So atende este PC (127.0.0.1).
// O FG pergunta; o painel, com o login do mestre, grava no Firebase; a ponte junta os dois lados.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const R=require('../recursos.js'),COUNT=R.LIST.length;
const A=require('../acao.js'),SCENE='_cena';
const {createMovement}=require('./movimento.cjs');
const PORT=47841,ID=/^[\w-]{1,64}$/,KEY=/^[a-f0-9]{8}$/,ROOM=/^[a-f0-9]{32}$/,CODE=ROOM;
// Linhas que o painel pode mandar para a ficha do FG. A extensao ainda confere campos e listas.
const LINE=/^(S~[\w.]+~\w+~[\w.\/=-]*|I~\w+~(#[\w-]+)?~[\w.\/=-]*~[\w.\/=:;!-]*|X~\w+\/[\w-]+|B~[\w.\/=~,-]*)$/;
// NPC preparado no site: chave, cena, nome da cena, quantidade, campos e pericias. Ver ../mestre-regras.js.
const NPC=/^P~([a-f0-9]{32})~[a-f0-9]{32}~[\w.\/=-]{1,400}~\d{1,2}~[\w.\/=:;-]{1,1500}~[\w.\/=:;-]{0,3000}$/;
const whole=(v,max=99)=>Number.isInteger(v)&&v>=0&&v<=max;

// Cada ficha chega como id~totais~vinculo~n~base~nome. Os totais seguem a ordem de recursos.js, separados por ponto.
// "-" e um recurso que esta extensao nao acompanha. "base" e o ultimo total que o FG confirmou; "x" quando nao ha.
const vector=(text,blank)=>{const v=String(text||'').split('.').slice(0,COUNT).map(x=>/^-0$|^\d{1,2}$/.test(x)?Math.abs(Number(x)):x===blank?null:NaN);if(v.some(Number.isNaN))return null;while(v.length<COUNT)v.push(null);return v};
const write=v=>v.map(x=>x===null?'-':x).join('.');
function readSheets(raw){
 return String(raw||'').split(',').filter(Boolean).slice(0,60).map(row=>{
  const [id,cur,link,n,base,name='',ficha='',hash='',acao='',result='']=row.split('~');
  const bytes=Buffer.from(/^([0-9a-f]{2})*$/.test(name)?name:'','hex');let text=bytes.toString('utf8');if(text.includes('\ufffd'))text=bytes.toString('latin1');
  return {id,...(result?{result}:{}),cur:vector(cur,'-'),link,n:Number(n),base:base==='x'?false:vector(base,'-'),name:text,ficha:CODE.test(ficha)?ficha:'',hash:/^\d{1,10}$/.test(hash)?hash:'',acao:/^[a-f0-9]{8}-[a-z]+$/.test(acao)?acao:''};
 }).filter(s=>ID.test(s.id)&&s.cur&&whole(s.n,1e9)&&s.base!==null);
}

const describe=v=>R.LIST.map((r,i)=>v[i]?(r.flag?r.name:r.name+' '+v[i]):'').filter(Boolean).join(', ')||'Sem ferimentos';

// Entrada Mestre da ponte local: só encaminha login, nunca atua como proxy genérico.
const PROFILE_PATH='/api/mesa-pirata/acesso',PROFILE_HOSTS=new Set(['mesa-pirata-agghhhh.web.app','mesa-pirata.web.app','mesa-pirata-agghhhh.firebaseapp.com','mesa-pirata.firebaseapp.com']);
async function masterProfileLogin(body,setup){
 if(setup.emulator)return {status:503,data:{error:'try_later'}}; // teste precisa receber emissor fictício explícito.
 try{
  const u=new URL(setup.accessEndpoint||PROFILE_PATH,'https://mesa-pirata-agghhhh.web.app/');
  if(u.protocol!=='https:'||u.port||u.username||u.password||u.search||u.hash||!PROFILE_HOSTS.has(u.hostname)||u.pathname!==PROFILE_PATH)throw Error('endpoint');
  const r=await fetch(u.href,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(body),cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
  const data=await r.json();return {status:r.status,data};
 }catch{return {status:503,data:{error:'try_later'}}}
}
const PROFILE_ERRORS=new Set(['invalid_credentials','password_required','invalid_request','invalid_password','request_denied','try_later']);
function packagedChannel(){
 const file=path.join(__dirname,'bridge-channel.json');
 if(!fs.existsSync(file))return null;
 // Pacote desconhecido/corrompido nunca ativa movimento legado.
 try{return JSON.parse(fs.readFileSync(file,'utf8'))?.channel==='compat'?'compat':'core-rc'}catch{return 'core-rc'}
}
function createBridge({setup={},vendor=null,hold=1000,limit=8000,patience=20000,now=Date.now,fgDataDir,campaignName,profileLogin=masterProfileLogin,enableNavalCore=false,coreMode=setup.coreMode===true||enableNavalCore}={}){
 coreMode=packagedChannel()==='core-rc'||enableNavalCore||coreMode===true;
 setup={...setup,coreMode};
 let mapPolicyReady=!coreMode,mapPolicyAnnounce=false;

 const campaign=setup.mode==='campaign'?require('./campanha.cjs').createCampaign(resetCampaign,now):null;
 let panelId='';
 const activePanel=id=>!!id&&id===panelId&&usable()&&Date.now()-fgAt<15000;
 const newMovement=()=>createMovement({
  fgDataDir,campaignName,delay:hold,cli:setup.mode!=='campaign',activePanel,
  publish:state=>{if(activePanel(panelId))tell('movimento',{...state,panelId})}
 });
 let movement=newMovement();
 let sheets=[],links=new Map(),values={},online=false,ready=false,panel=null,fgAt=0,raw='',waiters=new Set(),photos=new Map(),parts=new Map(),orders=new Map(),create=[],tags=[],sceneHash='',tries=new Map(),npcs=new Map(); // tries: ficha -> pedidos do modo acao, em ordem
 const memory=new Map(); // vinculo -> {done:{n,seen,total}, flight:{n,...}}
 // Identidade local de cada concessao. Mesma lista em outra ordem conserva a geracao.
 const bindings=new Map(),retiredKeys=new Set(),actionHistory=new Map();
 const cancelBinding=id=>{bindings.delete(id);tries.delete(id);orders.delete(id);photos.delete(id);parts.delete(id)};
 const clearQueues=()=>{bindings.clear();tries.clear();orders.clear();photos.clear();parts.clear()};
 const confirmed=(s,b)=>!!b&&bindings.get(s.id)===b&&s.link===b.link;
 const wake=()=>{for(const w of [...waiters])w()};
 const pause=ms=>new Promise(r=>{const end=()=>{clearTimeout(t);waiters.delete(end);r()},t=setTimeout(end,ms);waiters.add(end)});
 const tell=(type,data)=>panel?.write('event: '+type+'\ndata: '+JSON.stringify(data)+'\n\n');
 const showFG=()=>tell('fg',{sheets:sheets.map(({id,name,cur,ficha})=>({id,name,wounds:cur[0]||0,text:describe(cur),ficha}))});
 const usable=()=>(!campaign||campaign.active())&&mapPolicyReady&&ready&&online&&!!panel;
 const proof=require('./verificacao.cjs').verification({sheets:()=>sheets,photos:id=>photos.get(id),binding:id=>bindings.get(id),live:usable,emit:q=>tell('core-proof',q)});
 const navalCore=require("./navios-core.cjs").naviosCore({enabled:enableNavalCore&&!!campaign,live:usable,matches:proof.matches,binding:id=>bindings.get(id),sheets:()=>sheets,emit:tell});
 function resetCampaign(){
  proof.reset();navalCore.reset();mapPolicyReady=!coreMode;mapPolicyAnnounce=false;
  const old=panel;panel=null;panelId='';ready=online=false;fgAt=0;
  sheets=[];raw=sceneHash='';values={};create=[];tags=[];
  clearQueues();for(const map of [links,memory,npcs])map.clear();
  movement=newMovement();wake();old?.end('event: trocado\ndata: {}\n\n');
 }

 function send(link,s,change){
  const m=memory.get(link.link),token=link.link+'-'+s.n;
  m.flight={n:s.n,token};
  tell('op',{token,uid:link.uid,...change,mark:{link:link.link,n:s.n,seen:write(s.cur)}});
 }
 // Responde o que ja se sabe e dispara, uma vez so, o que falta gravar.
 function step(list){
  const out=[];let busy=false,news=false;
  for(const link of links.values()){
   const s=list.find(x=>x.id===link.id);if(!s)continue;
   if(s.link!==link.link){news=true;continue}
   const v=values[link.uid],m=memory.get(link.link);if(!v)continue;
   const cap=(x,i)=>Math.min(x,v.max[i]);
   const say=(seen,total)=>{const to=total.map((x,i)=>s.cur[i]===null?null:x);out.push(['V',s.id,s.n,write(seen),write(to),v.max.join('.')].join('~'));if(to.some((x,i)=>x!==null&&(x!==cap(s.cur[i],i)||!s.base||s.base[i]!==x)))news=true};
   // Resposta perdida ou FG reaberto: repete o resultado em vez de somar de novo.
   if(m.done?.n===s.n){say(m.done.seen,m.done.total);continue}
   if(m.flight){busy=true;continue}
   const add={},set={};
   R.LIST.forEach((r,i)=>{
    if(s.cur[i]===null)return;const now=cap(s.cur[i],i),base=s.base?s.base[i]:null;
    // Sem ponto de partida: vale o lado escolhido, ou o FG se a mesa nao tem o recurso.
    // Condicao ja marcada no FG quando a ficha entra no combate: fica marcada nos dois.
    if(base===null){if(v.total[i]===null||(!s.base&&link.from==='fg')||(s.base&&r.flag&&now&&!v.total[i]))set[r.id]=now}
    else if(v.total[i]===null||(r.flag&&now!==cap(base,i)))set[r.id]=now;
    else if(now!==cap(base,i))add[r.id]=now-cap(base,i);
   });
   if(Object.keys(add).length||Object.keys(set).length){send(link,s,{add,set});busy=true}
   else{if(!s.base)m.done={n:s.n,seen:s.cur,total:[...v.total]};say(s.cur,v.total)}
  }
  return {out,busy,news};
 }
 // Ficha inteira: pede o retrato que falta e entrega o que o painel mandou para aquele retrato.
 function sheetStep(list){
  const out=[];let news=false;
  for(const s of list){
   const tag=tags.find(t=>t.id===s.id);if(tag&&tag.ficha!==s.ficha){out.push('T~'+s.id+'~'+tag.ficha);news=true;continue}
   if(!s.ficha||!s.hash)continue;
   if(photos.get(s.id)?.hash!==s.hash){out.push('Q~'+s.id);news=true;continue}
   const o=orders.get(s.id);
   if(o&&o.sent<3&&Date.now()-o.at>patience){orders.delete(s.id);photos.delete(s.id);out.push('Q~'+s.id);news=true;continue}
   // Nunca emitir ordem de outra geracao, nem antes de o FG confirmar o vinculo.
   if(o?.hash===s.hash&&confirmed(s,o.binding)&&o.sent<3){o.sent++;if(o.sent===3)tell('teimosa',{id:s.id});out.push('W~'+s.id+'~'+s.hash,...o.lines);news=true}
  }
  for(const code of create)if(!list.some(s=>s.ficha===code)){out.push('N~'+code);news=true}
  out.push(...proof.commands());return {out,news:news||out.some(l=>l.startsWith('K~'))};
 }
 // Modo acao: entrega um pedido por vez a cada ficha e repete ate o FG confirmar. A extensao nao executa duas vezes o mesmo.
 function actionStep(list){
  const out=[];
  for(const [id,line] of tries){
   const s=list.find(x=>x.id===id),end=(a,code,roll)=>{line.shift();tell('acao',{id,acao:a.id,code,...(roll?{roll}:{}),...(a.sessionId?{sessionId:a.sessionId}:{})})};
   while(line.length){const a=line[0];
    if(bindings.get(id)!==a.binding){line.shift();continue}
    if(a.sessionId&&!proof.matches(a.sessionId)){end(a,'perdida');continue}
    if(Date.now()-a.at>patience){end(a,'perdida');continue}
    if(!s||!confirmed(s,a.binding))break; // so depois de ecoar a chave atual do FG
    if(s.acao.startsWith(a.id)){
     // ACK anterior a primeira entrega nao prova execucao desta operacao.
     const code=a.sent?s.acao.slice(9):'perdida';
     let roll;
     if(code==='ok'&&a.sessionId&&s.result?.startsWith(a.sessionId+':'+a.id+':')){
      const wire=s.result.slice(42);
      if(wire==='pending'){
       a.ackAt??=Date.now();
       if(Date.now()-a.ackAt<4500)break;
      }
      const match=/^(failure|success|raise|unknown|damage):(-?\d{1,5})$/.exec(wire);
      if(match){const total=Number(match[2]);roll=match[1]==='damage'?{total,damage:total}:{total,outcome:match[1]}}
     }
     end(a,code,roll);continue
    }
    if(a.sent>=3){end(a,'perdida');continue}
    a.sent++;out.push(['R',id,a.id,a.target,a.kind,a.item,...(a.sessionId?[a.sessionId]:[])].join('~'));break}
   if(!line.length)tries.delete(id);
  }
  return out;
 }
 // NPCs na fila, em lotes. Repete ate o FG confirmar; tres entregas sem confirmacao param e avisam.
 function npcStep(){
  const out=[];for(const [id,x] of npcs){if(x.sent>=3||out.length>=15)continue;x.sent++;if(x.sent===3)tell('npcpreso',{id});out.push(x.line)}return out;
 }
 async function answer(list,epoch,publicSid){
  const end=Date.now()+limit;let quiet=Date.now()+hold;
  for(;;){
   if(publicSid&&!proof.matches(publicSid)||campaign&&campaign.current()!==epoch)return 'mesapirata4;espera';
   if(!usable()){await pause(Math.max(1,quiet-Date.now()));if((campaign&&campaign.current()!==epoch)||!usable())return 'mesapirata4;espera'}
   const navy=navalCore.commands(),acts=actionStep(list),look=sceneHash&&photos.get(SCENE)?.hash!==sceneHash;
   const r=step(list),f=r.busy?{out:[],news:false}:sheetStep(list),folk=[...npcs.values()].some(x=>x.sent<3);
   if(navy.length||acts.length||Date.now()>=end||(!r.busy&&(r.news||f.news||look||folk||Date.now()>=quiet)))return ['mesapirata4;pronto',...[...links.values()].map(l=>'L~'+l.id+'~'+l.link),...r.out,...f.out,...(look?['Q~'+SCENE]:[]),...npcStep(),...acts,...navy].join('\n');
   await pause(Math.max(1,(r.busy?end:quiet)-Date.now()));
  }
 }

 const reply=(res,code,body,type='application/json')=>{if(res.writableEnded||res.destroyed)return;
  res.writeHead(code,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'});res.end(typeof body==='string'?body:JSON.stringify(body))};
 const fromBrowser=h=>Object.keys(h).some(k=>k==='origin'||k==='referer'||k.startsWith('sec-fetch-'));
 const posts={
  // A Rules monotônica é a fronteira de acesso. O painel só confirma aqui depois
  // de gravá-la/limpar; painel legado que desconhece o contrato fica indisponível.
  '/core-map-policy'(b){if(!coreMode||!panel||!b||Object.keys(b).sort().join(',')!=='blocked,room'||b.blocked!==true||!ROOM.test(b.room)||setup.room&&setup.room!==b.room)return false;mapPolicyReady=true;mapPolicyAnnounce=true;wake();return true},

  '/core-navios-read'(b){const ok=navalCore.requestSnapshot(b);if(ok)wake();return ok},
  '/core-navios'(b){const ok=navalCore.submit(b);if(ok)wake();return ok},
  '/core-verificar'(b){const ok=proof.submit(b);if(ok)wake();return ok},
  // Totais de cada jogador, lidos do Firebase pelo painel, na ordem de recursos.js.
  '/valores'(b){const next={},row=(v,empty)=>Array.isArray(v)&&v.length===COUNT&&v.every(x=>whole(x)||empty&&x===null);for(const [uid,p] of Object.entries(b.players||{}))if(row(p?.total,true)&&row(p?.max)&&p.max[0])next[uid]={total:p.total,max:p.max};values=next;online=b.online===true;wake();return true},
  '/vinculos'(b){
   if(!Array.isArray(b.links)||b.links.length>60)return false;
   const ok=b.links.every(l=>ID.test(l.id)&&KEY.test(l.link)&&typeof l.uid==='string'&&l.uid.length<=128&&['fg','forja'].includes(l.from));
   if(!ok||new Set(b.links.map(l=>l.id)).size!==b.links.length||new Set(b.links.map(l=>l.uid)).size!==b.links.length||new Set(b.links.map(l=>l.link)).size!==b.links.length)return false;
   const next=new Map(b.links.map(({id,uid,link,from})=>[id,{id,uid,link,from}]));
   // A chave viaja no protocolo do FG: nao pode identificar outro dono ou voltar apos retirada.
   const same=(a,b)=>a&&b&&a.id===b.id&&a.uid===b.uid&&a.link===b.link;
   for(const l of next.values()){
    const was=[...links.values()].find(x=>x.link===l.link);
    if(retiredKeys.has(l.link)||was&&!same(was,l))return false;
   }
   for(const [id,old] of links)if(!same(old,next.get(id))){retiredKeys.add(old.link);cancelBinding(id)}
   for(const [id,l] of next)if(!bindings.has(id)){cancelBinding(id);bindings.set(id,{id,uid:l.uid,link:l.link,photoGrant:require('node:crypto').randomUUID(),photoHashes:new Set()})}
   links=next;
   const live=new Set(b.links.map(l=>l.link));for(const k of memory.keys())if(!live.has(k))memory.delete(k);for(const k of live)if(!memory.has(k))memory.set(k,{});
   ready=true;wake();return true},
  // Pacote para uma ficha do FG, valido so para o retrato de onde saiu.
  '/ordens'(b){if(!ID.test(b.id)||!/^\d{1,10}$/.test(b.hash)||!Array.isArray(b.lines)||b.lines.length>400||!b.lines.every(l=>typeof l==='string'&&LINE.test(l)))return false;
   const binding=bindings.get(b.id);if(!usable()||!binding)return false;
   if((coreMode||b.grant!==undefined)&&b.grant!==binding.photoGrant)return false;
   const photo=photos.get(b.id);
   // Um POST atrasado da mesma ficha pode chegar depois de uma nova foto e seu eco.
   // Reconhecer sem executar nem cancelar. A troca de vinculo descarta a foto e o historico.
   if(photo?.hash!==b.hash)return binding.photoHashes.has(b.hash);
   const old=orders.get(b.id);if(!b.lines.length)orders.delete(b.id);else{
    if(old?.binding!==binding||old.hash!==b.hash||old.lines.join()!==b.lines.join())orders.set(b.id,{binding,hash:b.hash,lines:b.lines,sent:0,at:Date.now()});
   }wake();return true},
  // Fichas a criar e o codigo de ficha de cada personagem vinculado a mao.
  '/fichas'(b){if(![b.create,b.tags].every(a=>Array.isArray(a)&&a.length<=60)||!b.create.every(c=>CODE.test(c))||!b.tags.every(t=>ID.test(t.id)&&CODE.test(t.ficha)))return false;create=b.create;tags=b.tags.map(({id,ficha})=>({id,ficha}));wake();return true},
  // Todos os NPCs que ainda faltam no FG. O que ja foi tentado mantem a conta de entregas.
  '/npcs'(b){if(!Array.isArray(b.lines)||b.lines.length>200||!b.lines.every(l=>typeof l==='string'&&NPC.test(l)))return false;
   const ids=b.lines.map(line=>line.match(NPC)[1]);if(new Set(ids).size!==ids.length)return false;
   const attempts=b.attempts;
   if(attempts!==undefined&&(!attempts||typeof attempts!=='object'||Array.isArray(attempts)||Object.keys(attempts).length!==ids.length||ids.some(id=>!Object.hasOwn(attempts,id)||!Number.isSafeInteger(attempts[id])||attempts[id]<=0)))return false;
   const old=new Map(npcs);npcs.clear();for(const line of b.lines){const id=line.match(NPC)[1],was=old.get(id),attempt=attempts?.[id]??was?.attempt??null;if(was&&attempt!==null&&was.attempt!=null&&attempt<was.attempt){npcs.set(id,was);continue}const retry=was&&attempt!==null&&(was.attempt===null||was.attempt===undefined||attempt>was.attempt);npcs.set(id,was?.line===line&&!retry?was:{line,sent:0,attempt})}wake();return true},
  // Pedido de um jogador no modo acao: alvo, rolagem ou os dois.
  '/acao'(b){if(!ID.test(b.sheet)||!A.valid(b)||!usable()||b.sessionId!==undefined&&!proof.matches(b.sessionId))return false;const binding=bindings.get(b.sheet);if(!binding)return false;
   const key=b.sheet+'~'+b.id,was=actionHistory.get(key),line=tries.get(b.sheet)||[];
   if(was)return was===binding; // nao reencaminha ID ja aceito, menos ainda para outro dono
   if(line.length>=6)return false;
   actionHistory.set(key,binding);line.push({binding,sessionId:b.sessionId,id:b.id,target:b.target,kind:b.kind,item:b.item,at:Date.now(),sent:0});tries.set(b.sheet,line);wake();return true},
  '/resultado'(b){
   for(const [key,m] of memory)if(m.flight?.token===b.token){
    const f=m.flight,seen=vector(b.seen,'-');m.flight=null;
    // "seen" e o que o FG mostrava quando a mudanca foi gravada, mesmo que a ponte tenha sido reaberta depois.
    if(b.ok===true&&seen&&Array.isArray(b.total)&&b.total.length===COUNT&&b.total.every(x=>x===null||whole(x))){m.done={n:f.n,seen,total:b.total};const l=[...links.values()].find(x=>x.link===key);if(values[l.uid])values[l.uid].total=b.total;wake()}
    else setTimeout(wake,hold);
    return true;
   }
   return true}
 };
 const files={'/map-policy.js':['map-policy.js','text/javascript'],'/navios-sync-core.js':['navios-sync-core.js','text/javascript'],'/celular.js':['celular.js','text/javascript'],'/fg-movimento-ui.js':['../fg-movimento-ui.js','text/javascript'],'/':['painel.html','text/html'],'/painel.js':['painel.js','text/javascript'],'/sync.js':['../sync.js','text/javascript'],'/room-access.js':['../room-access.js','text/javascript'],'/recursos.js':['../recursos.js','text/javascript'],'/acao.js':['../acao.js','text/javascript'],'/cena.js':['cena.js','text/javascript'],'/mestre-regras.js':['../mestre-regras.js','text/javascript'],'/npcs.js':['npcs.js','text/javascript'],'/sheet.js':['../sheet.js','text/javascript'],'/ficha-fg.js':['../../personagem/ficha-fg.js','text/javascript'],'/fichas.js':['fichas.js','text/javascript'],'/catalogo.json':['../../catalogo.json','application/json'],'/racas.json':['../../racas.json','application/json'],'/poderes.json':['../../poderes.json','application/json'],'/equipamentos.json':['../../equipamentos.json','application/json']};

 const server=http.createServer(async(req,res)=>{try{
  const port=server.address().port,url=new URL(req.url,'http://ponte');
  const q=url.searchParams,ticket=req.headers['x-mp-campaign'];
  campaign?.check();
  if(url.pathname==='/movimento/mapa-imagem'){
   const id=req.headers['x-mp-painel'];
   if(!activePanel(id)||req.headers.host!=='localhost:'+port||
      ((req.method!=='GET'||req.headers.origin)&&req.headers.origin!=='http://localhost:'+port))return reply(res,403,{});
   return movement.handle(req,res,port,id);
  }
  if(url.pathname.startsWith('/movimento/')){
   if(campaign&&(!campaign.matches(q.get('sid'))||!campaign.active()||fromBrowser(req.headers)))return reply(res,403,{});
   return movement.handle(req,res,port);
  }
  if(campaign&&url.pathname==='/fg/off'){
   if(req.method!=='GET'||req.headers.host!=='127.0.0.1:'+port||fromBrowser(req.headers)||!campaign.matches(q.get('sid')))return reply(res,403,{});
   campaign.clear(true);return reply(res,200,'mesapirata4;fim','text/plain');
  }
  if(url.pathname==='/fg/sync'){
   if(req.method!=='GET'||req.headers.host!=='127.0.0.1:'+port||fromBrowser(req.headers))return reply(res,403,{});
   if(!campaign&&q.get('hello')==='1'){proof.reset();return reply(res,200,'mesapirata4;teste','text/plain')}
   const status=campaign?.sync(q),epoch=campaign?.current();
   if(status){
    if(status==='espera'||status==='fim')await pause(hold);
    return reply(res,200,'mesapirata4;'+status,'text/plain');
   }
   fgAt=Date.now();const before=JSON.stringify(sheets);raw=url.searchParams.get('f')||'';sheets=readSheets(raw);for(const id of (url.searchParams.get('p')||'').split(','))if(npcs.delete(id)||/^[a-f0-9]{32}$/.test(id))tell('npc',{id});const c=url.searchParams.get('c')||'';sceneHash=/^\d{1,10}$/.test(c)?c:'';if(!sceneHash&&photos.has(SCENE)){photos.delete(SCENE);tell('cena',{text:''})}
   if(JSON.stringify(sheets)!==before||mapPolicyAnnounce&&usable()){showFG();if(usable())mapPolicyAnnounce=false}const publicSid=proof.beat();tell('vivo',{sessionId:publicSid,observedAt:fgAt});if(usable()){navalCore.beat(publicSid,q.get('nv'));navalCore.ack(q.get('na'));}
   const text=await answer(sheets,epoch,publicSid);if(campaign&&campaign.current()!==epoch)return reply(res,200,'mesapirata4;espera','text/plain');fgAt=Date.now();return reply(res,200,text,'text/plain');
  }
  if(url.pathname==='/fg/navios-core'){
   if(!enableNavalCore||!campaign||req.method!=='GET'||req.headers.host!=='127.0.0.1:'+port||fromBrowser(req.headers)||!campaign.matches(q.get('sid'))||!campaign.active())return reply(res,403,{});
   navalCore.part({id:q.get('i'),nonce:q.get('k'),index:Number(q.get('p')),total:Number(q.get('t')),data:q.get('d')});
   return reply(res,200,'mesapirata4;recebido','text/plain');
  }
  if(url.pathname==='/fg/prova'){
   if(req.method!=='GET'||req.headers.host!=='127.0.0.1:'+port||fromBrowser(req.headers)||(campaign&&(!campaign.matches(q.get('sid'))||!campaign.active())))return reply(res,403,{});
   proof.part({sheet:q.get('i'),nonce:q.get('k'),hash:q.get('h'),index:Number(q.get('p')),total:Number(q.get('t')),data:q.get('d')});
   return reply(res,200,'mesapirata4;recebido','text/plain');
  }
  // Um pedaco do retrato de uma ficha.
  if(url.pathname==='/fg/ficha'){
   if(req.method!=='GET'||req.headers.host!=='127.0.0.1:'+port||fromBrowser(req.headers))return reply(res,403,{});
   if(campaign&&(!campaign.matches(url.searchParams.get('sid'))||!campaign.active()))return reply(res,403,{});
   const q=k=>url.searchParams.get(k)||'',id=q('i'),hash=q('h'),p=Number(q('p')),t=Number(q('t'));if(!ID.test(id)||!/^\d{1,10}$/.test(hash)||!whole(p,200)||!whole(t,200)||p<1||p>t)return reply(res,400,{});
   let x=parts.get(id);if(x?.hash!==hash)parts.set(id,x={hash,d:[]});x.d[p-1]=q('d');fgAt=Date.now();
   if(x.d.filter(v=>v!==undefined).length===t){
    parts.delete(id);const text=x.d.join('');
    const binding=bindings.get(id);binding?.photoHashes.add(hash);
    photos.set(id,{hash,text});tell(id===SCENE?'cena':'ficha',{id,hash,text,...(coreMode&&id!==SCENE?{grant:binding?.photoGrant??null}:{})})}
   return reply(res,200,'mesapirata4;recebido','text/plain');
  }
  // Abrir o painel por um link ou por outro programa pode. Outro site ler ou embutir a ponte, nao.
  const opening=url.pathname==='/'&&req.method==='GET'&&req.headers['sec-fetch-mode']==='navigate'&&req.headers['sec-fetch-dest']==='document';
  if(req.headers.host!=='localhost:'+port||(!opening&&['cross-site','same-site'].includes(req.headers['sec-fetch-site'])))return reply(res,403,{});
  if(url.pathname==='/painel-movimento'){
   const id=req.headers['x-mp-painel'];
   if(req.method!=='POST'||req.headers.origin!=='http://localhost:'+port||req.headers['content-type']!=='application/json'||!activePanel(id))return reply(res,403,{});
   return movement.handle(req,res,port,id);
  }
  if(url.pathname===PROFILE_PATH){
   if(req.method!=='POST'||url.search||req.headers.origin!=='http://localhost:'+port||req.headers['content-type']!=='application/json')return reply(res,403,{error:'request_denied'});
   let bytes=0,chunks=[];for await(const c of req){bytes+=c.length;if(bytes>1024)return reply(res,413,{error:'invalid_request'});chunks.push(c)}
   let body;try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{return reply(res,400,{error:'invalid_request'})}
   if(!body||Object.keys(body).sort().join(',')!=='acao,perfil,senha'||body.acao!=='login'||body.perfil!=='mestre'||typeof body.senha!=='string'||!/^\d{4}$/.test(body.senha))return reply(res,400,{error:'invalid_request'});
   let result;try{result=await profileLogin(body,setup)}catch{result={status:503,data:{error:'try_later'}}}finally{body.senha='';chunks=[]}
   const token=result?.data?.token;
   if(result?.status===200&&typeof token==='string'&&token.length<=8192&&/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token))return reply(res,200,{token});
   const code=[400,401,403,429,503].includes(result?.status)?result.status:503,error=PROFILE_ERRORS.has(result?.data?.error)?result.data.error:'try_later';
   return reply(res,code,{error});
  }
  if(req.method==='POST'){
   const control=campaign&&url.pathname.startsWith('/campanha/');
   if((!control&&!Object.hasOwn(posts,url.pathname))||req.headers.origin!=='http://localhost:'+port||req.headers['content-type']!=='application/json')return reply(res,403,{});
   let data='';for await(const c of req){data+=c;if(data.length>300000)return reply(res,413,{})}
   const body=JSON.parse(data);
   if(control){
    const result=campaign.control(url.pathname,body,ticket);
    return result?reply(res,200,result):reply(res,403,{});
   }
   if(campaign&&(!campaign.allowed(ticket)||!panel))return reply(res,403,{});
   if(campaign&&url.pathname==='/valores'&&body.online!==true){campaign.clear();return reply(res,403,{})}
   return posts[url.pathname](body)?reply(res,200,{ok:true}):reply(res,400,{});
  }
  if(req.method!=='GET')return reply(res,405,{});
  if(url.pathname==='/eventos'){
   if(campaign&&!campaign.open(q.get('once')))return reply(res,403,{});
   // Um painel por vez. O que estava em voo volta a ser perguntado pelo FG.
   proof.reset();navalCore.reset();mapPolicyReady=!coreMode;mapPolicyAnnounce=false;panel?.end('event: trocado\ndata: {}\n\n');panel=res;panelId=require("node:crypto").randomUUID();ready=false;online=false;for(const m of memory.values())m.flight=null;
   res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.write(': ok\n\n');showFG();clearQueues();npcs.clear();create=[];tags=[];
   req.on('close',()=>{if(panel===res){if(campaign)return campaign.clear();panel=null;online=false;ready=false;clearQueues();for(const m of memory.values())m.flight=null;wake()}});return;
  }
  if(campaign&&url.pathname==='/')campaign.clear();
  if(campaign&&url.pathname==='/diagnostico')return reply(res,403,{});
  if(url.pathname==='/setup')return reply(res,200,setup);
  if(url.pathname==='/presenca')return reply(res,200,{fg:campaign?campaign.present():fgAt>0&&Date.now()-fgAt<15000});
  // O que o FG mandou por ultimo e quantas fichas foram entendidas, para achar formato inesperado.
  if(url.pathname==='/diagnostico')return reply(res,200,{recebido:raw,entendidas:sheets.length,conversa:fgAt});
  if(Object.hasOwn(files,url.pathname)){const [f,type]=files[url.pathname];return reply(res,200,fs.readFileSync(path.join(__dirname,f),'utf8'),type)}
  const lib=url.pathname.match(/^\/naval\/vendor\/(firebase-(?:app|auth|database|storage)-compat\.js)$/);
  if(lib&&vendor)return reply(res,200,fs.readFileSync(path.join(vendor,lib[1]),'utf8'),'text/javascript');
  reply(res,404,{});
 }catch{reply(res,500,{})}});
 if(campaign)server.on('close',()=>campaign.clear(true));
 return {server,state:()=>({sheets,links:[...links.values()],values,online,ready,fgAt})};
}

function load(args){
 const get=k=>args.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3);
 const channel=packagedChannel(),compat=args.includes('--legacy-movement');
 if((channel==='core-rc'||args.includes('--navios-core'))&&compat)throw Error('Core RC não permite movimento legado.');
 const coreMode=args.includes('--navios-core')||channel==='core-rc'||(channel!=='compat'&&!compat);
 const web=get('web')||path.join(__dirname,'..','..','firebase-public','naval'),file=get('sala'),campaign=args.includes('--campanha');
 if(args.includes('--navios-core')&&!campaign)throw Error('O modo --navios-core exige campanha emparelhada.');
 if(campaign&&args.some(a=>a==='--sala'||a.startsWith('--sala=')))throw Error('Use --campanha ou --sala, nunca os dois.');
 if(!campaign&&!file)throw Error('Indique o arquivo da sala de teste: --sala=caminho; ou use --campanha para a Mesa Pirata publicada.');
 const room=campaign?undefined:fs.readFileSync(file,'utf8').trim();if(!campaign&&!ROOM.test(room))throw Error('O arquivo da sala não tem um código válido.');
 const text=fs.readFileSync(path.join(web,'firebase-config.js'),'utf8'),{config,accessEndpoint}=JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1));
 return {coreMode,enableNavalCore:campaign&&args.includes('--navios-core'),fgDataDir:process.env.MP_MAP_DATA,campaignName:process.env.MP_MAP_CAMPAIGN,setup:{config,coreMode,mode:campaign?'campaign':'test',...(room?{room}:{}),accessEndpoint},vendor:path.join(web,'vendor')};
}
module.exports={createBridge,readSheets,load,PORT};
if(require.main===module){try{
 const args=process.argv.slice(2),loaded=load(args),{server}=createBridge(loaded);
 server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'A ponte já está aberta em outra janela.':e.message);process.exitCode=1});
 server.listen(PORT,'127.0.0.1',()=>{const url='http://localhost:'+PORT+'/';console.log('Ponte no ar ('+(loaded.setup.mode==='campaign'?'campanha publicada':'ensaio')+'). Abra '+url+' e deixe esta janela aberta.');if(args.includes('--abrir')&&process.platform==='win32'){require('node:child_process').execFile('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true},()=>{})}});
}catch(e){console.error(e.message);process.exitCode=1}}
