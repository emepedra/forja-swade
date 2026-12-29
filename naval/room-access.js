(function(root){
'use strict';
const allowedErrors={password_required:'Este perfil tem senha.',invalid_credentials:'Senha incorreta ou perfil indisponível.',invalid_request:'Confira os dados e tente novamente.',profile_exists:'Já existe um jogador com esse nome.',invalid_name:'Digite um nome válido para seu perfil.',invalid_password:'A senha precisa ter de 8 a 128 bytes.',request_denied:'Sua sessão não permite esta ação. Entre novamente.',profile_changed:'O perfil foi alterado. Atualize e tente novamente.',profile_missing:'Esse perfil não está mais disponível.',try_later:'Não foi possível agora. Tente novamente em instantes.'};
const profileId=/^mp-link-[a-f0-9]{32}$/;
const validName=n=>typeof n==='string'&&n.trim().length>=1&&n.trim().length<=80&&!/[\x00-\x1f\x7f]/.test(n);
const validPassword=p=>typeof p==='string'&&new TextEncoder().encode(p).length>=8&&new TextEncoder().encode(p).length<=128;
const errorText=r=>allowedErrors[r?.error]||'Não foi possível concluir. Tente novamente.';
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
function button(text,fn,cls){const b=node('button',text,cls);b.type='button';b.onclick=fn;return b}
function field(form,label,type,autocomplete,id){const wrap=node('label',null,'room-access-field'),span=node('span',label),input=node('input');input.type=type;input.autocomplete=autocomplete;input.spellcheck=false;input.id=id;wrap.append(span,input);form.append(wrap);return input}
function submit(form,text){const b=node('button',text,'primary');b.type='submit';form.append(b);return b}
function createClient({endpoint,session,fetcher=root.fetch}){
 const u=new URL(endpoint||'/api/mesa-pirata/acesso',root.location?.href||'https://mesa-pirata-agghhhh.web.app/');
 if(u.protocol!=='https:'&&!(u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))throw Error('endpoint');
 if(['http:','https:'].includes(root.location?.protocol)&&u.origin!==root.location.origin){const local=['localhost','127.0.0.1'];if(!local.includes(root.location.hostname)||!local.includes(u.hostname))throw Error('cross-origin endpoint')}
 if(u.username||u.password||u.search||u.hash)throw Error('endpoint');
 async function call(body,authenticated=false){
  const headers={Accept:'application/json'};if(body)headers['Content-Type']='application/json';
  try{
   if(authenticated){const user=session?.auth?.currentUser;if(!user)return{ok:false,error:'request_denied'};headers.Authorization='Bearer '+await user.getIdToken();}
   const r=await fetcher(u.href,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
   const data=await r.json();if(!data||typeof data!=='object')return{ok:false,error:'try_later'};
   return {...data,ok:r.ok};
  }catch{return {ok:false,error:'try_later'}}
 }
 async function sign(result){
  if(!result.ok)return result;
  if(typeof result.token!=='string'||result.token.length>8192||!/^[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+$/.test(result.token))return{ok:false,error:'try_later'};
  try{await session.auth.signInWithCustomToken(result.token);return{ok:true}}catch{return{ok:false,error:'try_later'}}finally{result.token=''}
 }
 return {
  async list(){const r=await call(null);if(!r.ok||!Array.isArray(r.perfis))return{ok:false,error:r.error||'try_later'};const seen=new Set();return {ok:true,perfis:r.perfis.filter(p=>p&&validName(p.name)&&(p.id==='mestre'||profileId.test(p.id))&&!seen.has(p.id)&&seen.add(p.id))};},
  async login(perfil,senha){if(perfil!=='mestre'&&!profileId.test(perfil))return{ok:false,error:'invalid_request'};const body={acao:'login',perfil,...(senha===undefined?{}:{senha})};try{return await sign(await call(body))}finally{body.senha=''}},
  async create(nome){if(!validName(nome))return{ok:false,error:'invalid_name'};return sign(await call({acao:'criar',nome:nome.trim()}))},
  async protect(senha,senhaAtual){if(!validPassword(senha))return{ok:false,error:'invalid_password'};const body={acao:'proteger',senha,...(senhaAtual?{senhaAtual}:{})};try{return await call(body,true)}finally{body.senha='';body.senhaAtual=''}},
  async alterMaster(senha,senhaAtual){if(!validPassword(senha)||!validPassword(senhaAtual))return{ok:false,error:'invalid_password'};const body={acao:'alterarSenhaMestre',senha,senhaAtual};try{return await call(body,true)}finally{body.senha='';body.senhaAtual=''}},
  async reset(perfil){if(!profileId.test(perfil))return{ok:false,error:'invalid_request'};return call({acao:'resetar',perfil},true)}
 };
}
function mount(container,{client,status}){
 const view=node('section',null,'room-access-gate');container.replaceChildren(view);
 const live=()=>view.isConnected&&container.contains(view);
 const message=t=>{if(live()&&status)status.textContent=t||''};
 let busy=false;
 function setBusy(v){busy=v;for(const c of view.querySelectorAll('button,input'))c.disabled=v;}
 function begin(f){if(busy)return;setBusy(true);Promise.resolve(f()).catch(()=>message(errorText({error:'try_later'}))).finally(()=>{if(live())setBusy(false)});}
 function back(form){form.append(button('Voltar aos perfis',()=>{message('');list()},'room-secondary'))}
 function roles(isMaster){
  const group=node('div',null,'room-role-switch');
  group.setAttribute('role','group');
  group.setAttribute('aria-label','Tipo de acesso');
  const player=button('Jogador',()=>{if(isMaster){message('');list()}},'room-profile-player');
  const master=button('Mestre',()=>{if(!isMaster){message('');password('mestre','Mestre')}},'room-profile-master');
  // Preserva os nomes acessíveis dos papéis na troca de painel.
  for(const role of [player,master]){
   const prefix=node('span','Sou ');
   prefix.setAttribute('aria-hidden','true');
   role.prepend(prefix);
  }
  player.setAttribute('aria-pressed',String(!isMaster));
  master.setAttribute('aria-pressed',String(isMaster));
  group.append(player,master);
  return group;
 }
 function password(perfil,name){
  view.replaceChildren(node('h3',name,'room-access-heading'),node('p',perfil==='mestre'?'Digite o PIN ou senha do mestre.':'Digite a senha deste perfil. Esqueceu? Fale com o mestre.','room-access-caption'));
  view.prepend(roles(perfil==='mestre'));
  const f=node('form',null,'room-access-form'),inp=field(f,'Senha / PIN','password','current-password','room-entry-password');
  inp.required=true;inp.maxLength=128;
  // Teclado PIN nativo por padrão em toque (iOS/Android); no Desktop começa com teclado físico liberado.
  const isTouch=typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches;
  let nativeKb=false;
  const setPinMode=on=>{
   nativeKb=!on;
   inp.readOnly=on;
   inp.setAttribute('inputmode',on?'none':'text');
   pad.hidden=!on;
   kbToggle.textContent=on?'Usar teclado do aparelho (letras)':'Usar teclado PIN do site';
   view.closest('#pirateLogin')?.classList.toggle('room-pin-open',on);
   if(!on)inp.focus();
  };
  const pad=node('div',null,'room-pin-pad');
  pad.setAttribute('role','group');pad.setAttribute('aria-label','Teclado numérico PIN');
  for(const k of ['1','2','3','4','5','6','7','8','9','Limpar','0','⌫']){
   const b=button(k,()=>{
    if(k==='Limpar')inp.value='';
    else if(k==='⌫')inp.value=inp.value.slice(0,-1);
    else if(inp.value.length<128)inp.value+=k;
   },'room-pin-key'+(k==='Limpar'||k==='⌫'?' room-pin-aux':''));
   pad.append(b);
  }
  const kbToggle=button('Usar teclado do aparelho (letras)',()=>setPinMode(nativeKb),'room-pin-toggle');
  f.append(pad,kbToggle);
  submit(f,'Entrar');back(f);view.append(f);
  setPinMode(isTouch);
  f.onsubmit=ev=>{ev.preventDefault();if(!inp.value)return;const value=inp.value;inp.value='';message('');begin(async()=>{const x=await client.login(perfil,value);if(!x.ok)message(errorText(x))})};
 }
 function create(){
  view.closest('#pirateLogin')?.classList.remove('room-pin-open');
  message('');view.replaceChildren(node('h3','Novo jogador','room-access-heading'),node('p','Seu perfil começa aberto: qualquer visitante pode entrar nele. Você pode definir uma senha depois pelo Menu, sem precisar cadastrar e-mail.','room-access-caption'));
  const f=node('form',null,'room-access-form'),inp=field(f,'Nome do jogador','text','nickname','room-new-name');inp.required=true;inp.maxLength=80;submit(f,'Criar e entrar');back(f);view.append(f);inp.focus();
  f.onsubmit=ev=>{ev.preventDefault();const v=inp.value.trim();message('');begin(async()=>{const x=await client.create(v);
    if(!x.ok){message(errorText(x));if(x.error==='profile_exists'&&profileId.test(x.id)&&!f.querySelector('.room-existing')){const b=button('Escolher o perfil existente',()=>{message('');list()},'room-existing room-secondary');f.append(b)}}})};
 }
 async function list(){
  view.closest('#pirateLogin')?.classList.remove('room-pin-open');
  view.replaceChildren(node('p','Carregando perfis…','room-access-caption'));busy=false;
  const result=await client.list();if(!live())return;
  if(!result.ok){view.replaceChildren(node('p','Não foi possível obter os perfis da mesa.','room-access-caption'),button('Tentar novamente',()=>list()));message(errorText(result));return;}
  view.replaceChildren(node('p','Senha opcional para jogadores. Qualquer visitante pode entrar em um perfil sem senha; depois de entrar, proteja o seu em Menu › Senha do perfil.','room-access-caption'));
  view.prepend(roles(false));
  const h=node('h3','Jogadores','room-access-heading');view.append(h);
  const profiles=node('div',null,'room-access-profiles');for(const p of result.perfis){if(p.id==='mestre')continue;profiles.append(button(p.name,()=>{message('');begin(async()=>{const x=await client.login(p.id);if(x.error==='password_required'){password(p.id,p.name);return}if(!x.ok)message(errorText(x))})},'room-profile-button'))}
  if(!profiles.children.length)profiles.append(node('p','Nenhum jogador cadastrado ainda.','room-access-caption'));view.append(profiles,button('Novo jogador',create,'room-new-player'));
 }
 list();return{refresh:list};
}
function showDialog(title,description){
 const old=document.getElementById('roomAccessDialog');if(old){try{old.close()}catch{}old.remove()}
 const d=node('dialog',null,'room-access-dialog');d.id='roomAccessDialog';
 const head=node('div',null,'dialog-top');head.append(node('h2',title),button('Fechar',()=>d.close(),'room-secondary'));const status=node('p','','room-access-status');status.setAttribute('role','status');d.append(head,node('p',description),status);document.body.append(d);d.addEventListener('close',()=>{for(const i of d.querySelectorAll('input[type=password]'))i.value='';d.remove()},{once:true});d.showModal();return{d,status}
}
function openPassword({client,owner=false}){
 const {d,status}=owner?showDialog('Alterar senha do Mestre','Informe a senha atual e escolha uma nova senha para entrar como mestre.'):showDialog('Senha do seu perfil','A senha é opcional e protege os próximos acessos. Sessões já abertas continuam conectadas. Se esquecer a senha, fale com o mestre: ele pode removê-la e o perfil volta a ficar aberto. Se já tiver senha, informe a atual.');
 const f=node('form',null,'room-access-form'),old=field(f,owner?'Senha atual':'Senha atual, se já houver','password','current-password','room-current-password'),pass=field(f,'Nova senha','password','new-password','room-new-password'),again=field(f,'Confirme a nova senha','password','new-password','room-repeat-password');old.required=owner;pass.required=again.required=true;const go=submit(f,'Salvar senha');d.insertBefore(f,status);
 f.onsubmit=async ev=>{ev.preventDefault();let current=old.value,newP=pass.value,repeat=again.value;if(newP!==repeat){status.textContent='As senhas novas não coincidem.';return}if(!validPassword(newP)||(owner&&!validPassword(current))){status.textContent=allowedErrors.invalid_password;return}old.value=pass.value=again.value='';go.disabled=true;const x=owner?await client.alterMaster(newP,current):await client.protect(newP,current);current=newP=repeat='';go.disabled=false;status.textContent=x.ok?'Senha salva.':errorText(x)};
}
function openReset({client,profile,name}){
 const {d,status}=showDialog('Remover senha','Ao remover a senha de '+String(name||'este jogador')+', o perfil ficará aberto até o jogador definir outra. Nenhuma senha será exibida.');
 const go=button('Remover senha',async()=>{go.disabled=true;const x=await client.reset(profile);go.disabled=false;status.textContent=x.ok?'Senha removida.':errorText(x);if(x.ok)go.hidden=true},'primary');d.insertBefore(go,status);
}
root.ForjaRoomAccess={createClient,mount,openPassword,openReset,validPassword};
})(globalThis);
