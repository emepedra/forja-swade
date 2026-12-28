/* Manual compartilhado: mesmo caminho privado da campanha, sem armazenamento local remoto. */
(function(root){
'use strict';
const MAX_BOOK=1500000,MAX_FILE=6*1024*1024,MAX_SECTIONS=2500;
const ROOM=/^[a-f0-9]{32}$/;
function sections(value,legacy=false){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Formato do manual inválido.');
 const entries=Object.entries(value);
 if(!entries.length||entries.length>MAX_SECTIONS)throw Error('Quantidade de seções inválida.');
 for(const [k,v] of entries)if(!/^[ehsp]:[a-z0-9-]{1,160}$/.test(k)||typeof v!=='string'||!v.trim())throw Error('Seção do manual inválida.');
 const book=JSON.stringify(value);
 if(!legacy&&(book.length>MAX_BOOK||new TextEncoder().encode(book).length>MAX_BOOK))throw Error('O manual extraído excede 1,5 MB.');
 return {sections:Object.fromEntries(entries),book};
}
function decode(raw,room){
 if(raw==null)return null;
 if(raw&&typeof raw==='object'&&raw.schema===1){if(raw.room!==room||typeof raw.by!=='string'||typeof raw.book!=='string')throw Error('Manual de outra sala ou inválido.');return {...sections(JSON.parse(raw.book)),by:raw.by,legacy:false,raw}}
 const value=typeof raw==='string'?JSON.parse(raw):raw;
 return {...sections(value,true),by:null,legacy:true,raw};
}
function encode(value,room,uid){if(!ROOM.test(room)||!uid)throw Error('Mesa ou acesso inválido.');return {schema:1,room,by:uid,at:Date.now(),book:sections(value).book}}
function open({db,room,uid,authorized,onChange,onError}){
 if(!ROOM.test(room)||!uid)throw Error('Mesa inválida.');
 const ref=db.ref('forjaNaval/manual');let live=true,current,loaded=false;
 const guard=()=>live&&authorized();
 const data=snap=>{if(!guard())return;try{const parsed=decode(snap.val(),room);current=parsed;loaded=true;onChange(parsed)}catch(e){current=undefined;loaded=false;onError(e)}};
 const fail=()=>{if(!guard())return;current=undefined;loaded=false;onError(Error('Manual da mesa indisponível.'))};
 ref.on('value',data,fail);
 return {
  close(){live=false;loaded=false;current=undefined;ref.off('value',data)},
  async upload(value){if(!guard()||!loaded)throw Error('Aguarde a verificação do manual da mesa.');if(current)throw Error('A mesa já tem um manual.');const record=encode(value,room,uid);
   const result=await ref.transaction(existing=>guard()&&existing==null?record:undefined,undefined,false);
   if(!result.committed)throw Error('A mesa já tem um manual. Ninguém precisa enviá-lo novamente.');
   return true
  },
  async remove(expected){if(!guard()||!loaded||!current||!expected)throw Error('Manual indisponível.');const observed=JSON.stringify(expected.raw);
   const result=await ref.transaction(existing=>guard()&&existing!=null&&JSON.stringify(existing)===observed?null:undefined,undefined,false);
   if(!result.committed)throw Error('O manual mudou. Atualize e tente novamente.');return true
  }
 }
}
const api={MAX_BOOK,MAX_FILE,sections,decode,encode,open};
if(typeof module==='object'&&module.exports)module.exports=api;else root.ForjaManualMesa=api;
})(globalThis);

