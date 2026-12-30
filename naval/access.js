(function(root){
'use strict';
const e=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
let grantSerial=0,session=null,role=null,owner=false,offUser=null,allowed=false,currentUser=null,callbacks={},generation=0,modalOff=null,grants={},accessEndpoint=null,roomClient=null;
const $=id=>document.getElementById(id),N=ForjaNavalSync;
function ensureUI(){
 if($('pirateLogin'))return;
 const gate=document.createElement('section');gate.id='pirateLogin';gate.hidden=true;gate.innerHTML='<div class="pirate-login-card"><h1>🏴‍☠️ MESA PIRATA AGGHHHH</h1><h2 id="pirateLoginTitle">Acesso à mesa</h2><p id="pirateLoginText"></p><div id="pirateLoginActions"></div><p id="pirateLoginStatus" role="status"></p></div>';document.body.append(gate);
 let nav=$('tabNavios').parentElement,b=document.createElement('button');b.id='pirateAccessButton';b.hidden=true;b.textContent='Permissões';b.onclick=openAdmin;nav.append(b);
 const passwordButton=document.createElement('button');passwordButton.id='piratePasswordButton';passwordButton.hidden=true;passwordButton.textContent='PIN do perfil';passwordButton.onclick=()=>roomClient&&ForjaRoomAccess.openPassword({client:roomClient,owner});nav.append(passwordButton);
 const out=document.createElement('button');out.id='pirateSignOut';out.hidden=true;out.textContent='Trocar de usuário';out.onclick=()=>session?.auth.signOut();nav.append(out);
 const d=document.createElement('dialog');d.id='pirateAdmin';d.innerHTML='<div class="dialog-top"><h2>Permissões da mesa</h2><button id="pirateAdminClose" aria-label="Fechar">×</button></div><p>Administre os perfis da mesa. Remover a senha de um jogador torna seu perfil aberto; nenhuma senha pode ser consultada. Revogar acesso bloqueia a ficha compartilhada.</p><div id="pirateAdminRows"></div><p id="pirateAdminStatus" role="status"></p>';
 document.body.append(d);$('pirateAdminClose').onclick=()=>d.close();d.addEventListener('close',()=>{modalOff?.();modalOff=null});
}
function lock(title,text,actions=[],msg=''){
 ensureUI();document.body.classList.add('pirate-auth-locked');$('pirateLogin').hidden=false;$('pirateLoginTitle').textContent=title;$('pirateLoginText').textContent=text;$('pirateLoginStatus').textContent=msg;
 const a=$('pirateLoginActions');a.replaceChildren();for(const [label,fn] of actions){const b=document.createElement('button');b.textContent=label;b.onclick=()=>Promise.resolve(fn()).catch(()=>{$('pirateLoginStatus').textContent='Não foi possível concluir. Tente novamente.'});a.append(b)}
}
function gate(title='Escolha seu perfil',text='',msg=''){
 lock(title,text,[...(session?.auth.currentUser?[['Trocar de usuário',()=>session.auth.signOut()]]:[])],msg);
 if(roomClient){const mount=document.createElement('div');mount.className='room-access-mount';$('pirateLoginActions').prepend(mount);ForjaRoomAccess.mount(mount,{client:roomClient,status:$('pirateLoginStatus')})}
}
function unlock(){document.body.classList.remove('pirate-auth-locked');$('pirateLogin').hidden=true;$('pirateAccessButton').hidden=!(owner||role==='manager');$('pirateSignOut').hidden=false;$('piratePasswordButton').hidden=!owner&&role!=='player';$('piratePasswordButton').textContent=owner?'Alterar PIN':'PIN do perfil'}
async function evaluateAccess(u,snapshot,gen,serial){
 if(gen!==generation||serial!==grantSerial)return;const nextRole=snapshot?.val()?.role||null;let nextOwner=false;
 try{nextOwner=(await session.db.ref('forjaNaval/ownerReady').once('value')).val()===true}catch{}if(gen!==generation||serial!==grantSerial)return;role=nextRole;owner=nextOwner;
 if(owner||['player','manager'].includes(role)){const was=allowed;allowed=true;unlock();if(!was)await callbacks.onAllowed?.(session,u)}
 else{if(allowed){allowed=false;callbacks.onDenied?.()}gate('Perfil sem autorização','Escolha outro perfil ou fale com o mestre.')}
}
async function start(settings,onAllowed,onDenied){
 ensureUI();callbacks={onAllowed,onDenied};accessEndpoint=settings.accessEndpoint||'/api/mesa-pirata/acesso';lock('Conectando','Carregando o acesso à Mesa Pirata.');
 try{session=await N.connectAuth(settings);N.takeAccessLink();roomClient=ForjaRoomAccess.createClient({endpoint:accessEndpoint,session});let failure='';
  session.auth.onAuthStateChanged(async u=>{const gen=++generation;if(offUser)offUser();offUser=null;if(allowed){allowed=false;callbacks.onDenied?.()}owner=false;role=null;currentUser=u;
   if(!u){gate(undefined,undefined,failure);failure='';return}
   lock('Verificando acesso','Conferindo seu perfil.');
   if(!await N.isLinkUser(u)){if(gen===generation)gate('Selecione seu perfil','Entre novamente para acessar a mesa.');return}
   if(gen!==generation)return;
   const ref=session.db.ref('forjaNaval/access/'+u.uid),ownerRef=session.db.ref('forjaNaval/ownerReady');let snapshot=null;
   const denied=()=>{if(gen!==generation)return;if(allowed){allowed=false;callbacks.onDenied?.()}owner=false;role=null;gate('Perfil sem autorização','Este acesso foi revogado. Selecione seu perfil ou fale com o mestre.')};
   const recheck=()=>{if(gen!==generation||!snapshot)return;evaluateAccess(u,snapshot,gen,++grantSerial).catch(denied)};
   const cb=s=>{snapshot=s;recheck()},ownerCb=()=>recheck(),ownerDenied=()=>recheck();
   ref.on('value',cb,denied);ownerRef.on('value',ownerCb,ownerDenied);offUser=()=>{ref.off('value',cb);ownerRef.off('value',ownerCb)};
  });
 }catch{lock('Não foi possível conectar','A Mesa está indisponível.',[['Tentar novamente',()=>location.reload()]])}
}
const directoryPath='forjaNaval/profileAuth/directory';
function openAdmin(){
 if(!(owner||role==='manager')||$('pirateAdmin').open)return;
 const status=$('pirateAdminStatus'),rows=$('pirateAdminRows'),gen=generation;
 status.textContent='';rows.textContent='Carregando…';$('pirateAdmin').showModal();
 modalOff=observeProfiles(rows,status,()=>$('pirateAdmin').open,false);
}
function observeProfiles(rows,status,active,inline=true){
 if(!(owner||role==='manager')||!session)return;
 const gen=generation;
 const access=session.db.ref('forjaNaval/access'),directory=session.db.ref(directoryPath);
 let profiles={},ready=false;
 const removed=id=>/^mp-link-[a-f0-9]{32}$/.test(id)&&id!==currentUser?.uid&&profiles[id]?.active===true&&!Object.hasOwn(grants,id);
 function draw(){
  if(!ready||gen!==generation)return;
  if(inline)rows.textContent="";else renderAdmin();
  const ids=Object.keys(profiles).filter(removed);
  if(!ids.length){if(inline)rows.textContent='Nenhum perfil removido.';return}
  rows.insertAdjacentHTML('beforeend',(inline?'':'<h3>Acesso revogado</h3>')+ids.map(id=>'<div class="pirate-access-row"><strong>'+e(profiles[id].name)+'</strong><button type="button" data-delete-profile="'+id+'">Apagar da lista</button></div>').join(''));
  for(const b of rows.querySelectorAll('[data-delete-profile]'))b.onclick=async()=>{
   const id=b.dataset.deleteProfile,name=profiles[id]?.name;
   if(!name||!removed(id))return;
   b.disabled=true;
   try{
    if(!await ForjaSheet.confirmDelete('Apagar da lista?', 'O perfil revogado de '+name+' e a reserva do nome serão apagados desta mesa. A ficha e os demais jogadores serão preservados.', 'Apagar da lista'))return;
    if(gen!==generation||!active()||!removed(id)||profiles[id].name!==name||!(owner||role==='manager'))return;
    if(owner&&currentUser?.getIdToken&&typeof fetch==='function'&&accessEndpoint){
     const token=await currentUser.getIdToken();
     const r=await fetch(accessEndpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({acao:'apagarPerfil',perfil:id})});
     if(r.ok){status.textContent='Perfil e reserva de nome apagados.';return}
     if(r.status===409){status.textContent='O perfil ainda está ativo ou mudou. Confira a lista.';return}
     throw Error('delete_failed');
    }
    // Fallback para gerente sem token de proprietário: remove apenas do diretório.
    const result=await directory.child(id).transaction(p=>p?.active===true&&p.name===name?null:undefined,undefined,false);
    status.textContent=result.committed?'Perfil removido da lista.':'O perfil mudou. Confira a lista.';
   }catch{status.textContent='Não foi possível apagar o perfil. Confira as permissões e tente de novo.'}
   finally{b.disabled=false}
  };
 }
 const readAccess=s=>{grants=s.val()||{};ready=true;draw()};
 const readProfiles=s=>{profiles=s.val()||{};draw()};
 access.on('value',readAccess,()=>{ready=false;rows.textContent='';status.textContent='Não foi possível consultar a lista.'});
 directory.on('value',readProfiles,()=>{profiles={};draw();status.textContent='Não foi possível consultar os perfis revogados.'});
 return ()=>{access.off('value',readAccess);directory.off('value',readProfiles)};
}
function renderAdmin(){const uids=Object.keys(grants).filter(id=>grants[id]?.role==='player');$('pirateAdminRows').innerHTML=uids.length?uids.map(id=>{const g=grants[id],self=id===currentUser?.uid;return '<div class="pirate-access-row"><div><strong>'+e(g.name||'Jogador')+'</strong><span class="naval-pill">'+(g.role==='manager'?'Mestre':'Jogador')+'</span></div><div class="pirate-access-actions">'+(!self&&(g.role==='player'||owner)?'<button data-access-uid="'+e(id)+'" data-access-role="revoke">Revogar</button>'+(owner&&g.role==='player'&&/^mp-link-[a-f0-9]{32}$/.test(id)?'<button data-access-uid="'+e(id)+'" data-access-role="reset-password">Remover senha</button>':''):'')+'</div></div>'}).join(''):'<p class="naval-muted">Nenhum outro perfil autorizado.</p>';
 for(const b of $('pirateAdminRows').querySelectorAll('[data-access-uid]'))b.onclick=async()=>{const id=b.dataset.accessUid,action=b.dataset.accessRole,ref=session.db.ref('forjaNaval/access/'+id);if(action==='reset-password'){ForjaRoomAccess.openReset({client:roomClient,profile:id,name:grants[id]?.name});return}b.disabled=true;try{if(action!=='revoke')return;await ref.remove();$('pirateAdminStatus').textContent=action==='revoke'?'Acesso revogado. Solicite a desativação da credencial para bloquear imagens.':'Permissão atualizada.'}catch{$('pirateAdminStatus').textContent='Não foi possível alterar a permissão.';b.disabled=false}}
}
root.ForjaAccess={observeProfiles,start,lock,getSession:()=>session,isAllowed:()=>allowed,isAdmin:()=>owner||role==='manager',isOwner:()=>owner};
})(globalThis);

