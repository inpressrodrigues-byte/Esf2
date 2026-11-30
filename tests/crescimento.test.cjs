const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const assert=require('node:assert/strict');
const window={};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets/crescimento.js'),'utf8'),{window,document:{addEventListener(){}}});
const {ageForReference,score,weightReference,classifyWeight}=window.CrescimentoOMS;
const table=require('../assets/oms-peso-comprimento.json');

test('OMS: usa LMS oficiais de peso para comprimento e altura sem extrapolar',()=>{
  assert.equal(table.comprimento[0].lms.length,651);
  assert.equal(table.altura[1].lms.length,551);
  assert.equal(weightReference(table.comprimento[0],44.99),null);
  assert.equal(weightReference(table.altura[1],120.01),null);
  const boys45=weightReference(table.comprimento[0],45);
  assert.deepEqual([...boys45],[-0.3521,2.441,0.09182]);
  assert.equal(score(boys45,2.441,true),0);
  assert.equal(weightReference(table.comprimento[0],45.1),table.comprimento[0].lms[1]);
  const girls65=weightReference(table.altura[1],65);
  assert.deepEqual([...girls65],[-0.3833,7.2402,0.09113]);
});

test('OMS: separa faixa neonatal pré-termo e aplica correção de idade com limites de 2 e 3 anos',()=>{
  const before=ageForReference('2026-01-01','2026-01-15','32','3');
  assert.equal(before.pretermCurve,true);
  assert.equal(before.corrected,-39);
  const after=ageForReference('2026-01-01','2026-10-01','32','3');
  assert.equal(after.day,220);
  assert.equal(after.pretermCurve,false);
  assert.equal(ageForReference('2026-01-01','2028-01-01','32','0').corrected,null);
  assert.ok(Number.isInteger(ageForReference('2026-01-01','2028-01-01','27','6').corrected));
  assert.equal(ageForReference('2026-01-01','2029-01-01','27','6').corrected,null);
  assert.equal(ageForReference('2026-01-01','2026-03-01','','').unknown,true);
  assert.equal(ageForReference('2026-01-01','2026-03-01','32','7').invalid,true);
  assert.ok(Number.isNaN(ageForReference('2026-02-29','2026-03-01','38','0').day));
});

test('SISVAN: cortes para peso por comprimento ou altura de menores de cinco anos',()=>{
  for(const [z,expected] of [
    [-3.01,'Magreza acentuada'],[-3,'Magreza'],[-2,'Eutrofia'],[1,'Eutrofia'],
    [1.01,'Risco de sobrepeso'],[2,'Risco de sobrepeso'],[2.01,'Sobrepeso'],[3,'Sobrepeso'],[3.01,'Obesidade']
  ])assert.equal(classifyWeight(z),expected);
});
