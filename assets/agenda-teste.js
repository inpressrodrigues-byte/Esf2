(() => {
  'use strict';

  const storageKey = 'prumo-agenda-teste-v1';
  const unidade = 'UBS de teste';
  const enfermeira = 'Enfermeira de teste';
  const medico = 'Médico de teste';
  const timeZone = 'America/Sao_Paulo';
  const calendar = new Intl.DateTimeFormat('sv-SE', {timeZone});
  const dateTime = new Intl.DateTimeFormat('pt-BR', {timeZone, dateStyle:'short', timeStyle:'short'});
  const closed = ['Concluído', 'Cancelado', 'Faltou'];
  const byId = id => document.getElementById(id);
  const now = () => new Date().toISOString();
  const key = () => crypto.randomUUID();
  const dateBR = value => value ? value.split('-').reverse().join('/') : '';
  const dateAt = (day, time) => new Date(day + 'T' + time + ':00-03:00').toISOString();
  const dayAt = offset => calendar.format(new Date(Date.now() + offset * 86400000));

  function makePatient(number, internal = false) {
    const month = String((number - 1) % 12 + 1).padStart(2, '0');
    return {
      id:key(), cpf:internal ? null : String(number).padStart(11, '0'), unidade,
      nome:'Paciente Teste ' + number, nascimento:'1990-' + month + '-15',
      nome_mae:'Mãe Fictícia ' + number
    };
  }

  function initialData() {
    const patients = [makePatient(1), makePatient(2), makePatient(3, true)];
    const slots = [];
    for (let offset = 0; offset < 8; offset++) {
      const day = dayAt(offset);
      for (const [profissional, hours] of [
        [enfermeira, ['08:00','09:00','10:00','11:00','13:00','14:00','15:00','16:00','17:00','18:00']],
        [medico, ['08:30','09:30','10:30','13:30','14:30','15:30','16:30','17:30']]
      ]) {
        for (const time of hours) {
          slots.push({id:key(), unidade, profissional, inicio:dateAt(day,time),
            profissional_id:profissional === enfermeira ? 'enfermeira-teste' : 'medico-teste'});
        }
      }
    }
    const slot = slots[1];
    const today = {
      id:key(), cpf:patients[0].cpf, unidade, horario:slot.inicio, horario_id:slot.id,
      estado:'Agendado', profissional:slot.profissional, motivo:'Testes rápidos (simulação)',
      criado_em:dateAt(dayAt(0), '08:00'), versao:1
    };
    const past = {
      id:key(), cpf:patients[1].cpf, unidade, horario:dateAt(dayAt(-1), '10:00'),
      estado:'Concluído', profissional:medico, motivo:'Consulta fictícia anterior',
      criado_em:dateAt(dayAt(-1), '09:00'), versao:1
    };
    return {patients, slots, appointments:[today,past], notes:[], history:[], nextPatient:4};
  }

  function load() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey));
      if (saved && Array.isArray(saved.patients) && Array.isArray(saved.appointments)) return saved;
    } catch {}
    return initialData();
  }

  const status = byId('teste-status');
  let data = load();
  function persist(next) {
    data = next;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      status.textContent = 'O navegador não consegue manter os registros ao recarregar esta aba.';
    }
  }
  persist(data);

  const isOccupied = row => !['Cancelado','Faltou'].includes(row.estado);
  const findPatient = appointment => data.patients.find(patient => patient.id === appointment.paciente_id ||
    (appointment.cpf && patient.cpf === appointment.cpf));
  const tableRows = {
    pacientes: () => data.patients.filter(p => p.cpf).map(p => ({...p,nasc:p.nascimento})),
    pacientes_sem_cpf: () => data.patients.filter(p => !p.cpf),
    agenda_ubs: () => data.appointments.map(row => {
      const patient = findPatient(row);
      return {...row, pacientes:row.cpf ? {...patient,nasc:patient?.nascimento} : null, identidade:row.paciente_id ? patient : null};
    }),
    agenda_horarios: () => data.slots.map(slot => ({...slot,
      agenda_ubs:data.appointments.filter(row => row.horario_id === slot.id)})),
    agenda_ubs_informacoes: () => data.notes,
    agenda_ubs_historico: () => data.history
  };

  function validSlot(rows, appointment) {
    return !appointment.horario_id || !isOccupied(appointment) || !rows.some(row =>
      row.id !== appointment.id && row.horario_id === appointment.horario_id && isOccupied(row));
  }

  function recordEvent(db, row) {
    db.history.push({agenda_id:row.id, estado:row.estado, versao:row.versao,
      responsavel:enfermeira, anotacao:row.devolutiva, registrado_em:now()});
  }

  function write(table, operation, predicate, payload) {
    const next = structuredClone(data);
    let affected = [];
    if (table === 'agenda_ubs') {
      const existing = next.appointments.find(predicate);
      if (operation === 'update' && !existing) return [];
      if (operation === 'insert' && !findPatient(payload)) throw Error('Cadastro fictício indisponível.');
      const row = operation === 'insert'
        ? {...payload,versao:1,criado_em:now()}
        : {...existing,...payload,versao:existing.versao + 1};
      if (!validSlot(next.appointments,row)) throw Error('Vaga reservada.');
      if (payload.triagem) Object.assign(row,{triado_em:now(),triado_profissional:enfermeira});
      next.appointments = [...next.appointments.filter(other => other.id !== row.id),row];
      recordEvent(next,row);
      affected = [row];
    } else if (table === 'agenda_ubs_informacoes') {
      const previous = operation === 'update' ? next.notes.find(predicate) : null;
      if (operation === 'update' && !previous) return [];
      const id = previous?.agenda_id || payload.agenda_id;
      if (!next.appointments.some(row => row.id === id && !closed.includes(row.estado))) return [];
      if (operation === 'insert' && next.notes.some(note => note.agenda_id === id)) {
        throw Object.assign(Error('Já existe uma anotação.'),{code:'23505'});
      }
      const note = {agenda_id:id, texto:payload.texto, versao:(previous?.versao || 0) + 1};
      next.notes = [...next.notes.filter(other => other.agenda_id !== id),note];
      affected = [note];
    } else if (table === 'agenda_horarios') {
      if (operation === 'insert') {
        affected = payload.map(slot => ({...slot,id:key(),profissional_id:'enfermeira-teste'}));
        next.slots.push(...affected);
      } else if (operation === 'delete') {
        affected = next.slots.filter(slot => predicate(slot) &&
          !next.appointments.some(row => row.horario_id === slot.id));
        next.slots = next.slots.filter(slot => !affected.includes(slot));
      }
    }
    persist(next);
    return affected;
  }

  // Implements the query operations used by the shared agenda, without network I/O.
  function from(table) {
    const filters = [];
    const ordering = [];
    let operation = 'read', payload;
    const predicate = row => filters.every(filter => filter(row));
    function run() {
      try {
        const rows = operation === 'read' ? tableRows[table]().filter(predicate) : write(table,operation,predicate,payload);
        rows.sort((a,b) => {
          for (const field of ordering) {
            const compared = String(a[field] ?? '').localeCompare(String(b[field] ?? ''));
            if (compared) return compared;
          }
          return 0;
        });
        return {data:rows,error:null};
      } catch (error) {
        return {data:null,error};
      }
    }
    const builder = {
      select:() => builder,
      eq: (field,value) => add(row => row[field.replace('dados->>','')] === value),
      in: (field,values) => add(row => values.includes(row[field.replace('dados->>','')])),
      gte: (field,value) => add(row => row[field] >= value),
      lt: (field,value) => add(row => row[field] < value),
      ilike(field,pattern) {
        const terms = pattern.toLocaleLowerCase('pt-BR').split('%').filter(Boolean);
        return add(row => {
          const text = String(row[field.replace('dados->>','')] || '').toLocaleLowerCase('pt-BR');
          let start = 0;
          return terms.every(term => {
            const at = text.indexOf(term,start);
            if (at < 0) return false;
            start = at + term.length;
            return true;
          });
        });
      },
      or(expression) {
        const [,start,end] = expression.match(/^and\(horario\.gte\.([^,]+),horario\.lt\.([^)]+)\)/) || [];
        return add(row => (row.horario || row.criado_em) >= start && (row.horario || row.criado_em) < end);
      },
      order(field) { ordering.push(field); return builder; },
      insert(value) { operation = 'insert'; payload = value; return builder; },
      update(value) { operation = 'update'; payload = value; return builder; },
      delete() { operation = 'delete'; return builder; },
      limit(count) { const {data,error} = run(); return {data:data?.slice(0,count),error}; },
      range(first,last) { const {data,error} = run(); return {data:data?.slice(first,last+1),error}; },
      maybeSingle() { const {data,error} = run(); return {data:data?.[0] || null,error}; },
      then(resolve,reject) { return Promise.resolve(run()).then(resolve,reject); }
    };
    function add(filter) { filters.push(filter); return builder; }
    return builder;
  }

  const element = (tag,text) => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };
  const dialog = byId('teste-dialogo'), body = byId('dialogo-conteudo');
  const confirm = byId('dialogo-confirmar');
  const close = byId('dialogo-fechar');
  close.onclick = () => dialog.close();
  function show(title,text,action,confirmLabel,danger = false) {
    byId('dialogo-titulo').textContent = title;
    body.replaceChildren(element('p',text));
    close.textContent = action ? 'Cancelar' : 'Fechar';
    confirm.hidden = !action;
    confirm.className = 'btn ' + (danger ? 'btn-danger' : 'btn-p');
    confirm.textContent = confirmLabel || '';
    confirm.onclick = action ? () => {dialog.close();action();} : null;
    dialog.showModal();
    close.focus();
  }

  function remove(patient) {
    const appointmentIds = new Set(data.appointments.filter(row =>
      row.paciente_id === patient.id || (patient.cpf && row.cpf === patient.cpf)).map(row => row.id));
    show('Excluir paciente fictício', patient.nome + ' será excluído junto com os agendamentos, a triagem e as anotações deste teste.', () => {
      persist({...data,
        patients:data.patients.filter(row => row.id !== patient.id),
        appointments:data.appointments.filter(row => !appointmentIds.has(row.id)),
        notes:data.notes.filter(row => !appointmentIds.has(row.agenda_id)),
        history:data.history.filter(row => !appointmentIds.has(row.agenda_id))
      });
      renderPatients();
      const day = byId('eq-dia').value;
      EquipeAPS.limpar();
      EquipeAPS.navegar('equipe');
      const current = byId('eq-dia');
      if (current.value !== day) {
        current.value = day;
        current.dispatchEvent(new Event('change'));
      }
      status.textContent = patient.nome + ' excluído do ambiente de teste.';
      byId('novo-paciente').focus();
    },'Excluir paciente',true);
  }

  function renderPatients() {
    const list = byId('pacientes');
    list.replaceChildren();
    if (!data.patients.length) list.append(element('li','Nenhum paciente fictício cadastrado.'));
    for (const patient of data.patients) {
      const item = element('li',''), details = element('div','');
      details.append(element('strong',patient.nome),element('span',[
        patient.cpf || 'Sem CPF',dateBR(patient.nascimento),patient.nome_mae
      ].join(' · ')));
      const button = element('button','Excluir');
      button.type = 'button';
      button.className = 'btn btn-s';
      button.setAttribute('aria-label','Excluir ' + patient.nome);
      button.onclick = () => remove(patient);
      item.append(details,button);
      list.append(item);
    }
  }

  function openChart(patient) {
    if (!patient) return;
    show('Prontuário de teste', [patient.nome,dateBR(patient.nascimento),patient.nome_mae].join(' · '));
    const encounters = data.appointments.filter(row => findPatient(row)?.id === patient.id);
    body.append(element('h3','Atendimentos'));
    if (!encounters.length) body.append(element('p','Nenhum atendimento registrado.'));
    for (const row of encounters) {
      body.append(element('p',[dateTime.format(new Date(row.horario || row.criado_em)),
        row.estado,row.profissional,row.motivo,AgendaClinica.summary(row),
        data.notes.find(note => note.agenda_id === row.id)?.texto].filter(Boolean).join(' · ')));
    }
  }

  Object.assign(window,{
    _sb:{from},
    CURRENT_AUTH_USER_ID:'enfermeira-teste',
    CURRENT_USER_PROFILE:{nome:enfermeira,unidade},
    MODULOS_ATENDIMENTO:{
      'Consulta Geral':{page:'consulta-geral'},
      'IST / Testes Rápidos':{page:'ist'},
      'Abertura de Pré-Natal':{page:'pn-abertura'}
    },
    moduloAtivo:() => true,
    escopoDadosClinicos:() => ({chave:'agenda-teste',unidade,permitido:true,municipal:false}),
    temPermissao:permission => permission === 'ver_historico',
    carregarPacientes:() => ({}),
    formatarDataBR:dateBR,
    IdentidadePaciente:{uuid:value => /^[a-f0-9-]{36}$/.test(value)},
    ProntuarioAPS:{abrirIdentidade:id => openChart(data.patients.find(patient => patient.id === id))},
    abrirPaciente:cpf => openChart(data.patients.find(patient => patient.cpf === cpf)),
    ChamadorAPS:{caller(){},panel(){}}
  });

  AgendaClinica.encounter = (row,tipo) => {
    const patient = findPatient(row);
    if (!patient) return;
    show('Atendimento de teste',[patient.nome,tipo,AgendaClinica.summary(row)].filter(Boolean).join(' · '),() => {
      const updated = write('agenda_ubs','update',item => item.id === row.id && item.estado === 'Em atendimento',{estado:'Concluído'});
      if (updated.length) EquipeAPS.navegar('equipe');
    },'Concluir atendimento');
  };

  byId('novo-paciente').onclick = () => {
    const patient = makePatient(data.nextPatient);
    persist({...data,patients:[...data.patients,patient],nextPatient:data.nextPatient + 1});
    renderPatients();
    status.textContent = patient.nome + ' criado. Use o nome, o CPF ou o nascimento para agendar.';
  };
  renderPatients();
  EquipeAPS.navegar('equipe');
})();
