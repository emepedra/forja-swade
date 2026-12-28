const {test}=require('node:test'),a=require('node:assert/strict'),X=require('../naval/sheet.js'),R=require('../personagem/progresso.js'),C=require('../personagem/creation-rules.js'),catalog=require('../catalogo.json'),races=require('../racas.json');
const rules=C.createRules({catalog,races}),eng=R.createProgress({catalog,rules}),base=()=>({...rules.initialSheet(),phase:'play'});
test('roundtrip Firebase/JSON e undo: histórico e número preservados; legado sem histórico continua editável',()=>{
 const s=eng.confirm({...base(),advances:4},{kind:'attribute',id:'Agilidade'}).sheet;
 const f=X.flatten(s);a.equal(f.advances,5);a.ok(f['advanceLog/5']);const r=X.unflatten(X.fromTree({advances:5,advanceLog:{5:f['advanceLog/5']},phase:'play',attrs:{Agilidade:6}}),base());a.deepEqual(r.advanceLog,s.advanceLog);a.equal(eng.undo(r).sheet.attrs.Agilidade,4);
 const undo=eng.undo(s).sheet,delta=X.diff(f,X.flatten(undo));a.equal(delta['advanceLog/5'],null);a.equal(delta.advances,4);a.equal(eng.preview({...base(),advances:4},{kind:'reserve'}).ok,true);
});
test('histórico não reconhecido permanece preservado e bloqueia escrita',()=>{const s=X.unflatten({'advanceLog/2':'VALOR DESCONHECIDO',advances:2,phase:'play'},base());a.equal(eng.preview(s,{kind:'reserve'}).ok,false);a.equal(X.flatten(s)['advanceLog/2'],'VALOR DESCONHECIDO');});