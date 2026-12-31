const fs=require('node:fs'),path=require('node:path');const dir=__dirname,repo=path.resolve(dir,'..');
const html='<nav class="app-tabs" role="tablist" aria-label="Área da Forja"><strong class="pirate-brand">🏴‍☠️ MESA PIRATA AGGHHHH</strong><button role="tab" id="tabPersonagem" aria-selected="true" aria-controls="personagemWorkspace">Personagens</button><button role="tab" id="tabNavios" aria-selected="false" aria-controls="navalPanel">Navios</button></nav>';
const panel='<section id="navalPanel" role="tabpanel" aria-labelledby="tabNavios" hidden></section><input type="file" id="navalFile" accept="image/jpeg,image/png,image/webp,image/gif" hidden><dialog id="navalDialog" aria-labelledby="navalDialogTitle"><div class="dialog-top"><h2 id="navalDialogTitle">Navios</h2></div><p id="navalDialogText"></p><input id="navalDialogInput" hidden><div class="dialog-actions"><button id="navalDialogCancel">Cancelar</button><button id="navalDialogOK" class="primary">Confirmar</button></div></dialog>';
const read=f=>fs.readFileSync(path.join(dir,f),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
// Ordem da cascata compartilhada com a página gerada.
const folhas=[
  'movimento-grid.css','panel.css',
  'room-access.css',
  '../personagem/trilhas.css',
  'acoes.css',
  '../personagem/level-up.css',
  'mesa.css',
  '../personagem/ficha-criacao.css',
  'interface.css',
  '../personagem/mapa-trilhas.css',
  'controles.css',
  '../personagem/ficha.css',
  'menu.css',
  '../personagem/ficha-vitais.css',
  '../personagem/navegacao.css',
  '../personagem/uikit-ficha.css',
  '../personagem/uikit-criacao.css',
  '../personagem/uikit-trilhas.css',
  'lote6.css',
  'dicas-oficiais.css',
  'uikit-dialogs.css',
  'identidade-v2.css'
];
const css='/* NAVAL:CSS:START */\n'+folhas.map(read).join('\n')+'\n/* NAVAL:CSS:END */';
const js='/* NAVAL:JS:START */\nconst FORJA_NAVAL_CATALOG='+JSON.stringify(JSON.parse(read('catalog.json'))).replace(/</g,'\\u003c')+';\nconst FORJA_NAVAL_PROVISORIOS='+JSON.stringify(JSON.parse(read('provisorios.json'))).replace(/</g,'\\u003c')+';\n'+['model.js','regras-navio.js','acoes-navio.js','recursos.js','acao.js','sync.js','sheet.js','../personagem/ficha-fg.js','../personagem/creation-rules.js','../personagem/liberacao.js','room-access.js','access.js','ficha.js','../personagem/verificador.js','equipamento-acao.js','iniciativa.js','modo-acao.js','mestre-regras.js','mestre-grid.js','movimento-regras.js','movimento-grid.js','nivel.js','mestre.js','manual-mesa.js','panel.js','../personagem/dados-visuais.js','../personagem/trilhas.js','../personagem/criacao.js','../personagem/progresso.js','../personagem/level-up.js','../personagem/level-up-host.js','../personagem/em-jogo.js','fullscreen.js','tema-mesa.js','ui-modal.js','mobile-header.js','app-update.js','dicas-oficiais.js'].map(read).join('\n;\n')+'\n/* NAVAL:JS:END */\n';
// --check nao grava: so confere se o index.html traz a versao atual dos arquivos.
const check=process.argv.includes('--check');
function update(f){
 /* CRLF do checkout no Windows nao conta como diferenca */
 let h=fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');const before=h;function replace(a,b){if(!h.includes(a))throw Error('Marcador ausente: '+a);h=h.replace(a,()=>b)}
 if(h.includes('/* NAVAL:CSS:START */'))h=h.replace(/\/\* NAVAL:CSS:START \*\/[\s\S]*?\/\* NAVAL:CSS:END \*\//,()=>css);else replace('</style>',css+'</style>');
 if(!h.includes('id="tabPersonagem"')){replace('<body>', '<body>'+html);replace('<main>','<main id="personagemWorkspace">');replace('</main><dialog id="campaignRulesDialog"', '</main>'+panel+'<dialog id="campaignRulesDialog"');replace("const initial=()=>({campaignRules:", "const initial=()=>({characterId:Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join(''),currentWounds:0,campaignRules:");replace('function renderContent(){renderSheet();','function renderContent(){renderSheet();window.ForjaNaval?.personalControls();window.ForjaNaval?.syncPersonal();');replace("num('wounds',0)","num('wounds',Math.max(0,Number(s.currentWounds)||0))");
 }
 if(h.includes('/* NAVAL:JS:START */'))h=h.replace(/\/\* NAVAL:JS:START \*\/[\s\S]*?\/\* NAVAL:JS:END \*\/\n?/,()=>js);else replace('</script></body>',js+'</script></body>');
 if(!h.includes('class="pirate-brand"'))replace('aria-label="Área da Forja"><button','aria-label="Área da Forja"><strong class="pirate-brand">🏴‍☠️ MESA PIRATA AGGHHHH</strong><button');if(!h.includes('id="pirateFavicon"'))replace('<title>Forja · SWADE</title>','<title>🏴‍☠️ MESA PIRATA AGGHHHH</title><link id="pirateFavicon" rel="icon" href="data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y="84" font-size="82">🏴‍☠️</text></svg>')+'">');h=h.replace('Forja · dados e montagem local no navegador · sem login ou servidor','Forja · ficha e navio sincronizados com a mesa').replace('Forja · ficha pessoal local · navio compartilhado por convite','Forja · ficha e navio sincronizados com a mesa');h=h.replace(/0\.7\.5/g,'0.8.1').replace(/0\.8\.0/g,'0.8.1').replace(/0\.8\.1/g,'0.8.2').replace(/0\.8\.2/g,'0.8.3').replace(/0\.8\.3/g,'0.9.0');h=h.replaceAll("Forja · ficha e navio sincronizados com a mesa","Mesa Pirata · ficha e navio");if(!check)fs.writeFileSync(f,h.replace(/\r\n/g,'\n'));else if(h.replace(/\r\n/g,'\n')!==before.replace(/\r\n/g,'\n')){console.error('O index.html está desatualizado. Rode: node naval/build.cjs');process.exitCode=1}
}
update(path.join(repo,'index.html'));if(process.argv.includes('--local'))update(path.join(repo,'../SWADE-Criador/Forja-SWADE-local.html'));
