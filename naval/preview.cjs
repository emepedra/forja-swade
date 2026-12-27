const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const HOST='https://mesa-pirata-agghhhh.web.app';
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderPreview(html,{name,slug,image}){
 if(!html.includes('let MANUAL={};')||!html.includes('</head>'))throw Error('Preview requires public app');
 if(typeof name!=='string'||!name.trim()||name.length>100||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>80||!/^ship-preview-[a-f0-9]{12}\.jpg$/.test(image))throw Error('Invalid ship preview');
 const fields={'og:type':'website','og:site_name':'MESA PIRATA AGGHHHH','og:title':name,'og:description':'Mesa Pirata AGGHHHH - acesso reservado a tripulacao.','og:url':HOST+'/navios/'+slug,'og:image':HOST+'/'+image,'og:image:type':'image/jpeg','og:image:width':'600','og:image:height':'315','og:image:alt':name};
 const tags=Object.entries(fields).map(([k,v])=>`<meta property="${k}" content="${esc(v)}">`).join('');
 const metadata=tags+'<meta name="twitter:card" content="summary_large_image"><meta name="robots" content="noindex,nofollow">';return html.includes('</title>')?html.replace('</title>','</title>'+metadata):html.replace('</head>',metadata+'</head>');
}
function stagePreview(html,out,dir){
 const meta=path.join(dir,'meta.json'),photo=path.join(dir,'thumbnail.jpg');
 let page=html,img=null;
 if(fs.existsSync(meta)&&fs.existsSync(photo)){const m=JSON.parse(fs.readFileSync(meta,'utf8').replace(/^\uFEFF/,'')),data=fs.readFileSync(photo);if(data.length<100||data.length>512*1024||data[0]!==255||data[1]!==216)throw Error('Invalid thumbnail JPEG');img='ship-preview-'+crypto.createHash('sha256').update(data).digest('hex').slice(0,12)+'.jpg';page=renderPreview(html,{name:m.name,slug:m.slug,image:img});fs.writeFileSync(path.join(out,img),data)}
 fs.writeFileSync(path.join(out,'navio-preview.html'),page);
 for(let file of fs.readdirSync(out))if(/^ship-preview-[a-f0-9]{12}\.jpg$/.test(file)&&file!==img)fs.unlinkSync(path.join(out,file));
 return img;
}
module.exports={renderPreview,stagePreview};
