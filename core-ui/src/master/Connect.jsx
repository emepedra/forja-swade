import React from 'react';
const slots=[
 ['zip','Pacote completo (ZIP)','zip'],['ext','Extensão avulsa (EXT)','ext'],
 ['guide','Guia de instalação (TXT)','txt'],['manifest','Manifesto de integridade (JSON)','json']
];
// O pacote legado não implementa todo o protocolo desta candidata. Só oferecemos a versão atestada da mesa.
function filesOf(pack){
 if(pack?.verified!==true || typeof pack.version!=='string' || !pack.version.trim())return [];
 const links=[];
 for(const [key,label,ext] of slots){
  const href=pack.files?.[key];
  if(typeof href!=='string' || !/^\/(?!\/)[\w./-]+$/.test(href) || href.split('/').includes('..') || !href.toLowerCase().endsWith('.'+ext))return [];
  links.push({label,href,name:href.split('/').at(-1)});
 }return links;
}
export default function Connect({bridge}){
 const links=filesOf(bridge?.package);
 return <div className="stack"><h2>Conectar ao Fantasy Grounds</h2><p role="status"><strong>{bridge?.connected===true?'Ponte conectada':'Sem conexão confirmada com o FG'}</strong>{bridge?.status && ' · '+bridge.status}</p><p>O mestre abre o Fantasy Grounds no computador da campanha. Jogadores usam apenas o site.</p>{links.length?<><h3>Ponte {bridge.package.version} · Windows</h3><p>Na primeira instalação, baixe e extraia o ZIP completo. A extensão avulsa só atualiza um pacote da mesma versão.</p><ul>{links.map(({label,name,href})=><li key={name}><a download={name} href={href}>{label}</a></li>)}</ul></>:<><h3>Pacote da ponte</h3><p>O download ainda não está disponível: nenhum pacote compatível com esta versão foi confirmado. Não instale uma extensão antiga para tentar conectar.</p></>}
 <details><summary>Como conectar quando o pacote estiver disponível</summary><ol><li>Leia o guia da versão. Com o FG fechado, guarde a extensão antiga fora da pasta de extensões e instale a do pacote.</li><li>No PC do mestre, abra o iniciador do pacote e siga o painel local. Não compartilhe o código da sessão ou a senha.</li><li>Abra uma campanha de teste com a extensão ativada. Digite <code>/ponte on</code> no chat do FG e confirme a sessão pelo código no painel local.</li></ol></details><p>Baixar os arquivos não instala nem conecta a ponte.</p></div>;
}
