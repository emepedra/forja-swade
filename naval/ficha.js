// Ficha guardada na conta: a mesma no celular, no computador e na tela do mestre.
const ForjaFicha=(function(){
'use strict';
const X=ForjaSheet,$f=id=>document.getElementById(id),KEEP='forja-fichas-guardadas-v1',MAIN='swade-forja-v01',LAST_UID='forja-last-uid-v1';
const get=k=>{try{return localStorage.getItem(k)}catch{return null}},put=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v);return true}catch{return false}};
const parse=t=>{try{return JSON.parse(t)}catch{return null}};
const el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n};
let stopFG=null,hooks={},table=null,sync=null,view=null,mine=null,info={},timer,asked='',fgInfo={},exportNote='',exportBusy=false,FG=null,lists=null,problem='',online=false,returnView=null;
const uid=()=>table?.uid,base=()=>'forja-ficha-conta-v1:'+table.id+':'+(view||uid());
const blank=()=>initial();
// Uma ficha de outra versao pode trazer algo que este catalogo nao conhece. Fica no banco, mas fora da tela.
function clean(s){
 if(s.portrait&&!ForjaNavalSync.validPortrait(s.portrait))delete s.portrait;
 if(!RACAS[s.race])s.race='human';if(!RACAS[s.heritage])s.heritage='human';
 for(const [k,map] of [['hinds',hindMap],['edges',edgeMap],['inventory',gearMap]])s[k]=Object.fromEntries(Object.entries(s[k]).filter(([id])=>map[id]));
 s.selectedPowers=s.selectedPowers.filter(id=>powerMap[id]);
 for(const k of ['attrs','skills']){const known=blank()[k];s[k]=Object.fromEntries(Object.entries(known).map(([n,v])=>[n,Number.isInteger(s[k][n])?s[k][n]:v]))}
 return s;
}
const wounds=(next,old)=>{next.currentWounds=old?.currentWounds||0;return next};
function store(){put(sheetKey,JSON.stringify(S))}
// Troca a ficha na tela sem apagar o que a pessoa esta digitando.
function showSheet(next){
 const f=document.activeElement,typing=f&&f.id&&['INPUT','TEXTAREA'].includes(f.tagName)&&$f('personagemWorkspace')?.contains(f)||f&&['name','concept'].includes(f.id)?{id:f.id,value:f.value,at:f.selectionStart}:null;
 S=next;if(selected&&S.phase==='play'&&!edgeMap[selected]&&!hindMap[selected])selected=null;
 $f('name').value=S.name;$f('concept').value=S.concept;store();render();
 if(typing){const n=$f(typing.id);if(n){n.value=typing.value;n.focus({preventScroll:true});if(typing.at!=null)try{n.setSelectionRange(typing.at,typing.at)}catch{}}}
}
function keepHere(s,reason){const all=parse(get(KEEP))||[];all.unshift({at:Date.now(),reason,name:s.name||'Sem nome',sheet:s});return put(KEEP,JSON.stringify(all.slice(0,5)))}
const say=t=>{problem=t||'';status()};
const failed=e=>say(/permission/i.test(e?.code||e?.message||'')?'Sua conta não pode alterar esta ficha.':'Não guardei a ficha: '+(e?.message||e));

// O retorno contextual não depende da aba lateral antiga (pode estar recolhida no celular).
function contextReturn(){let bar=$f('mestreRetorno');if(!bar&&returnView){bar=el('div',{id:'mestreRetorno',className:'mestre-retorno'});bar.append(el('button',{type:'button',textContent:returnView.label,onclick:()=>closeView()}));$f('personagemWorkspace').before(bar)}if(bar){bar.hidden=!returnView;if(returnView)bar.firstElementChild.textContent=returnView.label}}
function status(){contextReturn();
 const erase=$f('apagarFicha');if(erase)erase.hidden=!!view;
 let box=$f('fichaConta');if(!box){box=el('div',{id:'fichaConta',className:'ficha-conta'});$f('sheetPanel').querySelector('.sheet-heading').after(box)}
 const on=!!sync?.isActive(),waits=on&&(info.sending||sync.pending(S)),text=problem||(!table?'Ficha só neste aparelho.':!on?(info.ready===false||info.ready===undefined?'Procurando a ficha da conta…':'Ficha só neste aparelho. Ainda não vinculada à mesa.'):!online?'Sem conexão. As mudanças serão enviadas depois.':waits?'Guardando…':'Guardada na conta.');
 const line=el('span',{role:'status',textContent:text}),bits=[line];
 if(!problem)line.dataset.sheetStatus=!table?'Só neste aparelho':!on?(info.ready?'Só neste aparelho':'Buscando ficha'):!online?'Sem conexão':waits?'Guardando…':'Sincronizado';
 if(view)bits.unshift(el('strong',{textContent:'Ficha de '+(S.name||'jogador')}));
 if(view&&!returnView)bits.push(el('button',{textContent:'Voltar para a minha',onclick:()=>closeView()}));
 else if(!view&&table&&info.ready&&!on&&S.name.trim())bits.push(el('button',{textContent:'Guardar na conta',title:'Guarda a ficha e vincula o personagem à mesa, sem enviar ao Fantasy Grounds',onclick:()=>hooks.link()}));
 if(on)bits.push(el('button',{textContent:'Versões',onclick:versions}));
 drawExtras();if($f('fgExportStatus')&&$f('fichaDialog')?.open)updateExportStatus();
 const key=JSON.stringify([text,view,returnView?.label,bits.length,S.name]);if(box.dataset.key===key)return;box.dataset.key=key;box.classList.toggle('alerta',!!problem||(on&&!online));box.replaceChildren(...bits);
 const b=$f('fichasDaMesa');if(b)b.hidden=!(table&&ForjaAccess.isAdmin());
}
// Itens que o mestre criou no Fantasy Grounds e que o catalogo da Forja nao tem.
function drawExtras(){
 const all=Object.entries(S.extras||{}).map(([k,v])=>[k,parse(v)]).filter(([,v])=>Array.isArray(v));let box=$f('fichaExtras');
 if(!box){if(!all.length)return;box=el('details',{id:'fichaExtras',className:'ficha-conta',open:true});$f('fichaConta').after(box)}
 const key=JSON.stringify(all);if(box.dataset.key===key)return;box.dataset.key=key;box.hidden=!all.length;
 box.replaceChildren(el('summary',{textContent:'Do Fantasy Grounds'}),...all.map(([k,[list,name,n]])=>el('div',{className:'ficha-linha'},el('span',{textContent:(name||'Sem nome')+(list==='skills'?' '+die(n):n>1?' × '+n:'')}),el('button',{textContent:'Tirar',onclick:()=>{delete S.extras[k];store();drawExtras();schedule()}}))));
}
// Exportar: o jogador manda, o mestre importa, e a ponte cria o personagem no Fantasy Grounds.
function xmlFile(){
 FG??=ForjaFichaFG.createFG({catalog:D,races:RACAS,powers:POWERS,gear:GEAR});const p=table?.read().players[view||uid()]?.play||S.recursos||{};
 const xml=FG.xml(X.flatten(S),{...p,wounds:S.currentWounds||0});if(new TextEncoder().encode(xml).length>1024*1024){say('O XML ultrapassa 1 MB. Revise os campos antes de baixar.');return}const a=el('a',{href:URL.createObjectURL(new Blob([xml],{type:'application/xml;charset=utf-8'})),download:(S.name||'personagem').replace(/[<>:"/\\|?*]/g,'-')+'-Fantasy-Grounds.xml'});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
// A exportação usa a ficha já estruturada na conta; um pedido não é confirmação de importação.
function exportRecord(){const f=fgInfo||{};if(sync?.remote()?.characterId!==S.characterId)return {};return f.requestedCharacterId&&f.requestedCharacterId!==S.characterId?{}:f}
function exportLabel(){const f=exportRecord();return f.asked||f.made?'Acompanhar no Fantasy Grounds':'Enviar ao Fantasy Grounds'}
function updateExportStatus(){
 const label=exportLabel();for(const b of document.querySelectorAll('#exportFG,#criacao [data-k=exportar],#emJogo [data-p4=fg-export]'))if(b.textContent!==label)b.textContent=label;
 const n=$f('fgExportStatus');if(!n)return;const f=exportRecord();
 n.textContent=exportNote||(exportBusy?'Guardando e enviando a ficha…':!table?'A ficha não está conectada à mesa. Entre no seu perfil e aguarde a conexão, ou use Menu › Baixar XML.':!online?'Sem conexão com a mesa. Conecte-se e tente novamente.':f.error==='identidade'?'O código desta ficha está em uso. O mestre precisa verificar a identidade do personagem.':f.made&&(!f.asked||f.made>=f.asked)?'Personagem confirmado pelo Fantasy Grounds. Os campos continuam sincronizando pela ponte.':f.go?'O pedido está em processamento. Aguarde a confirmação do Fantasy Grounds.':f.asked?'Pedido registrado. Aguardando a ponte do mestre nesta sala. Não é necessário enviar de novo.':'Envie sua ficha pela ponte do mestre. Se ainda estiver só neste aparelho, ela será guardada na conta e vinculada à mesa.');
}
async function sendExport(){
 if(exportBusy||view||!table||!online||!S.name.trim())return;
 const t=table,s=sync,cid=S.characterId,f=exportRecord();
 if(!/^[a-f0-9]{32}$/.test(cid)||!s||!info.ready){exportNote='Aguarde a ficha da conta carregar e tente novamente.';updateExportStatus();return}
 if(s.remote()?.characterId&&s.remote().characterId!==cid){exportNote='Guarde a ficha atual na conta antes de enviá-la. Nenhum personagem foi substituído.';updateExportStatus();return}
 if(f.made&&(!f.asked||f.made>=f.asked)||f.asked&&!f.error)return;
 exportBusy=true;exportNote='';updateExportStatus();
 try{
  clearTimeout(timer);
  if(!s.isActive())await hooks.linkForExport();
  if(table!==t||sync!==s||view||S.characterId!==cid||!s.isActive())throw Error('A ficha mudou.');
  await s.push(()=>S);
  if(table!==t||sync!==s||view||S.characterId!==cid||s.remote()?.characterId!==cid)throw Error('A ficha mudou.');
  await t.db.ref('forjaNaval/sheets/'+t.id+'/'+uid()+'/fg').update({requestedCharacterId:cid,asked:t.stamp,error:null});
 }catch(e){exportNote='Não foi possível registrar o pedido. Guarde a ficha na conta e tente novamente.'}
 finally{exportBusy=false;updateExportStatus()}
}
function exportFG(){
 exportNote=view?'Volte à sua própria ficha para exportar.':!S.name.trim()?'Dê um nome ao personagem antes de exportar.':'';
 const n=el('p',{id:'fgExportStatus',role:'status'});dialog(exportLabel(),n,el('p',{textContent:'Guardar na conta mantém a ficha na mesa; enviar ao Fantasy Grounds pede a criação do personagem pela ponte do mestre. Acompanhe aqui até a confirmação, sem precisar repetir o envio.'}));
 updateExportStatus();if(!exportNote)sendExport();
}
function canSavePortrait(){return !!table&&online&&!view&&!!sync&&info.ready&&(!sync.remote()?.characterId||sync.remote().characterId===S.characterId)}
 async function savePortrait(path,cid){
  if(!canSavePortrait()||!ForjaNavalSync.validPortrait(path)||cid!==S.characterId)throw Error('Guarde a ficha atual na conta antes de adicionar a foto.');
  const t=table,s=sync,old=S.portrait;S.portrait=path;
  try{
   clearTimeout(timer);if(s.isActive())await s.push(()=>S);else await s.replace(S,'Retrato da ficha');
   if(t!==table||s!==sync||view||S.characterId!==cid)throw Error('A ficha mudou durante o envio.');
   store();hooks.saveLink(cid);hooks.publish();hooks.refresh();status();
  }catch(e){if(t===table&&s===sync&&S.characterId===cid){if(old)S.portrait=old;else delete S.portrait;store();status()}throw e}
 }
 function advancedFiles(){
 const d=el('details',{className:'menu-backup'});d.append(el('summary',{textContent:'Backup (JSON / XML)'}));
 for(const [id,label] of [['importSheet','Importar ficha'],['pdfSheet','Salvar ficha em PDF'],['export','Exportar ficha JSON']])d.append(el('button',{textContent:label,onclick:()=>$f(id).click()}));
 d.append(el('button',{textContent:'Baixar XML manual',onclick:xmlFile}));return d
}
async function deleteCurrent(){
 const button=$f('apagarFicha');
 if(view||sheetKey!==MAIN||button.disabled)return;
 const t=table,s=sync,who=uid(),cid=S.characterId,at=info.meta?.at;
 const local=JSON.stringify(S),stored=get(MAIN),remote=s?.remote()?.characterId;
 const shared=!!cid&&remote===cid;
 const unchanged=()=>!view&&sheetKey===MAIN&&table===t&&uid()===who&&sync===s&&JSON.stringify(S)===local&&get(MAIN)===stored;
 const ready=()=>!exportBusy&&(!t||online&&info.ready&&!info.sending);
 const warn=text=>dialog('Apagar ficha',el('p',{role:'alert',textContent:text}));
 if(!ready())return warn('Aguarde a conexão e o fim da sincronização antes de apagar.');
 const scope=shared?'deste aparelho e da sua conta nesta sala, incluindo todas as versões da conta nesta sala':'somente deste aparelho';
 button.disabled=true;
 try{
  if(!await X.confirmDelete('Apagar ficha?', 'Apagar “'+(S.name.trim()||'Sem nome')+'” '+scope+'? O cartão da mesa, as cópias arquivadas neste aparelho e o Fantasy Grounds permanecem. Não é possível desfazer.', 'Apagar ficha'))return;
  if(!unchanged()||!ready()||remote!==s?.remote()?.characterId||at!==info.meta?.at)return warn('A ficha ou a conexão mudou. Confira antes de tentar de novo.');
  if(shared){
   try{await X.deleteSheet(t,who,cid,at)}
   catch{return warn('Não foi possível apagar na sala. A ficha local foi preservada. Confira sua conexão e a ficha atual.')}
   if(!unchanged())return warn('A ficha foi apagada na sala. A ficha local mudou e foi preservada.');
  }
  clearTimeout(timer);s?.pause();
  if(shared)put(base(),null);
  if(hooks.ownLinked())hooks.saveLink('');
  hooks.reset();asked='';problem='';exportNote='';
  const removed=put(MAIN,null);
  // Reutiliza a criação padrão para reiniciar seleção, trilhas e identidade sem sair da conta.
  $f('confirmNewSheet').onclick();
  hooks.refresh();status();
  if(!removed&&parse(get(MAIN))?.characterId===cid)warn('Não consegui remover a cópia do armazenamento deste aparelho.');
 }finally{button.disabled=false}
}
function installAdvanced(){
 $f('fileActions').append(el('button',{type:'button',id:'apagarFicha',className:'forja-apagar',textContent:'Apagar ficha',onclick:deleteCurrent}));
 const box=$f('fileActions'),d=el('details',{id:'menuBackup',className:'menu-backup'});
 d.append(el('summary',{textContent:'Backup (JSON / XML)'}));
 d.append(el('button',{textContent:'Baixar XML',onclick:xmlFile}));d.append($f('export'),$f('importSheet'));box.append(d);const labels={importSheet:'Importar JSON',pdfSheet:'Salvar PDF',export:'Baixar JSON'};for(const [id,label] of Object.entries(labels))if($f(id))$f(id).textContent=label;const primary=$f('exportFG');if(primary){primary.textContent=exportLabel();primary.classList.add('primary');box.before(primary)}
}
function dialog(title,...kids){let d=$f('fichaDialog');if(!d){d=el('dialog',{id:'fichaDialog'});d.setAttribute('aria-labelledby','fichaDialogTitle');document.body.append(d)}
 const x=el('button',{textContent:'×',onclick:()=>d.close()});x.setAttribute('aria-label','Fechar');d.replaceChildren(el('div',{className:'dialog-top'},el('h2',{id:'fichaDialogTitle',textContent:title}),x),...kids);if(!d.open)d.showModal();return d}
const when=t=>t?new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';

async function commitProgress(next,old){
 if(!sync?.isActive())return false; // ficha apenas neste aparelho: fluxo local existente.
 if(!online||!info.ready)throw Error('Conecte-se à conta antes de confirmar o progresso.');
 const t=table,s=sync,cid=old.characterId,target=view;clearTimeout(timer);
 if(S!==old||S.characterId!==cid)throw Error('A ficha mudou. Revise o progresso.');
 const committed=await s.commitProgress(next,old);
 if(t!==table||s!==sync||view!==target||S.characterId!==cid)throw Error('A ficha aberta mudou. O progresso foi confirmado na conta anterior.');
 const merged=X.merge(X.flatten(old),X.flatten(S),X.flatten(committed));
 showSheet(wounds(clean(X.unflatten(merged,blank())),S));hooks.refresh();schedule();return true;
}
function schedule(){status();if(!sync?.isActive())return;clearTimeout(timer);timer=setTimeout(send,350)}
async function send(){
 const s=sync;if(!s?.isActive())return;
 // Outra ficha tomou o lugar desta (Nova ficha ou Importar): so vai para a conta pelo botao Guardar na conta.
 if(s.remote()?.characterId&&S.characterId!==s.remote().characterId){s.pause();status();return}
 try{await s.push(()=>S)}catch(e){if(s===sync)failed(e)}
 if(s===sync)status();
}
function arrived(remote){
 if(!sync||remote===undefined)return;
 if(sync.isActive()){if(!remote){clearTimeout(timer);sync.pause();if(!view&&hooks.ownLinked())hooks.saveLink('');return}
  if(remote.characterId!==S.characterId){if(view||sync.base()?.characterId===S.characterId){sync.start(remote);showSheet(wounds(sync.read({json:JSON.stringify(remote)}),null));if(!view)hooks.saveLink(S.characterId)}return}
  const next=sync.pull(S);if(next)showSheet(wounds(next,S));schedule();return}
 decide();
}
// Primeiro encontro entre a ficha deste aparelho e a da conta.
function decide(){
 const remote=sync.remote();
 if(view){if(remote)takeRemote();return}
 const me=uid(),prevUid=get(LAST_UID);
 // Novo jogador entrando num navegador que tinha ficha de outra pessoa: abre direto na criacao limpa.
 if(!remote){
  if(me&&prevUid&&prevUid!==me&&!hooks.ownLinked()&&(!X.isBlank(S,blank())||S.phase==='play'||S.name.trim())){
   keepHere(S,'Antes de trocar de perfil');
   const fresh=blank();
   put(LAST_UID,me);
   showSheet(fresh);
   hooks.refresh();
   return;
  }
  if(me)put(LAST_UID,me);
  return;
 }
 if(me)put(LAST_UID,me);
 if(info.meta?.active===false)return;
 if(remote.characterId===S.characterId){
  // Sem ponto de partida guardado, o que difere aqui e antigo, nao novo. Vale a conta, e a daqui fica em Versoes.
  if(!sync.base()){if(Object.keys(X.diff(X.flatten(sync.read({json:JSON.stringify(remote)})),X.flatten(S))).length&&!X.isBlank(S,blank()))keepHere(S,'Diferente da ficha da conta');return takeRemote()}
  sync.start();const next=sync.pull(S);if(next)showSheet(wounds(next,S));hooks.saveLink(S.characterId);schedule();return}
 if(X.isBlank(S,blank())&&!parse(get(MAIN))?.name){takeRemote();return}
 const pair=remote.characterId+S.characterId;if(asked===pair)return;asked=pair;
 dialog('Qual ficha vale?',el('p',{textContent:'A ficha da conta é diferente da ficha deste aparelho. A que você não escolher fica guardada em Versões.'}),
  el('div',{className:'ficha-escolha'},
   el('button',{className:'primary',textContent:'Usar a da conta: '+(remote.name||'sem nome'),onclick:()=>{$f('fichaDialog').close();if(!keepHere(S,'Trocada pela ficha da conta'))return say('Este aparelho está sem espaço para guardar a ficha atual. Exporte uma cópia antes.');takeRemote()}}),
   el('button',{textContent:'Usar a deste aparelho: '+(S.name||'sem nome'),onclick:async()=>{$f('fichaDialog').close();if(!S.name.trim())return say('Dê um nome à ficha antes de guardar na conta.');try{await sync.replace(S);await hooks.publish()}catch(e){failed(e)}}}),
   el('button',{textContent:'Decidir depois',onclick:()=>$f('fichaDialog').close()})));
}
function takeRemote(){const r=sync.remote();sync.start(r);showSheet(wounds(sync.read({json:JSON.stringify(r)}),null));if(!view){hooks.saveLink(S.characterId);hooks.publish()}hooks.refresh();status()}

function open(){
 sync?.close();problem='';info={};asked='';
 const k=base(),s=X.createSync({ref:table.db.ref('forjaNaval/sheets/'+table.id+'/'+(view||uid())),me:uid(),stamp:table.stamp,newId:ForjaNavalSync.roomId,load:()=>parse(get(k)),save:v=>put(k,v&&JSON.stringify(v)),clean,initial:blank,
  onRemote:(r,meta)=>{if(s!==sync)return;info.meta=meta;arrived(r)},onState:v=>{info={...info,...v};status()},onError:e=>{if(s===sync)failed(e)}});
 sync=s;s.listen();fgInfo={};stopFG?.();const r=table.db.ref('forjaNaval/sheets/'+table.id+'/'+(view||uid())+'/fg'),f=v=>{fgInfo=v.val()||{};updateExportStatus()};r.on('value',f,()=>{});stopFG=()=>r.off('value',f);
}
function attach(next,connected){
 online=connected;
 if(next===table||next?.mode!=='firebase'&&!table){status();return}
 if(view||returnView)closeView(true);clearTimeout(timer);sync?.close();sync=null;stopFG?.();stopFG=null;stopList();table=next?.mode==='firebase'?next:null;problem='';
 if(table)open();status();
}
function openView(who,context=null){
 if(who===uid()){if(view){closeView(true);if(table)open()}returnView=context;status();return;}returnView=context;
 clearTimeout(timer);if(!view){store();mine=S}
 view=who;sheetKey='forja-ficha-mesa:'+table.id+':'+who;put(base(),null);selected=null;S=initial();S.characterId='';$f('fichaDialog')?.close();hooks.reset();open();status();
}
function closeView(quiet){
 const context=returnView;returnView=null;if(!view){status();if(quiet!==true)context?.returnTo?.();return;}clearTimeout(timer);const s=sync,last=S;if(s?.isActive())s.push(()=>last).catch(()=>{}).finally(()=>s.close());else s?.close();
 put(sheetKey,null);put(base(),null);view=null;sync=null;sheetKey=MAIN;selected=null;const back=mine;mine=null;hooks.reset();if(table&&quiet!==true)open();showSheet(back);status();if(quiet!==true)context?.returnTo?.();
}
function stopList(){lists?.();lists=null}
// Lista do mestre. Mostra so os campos de identificacao; a ficha abre inteira ao tocar.
async function eraseSheet(t,who,v,note,active){
  if(!online||!ForjaAccess.isAdmin()){note.textContent='Verifique a conexão e a permissão de mestre.';return}
  const name=v.fields?.name||'Sem nome';
  if(!await X.confirmDelete('Apagar ficha?', 'Apagar “'+name+'” e todas as suas versões nesta sala? O acesso do jogador, o cartão, as cópias nos aparelhos e o Fantasy Grounds permanecem. Não é possível desfazer.', 'Apagar ficha'))return;
  if(t!==table||!active()||!ForjaAccess.isAdmin()||!online)return;
  try{await X.deleteSheet(t,who,v.fields?.characterId,v.meta?.at);note.textContent='Ficha apagada da sala.'}
  catch{note.textContent='Exclusão não confirmada. Confira a versão da ficha, a conexão e as permissões.'}
 };

async function eraseFromPanel(who,note){
 const t=table;
 if(!t||!online||!ForjaAccess.isAdmin())return;
 try{
  const v=(await t.db.ref('forjaNaval/sheets/'+t.id+'/'+who).once('value')).val();
  if(v&&t===table&&note.isConnected)await eraseSheet(t,who,v,note,()=>note.isConnected&&!document.getElementById('mestrePanel').hidden);
 }catch{note.textContent='Não foi possível consultar a ficha.'}
}
async function openList(){
 if(!table||!ForjaAccess.isAdmin())return;
 const rows=el('div',{className:'ficha-lista'},el('p',{textContent:'Carregando…'})),bring=el('button',{className:'primary',textContent:'Importar personagens de jogadores',disabled:true}),note=el('p',{role:'status'}),d=dialog('Fichas da mesa',el('div',{className:'ficha-escolha'},bring),note,rows);stopList();
 const t=table,ref=t.db.ref('forjaNaval/sheets/'+t.id),cards=()=>t.read().players;
 const erase=(who,v)=>eraseSheet(t,who,v,note,()=>d.open);
 const place=v=>{const f=v.fg||{};return (f.go||0)>(f.made||0)?'Importação pedida':f.made?'No Fantasy Grounds':f.asked?(f.requestedCharacterId?'Aguardando ponte do mestre':'Exportada pelo jogador'):''};
 const draw=s=>{const entries=Object.entries(s.val()||{}),all=entries.filter(([,v])=>v.meta?.active!==false),ready=all.filter(([,v])=>place(v)==='Exportada pelo jogador'&&!v.fg?.requestedCharacterId),going=all.some(([,v])=>place(v)==='Importação pedida');
  bring.disabled=!ready.length;note.textContent=going?'O personagem nasce no Fantasy Grounds quando a ponte e a campanha estiverem abertas.':ready.length?'':'Nenhuma ficha exportada esperando importação.';
  bring.onclick=()=>Promise.all(ready.map(([who])=>ref.child(who+'/fg/go').set(t.stamp))).catch(e=>{note.textContent=/permission/i.test(e.code||e.message)?'Sua conta não pode importar.':e.message});
  rows.replaceChildren(...entries.map(([who,v])=>el('div',{className:'ficha-linha'},el('div',{},el('strong',{textContent:v.fields?.name||'Sem nome'}),el('small',{textContent:[v.meta?.active===false?'Ficha desativada':'',v.fields?.concept,cards()[who]?'Ferimentos '+cards()[who].wounds+' / '+cards()[who].maxWounds:'',place(v),'Alterada em '+when(v.meta?.at)].filter(Boolean).join(' · ')})),el('button',{disabled:v.meta?.active===false,textContent:who===uid()?'Minha ficha':'Abrir',onclick:()=>{d.close();openView(who)}}),el('button',{className:'forja-apagar',textContent:'Apagar ficha',onclick:()=>erase(who,v)}))));
  if(!entries.length)rows.replaceChildren(el('p',{textContent:'Nenhum jogador guardou a ficha na conta ainda.'}))};
 ref.on('value',draw,()=>rows.replaceChildren(el('p',{textContent:'Sua conta não pode ver as fichas da mesa.'})));lists=()=>ref.off('value',draw);d.addEventListener('close',stopList,{once:true});
}
async function versions(){
 const box=el('div',{className:'ficha-lista'},el('p',{textContent:'Carregando…'}));dialog('Versões da ficha',el('p',{textContent:'Restaurar troca a ficha atual. A atual também fica guardada aqui.'}),box);
 const s=sync,here=view?[]:(parse(get(KEEP))||[]).map(v=>({...v,here:true}));let all=here;try{all=[...await s.versions(),...here].sort((a,b)=>b.at-a.at)}catch(e){failed(e)}
 box.replaceChildren(...all.map(v=>el('div',{className:'ficha-linha'},el('div',{},el('strong',{textContent:v.name||'Sem nome'}),el('small',{textContent:when(v.at)+' · '+v.reason+(v.here?' · neste aparelho':'')})),el('button',{textContent:'Restaurar',onclick:async()=>{
  const next=wounds(v.here?clean({...blank(),...v.sheet}):s.read(v),S);$f('fichaDialog').close();if(next.phase==='play')next.progressRevision=ForjaNavalSync.roomId();try{await s.replace(next,'Antes de restaurar');showSheet(next);if(!view)hooks.saveLink(S.characterId);hooks.publish();status()}catch(e){failed(e)}}}))));
 if(!all.length)box.replaceChildren(el('p',{textContent:'Ainda não há versões anteriores.'}));
}
// Outra aba deste navegador mudou a mesma ficha: esta acompanha, em vez de enviar a versao antiga.
addEventListener('storage',e=>{if(e.key!==sheetKey||!e.newValue||e.newValue===JSON.stringify(S))return;const s=parse(e.newValue);if(s){showSheet({...initial(),...s});schedule()}});
function init(h){
 hooks=h;installAdvanced();const b=el('button',{id:'fichasDaMesa',textContent:'Fichas da mesa',hidden:true,onclick:openList});$f('tabNavios').after(b);
 for(const t of ['input','change','click'])$f('personagemWorkspace').addEventListener(t,schedule);
 for(const id of ['name','concept'])$f(id).addEventListener('input',schedule);
 addEventListener('pagehide',()=>{if(sync?.isActive())send()});status();
}
return {eraseFromPanel,init,attach,schedule,status,commitProgress,viewing:()=>view,
 refreshReady:()=>!view&&!problem&&(!table||(sync?.isActive()?online&&info.ready===true&&!info.sending&&!sync.pending(S):info.ready===true)),
 // Chamado ao vincular: a ficha deste aparelho passa a ser a da conta.
 async link(){if(sync&&!view){asked='';await sync.replace(S)}},
 async unlink(){if(sync&&!view)await sync.retire()},openView,closeView,exportFG,exportLabel,advancedFiles,canSavePortrait,savePortrait};
})();
