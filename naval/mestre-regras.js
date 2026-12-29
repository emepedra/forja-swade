(function(root,factory){const m=factory();if(typeof module==='object'&&module.exports)module.exports=m;else root.ForjaMestreRegras=m})(globalThis,function(){
'use strict';
// Contas do painel do mestre, sem tela e sem rede. Regras conferidas no documento do sistema da mesa.
const FIGHT=['shaken','distracted','vulnerable','stunned','entangled','bound'],LIMITS=['distracted','stunned','entangled','bound'];
const val=(R,card,id)=>R.read(card,id)||0;
// Um estado so por cartao: o que mais limita o personagem agora.
function status(R,card){
 const v=id=>val(R,card,id);
 return v('incapacitated')?['fora','Incapacitado']:v('stunned')?['alerta','Atordoado']:v('shaken')?['alerta','Abalado']:v('wounds')?['ruim','Ferido']:v('fatigue')?['alerta',v('fatigue')>1?'Exausto':'Fatigado']:['ok','Bem'];
}
const penalty=(R,card)=>Math.min(3,val(R,card,'wounds'))+val(R,card,'fatigue')+(LIMITS.some(id=>val(R,card,id))?2:0);
// Mudanca pronta para ForjaRecursos.apply. raises: 0 = so Abalado, 1 a 3 = ferimentos.
const damage=(R,raises)=>card=>{
 const hurt=raises||(val(R,card,'shaken')?1:0),over=val(R,card,'wounds')+hurt>card.maxWounds;
 return {add:hurt?{wounds:hurt}:{},set:{shaken:1,...(over?{incapacitated:1}:{})}};
};
// Uma hora: um nivel de fadiga e Pontos de Poder ate o maximo da ficha.
const rest=(R,mage)=>card=>{
 const now=R.read(card,'pp'),gain=mage&&now!==null?Math.min(mage.hour,mage.max-now):0;
 return {add:{...(val(R,card,'fatigue')?{fatigue:-1}:{}),...(gain>0?{pp:gain}:{})}};
};
const calm=()=>({set:Object.fromEntries(FIGHT.map(id=>[id,0]))});
// Contadores voltam pela diferenca, para nao apagar o que outra pessoa mudou depois. Condicao so volta se ninguem mexeu nela.
function undo(R,before,after){
 const diff=R.LIST.filter(r=>val(R,before,r.id)!==val(R,after,r.id));if(!diff.length)return null;
 return card=>{const add={},set={};for(const r of diff){const a=val(R,before,r.id),b=val(R,after,r.id);if(!r.flag)add[r.id]=a-b;else if(val(R,card,r.id)===b)set[r.id]=a}return {add,set}};
}
// Navio: o que o mestre preencheu vale; o resto vem dos provisorios, sempre marcado. Nada disso e gravado na sala.
function ship(M,P,s,players){
 const d=M.derive(s,players);if(!d.type)return null;
 const base=s.baseValue>=0?s.baseValue:P.N1.valor,room=d.emMax??P.N2.valor[d.type.id]??null;
 const cp=d.cpLimit??(d.crew<=P.N3.valor.zeroAte?0:Math.floor(d.cpMax*P.N3.valor.fracao));
 return {...d,cp,base,em:room,guess:{cp:d.cpLimit==null,base:s.baseValue<0,em:d.emMax==null&&room!=null,crew:d.type.id in P.N4.valor},
  crewText:d.crew>d.maxCrew?'Acima da lotação':d.crew>=d.idealMin?'Tripulação completa':d.crew>=1?'Tripulação reduzida':'Sem tripulação'};
}

// NPC preparado no site.
const ATTRS=['agility','smarts','spirit','strength','vigor'];
const plain=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
// "Lutar d8, Atirar d6+1" vira lista; bad guarda o que nao tem dado.
function skills(text,names){
 const list=[],bad=[],index={};for(const [pt,[id,en]] of Object.entries(names))for(const n of [pt,en])index[plain(n)]=[pt,id,en];
 for(const raw of String(text||'').split(/[,;\n]/).map(x=>x.trim()).filter(Boolean)){
  const m=raw.match(/^(.+?)\s*d(4|6|8|10|12)(?:\s*\+\s*(\d))?$/i);if(!m){bad.push(raw);continue}
  const known=index[plain(m[1])],mod=Number(m[3]||0);list.push({name:known?known[0]:m[1].trim(),id:known?.[1]||'',en:known?.[2]||m[1].trim(),die:Number(m[2]),mod});
 }
 return {list,bad};
}
function stats(npc,names){const {list}=skills(npc.skills,names),f=list.find(s=>s.id==='fighting');return {parry:2+(f?Math.floor((f.die+f.mod)/2):0),toughness:2+npc.attrs.vigor/2,pace:6}}
const describe=(npc,names)=>{const n=stats(npc,names);return 'Aparar '+n.parry+', Resistência '+n.toughness+(npc.skills?'. '+npc.skills:'')};
// Linha da ponte para mesa_pirata_npc.lua: P~npc~cena~nome da cena~quantidade~campos~pericias.
function line(id,npc,sceneId,scene,F){
 const n=stats(npc,F.SKILLS),fields=[['name','string',npc.name],['wildcard','number',npc.wild?1:0],...ATTRS.map(k=>[k,'dice','d'+npc.attrs[k]]),...Object.entries(n).map(([k,v])=>[k,'number',v])].map(([k,t,v])=>k+':'+t+':'+F.enc(v)).join(';');
 const list=skills(npc.skills,F.SKILLS).list.map(s=>[F.enc(s.en),'d'+s.die,s.mod,s.id?F.enc('reference.skills.'+s.id+F.BOOK):''].join(':')).join(';');
 return ['P',id,sceneId,F.enc(scene.name),npc.count,fields,list].join('~');
}
return {FIGHT,ATTRS,status,penalty,damage,rest,calm,undo,ship,skills,stats,describe,line};
});
