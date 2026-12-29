// Painel do mestre. Só recebe o recorte local enviado pela extensão.
(function(){
'use strict';
function request(state,ct,map,reference,destination){
 const actor=state.tokens.find(t=>t.ct===ct);
 const image=state.maps.find(m=>m.map===map);
 if(!actor||!image||state.pending)throw Error('Confira o personagem, o mapa e a fila.');
 const q={ct,map};
 if(reference){
  if(reference===ct||!state.tokens.some(t=>t.ct===reference&&t.tokenId&&t.map===map))
   throw Error('Escolha outro token visível no mesmo mapa.');
  q.reference=reference;
 }
 if(actor.tokenId&&actor.map!==map)throw Error('Abra o mapa do personagem.');
 if(!destination){
  if(!reference||!actor.tokenId)throw Error('Escolha dois tokens no mapa.');
  return {...q,op:'measure'};
 }
 const {x,y}=destination;
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=image.width||y>=image.height)
  throw Error('Informe X e Y dentro da imagem.');
 if(!actor.tokenId){
  if(!actor.asset)throw Error('Atribua uma imagem ao personagem no FG.');
  return {...q,op:'place',x,y};
 }
 if(!Number.isFinite(actor.x)||!Number.isFinite(actor.y))throw Error('Sem posição confirmada.');
 if(x===actor.x&&y===actor.y)throw Error('O token já está aí.');
 return {...q,op:'move',tokenId:actor.tokenId,fromX:actor.x,fromY:actor.y,x,y};
}
function receipt(ack){
 if(ack.code!=='ok')return 'Sem confirmação de sucesso ('+ack.code+'). Confira o FG antes de repetir.';
 const d=ack.distanceAfter;
 return 'FG confirmou a posição ('+ack.after.x+', '+ack.after.y+').'+
  (d==null?'':' Distância no FG de '+(ack.distanceBefore??d)+' para '+d+'.');
}
function mount(root,source){
 const make=(tag,textContent='')=>Object.assign(document.createElement(tag),{textContent});
 const label=(text,input)=>{const l=make('label',text+' ');l.append(input);return l};
 const row=(...children)=>{const p=make('p');p.className='linha';p.append(...children);return p};
 const actor=make('select'),map=make('select'),target=make('select');
 const coord=()=>Object.assign(make('input'),{type:'number',step:'any',min:'0',style:'width:7em'});
 const x=coord(),y=coord(),check=Object.assign(make('input'),{type:'checkbox'});
 const measure=make('button','Medir até o alvo'),move=make('button','Mover');
 const info=make('p'),result=make('p'),controls=make('div');
 result.setAttribute('role','status');
 for(const b of [measure,move])b.type='button';
 controls.append(row(label('Combatente (PJ ou NPC)',actor),label('Mapa',map)),row(label('Alvo para medir (somente tokens do mapa)',target),measure),
  row(label('Destino X',x),label('Destino Y',y)),
  label('Conferi o turno, o caminho e o deslocamento no FG. A ponte não verifica paredes nem o limite de movimento.',check),row(move));
 root.replaceChildren(make('h2','Movimento no Fantasy Grounds'),info,controls,result);
 let state,signature,timer,waiting='',sending=false,closed=false;
 const share=Object.assign(make('input'),{type:'checkbox'});
 const file=Object.assign(make('input'),{type:'file',accept:'image/png,image/jpeg,image/webp'});
 const notice=make('p'),imageControls=make('div');
 notice.setAttribute('role','status');
 imageControls.append(make('strong','A imagem do FG não traz névoa de guerra — ligue só quando não houver salas secretas'),
  label('Imagem manual opcional para o Vault (até 700 KB)',file),
  row(label('Enviar imagem do mapa',share)),notice);
 controls.append(imageControls);
 let busy=false,chosen='';
 function imageState(){
  const active=state?.maps.find(m=>m.mapImageUrl);
  if(chosen!==map.value){chosen=map.value;file.value='';notice.textContent=''}
  imageControls.hidden=!active&&!map.value;
  share.disabled=busy;share.checked=!!active;
  file.disabled=busy||!!active;
  if(active)notice.textContent='Enviando '+active.map+'. Desligue antes de trocar a imagem.';
 }
 share.onchange=async()=>{
  if(!state||busy)return;
  const active=state.maps.find(m=>m.mapImageUrl),selected=active?.map||map.value;
  const upload=!active&&file.files?.[0];
  const action=active?'off':upload?'upload':'on';
  busy=true;share.disabled=file.disabled=true;
  try{
   const r=await fetch('/movimento/mapa-imagem?map='+encodeURIComponent(selected)+'&action='+action,
    {method:'POST',headers:{'X-MP-Painel':state.panelId},body:upload||null});
   if(!r.ok)throw Error(r.status===413?'Imagem acima de 700 KB. Escolha uma menor.':
    'Imagem indisponível. Confira a campanha ou selecione um PNG, JPEG ou WebP e ligue novamente.');
   notice.textContent=active?'Envio desligado.':'Enviando '+selected+'.';
   file.value='';
  }catch(e){notice.textContent=e.message}
  finally{busy=false;imageState()}
 };
 function choices(select,entries,preferred){
  select.replaceChildren(...entries.map(([value,name])=>Object.assign(make('option',name),{value})));
  if(entries.some(([v])=>v===preferred))select.value=preferred;
 }
 function buttons(){
  const blocked=!state||!!state.pending||!!waiting||sending;
  const me=state?.tokens.find(t=>t.ct===actor.value),hasMap=state?.maps.some(m=>m.map===map.value);
  measure.disabled=blocked||!me?.tokenId||!target.value;
  move.disabled=blocked||!me||!hasMap||(!me.tokenId&&!me.asset)||!check.checked||!x.value||!y.value;
 }
 function draw(){
  check.checked=false;x.value=y.value='';
  controls.hidden=!state;
  if(!state){info.textContent='Aguardando mapa e extensão 0.9.4. Use /ponte on.';buttons();return}
  const {tokens,maps}=state;
  const ctKey=t=>{const p=/combatantgroups\.([^.]+)\.combatants\.([^.]+)$/.exec(t.ct);return p?p[1]+'/'+p[2]:t.ct};
  const title=t=>(t.pc?'PJ ':'NPC ')+(t.name||'Combatente')+' · '+ctKey(t);
  const me=tokens.find(t=>t.ct===actor.value)||tokens[0];
  choices(map,maps.filter(m=>!me?.tokenId||m.map===me.map).map(m=>[m.map,m.map]),map.value);
  const image=maps.find(m=>m.map===map.value);
  imageState();
  const onMap=t=>!!t.tokenId&&t.map===map.value;
  const where=t=>!t.tokenId?'fora do mapa (sem token)'+(!t.asset?' · atribua imagem no FG':''):onMap(t)?'no mapa':'em outro mapa';
  choices(actor,tokens.map(t=>[t.ct,title(t)+' — '+where(t)]),me?.ct);
  choices(target,[['','Sem alvo'],...tokens.filter(t=>onMap(t)&&t.ct!==actor.value)
   .map(t=>[t.ct,title(t)+' ('+t.x+', '+t.y+')'])],target.value);
  const counts='Combat Tracker: '+tokens.length+' visíveis · No mapa: '+(image?tokens.filter(onMap).length:0)+' tokens. ';
  info.textContent=counts+(!me?'Adicione um combatente ao rastreador.':!image?'Abra o mapa do combatente no FG.':
   (me.tokenId?'Posição atual ('+me.x+', '+me.y+'). ':'Combatente sem token. ')+
   'Imagem de '+image.width+' × '+image.height+' pixels.'+(image.grid>0?' Grade de '+image.grid+' pixels.':''));
  move.textContent=me?.tokenId?'Mover':'Colocar token';
  buttons();
 }
 function offline(){state=null;signature=null;draw()}
 function update(event){
  const next=JSON.parse(event.data);
  clearTimeout(timer);timer=setTimeout(offline,3100);
  if(waiting&&next.last?.id===waiting){result.textContent=receipt(next.last);waiting=''}
  else if(waiting&&!next.pending){waiting='';result.textContent='Recibo indisponível. Confira o FG antes de repetir.'}
  state=next;
  const key=JSON.stringify([state.panelId,state.maps,state.tokens]);
  if(signature!==key){signature=key;draw()}else buttons();
 }
 async function submit(change){
  if(!state||sending||waiting||state.pending||(change&&!check.checked))return;
  try{
   const q=request(state,actor.value,map.value,target.value,change?{x:x.valueAsNumber,y:y.valueAsNumber}:null);
   sending=true;check.checked=false;buttons();
   const r=await fetch('/painel-movimento',{method:'POST',headers:{'Content-Type':'application/json','X-MP-Painel':state.panelId},body:JSON.stringify(q)});
   const data=await r.json();
   if(closed)return;
   if(!r.ok||!data.id)throw Error(data.error||'Painel desconectado.');
   if(state?.last?.id===data.id)result.textContent=receipt(state.last);
   else{waiting=data.id;result.textContent='Aguardando confirmação do FG…'}
  }catch(e){if(!closed)result.textContent=sending?'Confira o FG antes de repetir. '+e.message:e.message}
  finally{sending=false;buttons()}
 }
 actor.onchange=map.onchange=draw;
 target.onchange=x.oninput=y.oninput=()=>{check.checked=false;buttons()};
 check.onchange=buttons;measure.onclick=()=>submit(false);move.onclick=()=>submit(true);
 source.addEventListener('movimento',update);source.addEventListener('error',offline);draw();
 return ()=>{closed=true;clearTimeout(timer);source.removeEventListener('movimento',update);source.removeEventListener('error',offline);root.replaceChildren()};
}
const api={mount,request,receipt};
if(typeof module==='object')module.exports=api;
else window.ForjaFGMovimento=api;
})();
