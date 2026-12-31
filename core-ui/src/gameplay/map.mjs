// O adaptador converte a projeção autorizada do FG em células (origem zero).
// Nunca renderizamos a imagem de origem: pode conter áreas ainda cobertas.
const int = Number.isSafeInteger;
const str = v => typeof v === 'string' && v.trim().length > 0;
const fail = msg => { throw new Error(msg); };
const coordinate = v => int(v?.x) && int(v?.y);
export const directions = Object.freeze({
  north: [0,-1,0,'Norte','↑'], west: [-1,0,0,'Oeste','←'],
  east: [1,0,0,'Leste','→'], south: [0,1,0,'Sul','↓'],
  up: [0,0,1,'Subir','+'], down: [0,0,-1,'Descer','−']
});
const point = p => ({x:p.x,y:p.y,...(int(p.z)?{z:p.z}:{})});
export const samePoint = (a,b) => !!a && !!b && a.x===b.x && a.y===b.y && a.z===b.z;
const key = (x,y) => x+','+y;
export function canSee(m,x,y){
  return int(x)&&int(y)&&x>=0&&y>=0&&x<m.width&&y<m.height&&(!m.cells||m.cells.has(key(x,y)));
}
export function mapView(raw) {
  if(raw?.connected!==true) fail('Mapa indisponível: sem conexão confirmada com o Fantasy Grounds.');
  if(raw.revealed!==true) fail('Mapa indisponível: o mestre ainda não enviou uma projeção revelada.');
  if(!int(raw.width)||!int(raw.height)||raw.width<1||raw.height<1)
    fail('Mapa indisponível: dimensões em células não confirmadas.');
  if (raw.revealedCells!==undefined && !Array.isArray(raw.revealedCells))
    fail('Mapa indisponível: máscara de revelação inválida.');
  const cells = raw.revealedCells===undefined?null:new Set(raw.revealedCells.filter(coordinate).map(p=>key(p.x,p.y)));
  const m={width:raw.width,height:raw.height,cells};
  if(!coordinate(raw.me)||!str(raw.me.tokenId)||!canSee(m,raw.me.x,raw.me.y))
    fail('Mapa indisponível: sua peça não foi localizada na área revelada.');
  const caps=raw.capabilities??{};
  const tokens=(Array.isArray(raw.tokens)?raw.tokens:[]).filter(t=>
    coordinate(t)&&canSee(m,t.x,t.y)&&str(t.id)&&t.hidden!==true&&t.revealed!==false&&t.visible!==false
  ).map(t=>({...point(t),id:t.id,name:str(t.name)?t.name:'Peça',pc:t.pc===true}));
  const actions=(Array.isArray(raw.actions)?raw.actions:[]).filter(a=>str(a?.id)&&str(a.name??a.label)&&a.hidden!==true)
    .map(a=>({id:a.id,name:a.name??a.label,requiresTarget:a.requiresTarget===true,
      // Não tentamos montar parâmetros de ações cujo formulário o mapa não conhece.
      allowed:a.allowed!==false&&a.enabled!==false&&a.requiresParams!==true,
      targetIds:Array.isArray(a.targetIds)?a.targetIds.filter(str):null}));
  const counter=v=>Number.isFinite(v)&&v>=0?v:null;
  const m2={...m,me:point(raw.me),tokenId:raw.me.tokenId,sessionId:str(raw.sessionId)?raw.sessionId:null,
    mapId:str(raw.mapId)?raw.mapId:null,turnId:str(raw.turnId)?raw.turnId:null,
    lastConfirmedRequestId:str(raw.lastConfirmedRequestId)?raw.lastConfirmedRequestId:null,
    combat:typeof raw.combat==='boolean'?raw.combat:null,myTurn:raw.myTurn===true,blocked:raw.blocked,
    capabilities:{height:caps.height===true&&int(raw.me.z),exploration:caps.exploration===true,
      endTurn:caps.endTurn===true,move:caps.move!==false,action:caps.action!==false},
    movement:{used:counter(raw.movement?.used),available:counter(raw.movement?.available)},tokens,actions};
  return m2;
}
export function context(m){return JSON.stringify([m.sessionId,m.mapId,m.tokenId,m.combat,m.combat?m.turnId:null]);}
export function permission(m,kind){
  if(!m?.sessionId) return 'A identificação da sessão da ponte não foi confirmada.';
  if(m.combat===null) return 'A fase da sessão não foi confirmada.';
  if(m.combat&&(!m.turnId||!m.myTurn))return 'Aguarde o seu turno.';
  if(kind==='endTurn')return m.combat&&m.capabilities.endTurn?'':'Encerramento do turno indisponível.';
  if(m.blocked!==false)return 'Movimento e ações sem liberação do mestre.';
  if(!m.combat&&!m.capabilities.exploration)return 'Exploração indisponível nesta ponte.';
  if(m.capabilities[kind]===false)return 'Este comando está indisponível nesta ponte.';
  return '';
}
export function step(m,from,direction){
  if(!Object.hasOwn(directions,direction))fail('Direção inválida.');
  if(!coordinate(from)||!canSee(m,from.x,from.y))fail('Origem fora da área revelada.');
  const [dx,dy,dz]=directions[direction];
  if(dz&&(!m.capabilities.height||!int(from.z)))fail('Altura indisponível nesta ponte.');
  const to={x:from.x+dx,y:from.y+dy,...(int(from.z)?{z:from.z+dz}:{})};
  if(!canSee(m,to.x,to.y)||('z' in to&&!int(to.z)))fail('Esta casa está fora da área revelada.');
  return {kind:'move',direction,from:point(from),to};
}
export function marker(m,id,targetId){
  const a=m.actions.find(a=>a.id===id&&a.allowed);
  if(!a)fail('Esta ação não está disponível.');
  if((a.requiresTarget&&!str(targetId)) || (targetId&&(!m.tokens.some(t=>t.id===targetId)||
    (a.targetIds&&!a.targetIds.includes(targetId)))))fail('Escolha um alvo revelado e autorizado.');
  return {kind:'action',id,name:a.name,...(targetId?{targetId}:{})};
}
