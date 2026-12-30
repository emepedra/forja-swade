(function(){
'use strict';
const M=ForjaNavalModel.createModel(FORJA_NAVAL_CATALOG),N=ForjaNavalSync,$n=id=>document.getElementById(id),escN=x=>String(x??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const moneyN=x=>x==null?'—':'$ '+Number(x).toLocaleString('pt-BR',{maximumFractionDigits:2}),loc=location,roomParam=new URLSearchParams(loc.search).get('navio'),navalRoute=/^\/navios(?:\/|$)/.test(loc.pathname);
const readKey=k=>{try{return localStorage.getItem(k)||''}catch{return''}},writeKey=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
let localUid=readKey('forja-naval-device-v1')||N.roomId();writeKey('forja-naval-device-v1',localUid);
let store=N.localStore(M,localStorage,localUid),data=store.read(),connected=true,settings=null,unsub,notice='',timer,dirty='',active=false,page='personagens',wish=location.hash==='#mestre',masterAutoOpened=false,pictureTarget=null,portraitCache=new Map(),portraitBusy=false,portraitMessage='',confirmAction=null,busy=false,campaignRoomId=null,woundsBusy=false;
const pendingDrafts=new Map();
let draftSeq=0;
const serverFieldValue=k=>{const v=data.ship?.[k];return v===-1||v==null?'':String(v)};
const draftValue=(k,fallback)=>pendingDrafts.has(k)?pendingDrafts.get(k).value:fallback;
function liveNotice(){
 if(store.mode==='firebase'&&!connected){
  return notice&&/sem conexão|reconect|rascunho/i.test(notice)?notice:'Sem conexão — reconectando… Rascunhos em edição serão preservados.';
 }
 if(pendingDrafts.size>0)return 'Há rascunho(s) não salvo(s). Saia do campo ou aguarde a sincronização.';
 return notice;
}
function syncLiveNotices(){
 const msg=liveNotice();
 const mainNotice=$n('navalPanel')?.querySelector('.naval-notice');
 if(mainNotice)mainNotice.textContent=msg;
 const dlg=$n('navalConfigDialog');
 if(dlg?.open){
  let mn=dlg.querySelector('.naval-modal-notice');
  if(msg){
   if(!mn){
    mn=document.createElement('p');mn.className='naval-modal-notice';mn.setAttribute('role','status');
    dlg.querySelector('.naval-modal-tabs')?.after(mn);
   }
   mn.textContent=msg;
  }else if(mn)mn.remove();
 }
}
let flushingDrafts=false,rendering=false;
async function commitDraftField(field){
 const entry=pendingDrafts.get(field);
 if(!entry||entry.sendingSeq===entry.seq)return false;
 const sentSeq=entry.seq;
 entry.sendingSeq=sentSeq;
 const v=entry.type==='number'?(entry.value===''?-1:Number(entry.value)):entry.value;
 let ok=false;
 try{
  ok=await change((s,p)=>M.setField(s,field,v,p),field,sentSeq);
  return ok;
 }finally{
  const cur=pendingDrafts.get(field);
  if(cur&&cur.sendingSeq===sentSeq){
   cur.sendingSeq=0;
   const activeField=document.activeElement?.dataset?.navalField||'';
   if(ok&&cur.seq>sentSeq&&connected&&field!==activeField)queueMicrotask(()=>commitDraftField(field));
  }
 }
}
async function flushPendingDrafts(){
 if(flushingDrafts||!connected||!pendingDrafts.size)return;
 flushingDrafts=true;
 try{
  const activeField=document.activeElement?.dataset?.navalField||'';
  for(const field of [...pendingDrafts.keys()]){
   if(!connected)break;
   if(field===activeField)continue;
   await commitDraftField(field);
  }
 }finally{flushingDrafts=false}
}
const linkKey=()=> 'forja-naval-linked-v1:'+ (store.id||'local')+':'+store.uid;
const ownLinked=()=>readKey(linkKey())===S.characterId;
// Quando o mestre abre a ficha de um jogador, os controles valem para esse jogador.
const who=()=>ForjaFicha.viewing()||store.uid,linked=()=>ForjaFicha.viewing()?!!data.players[who()]:ownLinked();
const maxPC=()=>hasEdge('muito-duro-na-queda')?5:hasEdge('duro-na-queda')?4:3;
// Valores de uma sessao nova. Valem so para o que a mesa ainda nao tem.
function freshPlay(){let play=Object.fromEntries(ForjaRecursos.LIST.filter(r=>r.id!=='wounds').map(r=>[r.id,0]));play.bennies=Math.max(0,3+(hasEdge('sorte-grande')?2:hasEdge('sorte')?1:0)+(S.hinds.jovem||0)-(hasHind('ma-sorte')?1:0));if(maxPP())play.pp=maxPP();else delete play.pp;return play}
const maxPP=()=>hasEdge('antecedente-arcano')&&arcaneCounts[S.arcane]?arcaneCounts[S.arcane][1]+(hasEdge('pontos-de-poder')?5:0):0;
function personalProjection(){return M.serializePlayer({name:S.name,wealth:wealthValue(S),wounds:Math.min(maxPC(),Math.max(0,Number(S.currentWounds)||0)),maxWounds:maxPC(),portrait:S.portrait||(linked()?data.players[who()]?.portrait:'')||''})}
// Com a ficha vinculada na mesa, os ferimentos do banco valem mais que a copia deste aparelho.
const tablePlayer=()=>linked()&&store.mode==='firebase'?data.players[who()]:null;
function pullWounds(){let p=tablePlayer();if(!p||S.currentWounds===p.wounds)return false;S.currentWounds=p.wounds;writeKey(sheetKey,JSON.stringify(S));return true}
const resource=id=>{let card=tablePlayer();return id==='wounds'?Number(S.currentWounds)||0:(card?ForjaRecursos.read(card,id):S.recursos?.[id])??freshPlay()[id]??0};
async function changeResource(id,what){
 let r=ForjaRecursos.byId[id],card=tablePlayer();
 if(!card){let top=id==='wounds'?maxPC():r.max,v=Math.min(top,Math.max(0,what.set??resource(id)+what.add));if(id==='wounds')S.currentWounds=v;else S.recursos={...S.recursos,[id]:v};renderContent();syncPersonal();return}
 if(woundsBusy)return;woundsBusy=true;personalControls();
 // Um recurso que a mesa ainda nao tem parte do valor inicial da ficha.
 let start=ForjaRecursos.read(card,id)??freshPlay()[id]??0,known=ForjaRecursos.read(card,id)!=null;
 try{await store.changeResources(what.set!=null?{set:{[id]:what.set}}:known?{add:{[id]:what.add}}:{set:{[id]:start+what.add}},who())}catch(e){error(e)}finally{woundsBusy=false;personalControls()}}
function error(e){notice=e?.message||String(e);render()}
function announce(s){notice=s;render()}
async function change(fn,draftKey='',sentSeq=null){try{if(await store.change(fn)===false){announce('Alteração não permitida pelos limites atuais.');return false}else{if(draftKey){const cur=pendingDrafts.get(draftKey);if(cur&&(sentSeq==null||cur.seq===sentSeq))pendingDrafts.delete(draftKey)}notice='';render();return true}}catch(e){error(e);return false}}
function syncRoute(){if(!campaignRoomId||store.mode!=='firebase')return;let u=new URL(location.href);u.searchParams.delete('navio');u.pathname='/';u.hash=active?'navios':(page==='mestre'||wish?'mestre':'');if(u.href!==location.href)history.replaceState(null,'',u.href)}
function subscribe(){clearPortraitCache();portraitMessage='';unsub?.();unsub=store.subscribe((v,c)=>{let link=connected!==c,before=JSON.stringify(data.players[who()]?.play),after;data=v;connected=c;if(link&&c&&/sem conexão|reconect/i.test(notice))notice=pendingDrafts.size?'':'Navio compartilhado conectado.';globalThis.ForjaTemaMesa?.update(store,data,c);if(link)clearPortraitCache();ForjaFicha.attach(store,c);globalThis.ForjaNivel?.update(store,data,c);acting();mastering();after=JSON.stringify(data.players[who()]?.play);if(pullWounds()||link||before!==after)personalControls();syncRoute();if(active)render();if(c){syncPersonal();if(link&&pendingDrafts.size)flushPendingDrafts()}if(link)refreshPortraitUI()});refreshPortraitUI()}
// O painel do mestre so existe para quem e mestre ou dono, com a mesa conectada.
function mastering(){let ok=ForjaMestre.attach(store,connected);if(!ok){masterAutoOpened=false;if(page==='mestre')activate('personagens')}else if(wish||(!masterAutoOpened&&!active&&!navalRoute&&!roomParam&&location.hash!=='#navios')){wish=false;masterAutoOpened=true;activate('mestre')}}
const acting=()=>ForjaModoAcao.attach(store,who(),!ForjaFicha.viewing());
function saveLink(v){writeKey(linkKey(),v)}
async function linkForExport(){if(store.mode!=='firebase'||ForjaFicha.viewing()||!S.name.trim())throw Error('Ficha indisponível.');const p={...personalProjection(),play:freshPlay()},cid=S.characterId,current=store;await current.publishProfile(p);if(store!==current||S.characterId!==cid)throw Error('Ficha mudou.');saveLink(cid);await ForjaFicha.link();dirty=JSON.stringify(p)}
async function publish(force=false){if(!linked()&&!force)return;let p=personalProjection();if(!p.name.trim())return;if(store.mode==='firebase'&&!connected)return;let shared=store.mode==='firebase',old=data.players[who()],text=x=>{let n=M.serializePlayer(x);if(shared&&old)n.wounds=0;return JSON.stringify(n)},serial=text(p);
 // Quem ganha magia depois de estar na mesa comeca com os Pontos de Poder cheios.
 let magic=shared&&!!old?.play&&maxPP()>0&&old.play.pp==null;if(!magic&&(old&&serial===text(old)&&(!shared||old.play)||serial===dirty))return;p.play=freshPlay();dirty=serial;try{await(shared?store.publishProfile(p,who()):store.publish(p))}catch(e){dirty='';error(e)}}
function syncPersonal(){ForjaFicha.schedule();if(!linked())return;clearTimeout(timer);timer=setTimeout(()=>publish(),180)}
function personalControls(){let d=$n('derived');if(!d)return;$n('navalPersonalWounds')?.remove();$n('navalRecursos')?.remove();pullWounds();
 let off=!!tablePlayer()&&(!connected||woundsBusy),v=Math.min(maxPC(),Math.max(0,Number(S.currentWounds)||0));if(S.currentWounds!==v)S.currentWounds=v;
 let pair=(id,label,value,top,less,more)=>{let x=document.createElement('div');x.id=id==='wounds'?'navalPersonalWounds':'';x.className='naval-personal-wounds';x.innerHTML='<span>'+label+': <b>'+value+(top?' / '+top:'')+'</b></span><button aria-label="'+less+'" '+(!value||off?'disabled':'')+'>−</button><button aria-label="'+more+'" '+(top&&value>=top||off?'disabled':'')+'>+</button>';let [minus,plus]=x.querySelectorAll('button');minus.onclick=()=>changeResource(id,{add:-1});plus.onclick=()=>changeResource(id,{add:1});return x};
 d.append(pair('wounds','Ferimentos atuais',v,maxPC(),'Remover ferimento do personagem','Adicionar ferimento do personagem'));
 let box=document.createElement('div'),flags=document.createElement('div');box.id='navalRecursos';flags.className='naval-condicoes';flags.setAttribute('role','group');flags.setAttribute('aria-label','Condições');
 box.append(pair('fatigue','Fadiga',resource('fatigue'),2,'Remover fadiga','Adicionar fadiga'),pair('bennies','Benes atuais',resource('bennies'),0,'Gastar um bene','Dar um bene'));
 if(maxPP()||resource('pp'))box.append(pair('pp','Pontos de Poder atuais',resource('pp'),Math.max(maxPP(),resource('pp')),'Gastar um Ponto de Poder','Recuperar um Ponto de Poder'));
 for(let r of ForjaRecursos.LIST.filter(r=>r.flag)){let on=!!resource(r.id),b=document.createElement('button');b.textContent=r.name;b.setAttribute('aria-pressed',String(on));b.disabled=off;b.onclick=()=>changeResource(r.id,{set:on?0:1});flags.append(b)}
 box.append(flags);d.append(box)}
function activate(which){page=which==='mestre'&&ForjaMestre.allowed()?'mestre':which==='navios'?'navios':'personagens';active=page==='navios';let master=page==='mestre';document.body.classList.toggle('naval-active',active||master);$n('navalPanel').hidden=!active;$n('tabPersonagem').setAttribute('aria-selected',String(!active&&!master));$n('tabNavios').setAttribute('aria-selected',String(active));ForjaMestre.show(master);syncRoute();syncNavalHeader();if(master)return;if(active){render();syncPersonal()}else{requestAnimationFrame(()=>{try{transform()}catch{}})}}
function track(current,max,hurt=false){let n=Math.min(20,Math.max(1,max||1));return '<div class="naval-track" aria-label="'+current+' de '+max+'">'+Array.from({length:n},(_,i)=>'<i class="'+(i<current?(hurt?'hurt':'fill'):'')+'"></i>').join('')+'</div>'}
// O retrato novo é uma referência do Storage, não um link de download público.
function clearPortraitCache(){const urls=new Set([...portraitCache.values()].map(v=>v.url).filter(Boolean));for(const img of document.images)if(urls.has(img.src))img.removeAttribute('src');for(const url of urls)URL.revokeObjectURL(url);portraitCache.clear()}
function portraitRef(){return S.portrait||(linked()?data.players[who()]?.portrait:'')||''}
function portraitStatus(){return portraitBusy?'Enviando foto…':portraitMessage}
function refreshPortraitUI(){window.ForjaCriacao?.render();window.ForjaEmJogo?.render();if(active)render();mastering()}
function imageURL(ref){
 if(!N.validPortrait(ref))return /^(https:\/\/|http:\/\/127\.0\.0\.1:9199\/|data:image\/jpeg;base64,)/.test(ref||'')?ref:'';
 if(store.mode!=='firebase'||!connected||!ForjaAccess.isAllowed())return '';
 const old=portraitCache.get(ref);if(old)return old.url||'';
 const current=store,entry={url:''};portraitCache.set(ref,entry);
 current.readPortrait(ref).then(blob=>{
  if(store!==current||portraitCache.get(ref)!==entry||!ForjaAccess.isAllowed())return;
  entry.url=URL.createObjectURL(blob);if(portraitRef()===ref)portraitMessage='';refreshPortraitUI();
 }).catch(()=>{if(store===current&&portraitCache.get(ref)===entry&&portraitRef()===ref){portraitMessage='Não foi possível carregar a foto.';refreshPortraitUI()}});
 return '';
}
function portrait(){return imageURL(portraitRef())}
function pickPortrait(){
 if(portraitBusy||ForjaFicha.viewing())return;
 portraitMessage='';
 if(store.mode!=='firebase'||!connected||!ForjaAccess.isAllowed()){portraitMessage='Entre na mesa para adicionar a foto.';refreshPortraitUI();return}
 if(!ForjaFicha.canSavePortrait()){portraitMessage='Guarde ou escolha a ficha da conta antes de adicionar a foto.';refreshPortraitUI();return}
 pictureTarget={kind:'character',cid:S.characterId,store,uid:store.uid};$n('navalFile').click();
}
function portraitControl(){
 const box=document.createElement('section');box.className='forja-portrait-control';
 const editable=!ForjaFicha.viewing(),avatar=document.createElement(editable?'button':'div'),url=portrait();
 avatar.className='forja-portrait-avatar';
 if(editable){
  avatar.type='button';avatar.disabled=portraitBusy;avatar.onclick=pickPortrait;
  avatar.setAttribute('aria-label',portraitRef()?'Trocar foto':'Adicionar foto');
 }
 if(url){const img=document.createElement('img');img.src=url;img.alt='Retrato do personagem';avatar.append(img)}
 else avatar.textContent=editable?'+ Foto':'Sem foto';
 box.append(avatar);
 if(editable&&url){
  const actions=document.createElement('div');actions.className='forja-portrait-actions';
  const changeBtn=document.createElement('button');
  changeBtn.type='button';changeBtn.className='forja-portrait-change';changeBtn.disabled=portraitBusy;
  changeBtn.textContent='Trocar foto';changeBtn.onclick=pickPortrait;
  const removeBtn=document.createElement('button');
  removeBtn.type='button';removeBtn.className='forja-portrait-remove';removeBtn.disabled=portraitBusy;
  removeBtn.textContent='Remover foto';removeBtn.onclick=()=>ForjaFicha.removePortrait?.();
  actions.append(changeBtn,removeBtn);
  box.append(actions);
 }
 const status=document.createElement('p');status.className='forja-portrait-status';status.setAttribute('role','status');status.textContent=portraitStatus();box.append(status);return box
}
function photo(url,kind,id=''){let safe=imageURL(url);return '<div class="naval-photo '+(kind==='ship'?'':'naval-avatar')+'">'+(safe?'<img alt="Retrato" src="'+escN(safe)+'">':'<span>'+(kind==='ship'?'Imagem do navio':'Retrato')+'</span>')+'</div>'+((kind!=='player'||id===store.uid)?'<button class="naval-photo-button" data-naval-picture="'+kind+'" data-id="'+escN(id)+'">'+(safe?'Trocar imagem':'Enviar imagem')+'</button>':'')}

function input(k,label,value,type='text',hint='',maximum=null){let val=value===-1?'':value;return '<label class="naval-label">'+escN(label)+'<input data-naval-field="'+k+'" aria-label="'+escN(label)+'" type="'+type+'" '+(type==='number'?'min="0" step="1" '+(maximum!=null?'max="'+maximum+'"':''):'maxlength="80"')+' value="'+escN(val)+'" '+(hint?'placeholder="'+escN(hint)+'"':'')+'></label>'}
function counter(k,label,value,max,notes='',short=label,showMax=true){let atMax=max!=null&&value>=max;return '<div class="naval-stat naval-counter"><span>'+escN(label)+'</span><strong>'+value+(showMax&&max!=null?' / '+max:'')+'</strong><div class="naval-pair"><button data-naval-adjust="'+k+'" data-delta="-1" aria-label="Diminuir '+escN(short)+'" '+(!value?'disabled':'')+'>−</button><button data-naval-adjust="'+k+'" data-delta="1" aria-label="Aumentar '+escN(short)+'" '+(atMax?'disabled':'')+'>+</button></div>'+(notes?'<small class="naval-explain">'+escN(notes)+'</small>':'')+(atMax?'<small class="naval-limit">'+(value>max?'Acima do limite':'Limite atingido')+'</small>':'')+'</div>'}
function stat(label,value,tip=''){return '<div class="naval-stat"><span>'+escN(label)+'</span><strong>'+escN(value)+'</strong>'+(tip?'<small class="naval-explain">'+escN(tip)+'</small>':'')+'</div>'}
function section(title,html,cls='',id=''){return '<section class="naval-card '+cls+'"'+(id?' id="'+id+'"':'')+'><h3 tabindex="-1">'+escN(title)+'</h3>'+html+'</section>'}
function jump(to,label){return '<button type="button" class="naval-jump" data-naval-jump="'+to+'">'+escN(label)+'</button>'}
const crewLabel=d=>({excedido:'capacidade excedida',ideal:'tripulação completa',reduzido:'tripulação reduzida',insuficiente:'sem tripulação',indefinido:'sem tripulação'}[d.crewState]||'Modelo não definido');
function shipBasics(s,d){let types='<div class="naval-type-grid">'+M.c.ships.map(t=>'<button class="naval-type" data-naval-type="'+t.id+'" aria-pressed="'+(s.type===t.id)+'" title="'+escN(t.role)+'">'+escN(t.name)+'<small>'+t.idealMin+'–'+t.maxCrew+' pessoas</small><small class="naval-type-role">'+escN(t.role)+'</small></button>').join('')+'</div>';
 return '<div class="naval-hero"><div>'+photo(s.portrait,'ship')+'</div><div>'+input('name','Nome do navio',draftValue('name',s.name))+'<label class="naval-label">Descrição<textarea data-naval-field="description" maxlength="2500" placeholder="Como é a embarcação?">'+escN(draftValue('description',s.description))+'</textarea></label></div></div><h4>Tipo de embarcação</h4>'+types+(d.type?'<p class="naval-muted">'+escN(d.type.role)+'</p>':'<p class="naval-muted">Escolha o modelo para preencher os valores-base.</p>')}

function shipSummary(s,d){
 // O modelo tem tipo de canhão e capacidade de carga, mas não saldo de provisões.
 const items=[
  ['Casco',d.type?s.wounds+' / '+d.woundsMax+' ferimentos':'—'],
  ['Velocidade',d.move??'—'],
  ['Canhões',d.cannon?.name||'A definir'],
  ['Tripulação',d.type?d.crew+' / '+d.maxCrew:d.crew],
  ['Suprimentos','Sem registro']
 ];
 return '<dl class="naval-summary">'+items.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+escN(value)+'</dd></div>').join('')+'</dl>';
}
function shipState(s,d){
 const links='<div class="naval-quick" aria-label="Consultar e editar detalhes do navio">'+jump('tripulacao','Tripulação')+jump('melhorias','Melhorias')+jump('embarcacao','Embarcação')+jump('reparos','Reparos')+jump('economia','Economia')+'</div>';
 if(!d.type)return '<p class="naval-help">Escolha o tipo de navio antes de usar os recursos de bordo.</p>'+jump('embarcacao','Escolher modelo')+links;
 const cpText='Limite disponível '+d.cpLimit+' · teto estrutural '+d.cpMax+'.';
 const morale=['Amotinados','Descontentes','Confiáveis','Leais'][s.morale];
 let out='<p class="naval-overview-note">'+(store.mode==='firebase'?'Registro compartilhado da tripulação.':'Registro local neste aparelho.')+' Atualize conforme decisões da mesa.</p><div class="naval-grid naval-resources">'+
  counter('wounds','Ferimentos',s.wounds,d.woundsMax,'Registro de dano do navio')+
  counter('cp','CP — Pontos de tripulação',s.cp,d.cpLimit??d.cpMax,cpText,'CP')+
  counter('morale','Moral',s.morale,3,morale)+
  '<div class="naval-stat"><span>Tripulação (extras)</span><strong>'+d.crew+' / '+d.maxCrew+'</strong><small class="naval-explain">'+escN(crewLabel(d))+' · completa '+d.idealMin+'–'+d.maxCrew+'</small>'+jump('tripulacao','Editar tripulação')+'</div></div>'+
  '<div class="naval-ship-track" aria-label="Ferimentos do navio: '+s.wounds+' de '+d.woundsMax+'">'+Array.from({length:d.woundsMax},(_,i)=>'<i class="'+(i<s.wounds?'hurt':'')+'"></i>').join('')+'</div>';
 if(s.cp>d.cpLimit)out+='<div class="naval-callout"><p class="naval-warning">CP registrados acima do limite: '+s.cp+' de '+d.cpLimit+'. Use − no contador CP para ajustar; o valor não é apagado automaticamente.</p></div>';
 if(s.wounds>d.woundsMax)out+='<div class="naval-callout"><p class="naval-warning">Ferimentos registrados acima da capacidade: ajuste manualmente no contador Ferimentos.</p></div>';
 if(d.crewState==='excedido')out+='<div class="naval-callout"><p class="naval-warning">Capacidade excedida em '+(d.crew-d.maxCrew)+' extra(s). Ajuste os marinheiros comuns na aba Tripulação.</p>'+jump('tripulacao','Revisar tripulação')+'</div>';
 if(d.crewState==='insuficiente'||d.cpLimit===0)out+='<p class="naval-help">CP indisponíveis quando a moral chega a 0 ou o navio está sem tripulação (0 extras). Decisões e consequências continuam com a mesa.</p>';
 out+='<div class="naval-grid naval-structure">'+stat('Resistência (Armadura)',d.toughness+' ('+d.armor+')')+stat('Deslocamento',d.move)+stat('Carga',d.cargo+(d.cargoBonus?' +'+d.cargoBonus+' cat.':''))+stat('CdT — Cadência de tiro',d.rate+' / '+d.type.rateMax)+stat('EM — Espaços de melhoria',d.emUsed+' / '+(d.emMax??'A definir'))+stat('Riqueza coletiva',d.wealth?'d'+d.wealth:'—',s.economyMode==='sum'?'Soma dos jogadores; não debita.':'Valor manual; não debita.')+counter('ignoredWounds','Penalidades ignoradas',s.ignoredWounds,s.wounds,'Máximo: ferimentos registrados')+'</div>';
 return out+links;
}
function repairs(s){let r=M.c.repairs.find(x=>x.id===s.repairType)||M.c.repairs[0];return '<div class="naval-controls"><label class="naval-label">Modalidade<select data-naval-field="repairType">'+M.c.repairs.map(x=>'<option value="'+x.id+'" '+(x.id===r.id?'selected':'')+'>'+escN(x.name)+'</option>').join('')+'</select></label><div class="naval-stat"><span>Consertar</span><strong>'+(r.modifier||'0')+'</strong></div></div><div class="naval-grid" style="margin-top:8px">'+stat('Tempo',r.hours==null?'Ação':r.hours+' h')+stat('Materiais',moneyN(r.price))+'</div><p class="naval-muted">'+escN(r.note)+' Nenhuma consequência é aplicada automaticamente.</p><label class="naval-label">Registro de reparos e avarias<textarea data-naval-field="repairNotes" maxlength="2500" placeholder="Registre resultados, tempo, materiais e reparos...">'+escN(draftValue('repairNotes',s.repairNotes))+'</textarea></label>'}
function economy(s,d){let sum='<div class="naval-stat"><span>Riqueza coletiva</span><strong>'+(d.wealth?'d'+d.wealth:'—')+'</strong><span>'+(s.economyMode==='sum'?'Soma dos personagens vinculados':'Valor manual')+'</span></div>';return sum+'<div class="naval-controls"><label class="naval-label">Modo de economia<select data-naval-field="economyMode"><option value="sum" '+(s.economyMode==='sum'?'selected':'')+'>Soma dos dados dos jogadores</option><option value="manual" '+(s.economyMode==='manual'?'selected':'')+'>Dado manual</option></select></label>'+(s.economyMode==='manual'?input('manualWealth','Faces do dado',draftValue('manualWealth',s.manualWealth),'number'):input('baseValue','Valor base do navio',draftValue('baseValue',s.baseValue),'number','A definir'))+'</div>'+(s.economyMode==='manual'?input('baseValue','Valor base do navio',draftValue('baseValue',s.baseValue),'number','A definir'):'')+'<div class="naval-grid" style="margin-top:8px">'+stat('Custo das melhorias',moneyN(d.upgradePrice))+stat('Parte do saque NPCs',(d.specialistShare||0)+'%')+'</div><p class="naval-muted">O dado serve aos testes da mesa. Nenhuma Riqueza pessoal ou saldo é debitado.</p>'}

function upgradeMessage(issue,x,remove=false){
 if(!issue)return '';
 if(remove){return issue.code==='cadencia'?'Remova primeiro a ampliação de CdT mais alta.':'Nenhuma melhoria instalada.'}
 const names=ids=>ids.map(id=>M.shipMap[id]?.name||id).join(', ');
 switch(issue.code){
  case 'quantidade':return 'Limite de '+issue.max+' instalado(s) atingido.';
  case 'modelo':return x.only?'Disponível somente para '+names(x.only)+'.':x.excluded?'Não disponível em '+names(x.excluded)+'.':'Modelo indisponível.';
  case 'exclusivo':return 'Incompatível com '+(M.upgradeMap[issue.id]?.name||issue.id)+'. Remova a melhoria incompatível.';
  case 'cadencia-max':return 'Este modelo suporta até CdT '+issue.max+'.';
  case 'cadencia':return 'Requer CdT '+issue.required+' (atual: '+issue.current+'). Instale a ampliação anterior, se aplicável.';
  case 'em-indefinido':return 'Defina o limite de EM acima antes de instalar.';
  case 'em-insuficiente':return 'Requer '+issue.required+' EM; '+Math.max(0,issue.available)+' disponível(is). Libere espaço ou revise o limite com a mesa.';
  default:return 'Confira o modelo e os limites.';
 }
}
function upgradeRequirements(x){
 const names=ids=>ids.map(id=>M.shipMap[id]?.name||id).join(', ');
 return ['Custo: '+x.em+' EM e '+x.percent+'% do valor base.','Máximo: '+x.max+' instalado(s).',x.only?'Modelos: '+names(x.only)+'.':'',x.excluded?'Não disponível em '+names(x.excluded)+'.':'',x.exclusive?'Incompatível com '+(M.upgradeMap[x.exclusive]?.name||x.exclusive)+'.':'',x.from!==undefined?'Requer CdT '+x.from+' e capacidade até '+x.to+'.':''].filter(Boolean).join(' ');
}
function upgrades(s,d){if(!d.type)return '<p class="naval-help">Escolha um navio para habilitar o catálogo.</p>'+jump('embarcacao','Escolher modelo');
 let h='<div class="naval-grid">'+stat('EM — Espaços de melhoria',d.emUsed+' / '+(d.emMax??'A definir'))+stat('CdT — Cadência de tiro',d.rate+' / '+d.type.rateMax)+stat('Custo estimado',moneyN(d.upgradePrice),d.upgradePrice==null?'Defina o valor base na Economia.':'Estimativa; não debita automaticamente.')+'</div>'+input('emOverride','Limite de EM personalizado',draftValue('emOverride',s.emOverride),'number',d.type.em==null?'Não definido no Doc':String(d.type.em),1000);
 if(d.emMax==null)h+='<p class="naval-warning">EM deste modelo não definido no Doc. Informe o limite antes de instalar melhorias.</p>';else if(d.emUsed>d.emMax)h+='<p class="naval-warning">EM excedidos; remova melhorias ou ajuste o limite com a mesa. Nenhuma melhoria é apagada automaticamente.</p>';
 h+='<div class="naval-controls"><label class="naval-label">Tipo de canhão<select data-naval-field="cannon"><option value="">Original / não definido</option>'+M.c.cannons.map(x=>'<option value="'+x.id+'" '+(s.cannon===x.id?'selected':'')+'>'+escN(x.name)+' ('+x.percent+'% por CdT)</option>').join('')+'</select></label><div class="naval-stat"><span>Valor sobre base</span><strong>'+d.pct+'%</strong></div></div>';
 for(let group of [...new Set(M.c.upgrades.map(x=>x.category))])h+='<h4>'+escN(group)+'</h4><div class="naval-upgrades">'+M.c.upgrades.filter(x=>x.category===group).map(x=>{
  const n=s.upgrades?.[x.id]||0,issue=M.upgradeIssue(s,x.id),removeIssue=n?M.removalIssue(s,x.id):null,reason=upgradeMessage(issue,x),removeReason=upgradeMessage(removeIssue,x,true),rid='naval-reason-'+x.id,rrid='naval-remove-reason-'+x.id;
  return '<article class="naval-upgrade '+(n?'active':'')+'"><div class="naval-upgrade-head"><strong>'+escN(x.name)+(n?' ×'+n:'')+'</strong><small>'+x.em+' EM · '+x.percent+'%</small></div><div class="naval-pair">'+(n?'<button data-naval-mod="'+x.id+'" data-delta="-1" aria-label="Remover '+escN(x.name)+'" '+(removeIssue?'disabled aria-describedby="'+rrid+'"':'')+'>−</button>':'')+'<button data-naval-mod="'+x.id+'" data-delta="1" aria-label="Instalar '+escN(x.name)+'" '+(issue?'disabled aria-describedby="'+rid+'"':'')+'>+</button></div>'+
   (reason?'<p id="'+rid+'" class="naval-blocker">'+escN(reason)+'</p>':'')+(removeReason?'<p id="'+rrid+'" class="naval-blocker">'+escN(removeReason)+'</p>':'')+
   '<details class="naval-details" data-naval-details="upgrade-'+x.id+'"><summary>Efeito e requisitos</summary><p>'+escN(x.effect)+'</p><p>'+escN(upgradeRequirements(x))+'</p></details></article>';
 }).join('')+'</div>';return h;
}
function crew(s,d){let range='';if(d.type){let ideal=d.idealMin,max=d.maxCrew;range='<div class="naval-crew-range" aria-label="Faixa da tripulação"><span class="reduced" style="width:'+(Math.max(0,ideal-1)/max*100)+'%"></span><span class="ideal" style="width:'+((max-Math.max(0,ideal-1))/max*100)+'%"></span></div><div class="naval-grid">'+stat('Reduzida','1–'+Math.max(1,ideal-1))+stat('Completa',ideal+'–'+max)+stat('Máximo',max)+stat('Tripulação (extras)',d.crew)+'</div><p class="'+(d.crewState==='excedido'||d.crewState==='insuficiente'?'naval-warning':'naval-muted')+'">Situação: '+({excedido:'capacidade excedida',ideal:'tripulação completa',reduzido:'tripulação reduzida',insuficiente:'sem tripulação'}[d.crewState]||'—')+'</p>'}
 let h=range+'<div class="naval-grid">'+counter('commonCrew','Tripulação (extras)',s.commonCrew,10000,'Apenas extras (oficiais não contam)','Tripulação',false)+stat('Oficiais nomeados',Object.keys(s.npcs||{}).length)+stat('Jogadores (oficiais)',Object.keys(data.players).length)+'</div><div class="naval-roomrow" style="margin:12px 0"><button data-naval-action="npc">+ Oficial / nomeado</button><button data-naval-action="link" '+(linked()?'disabled':'')+'>'+(linked()?'Minha ficha vinculada':'Vincular minha ficha')+'</button>'+(data.players[store.uid]?'<button data-naval-action="unlink">Desvincular minha ficha</button>':'')+'</div><div class="naval-crew-grid">';
 for(let [id,p] of Object.entries(data.players))h+='<article class="naval-person" data-player="'+escN(id)+'">'+photo(p.portrait,'player',id)+'<h4>'+escN(p.name||'Sem nome')+'</h4><span class="naval-pill">Jogador'+(id===store.uid?' · você':'')+'</span><p>Riqueza: <b>'+(p.wealth?'d'+p.wealth:'Falido')+'</b></p><span class="naval-muted">Ferimentos '+p.wounds+' / '+p.maxWounds+'</span>'+track(p.wounds,p.maxWounds,true)+'</article>';
 for(let [id,n] of Object.entries(s.npcs||{})){let sp=M.npcMap[n.specialty];h+='<article class="naval-person">'+photo(n.portrait,'npc',id)+'<input aria-label="Nome do tripulante" data-naval-npc="'+id+'" data-prop="name" maxlength="80" value="'+escN(n.name)+'"><input aria-label="Função de bordo" data-naval-npc="'+id+'" data-prop="role" maxlength="80" value="'+escN(n.role||'')+'" placeholder="Função"><select aria-label="Especialidade" data-naval-npc="'+id+'" data-prop="specialty"><option value="">Sem especialidade</option>'+M.c.specialists.map(x=>'<option value="'+x.id+'" '+(n.specialty===x.id?'selected':'')+'>'+escN(x.name)+'</option>').join('')+'</select>'+(sp?'<div class="naval-muted">'+moneyN(sp.cost)+' · '+sp.share+'% saque</div><details class="naval-details" data-naval-details="npc-'+escN(id)+'"><summary>Benefício da especialidade</summary><p>'+escN(sp.effect)+'</p></details>':'')+'<button data-naval-remove="'+id+'">Remover</button></article>'}
 return h+'</div><p class="naval-muted">A tripulação conta apenas os extras (marinheiros comuns): 0 = sem tripulação, 1 a '+(d.type?Math.max(1,d.idealMin-1):'mínimo−1')+' = reduzida, faixa ideal = completa. Oficiais (jogadores e nomeados como capitão e navegador) não entram na contagem. Bônus de especialistas com mesma função não acumulam.</p>'}

let navalModalTab=null,modalOpener=null;
const modalScroll={melhorias:0,embarcacao:0};
function syncNavalHeader(){
 const bar=document.querySelector('.pirata-fullscreen-toolbar');if(!bar)return;
 let box=$n('navalHeaderTools');
 if(!box){
  box=document.createElement('div');box.id='navalHeaderTools';box.className='naval-header-tools';
  const menu=$n('toggleFiles');if(menu)menu.before(box);else bar.append(box);
 }
 box.hidden=!active;
 if(!active)return;
 const hasDraft=pendingDrafts.size>0;
 const ok=store.mode==='firebase'&&connected&&!hasDraft;
 const label=store.mode==='firebase'?(!connected?'Reconectando…':hasDraft?'Rascunho não salvo':'Sincronizado'):(hasDraft?'Rascunho não salvo':'Modo local');
 const canInvite=!!(campaignRoomId||settings)&&store.mode==='firebase';
 const linkSvg='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
 box.innerHTML='<span class="naval-hdr-sync'+(ok?' online':'')+(hasDraft?' pending':'')+'" title="'+escN(label)+'" aria-label="'+escN(label)+'"><i aria-hidden="true"></i></span>'
  +(canInvite?'<button type="button" class="naval-hdr-share" data-naval-action="invite" title="Copiar link da página do navio" aria-label="Copiar link da página do navio">'+linkSvg+'</button>':'');
 const shareBtn=box.querySelector('[data-naval-action="invite"]');
 if(shareBtn)shareBtn.onclick=()=>action('invite');
 syncLiveNotices();
}
function openNavalModal(tab){
 const targetTab=tab==='melhorias'?'melhorias':'embarcacao';
 modalOpener=targetTab;
 modalScroll.melhorias=0;modalScroll.embarcacao=0;
 navalModalTab=targetTab;
 renderNavalModal();
 const d=$n('navalConfigDialog');
 if(d&&!d.open)d.showModal();
}
function renderNavalModal(switching=false){
 let d=$n('navalConfigDialog');
 if(!d){
  d=document.createElement('dialog');d.id='navalConfigDialog';d.className='naval-config-dialog';
  document.body.append(d);
  d.addEventListener('close',()=>{
   const opener=modalOpener;navalModalTab=null;modalOpener=null;
   if(opener){
    const btn=$n('navalPanel')?.querySelector('[data-naval-open="'+opener+'"]');
    if(btn&&!btn.disabled)queueMicrotask(()=>btn.focus({preventScroll:true}));
   }
  });
  d.addEventListener('click',e=>{
   if(e.target.closest('[data-naval-modal-close]')){d.close();return}
   const tabBtn=e.target.closest('[data-naval-modal-tab]');
   if(tabBtn){
    const prevBody=d.querySelector('.naval-modal-body');
    if(prevBody&&navalModalTab)modalScroll[navalModalTab]=prevBody.scrollTop;
    navalModalTab=tabBtn.dataset.navalModalTab;
    renderNavalModal(true);return;
   }
   handleNavalClick(e);
  });
  d.addEventListener('change',handleNavalChange);
  d.addEventListener('input',handleNavalInput);
  d.addEventListener('focusout',handleNavalFocusOut);
 }
 if(!navalModalTab)return;
 // Preserva scroll por aba, details abertos, seleção completa, controles focados e rascunhos
 const prevBody=d.querySelector('.naval-modal-body');
 if(prevBody&&!switching)modalScroll[navalModalTab]=prevBody.scrollTop;
 const openDetails=new Set([...d.querySelectorAll('details[data-naval-details][open]')].map(e=>e.dataset.navalDetails));
 const focus=document.activeElement;
 const keep=!switching&&focus&&d.contains(focus)&&['INPUT','TEXTAREA'].includes(focus.tagName)&&focus.type!=='file'?{field:focus.dataset.navalField,value:focus.value,selStart:focus.selectionStart,selEnd:focus.selectionEnd}:null;
 const focusKey=!switching&&focus&&d.contains(focus)&&!keep?(focus.closest('summary')?'details:'+focus.closest('details')?.dataset.navalDetails:focus.matches('button,select')?Array.from(focus.attributes).filter(a=>a.name.startsWith('data-')).map(a=>a.name+'='+a.value).join('|'):''):null;
 const s=data.ship,d2=M.derive(s,data.players),msg=liveNotice();
 const title=navalModalTab==='melhorias'?'Melhorias & Evolução do Navio':'Configurações da Embarcação';
 rendering=true;
 try{
  d.innerHTML='<div class="dialog-top"><h2>'+title+'</h2><button type="button" data-naval-modal-close aria-label="Fechar">×</button></div>'
   +'<div class="naval-modal-tabs" role="tablist"><button type="button" role="tab" data-naval-modal-tab="melhorias" aria-selected="'+(navalModalTab==='melhorias')+'">Melhorias navais</button><button type="button" role="tab" data-naval-modal-tab="embarcacao" aria-selected="'+(navalModalTab==='embarcacao')+'">Embarcação e tipo</button></div>'
   +(msg?'<p class="naval-modal-notice" role="status">'+escN(msg)+'</p>':'')
   +'<div class="naval-modal-body">'+(navalModalTab==='melhorias'?upgrades(s,d2):shipBasics(s,d2))+'</div>';
  for(const el of d.querySelectorAll('details[data-naval-details]'))el.open=openDetails.has(el.dataset.navalDetails);
  const nextBody=d.querySelector('.naval-modal-body');
  if(nextBody)nextBody.scrollTop=modalScroll[navalModalTab]||0;
  if(keep){
   const f=d.querySelector('[data-naval-field="'+keep.field+'"]');
   if(f){f.value=keep.value;f.focus({preventScroll:true});if(keep.selStart!=null)try{f.setSelectionRange(keep.selStart,keep.selEnd??keep.selStart)}catch{}}
  }else if(focusKey){
   const el=focusKey.startsWith('details:')?[...d.querySelectorAll('details[data-naval-details]')].find(e=>'details:'+e.dataset.navalDetails===focusKey)?.querySelector('summary'):[...d.querySelectorAll('button,select')].find(e=>Array.from(e.attributes).filter(a=>a.name.startsWith('data-')).map(a=>a.name+'='+a.value).join('|')===focusKey);
   if(el&&!el.disabled)el.focus({preventScroll:true});
  }
 }finally{rendering=false}
}
function render(){syncNavalHeader();if(!active)return;
 let root=$n('navalPanel'),s=data.ship,d=M.derive(s,data.players),focus=document.activeElement,keep=focus&&root.contains(focus)&&['INPUT','TEXTAREA'].includes(focus.tagName)&&focus.type!=='file'?{field:focus.dataset.navalField,npc:focus.dataset.navalNpc,prop:focus.dataset.prop,value:focus.value,selStart:focus.selectionStart,selEnd:focus.selectionEnd}:null,scroll=root.scrollTop;
 const offsets=Array.from(root.querySelectorAll('.naval-stack'),el=>el.scrollTop);
 const openDetails=new Set([...root.querySelectorAll('details[data-naval-details][open]')].map(e=>e.dataset.navalDetails));
 const focusKey=focus&&root.contains(focus)&&!keep?(focus.closest('summary')?'details:'+focus.closest('details')?.dataset.navalDetails:focus.matches('button,select')?Array.from(focus.attributes).filter(a=>a.name.startsWith('data-')).map(a=>a.name+'='+a.value).join('|'):''):null;
 const reconnectBtn=(campaignRoomId&&store.mode!=='firebase')?'<button class="primary" data-naval-action="reconnect">Conectar à mesa</button>':'';
 rendering=true;
 try{
  root.innerHTML='<div class="naval-wrap"><div class="naval-banner"><div><h2>'+escN(s.name||'Navio da tripulação')+'</h2><p class="naval-ship-type">'+escN(d.type?.name||'Modelo a definir')+'</p><div class="naval-notice" role="status">'+escN(liveNotice())+'</div></div><div class="naval-banner-actions">'+reconnectBtn+'<button type="button" class="primary" data-naval-open="melhorias">Melhorias</button><button type="button" data-naval-open="embarcacao">Configurar navio</button></div></div>'+
   section('Estado e recursos',shipSummary(s,d),'naval-wide naval-summary-card')+
   '<div class="naval-stack">'+section('Controles de bordo',shipState(s,d),'naval-overview','naval-estado')+
   section('Tripulação',crew(s,d),'naval-crew-card','naval-tripulacao')+'</div><div class="naval-stack">'+section('Reparos',repairs(s),'naval-repair-card','naval-reparos')+section('Economia',economy(s,d),'naval-economy-card','naval-economia')+'</div></div>';
  for(const el of root.querySelectorAll('details[data-naval-details]'))el.open=openDetails.has(el.dataset.navalDetails);
  if($n('navalConfigDialog')?.open)renderNavalModal();
  root.scrollTop=scroll;
  root.querySelectorAll('.naval-stack').forEach((el,i)=>{el.scrollTop=offsets[i]??0});
  if(keep){let choices=[...root.querySelectorAll('input[data-naval-field],textarea[data-naval-field],input[data-naval-npc]')],f=choices.find(e=>keep.field?e.dataset.navalField===keep.field:e.dataset.navalNpc===keep.npc&&e.dataset.prop===keep.prop);if(f){f.value=keep.value;f.focus({preventScroll:true});if(keep.selStart!=null)try{f.setSelectionRange(keep.selStart,keep.selEnd??keep.selStart)}catch{}}}
  else if(focusKey){const el=focusKey.startsWith('details:')?[...root.querySelectorAll('details[data-naval-details]')].find(e=>'details:'+e.dataset.navalDetails===focusKey)?.querySelector('summary'):[...root.querySelectorAll('button,select')].find(e=>Array.from(e.attributes).filter(a=>a.name.startsWith('data-')).map(a=>a.name+'='+a.value).join('|')===focusKey);if(el&&!el.disabled)el.focus({preventScroll:true})}
 }finally{rendering=false}
}
function jumpNaval(to){
 if(to==='melhorias'||to==='embarcacao'||to==='emOverride')return openNavalModal(to==='embarcacao'?'embarcacao':'melhorias');
 const root=$n('navalPanel');
 const fields=['minOperational'];
 const sections=['tripulacao','reparos','economia','estado'];
 const el=fields.includes(to)?root.querySelector('[data-naval-field="'+to+'"]'):sections.includes(to)?root.querySelector('#naval-'+to+' h3'):null;
 if(el){el.scrollIntoView({block:'start',behavior:'auto'});el.focus({preventScroll:true})}
}
function confirmN(title,body,fn){confirmAction=fn;$n('navalDialogTitle').textContent=title;$n('navalDialogText').textContent=body;$n('navalDialogInput').hidden=true;$n('navalDialogOK').textContent='Confirmar';$n('navalDialog').showModal()}
function inviteUrl(){if(campaignRoomId){let u=new URL(location.href);u.searchParams.delete('navio');u.pathname='/';u.hash='navios';return u.href}let u=new URL(location.href);u.pathname='/';u.searchParams.set('navio',store.id);u.hash='navios';return u.href}
async function connect(id,create){if(busy)return;busy=true;notice='Conectando…';render();try{let next=await N.firebaseStore(M,settings,id,{create,draft:create?data.ship:null});if(!ForjaAccess.isAllowed()){next.close();return}store.close();store=next;dirty='';subscribe();if(campaignRoomId)syncRoute();else{let u=new URL(location.href);u.searchParams.set('navio',id);if(active)u.hash='navios';history.replaceState(null,'',u.href)}notice='Navio compartilhado conectado.';render()}catch(e){error(e)}finally{busy=false}}
function switchLocal(){store.close();store=N.localStore(M,localStorage,localUid);dirty='';subscribe();let u=new URL(location.href);u.searchParams.delete('navio');u.hash='navios';history.replaceState(null,'',u.href);notice='Modo local.';render()}
async function action(a){if(['link','unlink'].includes(a)&&ForjaFicha.viewing())return announce('Volte para a sua ficha antes.');if(a==='reconnect'&&campaignRoomId)return connect(campaignRoomId,false);if(a==='npc'){let id=N.roomId();return change(s=>{s.npcs={...s.npcs,[id]:{name:'Novo tripulante',role:'',specialty:'',portrait:''}}})}
 if(a==='link'){if(!S.name.trim())return announce('Dê um nome à sua ficha de personagem antes de vinculá-la.');confirmN('Guardar na conta','Isto guarda a ficha inteira e vincula o personagem à mesa, sem enviá-lo ao Fantasy Grounds. O mestre poderá ver e editar tudo, inclusive a história. Os outros jogadores veem só nome, Riqueza, Ferimentos e retrato.',async()=>{try{let p={...personalProjection(),play:freshPlay()};await(store.mode==='firebase'?store.publishProfile(p):store.publish(p));saveLink(S.characterId);await ForjaFicha.link();dirty=JSON.stringify(p);announce('Ficha vinculada.')}catch(e){error(e)}});return}
 if(a==='unlink'){confirmN('Desvincular ficha','Remover seu cartão do navio e parar de sincronizar? A ficha continua neste aparelho, e a cópia da conta fica parada.',async()=>{try{await ForjaFicha.unlink();await store.unlink();saveLink('');dirty='';announce('Ficha desvinculada.')}catch(e){error(e)}});return}
 if(a==='create')return confirmN('Criar navio compartilhado','Usar os dados locais como ponto de partida? Imagens locais devem ser reenviadas para a sala.',()=>connect(N.roomId(),true));
 if(a==='leave')return confirmN('Sair da sala','O navio continuará disponível para os demais convidados.',switchLocal);
 if(a==='join'){confirmAction=()=>{let str=$n('navalDialogInput').value.trim(),id=str;try{id=new URL(str).searchParams.get('navio')}catch{}if(!N.validRoom(id))return announce('Convite inválido.');connect(id,false)};$n('navalDialogTitle').textContent='Entrar no navio';$n('navalDialogText').textContent='Cole o link ou código da sala.';$n('navalDialogInput').hidden=false;$n('navalDialogInput').value='';$n('navalDialogOK').textContent='Entrar';$n('navalDialog').showModal();return}
 if(a==='invite'){try{await navigator.clipboard.writeText(inviteUrl());announce('Link da página copiado. O acesso depende da autorização da mesa.')}catch{$n('navalDialogTitle').textContent='Página do navio';$n('navalDialogText').textContent='Copie o link. Ele não concede acesso por si só.';$n('navalDialogInput').hidden=false;$n('navalDialogInput').value=inviteUrl();$n('navalDialogOK').textContent='Fechar';confirmAction=null;$n('navalDialog').showModal();$n('navalDialogInput').select()}return}
}
function handleNavalClick(e){let b=e.target.closest('button');if(!b)return;let ds=b.dataset;if(ds.navalOpen)return openNavalModal(ds.navalOpen);if(ds.navalJump)return jumpNaval(ds.navalJump);if(ds.navalType){if(ds.navalType===data.ship.type)return;let fn=()=>change(s=>M.changeType(s,ds.navalType));if(data.ship.type)confirmN('Trocar modelo','Isto redefine as estatísticas, limites e melhorias do navio. Nome, descrição e tripulação permanecem.',fn);else fn();return}if(ds.navalAdjust)return change((s,p)=>M.adjust(s,ds.navalAdjust,Number(ds.delta),p));if(ds.navalMod)return change(s=>Number(ds.delta)>0?M.addUpgrade(s,ds.navalMod):M.removeUpgrade(s,ds.navalMod));if(ds.navalAction)return action(ds.navalAction);if(ds.navalRemove)return confirmN('Remover tripulante','Retirar o cartão do navio?',()=>change(s=>{if(!s.npcs?.[ds.navalRemove])return false;delete s.npcs[ds.navalRemove]}));if(ds.navalPicture){if(ds.navalPicture==='player'&&ds.id===store.uid)return pickPortrait();pictureTarget={kind:ds.navalPicture,id:ds.id};$n('navalFile').click()}}
function handleNavalInput(e){
 let el=e.target,ds=el.dataset;
 if(ds.navalField&&['INPUT','TEXTAREA'].includes(el.tagName)&&el.type!=='file'){
  const cur=pendingDrafts.get(ds.navalField);
  if(el.value===serverFieldValue(ds.navalField)&&!(cur&&cur.sendingSeq>0)){
   pendingDrafts.delete(ds.navalField);
   if(/rascunho/i.test(notice))notice='';
  }else if(cur){
   cur.value=el.value;cur.type=el.type;cur.seq=++draftSeq;
  }else{
   pendingDrafts.set(ds.navalField,{value:el.value,type:el.type,seq:++draftSeq,sendingSeq:0});
  }
  syncNavalHeader();
 }
}
function handleNavalFocusOut(e){
 if(rendering)return;
 let el=e.target,ds=el.dataset;
 if(ds.navalField&&pendingDrafts.has(ds.navalField)&&['INPUT','TEXTAREA'].includes(el.tagName)&&el.type!=='file'){
  commitDraftField(ds.navalField);
 }
}
function handleNavalChange(e){if(rendering)return;let el=e.target,ds=el.dataset;if(ds.navalField){if(['INPUT','TEXTAREA'].includes(el.tagName)&&el.type!=='file'){const cur=pendingDrafts.get(ds.navalField);if(el.value===serverFieldValue(ds.navalField)&&!(cur&&cur.sendingSeq>0)){pendingDrafts.delete(ds.navalField);if(/rascunho/i.test(notice))notice='';syncNavalHeader();return}if(cur){if(cur.value!==el.value){cur.value=el.value;cur.seq=++draftSeq}}else pendingDrafts.set(ds.navalField,{value:el.value,type:el.type,seq:++draftSeq,sendingSeq:0});commitDraftField(ds.navalField);return}let v=el.type==='number'?(el.value===''?-1:Number(el.value)):el.value;change((s,p)=>M.setField(s,ds.navalField,v,p),ds.navalField)}else if(ds.navalNpc){let v=el.value;change(s=>{let n=s.npcs?.[ds.navalNpc];if(!n)return false;if(ds.prop==='specialty'&&v&&!M.npcMap[v])return false;if(ds.prop==='specialty'&&v==='medico-de-bordo'&&Object.entries(s.npcs).filter(([id,x])=>id!==ds.navalNpc&&x.specialty===v).length>=2)return false;n[ds.prop]=v.slice(0,80);return true})}}
$n('navalPanel').addEventListener('click',handleNavalClick);
$n('navalPanel').addEventListener('input',handleNavalInput);
$n('navalPanel').addEventListener('change',handleNavalChange);
$n('navalPanel').addEventListener('focusout',handleNavalFocusOut);
$n('navalFile').onchange=async e=>{let file=e.target.files[0],target=pictureTarget;if(!file||!target)return;if(target.kind==='character'){portraitBusy=true;portraitMessage='';refreshPortraitUI();try{if(store!==target.store||S.characterId!==target.cid||store.uid!==target.uid||!ForjaFicha.canSavePortrait())throw Error('A ficha mudou. Tente novamente.');const blob=await N.imageBlob(file),ref=await target.store.uploadPortrait(blob);if(store!==target.store||S.characterId!==target.cid||!ForjaAccess.isAllowed())throw Error('A ficha mudou. Tente novamente.');await ForjaFicha.savePortrait(ref,target.cid);portraitMessage='Foto salva na conta.'}catch(err){portraitMessage=err.message||'Não foi possível enviar a foto.'}finally{portraitBusy=false;e.target.value='';pictureTarget=null;refreshPortraitUI()}return}try{let blob=await N.imageBlob(file),url=await store.upload(blob);if(target.kind==='ship')await change(s=>{s.portrait=url});else if(target.kind==='npc')await change(s=>{if(!s.npcs?.[target.id])return false;s.npcs[target.id].portrait=url;return true});else if(target.kind==='player'&&target.id===store.uid&&!ForjaFicha.viewing()&&linked()){let p={...personalProjection(),portrait:url};await(store.mode==='firebase'?store.publishProfile(p):store.publish(p));dirty='';announce('Retrato atualizado.')}}catch(err){error(err)}finally{e.target.value='';pictureTarget=null}};
$n('navalDialogCancel').onclick=()=>{$n('navalDialog').close();confirmAction=null};$n('navalDialogOK').onclick=()=>{let fn=confirmAction;confirmAction=null;$n('navalDialog').close();fn?.()};
$n('tabPersonagem').onclick=()=>activate('personagens');$n('tabNavios').onclick=()=>activate('navios');
ForjaMestre.init({model:M,escape:escN,activate});
$n('name').addEventListener('input',syncPersonal);
window.ForjaNaval={activate,personalControls,syncPersonal,model:M,read:()=>store.read(),getStore:()=>store,portrait,portraitRef,portraitStatus,pickPortrait,portraitControl,imageURL};
if(!S.characterId){S.characterId=N.roomId();writeKey(sheetKey,JSON.stringify(S))}
ForjaFicha.init({saveLink,ownLinked,publish:()=>publish(),refresh:()=>{personalControls();if(active)render()},reset:()=>{dirty='';clearTimeout(timer);acting()},link:()=>action('link'),linkForExport});
personalControls();subscribe();if(loc.hash==='#navios'||roomParam||navalRoute)activate('navios');
let remoteBook=false,manualWatch=null,manualState=undefined,manualEpoch=0,manualUid=null,manualBusy=false,manualCanShare=false;
let manualHint=$('manualStorageDialog').querySelectorAll('p.muted')[1],manualHintLocal=manualHint?.textContent||'';
const manualButtons=$('replaceManual').parentNode;
function bookButton(id,text,fn){let b=document.createElement('button');b.type='button';b.id=id;b.textContent=text;b.onclick=fn;b.hidden=true;manualButtons.append(b);return b}
const manualSharedUpload=bookButton('manualMesaEnviar','Enviar Markdown à mesa',()=>{$('manualMesaFile').click()});
const manualSharedLocal=bookButton('manualMesaCompartilharLocal','Disponibilizar manual local à mesa',()=>shareManual(MANUAL));
const manualSharedRemove=bookButton('manualMesaRemover','Retirar manual da mesa',async()=>{if(!manualState||!manualWatch||manualBusy)return;if(!confirm('Retirar o manual compartilhado de todos os membros da mesa? Cópias locais que cada pessoa importou continuarão próprias.'))return;let expected=manualState,watch=manualWatch,epoch=manualEpoch;manualBusy=true;refreshManualUI();try{await watch.remove(expected)}catch(e){if(epoch!==manualEpoch)return;manualBusy=false;refreshManualUI();manualMessage(e.message);return}finally{if(epoch===manualEpoch&&manualBusy){manualBusy=false;refreshManualUI()}}});
const manualSharedFile=document.createElement('input');manualSharedFile.id='manualMesaFile';manualSharedFile.type='file';manualSharedFile.accept='.md,.markdown,text/plain';manualSharedFile.hidden=true;document.body.append(manualSharedFile);
function manualMessage(text){$('manualStorageStatus').textContent=text}
function refreshManualUI(){
 const shared=!!manualWatch&&ForjaAccess.isAllowed(),present=!!manualState;
 manualSharedUpload.hidden=!shared||!manualCanShare||manualState!==null;
 manualSharedLocal.hidden=!shared||!manualCanShare||manualState!==null||MANUAL===BUILTIN_MANUAL||!Object.keys(MANUAL).length;
 manualSharedRemove.hidden=!shared||!present||!(ForjaAccess.isAdmin()||manualState.by===manualUid);
 for(const b of [manualSharedUpload,manualSharedLocal,manualSharedRemove])b.disabled=manualBusy;
 if(remoteBook&&present){if(manualHint)manualHint.textContent='Manual da mesa: cópia privada, carregada somente nesta sessão autorizada. Nenhum outro envio é necessário.';$('importManual').textContent='Manual da mesa';manualMessage(Object.keys(MANUAL).length+' seções compartilhadas disponíveis.');$('replaceManual').hidden=true;$('forgetManual').hidden=true}
 else {if(manualHint)manualHint.textContent=shared?'Se alguém compartilhar o Markdown nesta mesa, todos os membros autorizados poderão usar o mesmo manual. Importar localmente não envia o arquivo.':manualHintLocal;manualIndicator();$('replaceManual').hidden=false;$('forgetManual').hidden=false;if(shared){$('importManual').textContent='Manual da mesa';if(manualState===undefined)manualMessage('Verificando manual compartilhado...');else if(!Object.keys(MANUAL).length)manualMessage('Nenhum manual disponível; basta uma pessoa da mesa enviar o Markdown.')} }
}
function clearRemoteBook(){if(remoteBook){remoteBook=false;restoreManualLocal();if(selected)show(selected,false);globalThis.ForjaCriacao?.render()}}
function setRemoteBook(record){manualState=record;if(record){MANUAL=record.sections;manualSaved=false;remoteBook=true;if(selected)show(selected,false);globalThis.ForjaCriacao?.render()}else clearRemoteBook();refreshManualUI()}
async function shareManual(value){
 if(!manualWatch||!manualCanShare||manualState!==null||manualBusy)return;
 let parsed;try{parsed=ForjaManualMesa.sections(value).sections}catch(e){manualMessage(e.message);return}
 if(!confirm('Disponibilizar este material fornecido por você para TODOS os membros autorizados desta mesa? Nada ficará público.'))return;
 const watch=manualWatch,epoch=manualEpoch;manualBusy=true;refreshManualUI();try{await watch.upload(parsed)}catch(e){if(epoch!==manualEpoch)return;manualBusy=false;refreshManualUI();manualMessage(e.message);return}finally{if(epoch===manualEpoch&&manualBusy){manualBusy=false;refreshManualUI()}}
}
manualSharedFile.onchange=async e=>{const file=e.target.files?.[0],epoch=manualEpoch;e.target.value='';if(!file||!manualWatch||!manualCanShare||manualState!==null)return;try{if(!/\.(md|markdown|txt)$/i.test(file.name)||file.size>ForjaManualMesa.MAX_FILE)throw Error('Escolha Markdown (.md/.markdown ou .txt) com até 6 MB.');const text=await file.text();if(epoch!==manualEpoch)return;const parsed=parseManual(text);if(!Object.keys(parsed).length)throw Error('Não reconheci as seções. Use o Markdown SWADE compatível.');await shareManual(parsed)}catch(err){if(epoch===manualEpoch)manualMessage(err.message)}};
async function permit(session,user){const epoch=++manualEpoch;try{let room=(await session.db.ref('forjaNaval/campaignRoom').once('value')).val();if(!ForjaAccess.isAllowed()||epoch!==manualEpoch||session.auth.currentUser?.uid!==user.uid)return;manualCanShare=N.validRoom(room);const bookRoom=manualCanShare?room:N.validRoom(roomParam)?roomParam:null;if(manualCanShare){campaignRoomId=room;connect(room,false)}else if(bookRoom)connect(bookRoom,false);if(bookRoom){manualUid=user.uid;manualState=undefined;manualWatch=ForjaManualMesa.open({db:session.db,room:bookRoom,uid:user.uid,authorized:()=>epoch===manualEpoch&&ForjaAccess.isAllowed()&&session.auth.currentUser?.uid===user.uid,onChange:setRemoteBook,onError:e=>{manualState=undefined;clearRemoteBook();refreshManualUI();manualMessage(e.message)}});refreshManualUI()}if(active)render()}catch(e){error(e)}}
function revokeAccess(){clearPortraitCache();portraitMessage='';manualEpoch++;manualWatch?.close();manualWatch=null;manualState=undefined;manualUid=null;manualBusy=false;manualCanShare=false;clearRemoteBook();refreshManualUI();if($('manualStorageDialog').open)$('manualStorageDialog').close();campaignRoomId=null;if(store.mode==='firebase'){store.close();store=N.localStore(M,localStorage,localUid);dirty='';subscribe()}}
const originalManualClick=$('importManual').onclick;$('importManual').onclick=()=>{if(manualWatch&&ForjaAccess.isAllowed()){refreshManualUI();$('manualStorageDialog').showModal()}else originalManualClick()};


(async function(){if(loc.protocol==='file:')return;let hosted=['mesa-pirata-agghhhh.web.app','mesa-pirata.web.app','mesa-pirata-agghhhh.firebaseapp.com','mesa-pirata.firebaseapp.com'].includes(loc.hostname),emu=new URLSearchParams(loc.search).get('firebaseEmulator')==='1'&&['localhost','127.0.0.1'].includes(loc.hostname);if(hosted||emu)ForjaAccess.lock('Carregando','Verificando acesso à Mesa Pirata.');if(emu)settings={emulator:true,config:{apiKey:'demo-key',authDomain:'demo-forja-naval.firebaseapp.com',projectId:'demo-forja-naval',databaseURL:'https://demo-forja-naval-default-rtdb.firebaseio.com',storageBucket:'demo-forja-naval.appspot.com'}};else try{await new Promise((resolve,reject)=>{let s=document.createElement('script');s.src='/naval/firebase-config.js';s.onload=resolve;s.onerror=reject;document.head.append(s)});settings=window.FORJA_NAVAL_FIREBASE?.config?.projectId?window.FORJA_NAVAL_FIREBASE:null}catch{}if(settings){ForjaAccess.start(settings,permit,revokeAccess)}else if(hosted)ForjaAccess.lock('Configuração indisponível','Não foi possível carregar a configuração de acesso.');if(active)render()})();
})();
