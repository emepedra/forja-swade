(function(root,factory){const m=factory();if(typeof module==='object'&&module.exports)module.exports=m;else root.ForjaAcao=m})(globalThis,function(){
'use strict';
// Modo acao, sem tela e sem rede: le o combate que a extensao manda e confere os pedidos dos jogadores.
const PATH=/^[\w.-]{1,120}$/,NODE=/^[\w-]{1,64}$/;
const KINDS={w:'Ataques',p:'Poderes',s:'Perícias',a:'Atributos',d:'Dano',b:'Benes',e:'Equipar',g:'Guardar',o:'Absorção',k:'Defesa',h:'Defesa',i:'Defesa',t:'Turno',j:'Pontos de Poder'};
const ANSWERS={turno:'Seu personagem não pode passar ou aguardar neste turno. Confira no Fantasy Grounds.',fora:'Este personagem saiu do rastreador de combate.',alvo:'Este alvo não está mais no combate.',acao:'Esta ação não está mais disponível no Fantasy Grounds.',perdida:'O Fantasy Grounds não respondeu a tempo. Confira no computador antes de repetir.',erro:'O Fantasy Grounds deu erro nesta ação. Confira no computador antes de repetir.'};
// target: caminho no rastreador, "x" para ficar sem alvo, "-" para nao mexer. kind "-" so troca o alvo.
const SPECIAL=['b','e','g','o','k','h','i','t','j'];
const optionalOutside=q=>['a','s'].includes(q.kind)&&q.target==='x'||['b','j'].includes(q.kind)&&q.target==='-';
const specialItem=(k,v)=>typeof v==='string'&&(k==='b'?/^(spend|r[a-f0-9]{8})$/.test(v):k==='t'?/^(pass|hold)-[1-9][0-9]{0,2}$/.test(v):k==='j'?/^[sr]-[\w-]{1,62}$/.test(v):k==='o'?PATH.test(v):['e','g'].includes(k)?NODE.test(v):v==='self');
const valid=q=>!!q&&/^[a-f0-9]{8}$/.test(q.id)&&typeof q.target==='string'&&PATH.test(q.target)&&(SPECIAL.includes(q.kind)?q.target==='-'&&specialItem(q.kind,q.item):q.kind==='-'?q.item==='-'&&q.target!=='-':q.kind==='d'?PATH.test(q.item):Object.hasOwn(KINDS,q.kind)&&NODE.test(q.item));
// Linhas de mesa_pirata_acao.lua. dec desfaz o =XX do texto.
function read(text,dec){
 const scene={round:0,list:[]},sheets={},sheet=id=>sheets[id]??={targets:[],acts:[],hits:[]};
 for(const row of String(text||'').split(',')){const c=row.split('~');
  if(c[0]==='R')scene.round=Math.max(0,Math.min(999,parseInt(c[1])||0));
  else if(c[0]==='C'&&PATH.test(c[1])&&scene.list.length<60)scene.list.push({id:c[1],name:dec(c[2]||'').slice(0,80)||'Desconhecido',pc:c[3]==='pc',side:{friend:'aliado',foe:'inimigo'}[c[4]]||'neutro',turn:c[5]==='1',sheet:c[6]||''});
  else if(c[0]==='T'&&PATH.test(c[2]))sheet(c[1]).targets.push(c[2]);
  else if(c[0]==='A'&&KINDS[c[2]]&&(SPECIAL.includes(c[2])?c[2]==='t'&&c[3]==='status'||specialItem(c[2],c[3]):NODE.test(c[3]))&&sheet(c[1]).acts.length<150)sheet(c[1]).acts.push({kind:c[2],item:c[3],name:dec(c[4]||'').slice(0,80)||'Sem nome',key:dec(c[5]||'').slice(0,120),note:dec(c[6]||'').slice(0,60)});
  else if(c[0]==='D'&&PATH.test(c[2])&&sheet(c[1]).hits.length<20)sheet(c[1]).hits.push({item:c[2],name:dec(c[3]||'').slice(0,80)||'Ataque',target:c[4],raise:c[5]==='1'});
 }
 return {scene,sheets};
}
// Custo do campo nativo powerlist.<id>.powerpoints. Zero é um valor, ausência não é zero.
function powerCostLabel(raw){
 const value=(typeof raw==='string'||typeof raw==='number'?String(raw):'').trim().replace(/\s+/g,' ');
 if(!value||/^(?:PP|Pontos de Poder|[-–—?]+|n\/?a|n\/?d|nil|undefined|null|nan|não informado|desconhecido)$/i.test(value))return 'Custo não informado';
 const number=value.match(/^(\d+(?:\s*(?:[-–/+]\s*\d+))*\+?)(?:\s*PP)?$/i);
 if(number)return number[1].replace(/\s+/g,'')+' PP';
 // Custos especiais escritos no FG não são convertidos em números do catálogo.
 return 'Custo: '+value;
}
return {KINDS,ANSWERS,valid,read,optionalOutside,SPECIAL,powerCostLabel};
});
