import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {provisionRoster} from './roster.js';
// Execução deliberada pelo operador. Nunca é chamada no build/deploy automaticamente.
const argv=process.argv.slice(2),readArg=(key)=>argv[argv.indexOf(key)+1];
if(!argv.includes('--endpoint'))throw Error('Informe --endpoint e opcionalmente --apply. Padrão: apenas conferir.');
const endpoint=new URL(readArg('--endpoint'));
const loop=['127.0.0.1','localhost'].includes(endpoint.hostname);
if(endpoint.pathname!=='/api/mesa-pirata/acesso'||(endpoint.protocol!=='https:'&&!(loop&&endpoint.protocol==='http:'))||endpoint.username||endpoint.password||endpoint.search||endpoint.hash)throw Error('Endpoint inválido.');
const roster=JSON.parse(readFileSync(fileURLToPath(new URL('../profiles.local.json',import.meta.url)),'utf8'));
const transport={
 async list(){const r=await fetch(endpoint,{cache:'no-store',redirect:'error'});if(!r.ok)throw Error('Não carregou perfis.');const v=await r.json();if(!Array.isArray(v.perfis))throw Error('Formato inesperado.');return v.perfis;},
 async create(name){const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({acao:'criar',nome:name}),redirect:'error'});const b=await r.json();return {ok:r.ok&&typeof b.id==='string',error:b.error};}
};
// Nunca imprimir tokens retornados pela API. A lista de saída é local ao operador.
const result=await provisionRoster(roster,transport,{apply:argv.includes('--apply')});
console.log(JSON.stringify(result,null,2));
if(result.errors?.length)process.exitCode=1;
