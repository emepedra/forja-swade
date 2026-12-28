'use strict';
const base='http://127.0.0.1:47841/movimento';
async function call(route,body){
 const r=await fetch(base+route,{method:body?'POST':'GET',headers:{'X-MP-POC':'movimento-v1','Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const json=await r.json();if(!r.ok)throw Error(json.error||r.statusText);return json;
}
(async()=>{
 const [op,ct,map,x,y,reference]=process.argv.slice(2);
 const s=await call('/status');
 if(!op||op==='status'){console.log(JSON.stringify(s,null,2));return}
 if(!s.online)throw Error('FG offline: /ponte on');
 if(!['move','place','measure'].includes(op))throw Error('Uso: status | move CT MAP X Y [REF_CT] | place CT MAP X Y [REF_CT] | measure CT MAP REF_CT');
 const t=s.tokens.find(v=>v.ct===ct&&v.pc);if(!t)throw Error('PJ não está no rastreador visível');
 const q={op,ct,map};if(op==='measure')q.reference=x;else{q.x=Number(x);q.y=Number(y);if(reference)q.reference=reference}
 if(op==='move')Object.assign(q,{tokenId:t.tokenId,fromX:t.x,fromY:t.y});
 if(op!=='measure'&&process.env.MP_CONFIRM!=='1')throw Error('Confirme CT/mapa/destino: defina MP_CONFIRM=1 somente na campanha de teste');
 const sent=await call('/command',q);console.log('Pedido: '+sent.id);
 for(let i=0;i<28;i++){await new Promise(r=>setTimeout(r,500));const status=await call('/status');if(status.last?.id===sent.id){console.log(JSON.stringify(status.last,null,2));return}}
 throw Error('Sem confirmação; veja status e o Fantasy Grounds antes de repetir.');
})().catch(e=>{console.error(e.message);process.exitCode=1});
