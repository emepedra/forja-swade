'use strict';
// Recibo de leitura, não uma nova engine. O FG relê o personagem e devolve seu
// retrato íntegro por partes. Não se confirma por escrita no Firebase nem pelo hash isolado.
const {randomBytes}=require('node:crypto');
const id32=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s);
function verification({sheets,photos,binding,live,emit,now=Date.now}){
 let sessionId='',last=0;const pending=new Map();
 function reset(){sessionId='';last=0;pending.clear()}
 function beat(){if(!sessionId||now()-last>=15000){reset();sessionId=randomBytes(16).toString('hex')}last=now();return sessionId}
 function current(q){
  const b=binding(q.sheet),rows=sheets().filter(s=>s.ficha===q.characterId),photo=photos(q.sheet);
  return live()&&last&&now()-last<15000&&q.sessionId===sessionId&&rows.length===1&&rows[0].id===q.sheet&&
   b?.link===q.link&&b.uid===q.uid&&rows[0].link===q.link&&rows[0].hash===q.hash&&photo?.hash===q.hash;
 }
 function submit(q){
  if(!q||Object.keys(q).sort().join(',')!=='characterId,digest,hash,id,link,sessionId,sheet,uid'||![q.id,q.characterId,q.sessionId].every(id32)||typeof q.digest!=='string'||!/^[a-f0-9]{64}$/.test(q.digest)||!current(q))return false;
  const old=pending.get(q.sheet);if(old?.q.id===q.id&&old.q.digest===q.digest&&old.q.hash===q.hash&&now()-old.at<10000)return true;
  pending.set(q.sheet,{q:{...q},nonce:randomBytes(16).toString('hex'),photo:photos(q.sheet).text,at:now(),parts:[]});return true;
 }
 function commands(){
  const out=[];for(const [id,p] of pending){if(!current(p.q)||now()-p.at>15000){pending.delete(id);continue}
   if(!p.sent){p.sent=true;out.push(['K',id,p.q.link,p.q.characterId,p.nonce].join('~'))}}
  return out;
 }
 function part({sheet,nonce,hash,index,total,data}){
  const p=pending.get(sheet);if(!p?.sent||!current(p.q)||now()-p.at>15000||p.nonce!==nonce||p.q.hash!==hash)return false;
  if(!Number.isInteger(total)||total<1||total>200||!Number.isInteger(index)||index<1||index>total||typeof data!=='string'||data.length>4000||p.total&&p.total!==total)return false;
  p.total=total;p.parts[index-1]=data;
  if(p.parts.filter(x=>typeof x==='string').length===total){pending.delete(sheet);if(p.parts.join('')!==p.photo)return false;emit(p.q)}
  return true;
 }
 return {reset,beat,submit,commands,part,matches:id=>!!sessionId&&sessionId===id&&now()-last<15000};
}
module.exports={verification};
