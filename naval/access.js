(function(root){
'use strict';
const e=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
let grantSerial=0,session=null,role=null,owner=false,offUser=null,allowed=false,currentUser=null,callbacks={},generation=0,modalOff=null,grants={},accessEndpoint=null;
const $=id=>document.getElementById(id),N=ForjaNavalSync;
function ensureUI(){
 if($('pirateLogin'))return;
 const gate=document.createElement('section');gate.id='pirateLogin';gate.hidden=true;gate.innerHTML='<div class="pirate-login-card"><h1>🏴‍☠️ MESA PIRATA AGGHHHH</h1><h2 id="pirateLoginTitle">Acesso à mesa</h2><p id="pirateLoginText"></p><div id="pirateLoginActions"></div><p id="pirateLoginStatus" role="status"></p></div>';document.body.append(gate);
 let nav=$('tabNavios').parentElement,b=document.createElement('button');b.id='pirateAccessButton';b.hidden=true;b.textContent='Permissões';b.onclick=openAdmin;nav.append(b);
 const out=document.createElement('button');out.id='pirateSignOut';out.hidden=true;out.textContent='Sair';out.onclick=()=>session?.auth.signOut();nav.append(out);
 const d=document.createElement('dialog');d.id='pirateAdmin';d.innerHTML='<div class="dialog-top"><h2>Permissões da mesa</h2><button id="pirateAdminClose" aria-label="Fechar">×</button></div><p>Links individuais são provisionados pelo administrador. Aqui você administra autorizações existentes. Revogar acesso bloqueia o banco; peça também a desativação da credencial técnica para impedir acesso futuro às imagens.</p><div id="pirateAdminRows"></div><p id="pirateAdminStatus" role="status"></p>';
 document.body.append(d);$('pirateAdminClose').onclick=()=>d.close();d.addEventListener('close',()=>{modalOff?.();modalOff=null});
}
function lock(title,text,actions=[],msg=''){
 ensureUI();document.body.classList.add('pirate-auth-locked');$('pirateLogin').hidden=false;$('pirateLoginTitle').textContent=title;$('pirateLoginText').textContent=text;$('pirateLoginStatus').textContent=msg;
 const a=$('pirateLoginActions');a.replaceChildren();for(const [label,fn] of actions){const b=document.createElement('button');b.textContent=label;b.onclick=()=>Promise.resolve(fn()).catch(()=>{$('pirateLoginStatus').textContent='Não foi possível concluir. Tente novamente.'});a.append(b)}
}
function gate(title='Acesso à mesa',text='Abra seu link individual ou cole-o abaixo. Solicite um link ao mestre se ainda não tem.',msg=''){
 lock(title,text,[...(session?.auth.currentUser?[['Sair',()=>session.auth.signOut()]]:[])],msg);
 const a=$('pirateLoginActions'),form=document.createElement('form'),label=document.createElement('label'),input=document.createElement('input'),go=document.createElement('button');
 label.textContent='Seu link de acesso';input.type='password';input.autocomplete='off';input.spellcheck=false;input.required=true;input.setAttribute('aria-label','Link individual de acesso');input.id='pirateLinkInput';go.type='submit';go.textContent='Entrar com link';form.append(label,input,go);a.prepend(form);
 form.onsubmit=async ev=>{ev.preventDefault();const link=N.parseAccessLink(input.value);input.value='';if(!link){$('pirateLoginStatus').textContent='Link de acesso inválido.';return}go.disabled=true;try{await session.auth.signOut();await N.signInLink(session.auth,link,accessEndpoint)}catch{$('pirateLoginStatus').textContent='O link não funcionou. Confira se ainda está válido.'}finally{go.disabled=false}};
}
function unlock(){document.body.classList.remove('pirate-auth-locked');$('pirateLogin').hidden=true;$('pirateAccessButton').hidden=!(owner||role==='manager');$('pirateSignOut').hidden=false}
async function evaluateAccess(u,snapshot,gen,serial){
 if(gen!==generation||serial!==grantSerial)return;const nextRole=snapshot?.val()?.role||null;let nextOwner=false;
 try{nextOwner=(await session.db.ref('forjaNaval/ownerReady').once('value')).val()===true}catch{}if(gen!==generation||serial!==grantSerial)return;role=nextRole;owner=nextOwner;
 if(owner||['player','manager'].includes(role)){const was=allowed;allowed=true;unlock();if(!was)await callbacks.onAllowed?.(session,u)}
 else{if(allowed){allowed=false;callbacks.onDenied?.()}gate('Link sem autorização','O mestre precisa liberar ou renovar seu link.')}
}
async function start(settings,onAllowed,onDenied){
 ensureUI();callbacks={onAllowed,onDenied};accessEndpoint=settings.accessEndpoint||null;lock('Conectando','Carregando o acesso à Mesa Pirata.');
 try{session=await N.connectAuth(settings);const incoming=N.takeAccessLink();let failure='';
  if(incoming){try{await session.auth.signOut();await N.signInLink(session.auth,incoming,accessEndpoint)}catch{failure='O link não funcionou. Confira se ele ainda está válido.'}}
  session.auth.onAuthStateChanged(async u=>{const gen=++generation;if(offUser)offUser();offUser=null;if(allowed){allowed=false;callbacks.onDenied?.()}owner=false;role=null;currentUser=u;
   if(!u){gate(undefined,undefined,failure);failure='';return}
   lock('Verificando acesso','Conferindo seu link.');
   if(!await N.isLinkUser(u)){if(gen===generation)gate('Link individual necessário','Use um link entregue pelo mestre.');return}
   if(gen!==generation)return;
   const ref=session.db.ref('forjaNaval/access/'+u.uid),cb=s=>evaluateAccess(u,s,gen,++grantSerial).catch(()=>gate('Acesso indisponível','O mestre pode verificar sua autorização.'));
   ref.on('value',cb,()=>gate('Acesso indisponível','O mestre pode verificar sua autorização.'));offUser=()=>ref.off('value',cb);
  });
 }catch{lock('Não foi possível conectar','A Mesa está indisponível.',[['Tentar novamente',()=>location.reload()]])}
}
function openAdmin(){if(!(owner||role==='manager'))return;let d=$('pirateAdmin');$('pirateAdminStatus').textContent='';d.showModal();let gr=session.db.ref('forjaNaval/access');let cb=s=>{grants=s.val()||{};renderAdmin()};gr.on('value',cb,()=>$('pirateAdminStatus').textContent='Não foi possível consultar a lista.');modalOff=()=>gr.off('value',cb)}
function renderAdmin(){const uids=Object.keys(grants);$('pirateAdminRows').innerHTML=uids.length?uids.map(id=>{const g=grants[id],self=id===currentUser?.uid;return '<div class="pirate-access-row"><div><strong>'+e(g.name||'Link individual')+'</strong><span class="naval-pill">'+(g.role==='manager'?'Mestre':'Jogador')+'</span></div><div class="pirate-access-actions">'+(!self&&(g.role==='player'||owner)?'<button data-access-uid="'+e(id)+'" data-access-role="revoke">Revogar</button>'+(owner?'<button data-access-uid="'+e(id)+'" data-access-role="'+(g.role==='manager'?'player':'manager')+'">'+(g.role==='manager'?'Tornar jogador':'Tornar mestre')+'</button>':''):'')+'</div></div>'}).join(''):'<p class="naval-muted">Nenhum outro link autorizado.</p>';
 for(const b of $('pirateAdminRows').querySelectorAll('[data-access-uid]'))b.onclick=async()=>{const id=b.dataset.accessUid,action=b.dataset.accessRole,ref=session.db.ref('forjaNaval/access/'+id);b.disabled=true;try{if(action==='revoke')await ref.remove();else await ref.set({...grants[id],role:action});$('pirateAdminStatus').textContent=action==='revoke'?'Acesso revogado. Solicite a desativação da credencial para bloquear imagens.':'Permissão atualizada.'}catch{$('pirateAdminStatus').textContent='Não foi possível alterar a permissão.';b.disabled=false}}
}
root.ForjaAccess={start,lock,getSession:()=>session,isAllowed:()=>allowed,isAdmin:()=>owner||role==='manager',isOwner:()=>owner};
})(globalThis);

