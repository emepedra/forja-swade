// Preparação de perfis utiliza a mesma normalização do serviço. O arquivo de nomes fica privado.
const canonical = value => String(value||'').normalize('NFKC').trim().replace(/\s+/gu,' ').normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase('pt-BR');
export function planRoster(roster,current){
 if(!Array.isArray(roster?.profiles)||!Array.isArray(current))throw Error('Lista de perfis inválida.');
 const masters=roster.profiles.filter(x=>x.role==='master');
 if(masters.length!==1||!canonical(masters[0].name))throw Error('A lista deve ter um único mestre.');
 const players=roster.profiles.filter(x=>x.role==='player');
 if(players.length+1!==roster.profiles.length)throw Error('Papel desconhecido.');
 const seen=new Set(),existing=new Set(current.filter(p=>p.role!=='master'&&p.id!=='mestre').map(p=>canonical(p.nome??p.name)));
 const names=players.map(p=>{
  const name=String(p.name||'').normalize('NFKC').trim().replace(/\s+/gu,' '),key=canonical(name);
  if(!name||name.length>80||seen.has(key)||key===canonical(masters[0].name))throw Error('Nome duplicado ou inválido.');
  seen.add(key);return name;
 });
 return {masterLabel:masters[0].name,missing:names.filter(name=>!existing.has(canonical(name))),existing:names.filter(name=>existing.has(canonical(name)))};
}
export async function provisionRoster(roster,transport,{apply=false}={}){
 const plan=planRoster(roster,await transport.list());
 if(!apply)return {...plan,created:[]};
 const created=[],errors=[];
 for(const name of plan.missing){
  try{const result=await transport.create(name);if(result.ok)created.push(name);else errors.push({name,error:result.error||'Não confirmado'});}
  catch{errors.push({name,error:'Falha de comunicação; verifique a lista antes de tentar novamente.'});}
 }
 return {...plan,created,errors};
}
