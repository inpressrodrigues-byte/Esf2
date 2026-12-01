const assert = require('node:assert/strict');
const test = require('node:test');
const schema = require('../assets/schema-prumo.js');

test('agenda preserva CPF e não mostra UUID sem dados quando a relação ainda não existe', async () => {
  const cpf = {id: 'agenda-cpf', cpf: '00000000023'};
  const uuid = {id: 'agenda-uuid', paciente_id: 'uuid-ficticio'};
  const queries = [];
  const read = async columns => {
    queries.push(columns);
    if (columns.includes('identidade:')) {
      throw {code: 'PGRST200', message: 'Relationship with pacientes_sem_cpf missing'};
    }
    return [cpf, uuid];
  };
  assert.deepEqual(await schema.readWithIdentity(read), {rows: [cpf], supportsIdentity: false});
  assert.equal(queries.length, 2);
  assert.match(queries[0], /identidade:pacientes_sem_cpf/);
  assert.doesNotMatch(queries[1], /pacientes_sem_cpf/);
  await schema.readWithIdentity(read, false);
  assert.equal(queries.length, 3);
});

test('consulta compatível preserva UUID e a relação', async () => {
  const row = {id: 'agenda-uuid', paciente_id: 'uuid-ficticio', identidade: {nome: 'Pessoa fictícia'}};
  const result = await schema.readWithIdentity(async () => [row]);
  assert.deepEqual(result, {rows: [row], supportsIdentity: true});
});

test('erro de rede, permissão ou relação legada não degrada silenciosamente a consulta', async () => {
  for (const error of [new TypeError('Network'), {code: '42501'}, {code: 'PGRST200', message: 'Relação com pacientes ausente'}]) {
    let calls = 0;
    await assert.rejects(schema.readWithIdentity(async () => { calls++; throw error; }), got => got === error);
    assert.equal(calls, 1);
  }
});

test('repetição da sincronização exige ausência confirmada da coluna específica', () => {
  assert.equal(schema.missingColumn({code: 'PGRST204', message: "Could not find the 'municipio' column"}, 'municipio'), true);
  assert.equal(schema.missingColumn({code: '42703', message: 'column atendimentos.paciente_id does not exist'}, 'municipio'), false);
  assert.equal(schema.missingColumn({code: '42501', details: 'municipio'}, 'municipio'), false);
  assert.equal(schema.unavailable({code: 'PGRST202'}), true);
  assert.equal(schema.unavailable({code: '42501'}), false);
});
