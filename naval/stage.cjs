const fs=require('node:fs'),path=require('node:path');let root=path.resolve(__dirname,'..'),out=path.join(root,'firebase-public'),vend=path.join(out,'naval','vendor'),sdk=process.env.FIREBASE_SDK_PATH||path.join(root,'node_modules/firebase');let h=fs.readFileSync(path.join(root,'index.html'),'utf8');if(!h.includes('let MANUAL={};'))throw Error('A edição pública não pode conter o manual incorporado');
// As dicas são incorporadas ao index pelo build. Evite distribuir uma edição antiga.
for(const file of ['dicas-oficiais.js','dicas-oficiais.css','lote6.css','uikit-dialogs.css','../personagem/uikit-criacao.css']){
 const source=fs.readFileSync(path.join(__dirname,file),'utf8').replace(/\r\n/g,'\n');
 if(!h.replace(/\r\n/g,'\n').includes(source))throw Error('Rode node naval/build.cjs antes do stage: '+file);
}
fs.mkdirSync(vend,{recursive:true});fs.copyFileSync(path.join(root,'index.html'),path.join(out,'index.html'));for(let n of ['app','auth','database','storage'])fs.copyFileSync(path.join(sdk,'firebase-'+n+'-compat.js'),path.join(vend,'firebase-'+n+'-compat.js'));let cfg=path.join(__dirname,'firebase-config.js');if(fs.existsSync(cfg))fs.copyFileSync(cfg,path.join(out,'naval/firebase-config.js'));else fs.writeFileSync(path.join(out,'naval/firebase-config.js'),'window.FORJA_NAVAL_FIREBASE = null;\n');const art=path.join(root,'assets-gemini');if(fs.existsSync(art)){const dest=path.join(out,'assets-gemini');fs.mkdirSync(dest,{recursive:true});for(const name of fs.readdirSync(art)){if(!/^[A-Za-z0-9-]+\.(png|jpe?g)$/i.test(name))continue;fs.copyFileSync(path.join(art,name),path.join(dest,name));}}require('./preview.cjs').stagePreview(h,out,path.join(root,'.firebase-prod','ship-preview'));const mpPackage=require('./fg/pacote.cjs').stagePackage({root,out});if(mpPackage)console.log('Pacote da ponte '+mpPackage.version+' preparado em downloads.');console.log('Hosting preparado em firebase-public (sem publicar).');

for(const sub of ['assets-uikit','assets-uikit/edges']){
 const src=path.join(root,sub),dest=path.join(out,sub);
 if(!fs.existsSync(src))continue;
 fs.mkdirSync(dest,{recursive:true});
 for(const file of fs.readdirSync(src,{withFileTypes:true}))
  if(file.isFile()&&/^[a-z0-9_-]+[.]png$/i.test(file.name))
   fs.copyFileSync(path.join(src,file.name),path.join(dest,file.name));
}
