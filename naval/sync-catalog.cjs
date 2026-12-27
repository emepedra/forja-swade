const fs=require('node:fs'),crypto=require('node:crypto');
const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const required=(v,label)=>{if(v==null||v==='')throw Error('Ausente: '+label);return v};
const num=(v,label)=>{if(!/^\d+$/.test(String(v)))throw Error('Número inválido: '+label+' = '+v);return +v};
const names=['Escuna','Brig','Navio Pirata','Fragata','Galeão','Nau'];
const groupNames=['Artilharia','Estrutura','Navegação','Tripulação','Abordagem','Utilidade'];
function parse(input){
 const a=(Array.isArray(input)?input:input.paragraphs).map(x=>String(x.text??x).trim()).filter(Boolean);
 const idx=(s,from=0)=>{let n=a.indexOf(s,from);if(n<0)throw Error('Ausente: '+s);return n};
 let section=idx('Estatísticas dos Navios'),end=a.indexOf('Combates Navais',section),m=idx('MELHORIAS NAVAIS'),pt=idx('Tabela de Preços — Melhorias Navais',m);
 if(end<0)end=m;
 let start=idx('CdT Máxima',m)+1, shipLimits={};
 while(start<pt&&!groupNames.includes(a[start])){let [nm,em,min,max]=a.slice(start,start+4);if(!names.includes(nm))throw Error('Tabela EM: '+nm);shipLimits[nm]={em:num(em,'EM'),rateMin:num(min,'CdT inicial'),rateMax:num(max,'CdT máxima')};start+=4}
 let ships=names.map((nm,i)=>{
 const b=idx(nm,section),e=i===names.length-1?end:idx(names[i+1],b+1);
 const lines=a.slice(b+1,e), get=k=>required(lines.find(x=>x.startsWith(k+':'))?.slice(k.length+1).trim(),nm+' '+k);
 const range=(s,label)=>{let v=s.match(/^(\d+)\s*[-–—]\s*(\d+)$/);if(!v)throw Error('Faixa inválida: '+label);return [+v[1],+v[2]]};
 let [idealMin,maxCrew]=range(get('Tripulação'),nm),[rateMin,rateMax]=range(get('Artilharia naval'),nm),t=get('Toughness').match(/^(\d+)\s*\((\d+)\)$/);
 if(!t||idealMin>maxCrew||rateMin>rateMax)throw Error('Estatística inválida: '+nm);
 const lim=shipLimits[nm];if(lim&&(lim.rateMin!==rateMin||lim.rateMax!==rateMax))throw Error('CdT divergente: '+nm);
 return {id:slug(nm),name:nm,role:get('Função'),idealMin,maxCrew,cp:num(get('CP'),nm+' CP'),toughness:+t[1],armor:+t[2],wounds:num(get('Ferimentos'),'Ferimentos'),move:num(get('Deslocamento'),'Deslocamento'),rateMin,rateMax,em:lim?.em??null,cargo:get('Carga')};
 });
 let effects={};for(let i=start;i<pt;i++){if(a[i]==='Melhoria'&&a[i+1]==='EM'&&a[i+2]==='Efeito'){for(let j=i+3;j+2<pt&&/^\d+$/.test(a[j+1]);j+=3)effects[slug(a[j])]={em:+a[j+1],effect:a[j+2]}}}
 let prices=idx('Preço',pt)+1,cat='',upgrades=[],cannons=[];
 for(let i=prices;i<a.length;){if(groupNames.includes(a[i])){cat=a[i++];continue}let [name,em,pct]=a.slice(i,i+3);let p=String(pct??'').match(/^(\d+)%/);if(!p||!cat)throw Error('Tabela de preço incompleta: '+name);let id=slug(name),v={id,name,category:cat,em:num(em,'EM '+name),percent:+p[1]};
 if(/^Ampliação CdT/.test(name)){let z=name.match(/(\d+)\s*→\s*(\d+)/);if(!z)throw Error('Ampliação CdT inválida');Object.assign(v,{from:+z[1],to:+z[2],effect:'CdT +1',max:1});upgrades.push(v)}
 else if(/^Canhões (Pequenos|Padrão|de Elite)$/.test(name)){let type=name.includes('Pequenos')?'Pequeno':name.includes('Padrão')?'Padrão':'Elite';let j=idx(type,m);cannons.push({...v,damage:a[j+1],ap:num(a[j+2],'PA')})}
 else {let x=required(effects[id],'efeito '+name);if(x.em!==v.em)throw Error('EM divergente '+name);Object.assign(v,x,{max:id==='blindagem-adicional'?2:id==='compartimento-especial'?999:1});if(['canhoes-frontais','canhoes-traseiros'].includes(id))v.excluded=['escuna'];if(['morteiro','bateria-de-morteiros'].includes(id)){v.only=['galeao'];v.exclusive=id==='morteiro'?'bateria-de-morteiros':'morteiro'}if(id==='estrutura-reforcada')v.only=['fragata','galeao'];upgrades.push(v)}
 i+=3;}
 if(upgrades.length<17||cannons.length!==3)throw Error('Tabela de preços incompleta');
 const ss=idx('Parte do Saque',idx('Tripulantes Especiais'))+1;let se=idx('Reparos de Emergência',ss);let stop=a.lastIndexOf('Reparos',se);let recruit=a.indexOf('Recrutamento e Saque',ss);se=recruit>=0?recruit:stop;let specialists=[];
 for(let i=ss;i<se;){let name=a[i++],role=a[i++];if(!name||!role)throw Error('NPC incompleto');let max=1;if(/^\(Pode haver/.test(a[i])){max=2;i++}let effect=a[i++],cost=a[i++],share=a[i++];if(!/^\$[\d.]+$/.test(cost)||!/^\d+%$/.test(share))throw Error('NPC tabela inválida: '+name);specialists.push({id:slug(name),name,role,effect,cost:+cost.replace(/\D/g,''),share:parseInt(share),max})}
 if(specialists.length<1)throw Error('NPC ausente');
 const repairs=[{id:'emergencia',name:'Emergência',hours:null,modifier:-2,price:0,note:'Ignora penalidades temporariamente; não recupera ferimentos.'},{id:'porto',name:'Porto',hours:4,modifier:0,price:500,note:'Custo e tempo por ferimento. Registre o resultado manualmente.'},{id:'alto-mar',name:'Alto-mar',hours:8,modifier:-4,price:500,note:'Custo e tempo por ferimento. Registre o resultado manualmente.'}];
 // Repair numeric values are sourced and checked, not silently frozen.
 for(let r of repairs){let j=idx(r.id==='emergencia'?'Reparos de Emergência':r.id==='porto'?'Reparos em Porto':'Reparos em Alto-Mar');let k=r.id==='emergencia'?idx('Reparos em Porto',j):r.id==='porto'?idx('Reparos em Alto-Mar',j):section;let chunk=a.slice(j+1,k).join(' ');if(r.hours!==null){let hours=chunk.match(/(\d+)\s+horas de trabalho/),price=chunk.match(/\$([\d.]+) em materiais/);if(!hours||!price)throw Error('Reparo sem tempo/custo: '+r.name);r.hours=+hours[1];r.price=+price[1].replace(/\./g,'')}let mod=chunk.match(/Consertar (?:é realizado )?com\s*[−-](\d+)/);r.modifier=mod?-Number(mod[1]):0}
 return {schema:1,ships,upgrades,cannons,specialists,repairs,reviewHash:crypto.createHash('sha256').update(JSON.stringify(a)).digest('hex')};
}
module.exports={parse};
if(require.main===module){let src=process.argv[2],out=process.argv[3];if(!src||!out)throw Error('Uso: node naval/sync-catalog.cjs origem.json destino.json');let c=parse(JSON.parse(fs.readFileSync(src,'utf8').replace(/^\uFEFF/,'')));fs.writeFileSync(out,JSON.stringify(c,null,2)+'\n');console.log('Catálogo:',c.ships.length,'navios,',c.upgrades.length,'melhorias,',c.specialists.length,'especialistas')}
