'use strict';
// Contratos JS reais. Fotos Lua, armazenamento e eventos do SDK são sintéticos.
// Os casos "limite" documentam divergências atuais. Ao corrigir, inverter o oráculo.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const S=require('../naval/sheet.js');
const F=require('../personagem/ficha-fg.js');
const catalog=require('../catalogo.json'), races=require('../racas.json');
const powers=require('../poderes.json'), gear=require('../equipamentos.json');
const deps={catalog,races,powers,gear};
const fg=F.createFG(deps);
const rules=require('../personagem/creation-rules.js').createRules(deps);
const visibility=require('../personagem/liberacao.js').createVisibility(catalog,rules);
const progress=require('../personagem/progresso.js').createProgress({catalog,rules});
const fresh=()=>({...rules.initialSheet(),name:'Lua',characterId:'a'.repeat(32),armor:0});
const play=()=>({...fresh(),phase:'play',advances:0});
const item=(list,id,key,value,record,name)=>[list+'/'+id,key,value,record,name].map(F.enc).join('~');
const field=(w,key)=>w.f.find(([k])=>k===key)?.[2];

test('F01 • conta preserva opções e ordem, mas não duplica ferimento nem aceita chave inválida',()=>{
 const s={...play(),currentWounds:2,edgeOptions:{x:{skill:'Fé'}},selectedPowers:['raio','ajuda'],inventory:{'x/y':2}};
 const flat=S.flatten(s), restored=S.unflatten(flat,fresh());
 assert.deepEqual(restored.selectedPowers,s.selectedPowers);
 assert.deepEqual(restored.edgeOptions,s.edgeOptions);
 assert.deepEqual(restored.inventory,{});
 assert.equal(Object.hasOwn(flat,'currentWounds'),false);
});

test('F02 • merge preserva exclusão local e importa campo independente do mestre',()=>{
 const base={name:'Lua','skills/Fé':6,'inventory/x':3};
 assert.deepEqual(S.merge(base,{name:'Mar','skills/Fé':6},{name:'Sol','skills/Fé':8,'inventory/x':4}),
   {name:'Mar','skills/Fé':8});
});

function fakeAccount(update){
 const events={},saved=[];
 const ref={update,child(k){return {on(_,f){events[k]=v=>f({val:()=>v})},off(){delete events[k]}}}};
 const initial=play(), data=S.flatten(initial);
 const sync=S.createSync({ref,me:'j',stamp:42,now:()=>50,load:()=>data,save:v=>saved.push(v),initial:play});
 sync.listen(); events.meta({active:true}); events.fields(initial); sync.start(data);
 return {sync,events,saved};
}

test('F03 • SDK simulado pendente serializa mudanças e ao fechar retira ouvintes',async()=>{
 const first=Promise.withResolvers(),writes=[];
 const {sync,events,saved}=fakeAccount(payload=>{writes.push(payload);return first.promise});
 const a=sync.push(()=>({...play(),name:'Mar'})), b=sync.push(()=>({...play(),name:'Mar',concept:'B'}));
 await Promise.resolve(); assert.equal(writes.length,1);assert.equal(saved.length,0);
 first.resolve();await Promise.all([a,b]);
 assert.deepEqual(writes,[{'meta/at':42,'meta/by':'j','fields/name':'Mar'},{'meta/at':42,'meta/by':'j','fields/concept':'B'}]);
 sync.close();assert.deepEqual(events,{});assert.equal(await sync.push(play),false);
});

test('F04 • limite do SDK simulado sem eco: após rejeição, push idêntico não tenta novamente',async()=>{
 let attempts=0;
 const {sync,saved}=fakeAccount(async()=>{attempts++;throw Error('negado')});
 const edited=()=>({...play(),name:'Sol'});
 await assert.rejects(sync.push(edited),/negado/);
 assert.equal(saved.length,0);assert.equal(sync.remote().name,'Lua');
 assert.equal(sync.pending(edited()),false);assert.equal(await sync.push(edited),false);assert.equal(attempts,1);
});

test('F05 • FG e site alteram mesmo nome, FG vence. Nova fotografia com written evita novo conflito',()=>{
 const flat={name:'Mar'};
 const photo='.name~Sol!'+F.packBase({name:'Lua'});
 const p=fg.plan(flat,photo); assert.equal(p.conflict,true);assert.equal(p.set.name,'Sol');
 const replay=fg.plan(S.apply(flat,p.set),photo,{written:p.wrote});
 assert.equal(replay.conflict,false);assert.deepEqual(replay.set,{});
 assert.equal(F.readBase(replay.base).name,'Sol');
});

test('F06 • nome limitado a 200 e separadores UTF-8 nas notas sobrevivem à leitura',()=>{
 const notes='Rumo\n\n!~=, 🏴‍☠️';
 const p=fg.plan({concept:'Rumo'},'.notes~'+F.enc(notes)+',.name~'+'x'.repeat(201)+'!',{prefer:'fg'});
 assert.equal(p.set.name.length,200);assert.equal(p.set.background,'!~=, 🏴‍☠️');
});

test('F08 • cinco atributos d12+1, 32 perícias por referência inglesa e omissão de sem treino',()=>{
 const flat=S.flatten(fresh());
 assert.equal(fg.wanted(flat)['skills/Lutar'],undefined);
 const rows=catalog.skills.map(({name},i)=>item('skills',i,'','d12:1','reference.skills.'+F.SKILLS[name][0]+F.BOOK,'Outro'));
 const attrs=['agility','smarts','spirit','strength','vigor'];
 const data=fg.read([...rows,...attrs.flatMap(a=>['.'+a+'~d12','.'+a+'Mod~1'])].join(','));
 assert.equal(rows.length,32);assert.equal(catalog.attrs.length,5);
 for(const k of catalog.attrs)assert.equal(data['attrs/'+k].v,14,k);
 for(const {name} of catalog.skills)assert.equal(data['skills/'+name].v,14,name);
});

test('F09 • perícia removida no FG vira zero, remoção local vira X para o nó conhecido',()=>{
 const key='skills/Lutar',base='!'+F.packBase({[key]:6});
 assert.equal(fg.plan({[key]:6},base).set[key],0);
 const p=fg.plan({[key]:0},item('skills','id-1',key,'d6:0','','Fighting')+base);
 assert.ok(p.lines.includes('X~skills/id-1'));
});

test('F10 • limite: Major no FG não substitui o grau Minor já na base comum',()=>{
 const row=item('hindrances','id-1','hinds/fobia','','','Phobia (Major)');
 assert.equal(fg.read(row)['hinds/fobia'].v,2);
 assert.equal(fg.read(row,{}, {'hinds/fobia':'1'})['hinds/fobia'].v,1);
});

test('F11 • segunda perícia homônima e item desconhecido chegam como extras independentes',()=>{
 const rows=[item('skills','a','','d8:0','','Lutar'),item('skills','b','','d6:0','','Fighting'),item('invlist','c','',3,'','X~Y')];
 const got=fg.plan({},rows.join(',')+'!').set;
 assert.equal(got['skills/Lutar'],8);
 assert.deepEqual(JSON.parse(got['extras/skills-b']),['skills','Fighting',6]);
 assert.deepEqual(JSON.parse(got['extras/invlist-c']),['invlist','X~Y',3]);
});

test('F12 • em jogo, riqueza zero vira deadbroke e volta zero, moedas só na criação com regras da mesa',()=>{
 const w=fg.wanted(S.flatten({...play(),wealthDie:0}));
 assert.equal(w.coins,undefined); assert.equal(w.wealth.set.at(-1)[2],1);
 assert.equal(fg.read('.wealth.wealth~d4,.deadbroke~1').wealth.v,0);
 assert.equal(fg.wanted(S.flatten(fresh())).coins.v,500);
});

test('F13 • visibilidade arcana exige liberação online e preserva escolhas anteriores offline',()=>{
 const s=fresh(),unlocks={arcane:true};
 assert.equal(visibility.view(s,{online:true,unlocks}).edge('antecedente-arcano'),true);
 assert.equal(visibility.view(s,{online:false,unlocks}).showPowers,false);
 const old=visibility.view({...s,selectedPowers:['raio'],arcane:'Magia'});
 assert.equal(old.power('raio'),true);assert.equal(old.power('ajuda'),false);
 assert.equal(old.origin('Magia'),true);assert.equal(old.origin('Dom'),false);
});

test('F14 • todas as origens mapeiam perícia, máximo com vantagem e tipo do poder',()=>{
 for(const [arcane,skill,max] of [['Magia','Spellcasting',15],['Milagres','Faith',15],['Psiônicos','Psionics',15],['Ciência Estranha','Weird Science',20],['Dom','Focus',20]]){
  const w=fg.wanted(S.flatten({...fresh(),arcane,selectedPowers:['raio'],edges:{'antecedente-arcano':'free','pontos-de-poder':'paid'}}));
  assert.equal(field(w.arcano,'arcaneskill'),skill); assert.equal(field(w.arcano,'powerpointsmax'),max);
  assert.equal(field(w['selectedPowers/raio'],'traittype'),field(w.arcano,'name'));
 }
});

test('F15 • limite: excluir Antecedente no FG deixa origem e poder que a criação reprova',()=>{
 const key='edges/antecedente-arcano',s={...fresh(),edges:{'antecedente-arcano':'free'},arcane:'Magia',selectedPowers:['raio']};
 const flat=S.flatten(s), p=fg.plan(flat,item('powerlist',1,'selectedPowers/raio','','','Bolt')+'!'+F.packBase({[key]:1,'selectedPowers/raio':1}));
 const next=S.apply(flat,p.set);
 assert.equal(p.set[key],null); assert.equal(next.arcane,'Magia');assert.ok(fg.wanted(next).arcano);
 assert.ok(rules.check(S.unflatten(next,fresh())).issues.some(x=>x.code==='arcane-without-edge'));
});

test('F16 • criação distingue pendências de saldo, quantidade inválida e origem desconhecida',()=>{
 const issues=rules.check({...fresh(),inventory:{[gear[0].id]:-1},arcane:'X',edges:{'antecedente-arcano':'free'}}).issues;
 for(const code of ['gear-quantity','arcane-unknown'])assert.ok(issues.some(i=>i.code===code&&i.severity==='error'));
 assert.ok(issues.some(i=>i.code==='attributes-left'&&i.severity==='pending'));
});

test('F18 • duas perícias avançam juntas, chegam à conta e ao plano FG, undo recusa edição posterior',()=>{
 const s={...play(),advances:3},r=progress.confirm(s,{kind:'skills',ids:['Navegar','Lutar']});
 assert.equal(r.ok,true,r.message);assert.equal(r.afterRank,'Experiente');
 const flat=S.flatten(r.sheet), restored=S.unflatten(flat,fresh()),w=fg.wanted(flat);
 assert.equal(w.advances.v,4); assert.equal(w['skills/Navegar'].v,4);assert.equal(w['skills/Lutar'].v,4);
 assert.equal(w['advanceLog/4'],undefined);assert.equal(progress.undo(restored).sheet.advances,3);
 restored.skills.Lutar=6;assert.equal(progress.undo(restored).ok,false);assert.equal(restored.skills.Navegar,4);
});

test('F19 • progresso recusa log incompatível preservado pela conta e avanço durante criação',()=>{
 const bad=S.unflatten({...S.flatten(play()),'advanceLog/1':'{"number":2}'},fresh());
 assert.equal(S.flatten(bad)['advanceLog/1'],'{"number":2}');
 for(const s of [bad,fresh()])assert.equal(progress.confirm(s,{kind:'reserve'}).ok,false);
});

test('F20 • remover Maior exige reserva e confirmação local, desfazer reabilita reserva',()=>{
 const remove={kind:'hindrance',id:'cego',removeMajor:true,gmApproved:true};
 const s={...play(),hinds:{cego:2}};
 assert.equal(progress.confirm(s,remove).ok,false);
 const saved=progress.confirm(s,{kind:'reserve'}).sheet;
 assert.equal(progress.confirm(saved,{...remove,gmApproved:false}).ok,false);
 const result=progress.confirm(saved,remove);
 assert.equal(result.entry.usedReserve,1);
 assert.equal(progress.confirm(progress.undo(result.sheet).sheet,remove).ok,true);
});

test('F24 • XML contém identidade, escapa caracteres e respeita sinais e recursos zerados',()=>{
 const s={...play(),name:'A<&"\u0002',arcane:'Dom',edges:{'antecedente-arcano':'free'}};
 const xml=fg.xml(S.flatten(s),{wounds:2,fatigue:1,pp:0,bennies:0});
 assert.match(xml,/<name type="string">A&lt;&amp;&quot;<\/name>/);
 for(const [k,v] of Object.entries({wounds:-2,fatigue:-1,bennies:0,powerpoints:0,ficha:s.characterId})){
  assert.equal(xml.match(new RegExp('<'+k+' type="[^"]+">([^<]+)</'+k+'>'))?.[1],String(v));
 }
});

// Extrai só o decodificador sem abrir a página. Dependências de tela simuladas.
function importer(){
 const html=readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 const fn=html.match(/^function importSheetData\(x\).*$/m)?.[0];
 assert.ok(fn,'Decodificador JSON não encontrado');
 const index=list=>Object.fromEntries(list.map(x=>[x.id,x]));
 return vm.runInNewContext(fn+'\nimportSheetData',{initial:fresh,RACAS:races,wealthBase:()=>6,
  hindMap:index(catalog.hinds),edgeMap:index(catalog.edges),gearMap:index(gear),powerMap:index(powers)});
}

test('F25 • JSON importado filtra itens, deduplica poderes e rejeita dado ímpar e raça ausente',()=>{
 const parse=importer(),s={...play(),selectedPowers:['raio','raio','X'],inventory:{x:2,[gear[0].id]:1}};
 const out=parse(s);
 assert.deepEqual([...out.selectedPowers],['raio']);assert.deepEqual({...out.inventory},{[gear[0].id]:1});
 assert.throws(()=>parse({...s,attrs:{Vigor:5}}),/Dado inválido/);
 assert.throws(()=>parse({...s,race:'x'}),/Raça desconhecida/);
});

test('F26 • limite: importador aceita Vigor 2, tradutor transmite d4',()=>{
 const out=importer()({...play(),attrs:{Vigor:2}});
 assert.equal(out.attrs.Vigor,2);
 assert.equal(fg.wanted(S.flatten(out))['attrs/Vigor'].set[0][2],'d4');
});

test('F27 • corrigido: confirmações concorrentes mantêm somente o progresso remoto',()=>{
 const s=play(), a=progress.confirm(s,{kind:'attribute',id:'Vigor'}), b=progress.confirm(s,{kind:'skills',ids:['Lutar','Navegar']});
 assert.ok(a.ok&&b.ok);
 const merged=S.unflatten(S.merge(S.flatten(s),S.flatten(a.sheet),S.flatten(b.sheet)),fresh());
 assert.equal(merged.advances,1);
 assert.equal(merged.attrs.Vigor,s.attrs.Vigor);assert.equal(merged.skills.Navegar,4);
 assert.deepEqual(merged.advanceLog,[b.entry]);
 assert.equal(progress.undo(merged).sheet.skills.Navegar,s.skills.Navegar);
});

test('F28 • limite: progressão permite duas perícias ocultas mas bloqueia Antecedente incompleto',()=>{
 const s=play();
 const hidden=visibility.view(s,{online:true,unlocks:{}});
 assert.equal(hidden.skill('Conjurar'),false); assert.equal(hidden.skill('Fé'),false);
 const result=progress.confirm(s,{kind:'skills',ids:['Conjurar','Fé']});
 assert.equal(result.ok,true); assert.equal(result.sheet.skills.Conjurar,4);
 assert.equal(progress.confirm(s,{kind:'edge',id:'antecedente-arcano'}).ok,false);
});

test('F29 • ganho de atributo no Lendário exige intervalo, não aceita perícia repetida ou decisão estranha',()=>{
 const s={...play(),advances:16};
 const first=progress.confirm(s,{kind:'attribute',id:'Vigor'});
 assert.ok(first.notes.length);
 const next={kind:'attribute',id:'Força'};
 for(const decision of [next,{kind:'skills',ids:['Fé','Fé']},{kind:'X'},null])
   assert.equal(progress.confirm(first.sheet,decision).ok,false);
 const between=progress.confirm(first.sheet,{kind:'reserve'});
 assert.equal(progress.confirm(between.sheet,next).sheet.advances,19);
});

test('F30 • versões simuladas retêm vinte anteriores incluindo a mais recente e pulam automática próxima',async()=>{
 const history=Object.fromEntries(Array.from({length:20},(_,i)=>[String(i),{at:i}]));
 const hist={once:async()=>({val:()=>history}),child:k=>({set:async v=>{history[k]=v},remove:async()=>{delete history[k]}})};
 const opts={ref:{child:k=>{assert.equal(k,'history');return hist}},remote:S.flatten(play()),stamp:50,now:()=>50,newId:()=>'nova',me:'j'};
 await S.keepVersion({...opts,reason:'Automática'});assert.equal(history.nova,undefined);
 await S.keepVersion({...opts,reason:'Antes de restaurar'});
 assert.equal(history[0],undefined);assert.equal(Object.keys(history).length,20);
 assert.deepEqual(JSON.parse(history.nova.json),opts.remote);
});
