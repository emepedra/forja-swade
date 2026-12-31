import {createHash} from 'node:crypto';
// A interface só oferece arquivos gerados para o canal do candidato e verificados neste build.
export function verifyCorePackage(manifest,read) {
 if(manifest?.channel!=='core-rc'||!/^\d+\.\d+\.\d+$/.test(manifest.version)||typeof manifest.build!=='string')throw Error('Pacote não é candidato Core.');
 const v=manifest.version+'-core-rc';
 const names={zip:'mesa-pirata-ponte-'+v+'.zip',ext:'mesa-pirata-ponte-'+v+'.ext',guide:'guia-ponte-'+v+'.txt',manifest:'manifesto-ponte-'+v+'.json'};
 const entries={zip:manifest.zip,ext:manifest.extension,guide:manifest.guide};
 for(const[k,meta] of Object.entries(entries)){
  if(meta?.file!==names[k]||!Number.isSafeInteger(meta.bytes)||meta.bytes<=0||!/^[a-f0-9]{64}$/.test(meta.sha256))throw Error('Metadados de artefato inválidos.');
  const value=read(meta.file);
  if(value.length!==meta.bytes||createHash('sha256').update(value).digest('hex')!==meta.sha256)throw Error('Integridade do pacote não confirmada.');
 }
 if(manifest.manifest!==names.manifest)throw Error('Nome do manifesto inválido.');
 const stored=JSON.parse(read(names.manifest).toString('utf8'));
 if(JSON.stringify(stored)!==JSON.stringify(manifest))throw Error('Manifesto divergente.');
 return {verified:true,version:v,files:Object.fromEntries(Object.entries(names).map(([k,n])=>[k,'/downloads/'+n]))};
}
