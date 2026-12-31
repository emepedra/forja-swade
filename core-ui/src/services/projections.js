import {sheetCodec,resources,rulesAction,shipModel} from './domain.js';

export const values=o=>Object.values(o||{});
export const validId=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s);
export const validProfile=s=>typeof s==='string'&&/^mp-link-[a-f0-9]{32}$/.test(s);
export const stable=v=>Array.isArray(v)?'['+v.map(stable).join(',')+']':v!==null&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}':JSON.stringify(v);
export async function digest(fields){
 // RTDB pode devolver um grupo de chaves numéricas como array esparso (ex.: advanceLog/1).
 const asTree=v=>v!==null&&typeof v==='object'?Object.fromEntries(Object.entries(v).filter(([,x])=>x!=null).map(([k,x])=>[k,asTree(x)])):v;
 const bytes=new TextEncoder().encode(stable(asTree(fields))),hash=await crypto.subtle.digest('SHA-256',bytes);
 return [...new Uint8Array(hash)].map(n=>n.toString(16).padStart(2,'0')).join('');
}
export const guid=()=>crypto.randomUUID().replaceAll('-','');
export function unpack(tree){return tree?sheetCodec.unflatten(sheetCodec.fromTree(tree),{}):null}
export const infoResources=card=>resources.LIST.filter(r=>resources.read(card,r.id)!=null).map(r=>({kind:r.id,label:r.name,value:resources.read(card,r.id),max:r.id==='wounds'?card.maxWounds:r.max,editable:false}));
export function actions(state,scene,uid){
 const combat=values(scene?.list),actor=combat.find(c=>c.uid===uid),visible=new Set(combat.map(c=>c.id));
 const acts=values(state?.acts).filter(a=>a&&a.kind!=='t'&&rulesAction.valid({id:'aaaaaaaa',target:'-',...a})&&(actor||['a','s','b','j'].includes(a.kind)));
 const hits=values(state?.hits).filter(h=>actor&&visible.has(h?.target)).map(h=>({...h,kind:'d'}));
 return [...acts,...hits].map(a=>({id:a.kind+':'+a.item,label:a.name||a.item,enabled:true,kind:a.kind,item:a.item,targets:actor&&!rulesAction.SPECIAL.includes(a.kind)&&a.kind!=='d'?combat.map(c=>({id:c.id,label:c.name})):[]}));
}
export function projectShip(id,s,players){
 if(!s)return {id:null,eligibleShips:[],crew:[],roles:[],requests:[],actions:[],capabilities:{}};
 const maxHull=shipModel.derive(s,players||{}).woundsMax??null;
 const crew=Object.entries(s.npcs||{}).map(([id,n])=>({id,name:n.name,kind:'npc',role:n.role}));
 return {id,name:s.name,description:s.description||'',portrait:typeof s.portrait==='string'&&/^forjaNaval\/[a-f0-9]{32}\/[a-f0-9]{32}\.jpg$/.test(s.portrait)?s.portrait:null,membershipKnown:false,hull:Number.isFinite(maxHull)&&Number.isFinite(s.wounds)?Math.max(0,maxHull-s.wounds):null,maxHull,commonCrew:s.commonCrew,crew,
 roles:[],
 eligibleShips:[],requests:[],actions:[],capabilities:{requestShip:false,selectRole:false,navalAction:false}};
}
export const profileOperations=(active)=>active?[{id:'resetPin',label:'Remover PIN'},{id:'rename',label:'Renomear',fields:[{id:'name',label:'Novo nome',type:'text'}]},{id:'revoke',label:'Revogar acesso'}]:[{id:'deleteRevoked',label:'Apagar perfil revogado'}];
