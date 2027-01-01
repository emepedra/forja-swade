'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const FG = require('./fg-simulado.cjs');
const {generate,literal} = require('../naval/fg/gerar-catalogo.cjs');
const catalog = require('../naval/catalog.json');
const model = require('../naval/model.js').createModel(catalog);
const rules = require('../naval/regras-navio.js').create({catalog,model,provisorios:require('../naval/provisorios.json')});
const root = path.resolve(__dirname,'../naval/fg/extension');
const xml = fs.readFileSync(path.join(root,'extension.xml'),'latin1');
const script = file => fs.readFileSync(path.join(root,'scripts',file+'.lua'),'utf8');

function world(saved) {
 const w=FG.world(0,[['id-1','Pessoa fictícia',0]]);
 w.run(`DB.setPublic=function(n,b) n.public=b end; DB.isPublic=function(n) return n.public==true end
 handlers={}; messages={}; windows={}; commands={}
 local stock=Interface.getString
 Interface.getString=function(k) return k=="mp_navio_sonda" and "\\195\\167" or stock(k) end
 Comm.addChatMessage=function(m) table.insert(messages,m) end
 Comm.registerSlashHandler=function(k,cb) commands[k]=cb end
 DB.addHandler=function(path,event,fn) handlers[path..event]=fn end
 local set=DB.setValue
 DB.setValue=function(n,k,t,v)
  set(n,k,t,v)
  local child=DB.getChild(n,k)
  local h=handlers["vehicle.*.*onUpdate"]
  if h and DB.getPath(child):match("^vehicle%.id%-%d+%.[^.]+$") then h(child) end
 end
 Interface.openWindow=function(class,n) assert(class=="mp_navio"); opened=n;return {} end
 Interface.findWindow=function(class,path) return windows[path] end
 function fixture(id)
  local n=DB.createNode("vehicle."..id)
  for k,v in pairs({name="Barco de ensaio",group="Navios",catname="Embarcação",crew="7–19",
   vehicletoughness="12 (2)",label1="Moral",field1="A definir",label2="Ferimentos",field2="1",
   label3="CP atual",field3="4",label4="CP máx.",field4="4",label5="Ferim. máx.",field5="3",
   label6="Desloc.",field6="19",label7="Carga",field7="Livre",label8="CdT máx.",field8="2",
   label9="Recarga",field9="Pronto",label10="Carta",field10="",label11="Flanco",field11=""}) do
   DB.setValue(n,k,"string",v)
  end
  DB.setValue(n,"mods_current","number",0); DB.setValue(n,"mods_max","number",4)
  for _,k in ipairs({"passengerlist","modifications","skills"}) do DB.createChild(n,k) end
  DB.setValue(n,"text","formattedtext","Nota privada de teste")
  DB.setValue(n,"weaponlist.id-1.name","string","Bateria naval — Canhão padrão")
  DB.setValue(n,"weaponlist.id-1.armorpiercing","number",4)
  return n
 end`);
 for (const [name,file] of xml.matchAll(/<script name="(MesaPirata(?:NaviosCore|Catalogo|Estaleiro|Navio))" file="scripts\/([^"]+).lua"/g).map(m=>m.slice(1))) {
  w.run(name+'=setmetatable({},{__index=_G});local _ENV='+name+'\n'+script(file));
 }
 if(saved)w.run(saved);
 w.run(`m=MesaPirataNavio;r=MesaPirataEstaleiro;c=MesaPirataNaviosCore
 function edit(n,op) local p,e=m.preview(n,op);assert(p,e);local ok,msg=m.confirm(n,p);assert(ok,msg);return p end
 function view(n) local s,e=m.inspect(n);assert(s,e);return s end`);
 return w;
}
function configured() {
 const w=world();
 w.run('a=fixture("id-1"); b=fixture("id-2");m.onInit();edit(a,{key="type",value="escuna"})');
 return w;
}

test('XML, recursos documentados, catálogo atualizado e controles com referências válidas',()=>{
 generate(true);
 execFileSync('python3',['-c',`
import sys, pathlib, xml.etree.ElementTree as E
p=pathlib.Path(sys.argv[1]); doc=E.parse(p/'extension.xml')
classes=doc.findall('./base/windowclass'); assert [c.get('name') for c in classes]==['mp_navio']
for s in doc.iter('script'):
 if 'file' in s.attrib: assert (p/s.get('file')).is_file()
w=classes[0]; assert w.findtext('frame')=='storybox'
for e in w.findall('./sheetdata/*'):
 assert e.tag in ('stringcontrol','buttoncontrol')
 assert e.findtext('font')=='sheettext'
 x,y,width,height=map(int,e.findtext('bounds').split(','))
 assert x>=0 and y>=0 and x+width<=628 and y+height<=626
`,root]);
 const windowCode=script('mesa_pirata_janela_navio');
 for (const [,name] of xml.matchAll(/window\.(\w+)\(/g)) {
  if(name!=='close')assert.match(windowCode,new RegExp('function '+name+'\\('));
 }
});
test('campanha sem navio, seleção e atalho local, migração por rótulo e reabertura sem sobrescrita',()=>{
 const w=world();
 w.run(`m.onInit();commands.navio("navio","");assert(#messages==1 and not DB.findNode("vehicle"))
 a=fixture("id-1"); DB.setValue(a,"name","string","Galeão")
 -- Model first inferred only on exact native name or chosen by host.
 edit(a,{key="type",value="brig"});commands.navio("navio","")
 assert(messages[#messages].shortcuts[1].recordname=="vehicle.id-1")
 commands.navio("navio","id-1");assert(opened==a)
 local s=view(a);assert(s.wounds==1 and s.cp==4 and s.morale==nil and s.type=="brig")
 assert(s.cannon=="canhoes-padrao" and DB.getValue(a,"field1")=="A definir")
 local n=#s.events;view(a);assert(#view(a).events==n)
 DB.setValue(a,"label8","string","CP ATUAL");assert(view(a).cp==nil)
 assert(not m.preview(a,{key="cp",direction=1}))
 DB.setValue(a,"label8","string","Novo");assert(view(a).cp==4)
 DB.setValue(a,"label3","string","Rótulo do mestre");assert(view(a).cp==nil)
 assert(DB.getValue(a,"field3")=="4")`);
});
test('ficha nativa nos dois sentidos, texto inválido, id repetido, desfazer, recarga em nova VM',()=>{
 const w=configured();
 w.run(`edit(a,{key="morale",value="2"});local p=edit(a,{key="wounds",direction=1})
 assert(DB.getValue(a,"field2")=="2");assert(not m.confirm(a,p));assert(view(a).seq==p.id)
 DB.setValue(a,"field2","string","3");local s=view(a);assert(s.events[#s.events].reason=="editado na ficha de veículo")
 assert(s.seq==p.id+1 and s.events[#s.events].diff=="1")
 edit(a,{undo=true});assert(view(a).wounds==2)
 edit(a,{undo=true});assert(view(a).wounds==1)
 DB.setValue(a,"field2","string","rascunho");assert(view(a).wounds==nil)
 assert(not m.preview(a,{key="wounds",direction=1}));assert(DB.getValue(a,"field2")=="rascunho")
 edit(a,{undo=true});assert(view(a).wounds==1);assert(DB.getValue(b,"field2")=="1")
 local old=m.preview(a,{key="wounds",direction=1});DB.setValue(a,"field2","string","2")
 assert(not m.confirm(a,old));assert(view(a).wounds==2)
 assert(DB.getValue(a,"text")=="Nota privada de teste")`);
 const saved=w.tree('vehicle');
 const v=world(saved);v.run('m.onInit(); a=DB.findNode("vehicle.id-1"); assert(view(a).wounds==2 and view(a).type=="escuna" and view(a).morale==2);edit(a,{undo=true});assert(view(a).wounds==1)');
});
test('estaleiro, dinheiro informativo, CP, limites, EM nativo, prévia obsoleta e reparo confirmado',()=>{
 const w=configured();
 w.run(`local function yard(g,k,d) return edit(a,{group=g,key=k,direction=d or 1}) end
 for i=1,8 do edit(a,{key="commonCrew",direction=1}) end
 edit(a,{key="morale",value="3"}); assert(view(a).derived.cpLimit==4)
 assert(not m.preview(a,{key="cp",direction=1}));edit(a,{key="cp",direction=-1});assert(DB.getValue(a,"field3")=="3")
 local p=yard("upgrades","casco-reforcado");assert(p.cost==1000 and DB.getValue(a,"mods_current")==2)
 assert(not m.preview(a,{group="upgrades",key="casco-reforcado",direction=1}))
 yard("upgrades","casco-reforcado",-1);assert(view(a).derived.emUsed==0)
 edit(a,{key="config.N1",value="2000"})
 p=yard("upgrades","casco-reforcado");assert(p.cost==200)
 p=yard("cannons","canhoes-pequenos");assert(p.cost==40 and view(a).cannon=="canhoes-pequenos" and DB.getValue(a,"weaponlist.id-1.armorpiercing")==2)
 edit(a,{undo=true});assert(view(a).cannon=="canhoes-padrao" and DB.getValue(a,"weaponlist.id-1.armorpiercing")==4)
 yard("specialists","medico-de-bordo");yard("specialists","medico-de-bordo")
 assert(not m.preview(a,{group="specialists",key="medico-de-bordo",direction=1}))
 p=yard("repairs","emergencia");assert(view(a).wounds==1 and view(a).ignoredWounds==1)
 p=yard("repairs","porto");assert(p.cost==500 and view(a).wounds==0)
 assert(DB.getValue(a,"wealth")==nil)
 edit(a,{undo=true});yard("repairs","alto-mar");assert(view(a).wounds==0)
 assert(not m.preview(a,{key="config.N3.fracao",value="4"}))
 assert(not m.preview(a,{key="morale",direction=1}))
 local p=m.preview(a,{key="wounds",direction=1})
 Session.IsHost=false;assert(not m.confirm(a,p) and not m.inspect(a) and not m.open(a));Session.IsHost=true
 assert(view(a).wounds==0)`);
});
test('interrupção entre diário e escrita nativa: recupera no próximo acesso, uma vez',()=>{
 const w=configured();
 w.run(`local p=m.preview(a,{key="wounds",direction=1});local original=DB.setValue
 DB.setValue=function(n,k,...) if k=="field2" then error("falha injetada") end return original(n,k,...) end
 assert(not m.confirm(a,p));DB.setValue=original
 assert(view(a).wounds==2 and view(a).seq==p.id);assert(not m.confirm(a,p));assert(view(a).seq==p.id)`);
});
test('histórico limitado e ID antigo recusado mesmo depois de sair do diário',()=>{
 const w=configured();
 w.run(`local first=edit(a,{key="commonCrew",direction=1})
 for i=1,65 do edit(a,{key="commonCrew",direction=i%2==1 and -1 or 1}) end
 local s=view(a);assert(#s.events==64 and s.events[1].id>first.id)
 assert(not m.confirm(a,first) and view(a).seq==s.seq)`);
});
test('regras JS e Lua com os mesmos seis modelos, 21 instalações e limites de especialistas',()=>{
 const w=world();let cases=0;
 for(const t of catalog.ships){
  const ship={...model.initial(t.id),commonCrew:t.idealMin-1};
  const s={type:t.id,morale:ship.morale,commonCrew:ship.commonCrew};
  const expected=rules.view({ship});
  w.run('s='+literal(s)+';d=r.view(s)');
  for(const key of ['woundsMax','emMax','cpMax','cpLimit','maxCrew','emUsed','rate','baseValue'])assert.equal(w.eval('d.'+key),expected[key],t.id+': '+key);
  for(const x of catalog.upgrades){
   let p;try{p=rules.preview({ship},{kind:'upgrade',shipyard:true,item:x.id})}catch{}
   const op='r.yard(s,"upgrades",'+literal(x.id)+',1)';
   assert.equal(w.eval('(function()local p='+op+';return p and p.cost or -1 end)()'),p?p.result.price:-1,t.id+': '+x.id);cases++;
  }
  for(const x of catalog.specialists){
   const p=rules.preview({ship},{kind:'hire',key:'a'.repeat(32),name:'Teste',specialty:x.id});
   assert.equal(w.eval('(r.yard(s,"specialists",'+literal(x.id)+',1)).cost'),p.result.price);cases++;
  }
 }
 assert.equal(cases,204);
});
test('janela carregada com os controles XML: seleção, prévia, cancelamento e confirmação',()=>{
 const w=configured();
 w.run('win=setmetatable({},{__index=_G});win.getDatabaseNode=function()return a end;win.close=function()closed=true end;windows["vehicle.id-1"]=win');
 for(const [,name] of xml.matchAll(/<(?:stringcontrol|buttoncontrol) name="(\w+)"/g)){
  w.run(`local ctl={v=""};ctl.setValue=function(x)ctl.v=x end;ctl.getValue=function()return ctl.v end;ctl.setVisible=function(x)ctl.visible=x end;win.${name}=ctl`);
 }
 w.run('local _ENV=win\n'+script('mesa_pirata_janela_navio'));
 w.run(`win.onInit();assert(win.title.v:find("Barco de ensaio"))
 win.adjust("wounds",1);assert(win.woundstext.v:find("2 / 3"))
 win.section("upgrades");win.item(1);assert(win.accept.visible and view(a).derived.emUsed==0)
 win.discard();assert(not win.accept.visible and view(a).derived.emUsed==0)
 win.item(1);win.submit();assert(view(a).derived.emUsed==1)
 win.section("stations");assert(win.detail.v:find("embarque",1,true))
 win.section("crew");assert(win.embark.visible and not win.disembark.visible and not win.additem.visible)
 win.board(true);assert(win.disembark.visible and not win.embark.visible and win.status.v:find("Embarque"))
 win.section("stations");win.entry.setValue("leme");win.chooseOccupant();win.item(1);win.submit();assert(c.snapshot().ships["navio-1"].roles.leme.id=="charsheet.id-1")
 win.step(1);win.section("events");assert(win.detail.v:find("station") or win.detail.v:find("Posto"))
 DB.setValue(a,"field2","string","3");assert(win.woundstext.v:find("3 / 3"))
 Session.IsHost=false;win.onInit();assert(closed)`);
});
test('projeção completa do protocolo entrega só o próprio navio e bloqueia escrita remota',()=>{
 const w=configured();
 w.run(`DB.setValue(b,"name","string","Inimigo secreto")
 assert(c.configure({um={recordPath=DB.getPath(a),npcs={},roles={}},dois={recordPath=DB.getPath(b),npcs={},roles={}}},{["charsheet.id-1"]="um"}).ok)
 wire=c.minimalExport();assert(wire:find("V|0|host",1,true))
 local id=string.rep("a",32);local ack=c.receiveLine(table.concat({"J",id,id,"decideShipRequest","master","-","-","-","0",id,"yes"},"~"))
 assert(ack:find("forbidden") and c.snapshot().revision==0)`);
 const sid='e'.repeat(32),id='f'.repeat(32);let snap;
 const relay=require('../naval/fg/navios-core.cjs').naviosCore({enabled:true,live:()=>true,matches:()=>true,emit:(k,v)=>{if(k==='core-navios-snapshot')snap=v}});
 relay.beat(sid,'0');assert.ok(relay.requestSnapshot({id,sessionId:sid}));const nonce=relay.commands()[0].split('~')[2];
 const data=w.eval('wire').replace(/[^\w./-]/g,c=>'='+c.charCodeAt(0).toString(16).padStart(2,'0').toUpperCase());
 assert.ok(relay.part({id,nonce,total:1,index:1,data}));assert.equal(snap.hostOnly,true);
 const {project}=require('../naval/fg/navios-sync-core.js');
 const out=project(snap,[{sheet:'id-1',uid:'eu'},{sheet:'id-2',uid:'outro'}],123);
 assert.equal(out.players.eu.ships[0].state.wounds,1);assert.equal(out.players.eu.ships[0].state.morale,undefined);
 assert.deepEqual(out.players.outro.ships,[]);assert.doesNotMatch(JSON.stringify(out.players),/Inimigo|dois|Nota privada|vehicle\.|mesapirata/);
});
test('prévia vinculada ao veículo e fonte nativa da bateria restaurada literalmente',()=>{
 const w=configured();
 w.run(`edit(b,{key="type",value="escuna"})
 local p=m.preview(a,{key="wounds",direction=1});assert(not m.confirm(b,p));assert(view(b).wounds==1)
 DB.setValue(a,"weaponlist.id-1.armorpiercing","number",6)
 edit(a,{group="cannons",key="canhoes-de-elite",direction=1});edit(a,{undo=true})
 assert(DB.getValue(a,"weaponlist.id-1.name")=="Bateria naval — Canhão padrão")
 assert(DB.getValue(a,"weaponlist.id-1.armorpiercing")==6)
 edit(a,{key="name",value="Escuna de ensaio"});assert(view(a).name=="Escuna de ensaio")
 edit(a,{undo=true});assert(view(a).name=="Barco de ensaio")`);
});
test('paridade com configuração local, preço grande e cadeia de CdT',()=>{
 const w=world();
 const s={...model.initial('nau'),emOverride:-1,commonCrew:12};
 const ctx={overrides:{N1:999999999,N2:{nau:8},N3:{fracao:0.75}}};
 const l={type:'nau',commonCrew:s.commonCrew,morale:s.morale,'config.N1':'999999999','config.N2.nau':'8','config.N3.fracao':'0.75'};
 w.run('s='+literal(l));const d=rules.view({ship:s},ctx);
 assert.equal(w.eval('r.view(s).cpLimit'),d.cpLimit);
 assert.equal(w.eval('r.view(s).emMax'),d.emMax);
 const upgrade='ampliacao-cdt-2-3',p=rules.preview({ship:s},{kind:'upgrade',item:upgrade,shipyard:true},ctx);
 assert.equal(w.eval('(r.yard(s,"upgrades",'+literal(upgrade)+',1)).cost'),p.result.price);
 s.upgrades=p.after.upgrades;w.run('s["upgrade.'+upgrade+'"]=1;s.nativeEmUsed=2');
 const after=rules.view({ship:s},ctx);
 assert.equal(w.eval('r.view(s).rate'),after.rate);
 assert.equal(w.eval('r.view(s).emUsed'),after.emUsed);
 assert.throws(()=>rules.preview({ship:s},{kind:'upgrade',item:'ampliacao-cdt-3-4',shipyard:true},ctx));
 assert.equal(w.eval('(r.yard(s,"upgrades","ampliacao-cdt-3-4",1)==nil)'), 'true');
});
test('postos do mestre usam o cadastro Core, recusam ocupante externo e permitem desfazer',()=>{
 const w=configured();
 w.run(`local ship={recordPath=DB.getPath(a),npcs={},roles={}}
 assert(c.configure({teste=ship},{["charsheet.id-1"]="teste"}).ok)
 local p=edit(a,{station="leme",value="charsheet.id-1"})
 assert(c.snapshot().ships.teste.roles.leme.id=="charsheet.id-1")
 assert(not m.confirm(a,p) and c.snapshot().revision==1)
 assert(not m.preview(a,{station="oficial",value="charsheet.id-1"}))
 assert(not m.preview(a,{station="leme",value="npc.id-999"}))
 assert(not m.preview(b,{station="leme",value="charsheet.id-1"}))
 edit(a,{station="leme",value="-"});assert(not c.snapshot().ships.teste.roles.leme.id)
 edit(a,{undo=true});assert(c.snapshot().ships.teste.roles.leme.id=="charsheet.id-1")
 edit(a,{undo=true});assert(c.snapshot().ships.teste.roles.leme==nil)
 assert(c.snapshot().memberships["charsheet.id-1"]=="teste")
 Session.IsHost=false;assert(not c.setStation(DB.getPath(a),"leme","","-").ok)`);
});
test('recuperação relocaliza o rótulo após interrupção e respeita o campo renumerado',()=>{
 const w=configured();
 w.run(`local p=m.preview(a,{key="wounds",direction=1});local original=DB.setValue
 DB.setValue=function(n,k,...) if k=="field2" then error("interrompido") end return original(n,k,...) end
 assert(not m.confirm(a,p));DB.setValue=original`);
 const fresh=world(w.tree('vehicle'));
 fresh.run(`a=DB.findNode("vehicle.id-1")
 DB.setValue(a,"label2","string","Notas");DB.setValue(a,"field2","string","1")
 DB.setValue(a,"label18","string","Ferimentos");DB.setValue(a,"field18","string","1")
 m.onInit();assert(view(a).wounds==2);assert(DB.getValue(a,"field2")=="1" and DB.getValue(a,"field18")=="2")
 -- FG pode fornecer strings de rotulo Latin-1.
 DB.setValue(a,"label4","string","CP m"..string.char(225).."x.")
 assert(view(a).baseCp==4)`);
});
test('limiar provisório de zero CP e ordem de carga configuráveis coincidem nos dois motores',()=>{
 const w=world(),ship={...model.initial('brig'),upgrades:{'porao-ampliado':1}};
 const overrides={N3:{zeroAte:4,fracao:.75},N6:['Boa','Média','Grande']};
 for(const n of [0,3,4,5,10]){
  ship.commonCrew=n;
  const d=rules.view({ship},{overrides});
  w.run('s='+literal({type:ship.type,commonCrew:n,morale:3,'upgrade.porao-ampliado':1,'config.N3.zeroAte':'4','config.N3.fracao':'0.75','config.N6':overrides.N6.join(',')}));
  assert.equal(w.eval('r.view(s).cpLimit'),d.cpLimit);
  assert.equal(d.cpLimit,n<=4?0:n===5?4:6);
  assert.equal(w.eval('r.view(s).cargo'),d.cargo);
 }
});

test('diário em uma linha só e acentos certos com FG em UTF-8 ou em Latin-1',()=>{
 assert.match(xml,/<string name="mp_navio_sonda">&#231;<\/string>/);
 const w=configured();
 w.run(`edit(a,{key="name",value="Nau; da | 50%\\195\\167 x"}); edit(a,{key="wounds",direction=1})
 local raw=DB.getValue(a,"mesapirata_naval.ficha","")
 assert(not raw:find("[%c ]"),"quebra de linha ou espaço no registro")
 assert(view(a).name=="Nau; da | 50%\\195\\167 x"); assert(view(a).events[1])
 Interface.getString=function() return "\\195\\167" end
 assert(m.text("Canh\\195\\181es \\194\\183")=="Canh\\195\\181es \\194\\183")
 Interface.getString=function(k) assert(k=="mp_navio_sonda"); return "\\231" end
 assert(m.text("Canh\\195\\181es \\194\\183 \\226\\134\\146 2")=="Canh\\245es \\183 -> 2")
 assert(m.text("Canh\\245es")=="Canh\\245es")
 local id; for _,x in ipairs(MesaPirataCatalogo.catalog.cannons) do if x.id~="canhoes-padrao" then id=x.id end end
 edit(a,{group="cannons",key=id,direction=1})
 assert(not DB.getValue(a,"weaponlist.id-1.name",""):find("\\195"),"acento gravado em UTF-8 num FG Latin-1")
 assert(view(a).cannon==id); edit(a,{undo=true}); assert(view(a).cannon=="canhoes-padrao")`);
});

test('navio nunca fica preso: conflito, EM recalculado, bateria trocada à mão e mods_max zerado',()=>{
 const w=configured();
 w.run(`local p=m.preview(a,{key="wounds",direction=1});local original=DB.setValue
 DB.setValue=function(n,k,...) if k=="field2" then error("interrompido") end return original(n,k,...) end
 assert(not m.confirm(a,p));DB.setValue=original
 DB.getChild(a,"field2").v=nil; original(a,"field2","string","3")
 assert(view(a).wounds==3,"vale o veículo"); edit(a,{key="wounds",direction=-1}); assert(view(a).wounds==2)
 -- EM zerado por fora: remover e desfazer nunca ficam negativos.
 edit(a,{group="upgrades",key="casco-reforcado",direction=1}); DB.setValue(a,"mods_current","number",0)
 assert(view(a).derived.emUsed==2); edit(a,{undo=true}); assert(DB.getValue(a,"mods_current")==0)
 edit(a,{group="upgrades",key="casco-reforcado",direction=1}); DB.setValue(a,"mods_current","number",0)
 edit(a,{group="upgrades",key="casco-reforcado",direction=-1}); assert(DB.getValue(a,"mods_current")==0)
 DB.setValue(a,"mods_max","number",0); assert(view(a).derived.emMax==4); DB.setValue(a,"mods_max","number",4)
 -- Bateria trocada à mão não segura o desfazer dos outros campos.
 edit(a,{key="commonCrew",direction=1}); edit(a,{group="cannons",key="canhoes-de-elite",direction=1})
 DB.setValue(a,"weaponlist.id-1.armorpiercing","number",99)
 edit(a,{undo=true}); assert(view(a).commonCrew==0 and DB.getValue(a,"weaponlist.id-1.armorpiercing")==99)`);
});
test('digitação vira um evento, modelo exige remover melhorias e penalidade acompanha o reparo',()=>{
 const w=configured();
 w.run(`local n=#view(a).events
 for _,x in ipairs({"N","No","Nov","Novo"}) do DB.setValue(a,"name","string",x) end
 local s=view(a); assert(#s.events==n+1 and s.events[#s.events].new=="Novo")
 edit(a,{undo=true}); assert(view(a).name=="Barco de ensaio")
 DB.setValue(a,"field2","string","2"); DB.setValue(a,"field2","string","1"); assert(view(a).wounds==1)
 edit(a,{group="upgrades",key="casco-reforcado",direction=1}); assert(not m.preview(a,{key="type",value="brig"}))
 edit(a,{group="upgrades",key="casco-reforcado",direction=-1}); assert(m.preview(a,{key="type",value="brig"}))
 edit(a,{group="repairs",key="emergencia",direction=1}); assert(view(a).ignoredWounds==1)
 edit(a,{group="repairs",key="porto",direction=1}); assert(view(a).ignoredWounds==0)`);
});
test('tripulação pela janela: primeiro embarque cadastra o navio, trocar libera o posto, apagar não trava',()=>{
 const w=configured();
 w.run(`DB.setValue("npc.id-7","name","string","Contramestre")
 assert(m.crew(a)[1].id=="charsheet.id-1" and not m.crew(a)[1].aboard)
 assert(not m.enlist(a,"charsheet.id-1",false)); assert(m.enlist(a,"charsheet.id-1",true))
 assert(not m.enlist(a,"charsheet.id-1",true)); assert(m.crew(a)[1].aboard)
 assert(not m.enlist(a,"",true,"ninguém")); assert(m.enlist(a,"",true,"contramestre"))
 edit(a,{station="leme",value="charsheet.id-1"}); edit(a,{station="vigia",value="npc.id-7"})
 assert(not DB.getValue("mesapirata_core_naval.state",""):find("[%c ]"))
 assert(m.enlist(b,"charsheet.id-1",true)); local s=c.snapshot()
 assert(s.memberships["charsheet.id-1"]=="navio-2" and not s.ships["navio-1"].roles.leme.id)
 assert(m.crew(a)[1].other); edit(a,{undo=true})
 assert(m.enlist(a,"npc.id-7",false)); assert(m.enlist(a,"npc.id-7",true))
 -- Cadastro antigo, com quebras de linha, continua valendo.
 local raw=DB.getValue("mesapirata_core_naval.state",""); DB.setValue("mesapirata_core_naval","state","string",(raw:gsub(";","\\n")))
 assert(c.snapshot().ships["navio-1"])
 local find=DB.findNode; DB.findNode=function(p) if p=="npc.id-7" then return nil end return find(p) end
 s=c.snapshot(); assert(s and s.memberships["charsheet.id-1"]=="navio-2" and not next(s.ships["navio-1"].npcs))
 Session.IsHost=false; assert(not m.enlist(a,"charsheet.id-1",true))`);
});
