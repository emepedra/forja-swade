const {test}=require('node:test'),a=require('node:assert/strict');
const {createRules}=require('../personagem/creation-rules.js');
const catalog=require('../catalogo.json'),races=require('../racas.json'),powers=require('../poderes.json'),gear=require('../equipamentos.json');
const R=createRules({catalog,races,powers,gear});
const sheet=(over={})=>{const s=R.initialSheet();for(const [k,v] of Object.entries(over))s[k]=v&&typeof v==='object'&&!Array.isArray(v)?{...s[k],...v}:v;return s};
const codes=(s,severity='error',options)=>R.check(s,options).issues.filter(i=>i.severity===severity).map(i=>i.code);
const has=(s,code,severity='error',options)=>a.ok(codes(s,severity,options).includes(code),code+' ausente: '+JSON.stringify(R.check(s,options).issues));

test('todos os pré-requisitos do catálogo são entendidos',()=>{
 for(const e of catalog.edges){const r=R.requirements(e.id);a.ok(r.some(x=>x.type==='rank'),e.id+' sem estágio');a.ok(!r.some(x=>x.type==='manual'),e.id+': '+e.req)}
});
test('ficha nova é legal e lista o que falta escolher',()=>{
 const r=R.check(R.initialSheet());a.equal(r.legal,true);a.equal(r.complete,false);
 a.deepEqual(r.issues.map(i=>i.code).sort(),['attributes-left','free-edge-left','skills-left']);
});
test('personagem completo não tem erro nem pendência',()=>{
 const s=sheet({attrs:{Agilidade:8,Astúcia:6,Espírito:6,Vigor:6},skills:{Lutar:8,Atirar:8,Navegar:8,Furtividade:6,Perceber:6,Persuadir:6},edges:{ambidestro:'free'}});
 const r=R.check(s);a.deepEqual(r.issues,[]);a.equal(r.complete,true);
});
test('perícia custa 1 até o atributo e 2 acima dele',()=>{
 a.equal(R.budget(sheet({skills:{Lutar:4}})).skills.spent,1);
 a.equal(R.budget(sheet({skills:{Lutar:8}})).skills.spent,5);
 a.equal(R.budget(sheet({attrs:{Agilidade:8},skills:{Lutar:8}})).skills.spent,3);
 a.equal(R.budget(sheet({attrs:{Agilidade:6},skills:{Atletismo:8}})).skills.spent,3);
});
test('atributo extra custa 2, perícia 1, vantagem 2 e recursos 1',()=>{
 const s=sheet({hinds:{curioso:2,heroico:2},attrs:{Agilidade:12,Vigor:8},skills:{Lutar:12,Atirar:12,Navegar:8}});
 let b=R.budget(s);a.deepEqual([b.attributes.extra,b.skills.extra,b.hindrances.used,b.hindrances.left],[1,1,3,1]);
 a.equal(R.check(s).legal,true);s.money=1;a.equal(R.check(s).legal,true);
 s.edges.prontidao='paid';const i=R.check(s).issues.find(x=>x.code==='points-exceeded');a.equal(i.amount,2);a.match(i.message,/Faltam 2 pontos/);
});
test('complicações acima de 4 pontos são permitidas, mas não rendem mais',()=>{
 const s=sheet({hinds:{curioso:2,heroico:2,arrogante:2}});a.equal(R.budget(s).hindrances.available,4);a.equal(R.check(s).legal,true);has(s,'points-over-cap','notice');
});
test('máximo é d12, ou d12+1 quando a raça começa em d6',()=>{
 has(sheet({attrs:{Vigor:14}}),'trait-above-max');
 a.ok(!codes(sheet({race:'dwarf',attrs:{Vigor:14}})).includes('trait-above-max'));
 a.ok(!codes(sheet({race:'avian',skills:{Perceber:14}})).includes('trait-above-max'));
 has(sheet({race:'dwarf'}),'trait-below-base');has(sheet({attrs:{Vigor:7}}),'trait-invalid');has(sheet({skills:{Lutar:2}}),'trait-invalid');
});
test('Jovem reduz os pontos e a versão maior exige Pequeno',()=>{
 let b=R.budget(sheet({hinds:{jovem:1}}));a.deepEqual([b.attributes.points,b.skills.points],[4,10]);
 b=R.budget(sheet({hinds:{jovem:2}}));a.deepEqual([b.attributes.points,b.skills.points],[3,10]);
 has(sheet({hinds:{jovem:2}}),'young-needs-small');a.equal(R.check(sheet({hinds:{jovem:2,pequeno:1}})).legal,true);
});
test('Idoso desconta até 5 pontos só de perícias de Astúcia; Cego dá uma vantagem',()=>{
 a.equal(R.budget(sheet({hinds:{idoso:2},attrs:{Astúcia:8},skills:{Pesquisar:8,Curar:8,Lutar:4}})).skills.spent,2);
 a.equal(R.budget(sheet({hinds:{idoso:2},skills:{Lutar:4}})).skills.spent,1);
 a.equal(R.budget(sheet({hinds:{cego:2}})).edges.free,2);
});
test('nível de complicação e complicação racial',()=>{
 has(sheet({hinds:{cauteloso:2}}),'hindrance-level');has(sheet({hinds:{curioso:1}}),'hindrance-level');
 has(sheet({race:'elf',attrs:{Agilidade:6},hinds:{desastrado:1}}),'hindrance-racial');
 a.equal(R.budget(sheet({race:'android'})).hindrances.taken,0);
});
test('incompatibilidades valem também para o que vem da raça',()=>{
 for(const [h,l,e] of [['lento',1,'ligeiro'],['hesitante',1,'rapido'],['ma-sorte',2,'sorte'],['obeso',1,'musculoso'],['pobreza',1,'rico']])has(sheet({hinds:{[h]:l},edges:{[e]:'free'}}),'conflict');
 has(sheet({race:'small',attrs:{Espírito:6},hinds:{'ma-sorte':2}}),'conflict');
});
test('pré-requisitos de atributo, vantagem, complicação e alternativas',()=>{
 has(sheet({edges:{ambidestro:'free'}}),'edge-requirement');
 has(sheet({edges:{'podre-de-rico':'free'}}),'edge-requirement');
 has(sheet({edges:{ameacador:'free'}}),'edge-requirement');a.equal(R.check(sheet({edges:{ameacador:'free'},hinds:{feio:1}})).legal,true);
 has(sheet({edges:{'tiro-mortal':'free'}}),'edge-requirement');
 a.equal(R.check(sheet({attrs:{Agilidade:8},skills:{Atletismo:8},edges:{'tiro-mortal':'free'}})).legal,true);
 a.equal(R.check(sheet({attrs:{Agilidade:8},skills:{Atirar:8},edges:{'tiro-mortal':'free'}})).legal,true);
});
test('Arma Predileta exige a arma e a perícia dela em d8',()=>{
 const s=sheet({attrs:{Agilidade:8},skills:{Lutar:8},edges:{'arma-predileta':'free'}});has(s,'edge-requirement');
 s.edgeOptions['arma-predileta']={weaponSkill:'Lutar',weaponName:'Sabre'};a.equal(R.check(s).legal,true);
 s.edgeOptions['arma-predileta'].weaponSkill='Atirar';has(s,'edge-requirement');
});
test('a criação só aceita estágio Novato; o estágio pode ser informado',()=>{
 const s=sheet({attrs:{Agilidade:8},skills:{Lutar:8},edges:{bloquear:'free'}});has(s,'edge-rank');a.ok(!codes(s,'error',{rank:1}).includes('edge-rank'));
});
test('vantagens gratuitas: excesso, sobra e troca que devolve pontos',()=>{
 has(sheet({race:'elf',attrs:{Agilidade:6},edges:{prontidao:'free'}}),'free-edges-exceeded');
 has(sheet({hinds:{curioso:2},edges:{prontidao:'paid'}}),'free-edge-swap','notice');
 a.equal(R.budget(sheet({race:'halfelf',heritage:'elf',attrs:{Agilidade:6}})).edges.free,0);a.equal(R.budget(sheet({race:'halfelf'})).edges.free,1);
});
test('poderes: origem, limite, estágio, repetição e regra da mesa para Cura',()=>{
 const s=over=>sheet({edges:{'antecedente-arcano':'free'},arcane:'Magia',skills:{Conjurar:4},...over});
 a.ok(codes(s({arcane:''}),'pending').includes('arcane-missing'));has(s({skills:{}}),'arcane-skill','pending');
 a.equal(R.check(s({selectedPowers:['raio','rajada','protecao']})).legal,true);
 has(s({selectedPowers:['raio','rajada','protecao','medo']}),'power-limit');has(s({selectedPowers:['raio','raio']}),'power-repeated');has(s({selectedPowers:['voar']}),'power-rank');
 has(s({selectedPowers:['cura']}),'power-rank');a.equal(R.check(s({selectedPowers:['cura'],campaignRules:false})).legal,true);
 a.equal(R.check(s({hinds:{curioso:2},edges:{'antecedente-arcano':'free','novos-poderes':'paid'},selectedPowers:['raio','rajada','protecao','medo','ferir']})).legal,true);
 has(sheet({arcane:'Magia'}),'arcane-without-edge');has(sheet({selectedPowers:['raio']}),'power-limit');
});
test('dinheiro inicial, Rico, Pobreza, recursos extras e gasto acima do saldo',()=>{
 a.equal(R.funds(sheet()).total,500);a.equal(R.funds(sheet({edges:{rico:'free'}})).total,1500);a.equal(R.funds(sheet({edges:{rico:'free','podre-de-rico':'paid'}})).total,2500);
 a.equal(R.funds(sheet({hinds:{pobreza:1}})).total,250);a.equal(R.funds(sheet({money:1})).total,1500);
 const horse=gear.find(g=>g.name==='Cavalo de Guerra');has(sheet({inventory:{[horse.id]:1}}),'funds-exceeded');has(sheet({money:-1}),'money-invalid');has(sheet({baseFunds:900}),'funds-custom','notice');
});
test('decide explica a recusa, não muda a ficha recebida e devolve a nova',()=>{
 const s=sheet(),copy=JSON.stringify(s);let r=R.decide(s,{type:'edge',id:'ambidestro'});
 a.equal(r.legal,false);a.equal(r.sheet,null);a.match(r.reasons[0].message,/Ambidestro exige Agilidade d8\+; a ficha tem Agilidade d4/);a.equal(r.reasons[0].page,42);
 r=R.decide(s,{type:'edge',id:'prontidao'});a.equal(r.sheet.edges.prontidao,'free');a.equal(JSON.stringify(s),copy);
 r=R.decide(r.sheet,{type:'edge',id:'corajoso'});a.deepEqual(r.reasons.map(x=>x.code).sort(),['edge-requirement','points-exceeded']);
 a.equal(R.decide(s,{type:'edge',id:'nao-existe'}).legal,false);
});
test('decide recusa baixar o que sustenta outra escolha',()=>{
 const s=sheet({attrs:{Agilidade:8},edges:{ambidestro:'free'}});a.equal(R.decide(s,{type:'attribute',name:'Agilidade',value:6}).reasons[0].code,'edge-requirement');
 const p=sheet({hinds:{curioso:2},edges:{prontidao:'free',aristocrata:'paid'}});a.equal(R.decide(p,{type:'hindrance',id:'curioso',level:0}).reasons[0].code,'points-exceeded');
});
test('decide permite consertar aos poucos uma ficha inválida',()=>{
 const s=sheet({attrs:{Agilidade:12,Vigor:12}});a.equal(R.check(s).legal,false);
 a.equal(R.decide(s,{type:'attribute',name:'Vigor',value:10}).legal,true);a.equal(R.decide(s,{type:'attribute',name:'Força',value:6}).legal,false);
});
test('trocar de raça preserva os passos comprados e recusa o que não cabe',()=>{
 const s=sheet({attrs:{Vigor:8}});let r=R.decide(s,{type:'race',race:'dwarf'});a.equal(r.sheet.attrs.Vigor,10);a.equal(R.budget(r.sheet).attributes.spent,2);
 r=R.decide(sheet({edges:{prontidao:'free'}}),{type:'race',race:'elf'});a.equal(r.reasons[0].code,'free-edges-exceeded');
 a.equal(R.decide(s,{type:'race',race:'__proto__'}).legal,false);
});
test('em jogo os pontos de criação não contam, mas as outras regras sim',()=>{
 const s=sheet({phase:'play',attrs:{Agilidade:12,Vigor:12,Força:12},skills:{Lutar:12},edges:{bloquear:'paid'}});
 a.equal(R.check(s).legal,true);a.equal(R.check(s).phase,'play');has(s,'edge-rank','error',{rank:0});
 s.attrs.Vigor=14;has(s,'trait-above-max');s.edges.profissional='paid';s.edgeOptions.profissional={trait:'attrs|Vigor'};a.equal(R.check(s).legal,true);
});
test('item desconhecido, criado no FG, vira aviso e não derruba a ficha',()=>{
 const s=sheet({skills:{Astronavegação:6},hinds:{'marca-negra':1},edges:{'pe-do-mar':'free'},selectedPowers:[]});
 a.equal(R.check(s).legal,true);a.deepEqual(codes(s,'notice').sort(),['edge-unknown','hindrance-unknown','trait-unknown']);
 a.doesNotThrow(()=>R.check({}));a.doesNotThrow(()=>R.check(undefined));
});
