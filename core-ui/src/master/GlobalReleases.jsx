import React from 'react';
import {list,has,parseField,globalReleaseCommand} from './domain.mjs';
import {ActionForm} from './Surface.jsx';
const labels={arcane:'Magia',races:'Povos',offEraEquipment:'Equipamento fora de época',movement:'Movimentação',levelUp:'Evolução',partyLevel:'Teto de progressos'};
const descriptions={
 arcane:'Controla o acesso a conteúdo arcano. Não remove opções já adquiridas.',
 races:'Controla a disponibilidade de outros povos na criação.',
 offEraEquipment:'Controla a oferta de equipamento fora da época.',
 movement:'Permite movimentação somente onde o mapa e a ponte realmente a suportam. Não revela mapas nem habilita funções indisponíveis.',
 levelUp:'Liberação geral de evolução quando nenhum teto de progressos foi definido.',
 partyLevel:'O teto tem precedência sobre a liberação geral de evolução. O limite de zero não autoriza novos progressos. Ao remover o teto, volta a valer a liberação geral.'
};
const numberField={id:'value',label:'Novo teto (0 a 20)',type:'number',integer:true,min:0,max:20,required:true};
export default function GlobalReleases({room,session,run}){
 const options=list(room.globalReleases).filter(f=>Object.hasOwn(labels,f.id));
 return <section className="stack"><h2>Liberações da mesa</h2><p>Estas permissões valem para toda a mesa, não para um personagem individual. Não alteram fichas ou recursos diretamente.</p>
 {!has(room,'masterGlobalRelease')&&<p>Não é possível alterar as permissões globais nesta sessão.</p>}
 {!options.length&&<p>O serviço não informou permissões globais.</p>}
 {options.map(f=>{
  const level=f.id==='partyLevel',valid=level?f.type==='integer'&&(f.value===null||Number.isSafeInteger(f.value)&&f.value>=0&&f.value<=20):f.type==='boolean'&&typeof f.value==='boolean';
  const enabled=has(room,'masterGlobalRelease')&&f.enabled===true&&valid;
  const send=value=>run.send(()=>globalReleaseCommand(room,f.id,value,f.value,session));
  return <article className="panel stack" key={f.id+':'+String(f.value)}><h3>{labels[f.id]}</h3>
  <p>Estado atual: <strong>{!valid?'não informado':level?(f.value===null?'sem teto':String(f.value)):f.value?'liberado':'bloqueado'}</strong></p><p>{descriptions[f.id]}</p>
  {level?<><ActionForm action={{id:'define',label:'Definir teto de progressos',fields:[numberField],description:'Este teto se aplica à mesa inteira até que o mestre o remova ou altere.'}} enabled={enabled} busy={run.busy} send={values=>run.send(()=>globalReleaseCommand(room,f.id,parseField(numberField,values.value),f.value,session))} submitLabel="Confirmar teto global"/>
  {f.value!==null&&valid&&<ActionForm action={{id:'remove',label:'Remover teto de progressos',description:'A liberação geral de evolução voltará a determinar o acesso.'}} enabled={enabled} busy={run.busy} send={()=>send(null)} submitLabel="Confirmar remoção do teto global"/>}</>:<ActionForm action={{id:f.id,label:(f.value?'Bloquear ':'Liberar ')+labels[f.id],description:(f.value?'Vai bloquear ':'Vai liberar ')+labels[f.id]+' para toda a mesa.'}} enabled={enabled} busy={run.busy} send={()=>send(!f.value)} submitLabel="Confirmar liberação global"/>}
  </article>;
 })}
 </section>;
}
