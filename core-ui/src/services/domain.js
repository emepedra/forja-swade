import * as X from '../../../naval/sheet.js';
import * as A from '../../../naval/acao.js';
import * as R from '../../../naval/recursos.js';
import * as M from '../../../naval/model.js';
import catalog from '../../../naval/catalog.json' with {type:'json'};
// Os módulos UMD exportam via CommonJS no Node e via global no navegador.
const pick=(m,k)=>globalThis[k]||Reflect.get(m,'default');
export const sheetCodec=pick(X,'ForjaSheet'), rulesAction=pick(A,'ForjaAcao'), resources=pick(R,'ForjaRecursos');
export const shipModel=pick(M,'ForjaNavalModel').createModel(catalog);
