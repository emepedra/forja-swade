import React from 'react';
import { canSee } from './map.mjs';
const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
export function place(p){return '('+p.x+', '+p.y+(p.z===undefined?'':'; altura '+p.z)+')';}

export default function MapBoard({map,plan}){
  // Recorte limitado mantém cada casa legível no celular sem criar milhares de nós para mapas grandes.
  const trail=plan.filter(s=>s.kind==='move').map(s=>s.to),center=trail.at(-1)??map.me;
  const cols=Math.min(9,map.width),rows=Math.min(9,map.height);
  const x0=clamp(center.x-Math.floor(cols/2),0,map.width-cols),y0=clamp(center.y-Math.floor(rows/2),0,map.height-rows);
  let cells=[];
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const x=x0+i,y=y0+j,shown=canSee(map,x,y);
    const mine=shown&&x===map.me.x&&y===map.me.y;
    const guests=shown&&map.tokens.some(t=>t.id!==map.tokenId&&t.x===x&&t.y===y);
    const planned=shown&&trail.some(p=>p.x===x&&p.y===y);
    cells.push(<g key={i+','+j}>
      <rect x={i*28+1} y={j*28+1} width="26" height="26" rx="2" fill={shown?'none':'#737373'} stroke="currentColor" strokeOpacity=".38"/>
      {(mine||guests||planned)&&<text x={i*28+14} y={j*28+19} textAnchor="middle" fontSize="15" fill="currentColor">
        {mine?'●':guests?'◆':'·'}</text>}
    </g>);
  }
  return <figure style={{margin:0}}>
    <svg role="img" aria-label="Grade revelada; posições e rota descritas abaixo" viewBox={'0 0 '+cols*28+' '+rows*28}
      style={{display:'block',width:'100%',maxWidth:Math.min(cols*38,342),height:'auto'}}>{cells}</svg>
    <figcaption>● Você &nbsp; ◆ Outra peça &nbsp; · Rota planejada</figcaption>
    <p>Você está em {place(map.me)}.{trail.length>0&&<> Destino planejado: {place(center)}.</>}</p>
    {map.tokens.some(t=>t.id!==map.tokenId)&&<details><summary>Peças reveladas</summary><ul>
      {map.tokens.filter(t=>t.id!==map.tokenId).map(t=><li key={t.id}>{t.name}: {place(t)}</li>)}</ul></details>}
  </figure>;
}
