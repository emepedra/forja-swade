(function(root,factory){const m=factory();if(typeof module==='object'&&module.exports)module.exports=m;else root.ForjaNavalModel=m})(globalThis,function(){
'use strict';
const int=(x,min,max,otherwise=0)=>Number.isInteger(x)&&x>=min&&x<=max?x:otherwise;
function createModel(c){
 const shipMap=Object.fromEntries(c.ships.map(s=>[s.id,s])),upgradeMap=Object.fromEntries(c.upgrades.map(u=>[u.id,u])),npcMap=Object.fromEntries(c.specialists.map(u=>[u.id,u]));
 function initial(type=''){let t=shipMap[type];return {schema:1,type:t?type:'',name:'',description:'',portrait:'',commonCrew:0,minOperational:-1,baseValue:-1,emOverride:-1,wounds:0,cp:t?.cp??0,morale:3,ignoredWounds:0,cannon:'',economyMode:'sum',manualWealth:6,upgrades:{},npcs:{},repairNotes:'',repairType:'porto'} }
 function derive(s,players={}){
  let t=shipMap[s.type],u=s.upgrades||{},npcs=Object.values(s.npcs||{}),pcs=Object.values(players||{});
  const count=id=>int(u[id],0,999),wealth=s.economyMode==='manual'?int(s.manualWealth,0,1000):pcs.reduce((a,p)=>a+int(p.wealth,0,12),0);
  if(!t)return {crew:pcs.length+npcs.length+int(s.commonCrew,0,10000),wealth,emMax:null,emUsed:0,upgradePrice:null,rate:0,cpLimit:null,woundsMax:0,crewState:'selecione'};
  let emMax=s.emOverride>=0?s.emOverride:t.em,emUsed=0,pct=0,rate=t.rateMin;
  for(let [id,v] of Object.entries(u)){let x=upgradeMap[id];if(x){let q=int(v,0,999);emUsed+=x.em*q;pct+=x.percent*q;if(x.from!==undefined&&q)rate++}}
  let cannon=c.cannons.find(x=>x.id===s.cannon);if(cannon)pct+=cannon.percent*rate;
  let maxCrew=Math.floor(t.maxCrew*(count('alojamentos-ampliados')?1.2:1)),crew=int(s.commonCrew,0,10000)+npcs.length+pcs.length,
  idealMin=t.idealMin,operationalMin=s.minOperational>=0&&s.minOperational<=idealMin?s.minOperational:null,
  cpMax=t.cp+count('alojamentos-ampliados'),crewState=crew>maxCrew?'excedido':crew>=idealMin?'ideal':operationalMin==null?'indefinido':crew>=operationalMin?'reduzido':'insuficiente',
  cpLimit=s.morale===0?0:crew>=idealMin?cpMax:operationalMin==null?null:crew>=operationalMin?Math.floor(cpMax/2):0;
  let cargoLevels=['Muito baixa','Baixa','Média','Boa','Grande','Enorme'],cargoIdx=cargoLevels.indexOf(t.cargo),cargo=cargoIdx<0?t.cargo:cargoLevels[Math.min(cargoLevels.length-1,cargoIdx+count('porao-ampliado'))];
  // Cargo category sequence has not been defined in the Doc; keep its base value and show addition separately.
  return {type:t,wealth,crew,idealMin,maxCrew,operationalMin,crewState,cpMax,cpLimit,emMax,emUsed,rate,pct,upgradePrice:s.baseValue>=0?Math.round(s.baseValue*pct)/100:null,woundsMax:t.wounds+count('estrutura-reforcada'),toughness:t.toughness+count('casco-reforcado')+count('blindagem-adicional'),armor:t.armor+count('blindagem-adicional'),move:t.move+5*count('velas-aprimoradas'),cargo:t.cargo,cargoBonus:count('porao-ampliado'),specialistShare:npcs.reduce((a,n)=>a+(npcMap[n.specialty]?.share||0),0),cannon};
 }
 function canAdd(s,id){let x=upgradeMap[id],t=shipMap[s.type],d=derive(s);if(!x||!t)return false;let u=s.upgrades||{},q=u[id]||0;if(q>=x.max||(x.only&&!x.only.includes(t.id))||x.excluded?.includes(t.id)||x.exclusive&&u[x.exclusive])return false;if(x.from!==undefined&&(d.rate!==x.from||x.to>t.rateMax))return false;return d.emMax!=null&&d.emUsed+x.em<=d.emMax}
 function addUpgrade(s,id){if(!canAdd(s,id))return false;s.upgrades={...s.upgrades,[id]:(s.upgrades?.[id]||0)+1};return true}
 function removeUpgrade(s,id){let q=s.upgrades?.[id]||0,x=upgradeMap[id];if(!q||!x)return false;if(x.from!==undefined&&derive(s).rate!==x.to)return false;if(q>1)s.upgrades[id]=q-1;else delete s.upgrades[id];return true}
 function adjust(s,key,delta,players={}){if(!Number.isInteger(delta))return false;let d=derive(s,players),bounds={wounds:d.woundsMax,cp:d.cpLimit??d.cpMax??0,morale:3,ignoredWounds:s.wounds,commonCrew:10000};if(!Object.hasOwn(bounds,key))return false;let v=(s[key]||0)+delta;if(v<0||v>bounds[key]&&delta>0)return false;s[key]=v;return true}
 function changeType(s,id){if(!shipMap[id])return false;let n=initial(id);Object.assign(n,{name:s.name,description:s.description,portrait:s.portrait,commonCrew:s.commonCrew,npcs:s.npcs||{},economyMode:s.economyMode,manualWealth:s.manualWealth,repairNotes:s.repairNotes});Object.assign(s,n);return true}
 function setField(s,k,v,players={}){let d=derive(s,players);
  if(['name','description','repairNotes'].includes(k)){if(typeof v!=='string'||v.length>(k==='name'?80:2500))return false}
  else if(k==='minOperational'){if(!Number.isInteger(v)||v< -1||v>(d.idealMin||0))return false}
  else if(['baseValue','emOverride'].includes(k)){if(!Number.isInteger(v)||v< -1||v>(k==='emOverride'?1000:1000000000))return false}
  else if(k==='manualWealth'){if(!Number.isInteger(v)||v<0||v>1000)return false}
  else if(k==='economyMode'){if(!['sum','manual'].includes(v))return false}
  else if(k==='repairType'){if(!c.repairs.some(x=>x.id===v))return false}
  else if(k==='cannon'){if(v&&!c.cannons.some(x=>x.id===v))return false}
  else if(k==='portrait'){if(typeof v!=='string'||v.length>2000)return false}
  else return false;s[k]=v;return true
 }
 function serializePlayer(p){let maxWounds=int(p.maxWounds,1,8,3);return {name:String(p.name||'').slice(0,80),wealth:int(p.wealth,0,12),wounds:int(p.wounds,0,maxWounds),maxWounds,portrait:String(p.portrait||'').slice(0,2000)}}
 return {initial,derive,canAdd,addUpgrade,removeUpgrade,adjust,changeType,setField,serializePlayer,shipMap,upgradeMap,npcMap,c};
}
return {createModel};
});
