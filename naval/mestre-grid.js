/* Distribuição explícita dos cartões do mestre. Não contém dados de personagem. */
(function(root,f){const m=f();if(typeof module==='object'&&module.exports)module.exports=m;else root.ForjaMestreGrid=m})(globalThis,function(){
'use strict';
const columns=width=>width>=1720?4:width>=1380?3:width>520?2:1;
function layout(ids,expanded,anchor,cols){
 const slots=new Map(),used=new Set(),base=i=>({row:Math.floor(i/cols),col:i%cols,cols});
 const put=(id,row,col,span=1)=>{slots.set(id,{row,col,span,cols});for(let k=col;k<col+span;k++)used.add(row+':'+k)};
 const i=ids.indexOf(expanded);
 if(i>=0){
  const a=anchor?.cols===cols?anchor:base(i),span=Math.min(2,cols);
  const row=Math.max(0,Math.min(a.row,Math.floor((ids.length-1)/cols)));
  const col=Math.max(0,Math.min(a.col,cols-span));put(expanded,row,col,span);
 }
 for(let j=0;j<ids.length;j++){
  const id=ids[j];if(id===expanded)continue;
  let {row,col}=base(j);const active=slots.get(expanded);
  if(active&&row===active.row&&used.has(row+':'+col)){row++;col=0}
  while(used.has(row+':'+col)){col++;if(col>=cols){col=0;row++}}
  put(id,row,col);
 }
 return slots;
}
function create(root,{width=()=>globalThis.innerWidth,reduced=()=>globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches}={}){
 let anchor=null,slots=new Map(),open='',cols=0,before=null;
 const grid=()=>root.querySelector('.ms-mesa');
 const cards=()=>[...grid()?.querySelectorAll(':scope > .ms-pc')||[]];
 const id=c=>c.querySelector('.ms-topo[data-ms="abre"]')?.dataset.id||'';
 function capture(next){
  if(!grid()){before=null;anchor=null;return}
  before=new Map(cards().map(c=>[id(c),c.getBoundingClientRect()]));
  anchor=next?slots.get(next)||null:null;
 }
 function render(next){
  const box=grid();if(!box){slots=new Map();return}
  const n=columns(width()),list=cards().map(id).filter(Boolean);
  if(cols!==n)anchor=null;cols=n;
  if(next!==open&&!before)anchor=null;
  open=list.includes(next)?next:'';
  if(!open)anchor=null;
  slots=layout(list,open,anchor,cols);
  box.style.setProperty('--ms-grid-cols',cols);
  const decoration=globalThis.getComputedStyle?.(box,'::before').content;const offset=decoration&&decoration!=='none'&&decoration!=='normal'?1:0;
  for(const c of cards()){
   const s=slots.get(id(c));if(!s)continue;
   c.style.setProperty('--ms-grid-column',(s.col+1)+' / span '+s.span);
   c.style.setProperty('--ms-grid-row',s.row+1+offset);
  }
 }
 function animate(){
  const old=before;before=null;if(!old||reduced())return;
  for(const c of cards()){
   const a=old.get(id(c));if(!a||!c.animate)continue;
   const b=c.getBoundingClientRect();if(!b.width||!b.height)continue;
   const dx=a.left-b.left,dy=a.top-b.top,sx=a.width/b.width,sy=a.height/b.height;
   if(Math.abs(dx)<.5&&Math.abs(dy)<.5&&Math.abs(sx-1)<.01&&Math.abs(sy-1)<.01)continue;
   c.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+sx+','+sy+')'},{transform:'none'}],{duration:250,easing:'cubic-bezier(.22,.72,.24,1)',fill:'none'});
  }
 }
 function resize(){if(grid()&&cols!==columns(width())){before=null;anchor=null;render(open)}}
 function clear(){anchor=null;slots=new Map();open='';cols=0;before=null}
 return {capture,render,animate,resize,clear};
}
return {columns,layout,create};
});
