(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PrumoSchema = api;
})(globalThis, function () {
  'use strict';

  const missingColumns = new Set(['42703', 'PGRST204']);
  const schemaErrors = new Set(['42P01', 'PGRST200', 'PGRST202', 'PGRST205', ...missingColumns]);
  const details = error => [error?.message, error?.details, error?.hint].filter(Boolean).join(' ');
  const mentions = (error, name) => details(error).toLowerCase()
    .split(/[^a-z0-9_]+/).includes(name);

  function missingColumn(error, column) {
    return missingColumns.has(error?.code) && mentions(error, column);
  }

  function unavailable(error) {
    return schemaErrors.has(error?.code);
  }

  function missingIdentity(error) {
    return missingColumn(error, 'paciente_id') ||
      ['42P01', 'PGRST200', 'PGRST205'].includes(error?.code) && mentions(error, 'pacientes_sem_cpf');
  }

  const legacy = '*,pacientes(nome:dados->>nome,nasc:dados->>nasc)';
  const extended = legacy + ',identidade:pacientes_sem_cpf(nome,nascimento,nome_mae,cns,cpf)';

  async function readWithIdentity(read, supported) {
    if (supported !== false) {
      try {
        return {rows: await read(extended), supportsIdentity: true};
      } catch (error) {
        if (!missingIdentity(error)) throw error;
      }
    }
    const rows = await read(legacy);
    return {rows: rows.filter(row => !!row.cpf || !row.paciente_id), supportsIdentity: false};
  }

  return Object.freeze({missingColumn, unavailable, readWithIdentity});
});
