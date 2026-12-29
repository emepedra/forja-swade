globalThis.MovimentoRegras=(()=>{
 'use strict';
 const has=(list,id)=>Array.isArray(list)?list.includes(id):!!list?.[id];
 const edge=(s,id)=>has(s.edges,id)||has(s.r?.edges,id);
 function pace(s={}){
  const value=s.pace??s.derived?.pace;
  if(Number.isFinite(value))return Math.max(0,Math.floor(value));
  const hind=id=>s.hinds?.[id]||s.r?.hinds?.[id]||has(s.hindrances,id);
  return Math.max(0,6+(s.r?.pace||0)+(edge(s,'ligeiro')?2:0)
   -(hind('manco')?2:0)-(hind('idoso')?1:0)-(hind('obeso')?1:0)-Number(hind('lento')));
 }
 function createTurnMovement(sheet={},turn,previous){
  if(previous&&turn===previous.turn)return previous;
  const base=pace(sheet);
  return {turn,pace:base,remaining:base,runDie:edge(sheet,'ligeiro')?8:6,run:0,
   runningPenalty:0,prone:!!(sheet.prone??sheet.play?.prone),history:[]};
 }
 function rollRun(state,random=Math.random){
  if(state.run)return state;
  const result=random();
  if(!(result>=0&&result<1))return state;
  const run=1+Math.floor(result*state.runDie);
  return {...state,run,runningPenalty:-2,remaining:state.remaining+run};
 }
 function applyStep(state,cost=1){
  if(!Number.isSafeInteger(cost)||cost<=0||cost>state.remaining)return state;
  return {...state,remaining:state.remaining-cost,history:[...state.history,cost]};
 }
 function standUp(state){
  return state.prone&&state.remaining>=2?{...state,remaining:state.remaining-2,prone:false}:state;
 }
 function undoStep(state){
  const cost=state.history.at(-1);
  return cost?{...state,remaining:state.remaining+cost,history:state.history.slice(0,-1)}:state;
 }
 const key=p=>p.gx+','+p.gy;
 const adjacent=(a,b)=>Math.max(Math.abs(a.gx-b.gx),Math.abs(a.gy-b.gy))<=1;
 function board({width,height,grid,map,me,tokens=[],remaining,difficult,crawl,sheet={}}){
  if(!me||![width,height,grid].every(v=>Number.isFinite(v)&&v>0)||
     !Number.isSafeInteger(remaining)||remaining<0)return null;
  const inside=p=>p&&Number.isSafeInteger(p.gx)&&Number.isSafeInteger(p.gy)
   &&p.gx>=0&&p.gy>=0&&(p.gx+1)*grid<=width&&(p.gy+1)*grid<=height;
  const cell=t=>({gx:Math.floor(t.x/grid),gy:Math.floor(t.y/grid)});
  const placed=t=>t&&Number.isFinite(t.x)&&Number.isFinite(t.y)&&(!t.map||t.map===(map??me.map));
  if(!placed(me)||!inside(cell(me)))return null;
  const enemies=tokens.filter(t=>placed(t)&&t!==me&&!t.pc&&t.visible!==false).map(cell).filter(inside);
  const blocked=new Set(enemies.map(key));
  const safe=edge(sheet,'retirada')||edge(sheet,'retirada-aprimorada');
  const leaving=(a,b)=>!safe&&enemies.some(e=>adjacent(e,a)&&!adjacent(e,b));
  return {start:cell(me),step:difficult||crawl?2:1,leaving,valid:p=>inside(p)&&!blocked.has(key(p))};
 }
 // Busca em largura nas oito direções. Cada casa custa o mesmo neste trecho.
 function search(b,start,budget,goal){
  const queue=[{p:start,cost:0}],seen=new Set([key(start)]);
  for(const node of queue){
   const {p,cost}=node;
   if(goal&&key(p)===key(goal))return node;
   if(cost+b.step>budget)continue;
   const next=[];
   for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
    const q={gx:p.gx+dx,gy:p.gy+dy};
    if(!b.valid(q)||seen.has(key(q)))continue;
    seen.add(key(q));
    next.push(q);
   }
   // Entre caminhos de mesmo custo, favoreça a direção do destino.
   if(goal){
    const dist=q=>(goal.gx-q.gx)**2+(goal.gy-q.gy)**2;
    next.sort((a,b)=>dist(a)-dist(b));
   }
   for(const q of next)queue.push({p:q,cost:cost+b.step,parent:node});
  }
  return goal?null:queue.slice(1).map(n=>n.p);
 }
 function reachableCells(options){
  const b=board(options);
  return b?search(b,b.start,options.remaining):[];
 }
 function planPath(options,waypoints){
  const b=board(options);
  if(!b||!Array.isArray(waypoints)||!waypoints.length)return null;
  const cells=[];
  let from=b.start,cost=0,warning=false;
  for(const goal of waypoints){
   if(!b.valid(goal)||key(goal)===key(from))return null;
   let node=search(b,from,options.remaining-cost,goal);
   if(!node)return null;
   cost+=node.cost;
   const segment=[];
   while(node.parent){
    segment.push(node.p);
    warning=warning||b.leaving(node.parent.p,node.p);
    node=node.parent;
   }
   cells.push(...segment.reverse());
   from=goal;
  }
  return {cells,cost,warning,x:(from.gx+0.5)*options.grid,y:(from.gy+0.5)*options.grid};
 }
 return {pace,createTurnMovement,applyStep,rollRun,standUp,undoStep,reachableCells,planPath};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=globalThis.MovimentoRegras;
