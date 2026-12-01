(() => {
  'use strict';
  const host=()=>document.getElementById('equipe-painel');
  const flows={
    'Aguardando vaga':['Agendado','Aguardando atendimento','Cancelado'],
    'Agendado':['Agendado','Aguardando atendimento','Faltou','Cancelado'],
    'Aguardando atendimento':['Em escuta','Cancelado'],
    'Em escuta':['Triagem concluída','Compartilhado','Concluído'],
    'Triagem concluída':['Em atendimento','Cancelado'],
    'Em atendimento':['Em observação','Compartilhado','Concluído'],
    'Em observação':['Em atendimento','Compartilhado','Concluído'],
    'Compartilhado':['Respondido','Cancelado'],'Respondido':['Em atendimento','Concluído']
  };
  function fase(estado){
    if(['Aguardando vaga','Agendado'].includes(estado))return 'Agendados';
    if(['Aguardando atendimento','Em escuta'].includes(estado))return 'Triagem';
    if(['Cancelado','Concluído','Faltou'].includes(estado))return 'Encerrados';
    return 'Atendimento';
  }
  let generation=0,timer,sequence=0,retomar;
  function node(tag,text){const n=document.createElement(tag);if(text)n.textContent=text;return n;}
  function btn(text,action){const b=node('button',text);b.type='button';b.className='btn btn-s';b.onclick=action;return b;}
  function field(parent,label,type,key,choices) {
    const l=node('label',label),c=node(choices?'select':type==='textarea'?'textarea':'input');
    c.setAttribute('aria-label',label);l.className='f';if(choices)for(const name of choices)c.append(new Option(name,name));
    else if(type!=='textarea')c.type=type;
    if(key)c.id='eq-'+key;l.append(c);parent.append(l);return c;
  }
  const calendarDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'});
  function today(){return calendarDay.format(new Date());}
  const civil=value=>new Date(value+'T12:00:00Z');
  const iso=date=>date.toISOString().slice(0,10);
  const agendaMode='Agenda e fila';
  const normalize=value=>String(value||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
  const digits=value=>String(value||'').replace(/\D/g,'');
  function birthDate(value){
    const text=String(value||'').trim();
    const br=text.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/)||text.match(/^(\d{2})(\d{2})(\d{4})$/);
    const date=br?br[3]+'-'+br[2].padStart(2,'0')+'-'+br[1].padStart(2,'0'):text;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return '';
    const parsed=civil(date);
    return Number.isFinite(+parsed)&&iso(parsed)===date?date:'';
  }
  function patientQuery(value){
    const term=String(value||'').trim();
    const nasc=birthDate(term);
    if(nasc)return {nasc};
    if(/^[0-9.\- ]+$/.test(term)&&digits(term).length===11)return {cpf:digits(term)};
    const words=term.match(/[\p{L}\p{M}]+/gu)||[];
    return words.join('').length>=3?{words}:null;
  }
  function matchesPatient(person,query){
    if(query.nasc)return birthDate(person.nasc||person.nascimento)===query.nasc;
    if(query.cpf)return digits(person.cpf)===query.cpf;
    const nome=normalize(person.nome);
    return query.words.every(word=>nome.includes(normalize(word)));
  }
  function limpar(){retomar=null;generation++;sequence++;clearInterval(timer);host()?.replaceChildren();}
  const active=(g,scope)=>g===generation&&document.getElementById('pg-equipe')?.classList.contains('on')
    && temPermissao('ver_historico')&&escopoDadosClinicos().chave===scope;
  function navegar(page){
    if(page==='prontuario')return;
    if(page==='equipe'&&retomar&&retomar.scope===escopoDadosClinicos().chave&&temPermissao('ver_historico')){
      retomar.atualizar();return;
    }
    limpar();if(page!=='equipe'||!temPermissao('ver_historico'))return;
    const s=escopoDadosClinicos(),g=generation,root=host();
    if(!s.permitido||!_sb||window.MODO_OFFLINE){root.append(node('p','Entre com uma conta conectada à UBS para consultar a agenda compartilhada.'));return;}
    const toolbar=node('div');toolbar.className='agenda-filtros';
    const unidades=s.municipal?(window.ESFUnidadesToledo?.unidades||[]).map(u=>u.nome):[s.unidade];
    const unit=field(toolbar,'UBS','', 'unidade',unidades);
    if(s.unidade&&unidades.includes(s.unidade))unit.value=s.unidade;
    const mode=field(toolbar,'Exibir','','visao',[agendaMode,'Aguardando vaga','Cuidado compartilhado','Vacinação','Retornos de vacina','Atividades coletivas','Imóveis','Produção']);
    const day=field(toolbar,'Dia da agenda','date','dia');day.value=today();
    const dates=node('div');dates.className='agenda-datas';
    dates.append(btn('Hoje',()=>{day.value=today();segment='Todos';refresh();}));day.parentElement.after(dates);
    const professional=field(toolbar,'Profissional da agenda','','profissional',['Todos os profissionais']);
    professional.options[0].value='';
    const search=field(toolbar,'Buscar na agenda','search','busca');
    search.placeholder='Nome, CPF ou nascimento';
    const actions=node('div');actions.className='agenda-datas';
    function abrirEntrada(estado){
      entry.open=true;
      const controle=entry.querySelector('#eq-entrada-agenda');
      if(controle){controle.value=estado;controle.dispatchEvent(new Event('change'));}
      entry.querySelector('input:not([hidden]):not([type=checkbox])')?.focus();
    }
    actions.append(btn('Novo agendamento',()=>abrirEntrada('Agendado')),btn('Encaixe',()=>abrirEntrada('Aguardando atendimento')));
    toolbar.append(actions);
    const state=node('p');state.setAttribute('role','status');
    const entry=node('details'),list=node('div');entry.className='card';list.className='card';root.append(toolbar,entry,state,list);
    let rows=[],vagasDia=[],patients={},viewKey='',writeLock=false,segment='Todos',preencherPaciente,expanded=null;
    const identidadeCompativel=new Map();
    const current=()=>active(g,s.chave);
    const filterKey=()=>JSON.stringify([unit.value,mode.value,day.value]);
    function patientName(cpf,row){return row?.identidade?.nome||row?.pacientes?.nome||patients[cpf]?.nome||cpf||'Cadastro indisponível';}
    function patientForRow(row){
      return {...patients[row.cpf],...row.pacientes,...row.identidade,
        cpf:row.cpf||row.identidade?.cpf||'',nome:patientName(row.cpf,row)};
    }
    function pickPatient(grid){
      const box=node('div');box.className='agenda-busca-paciente';grid.append(box);
      const input=field(box,'Buscar paciente','search','paciente-busca');
      input.placeholder='Nome completo, CPF ou data de nascimento';
      input.maxLength=180;input.autocomplete='off';
      const output=node('div'),message=node('p');message.setAttribute('role','status');box.append(output,message);
      let timeout,queryVersion=0,selection=null;
      const currentQuery=(version,u)=>current()&&input.isConnected&&u===unit.value&&version===queryVersion;
      function select(person,focus=false){
        queryVersion++;clearTimeout(timeout);selection=person;input.value=person.nome;
        show([person],true);
        if(focus)output.querySelector('button')?.focus();
        message.textContent='Paciente selecionado.';
      }
      function show(people,chosen=false){
        output.replaceChildren();
        if(!people.length)return;
        const header=node('div');header.className='agenda-identificacao-cab';
        header.append(node('span','Nome completo'),node('span','Data de nascimento'),node('span','Nome da mãe'));
        output.append(header);
        for(const person of people){
          const option=btn('',()=>{if(!chosen)select(person,true);});option.className='agenda-identificacao';
          if(chosen)option.setAttribute('aria-pressed','true');
          option.append(node('span',person.nome),node('span',formatarDataBR(birthDate(person.nasc)||person.nasc||'')||'Não informada'),
            node('span',person.nome_mae||'Não informado'));
          output.append(option);
        }
      }
      async function remote(query,u){
        const match=async (table,fields,columns,extra={})=>{
          let request=_sb.from(table).select(fields).eq('unidade',u);
          if(query.cpf)request=request.eq('cpf',query.cpf);
          else if(query.nasc)request=extra.internal?request.eq(columns.birth,query.nasc):
            request.in(columns.birth,[query.nasc,formatarDataBR(query.nasc)]);
          else request=request.ilike(columns.name,'%'+query.words.join('%')+'%');
          const {data,error}=await request.limit(20);
          if(error)throw error;
          return (data||[]).filter(row=>row.unidade===u&&row.nome)
            .map(row=>({id:extra.internal?row.id:null,cpf:row.cpf||'',nome:row.nome,nasc:row.nasc||row.nascimento||'',nome_mae:row.nome_mae||''}))
            .filter(person=>(person.id||person.cpf)&&matchesPatient(person,query));
        };
        return Promise.allSettled([
          match('pacientes','cpf,unidade,nome:dados->>nome,nasc:dados->>nasc,nome_mae:dados->>nome_mae',
            {birth:'dados->>nasc',name:'dados->>nome'}),
          match('pacientes_sem_cpf','id,cpf,unidade,nome,nascimento,nome_mae',
            {birth:'nascimento',name:'nome'},{internal:true})
        ]);
      }
      input.oninput=()=>{
        const version=++queryVersion,u=unit.value,query=patientQuery(input.value);
        clearTimeout(timeout);selection=null;output.replaceChildren();message.textContent='';
        if(!query){
          if(input.value.trim())message.textContent='Digite ao menos três letras, um CPF completo ou uma data de nascimento.';
          return;
        }
        const local=Object.entries(carregarPacientes()).filter(([,person])=>person.unidade===u&&person.nome)
          .map(([cpf,person])=>({cpf,nome:person.nome,nasc:person.nasc,nome_mae:person.nome_mae}))
          .filter(person=>matchesPatient(person,query));
        show(local.slice(0,20));
        timeout=setTimeout(async()=>{
          if(!currentQuery(version,u))return;
          const results=await remote(query,u);
          if(!currentQuery(version,u))return;
          const byIdentity=new Map(local.map(person=>[person.cpf,person]));
          for(const result of results){
            if(result.status==='rejected')continue;
            for(const person of result.value){
              const key=person.cpf||person.id,old=byIdentity.get(key);
              if(old&&person.cpf&&person.id){
                byIdentity.set(key,{...old,nasc:old.nasc||person.nasc,nome_mae:old.nome_mae||person.nome_mae});
              }else{
                const id=person.cpf?null:person.id;
                byIdentity.set(key,{...person,id,nasc:person.nasc||old?.nasc,nome_mae:person.nome_mae||old?.nome_mae});
              }
            }
          }
          const found=[...byIdentity.values()].sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
          show(found.slice(0,20));
          if(found.length>20)message.textContent='Há mais de 20 resultados. Use o nome completo, o CPF ou o nascimento para refinar.';
          else if(!found.length)message.textContent=results.every(r=>r.status==='rejected')?'Não foi possível consultar os cadastros. Confira a conexão.':'Nenhum paciente encontrado nesta UBS.';
        },230);
      };
      return {select, get value(){return selection;}};
    }
    async function escrever(button,fn,onOk) {
      if(!current()||writeLock)return;
      writeLock=true;button.disabled=true;const key=filterKey();
      try {
        const r=await fn();
        if(!current()||key!==filterKey())return;
        if(r.error)throw r.error;
        if(!r.data)throw Error('conflito');
        onOk?.();if(!current())return;state.textContent='Registro salvo.';await refresh(false);
      } catch(e) {
        if(current()&&key===filterKey())state.textContent=e.code==='23505'?'Este horário já está reservado ou o registro já foi recebido. Atualize a lista.':
          e.message==='conflito'?'Outro profissional atualizou o registro. Atualize a lista antes de tentar novamente.':
          PrumoSchema.unavailable(e)?'O banco ainda não oferece a estrutura necessária para esta operação.':'Registro não confirmado. Confira os campos, o vínculo do paciente e a conexão.';
      } finally{writeLock=false;button.disabled=false;}
    }
    function fillForm(){
      entry.replaceChildren();entry.open=false;preencherPaciente=null;
      const modeName=mode.value, action=modeName==='Vacinação'?'Registrar dose':modeName==='Atividades coletivas'?'Registrar atividade':modeName==='Imóveis'?'Cadastrar imóvel':'Nova entrada';
      entry.hidden=['Produção','Retornos de vacina'].includes(modeName);if(entry.hidden)return;
      entry.append(node('summary',action));
      const form=node('form'),grid=node('div');grid.className='g3';form.append(grid);entry.append(form);
      const key=crypto.randomUUID();
      if(modeName==='Imóveis'){
        const micro=field(grid,'Microárea','text'),address=field(grid,'Endereço e número','text'),extra=field(grid,'Complemento','text');
        micro.required=address.required=true;
        const save=node('button','Cadastrar');save.type='submit';save.className='btn btn-s';form.append(save);
        form.onsubmit=e=>{e.preventDefault();escrever(save,()=>_sb.from('imoveis_ubs').insert({id:key,unidade:unit.value,
          microarea:micro.value.trim(),endereco:address.value.trim(),complemento:extra.value.trim()}).select('id').maybeSingle(),fillForm);};
        return;
      }
      const isDose=modeName==='Vacinação',group=modeName==='Atividades coletivas',operational=!group&&!isDose;
      let cpf,useInternal,internal,estado,vagas,prof,dia,dose,lote,fabricante,proxima,count,members,patientPicker;
      if(operational){
        patientPicker=pickPatient(grid);
        preencherPaciente=(paciente,agendar)=>{
          patientPicker.select(paciente);
          if(agendar){estado.value='Agendado';estado.dispatchEvent(new Event('change'));}
          entry.open=true;
        };
      }else if(isDose){
        cpf=field(grid,'CPF do paciente cadastrado','text');cpf.required=true;cpf.inputMode='numeric';
        useInternal=field(grid,'Usar identificação interna','checkbox');
        internal=field(grid,'Identificador interno do paciente','text');internal.autocomplete='off';internal.maxLength=36;
        const updateIdentity=()=>{
          cpf.disabled=cpf.parentElement.hidden=useInternal.checked;
          internal.disabled=internal.parentElement.hidden=!useInternal.checked;
          internal.required=useInternal.checked;
        };
        useInternal.onchange=updateIdentity;updateIdentity();
        preencherPaciente=(paciente,agendar)=>{
          if(paciente.id){useInternal.checked=true;internal.value=paciente.id;updateIdentity();internal.readOnly=true;}
          else{cpf.value=paciente.cpf;cpf.readOnly=true;}
          useInternal.disabled=true;
          const preview=node('p',paciente.nome);preview.className='alert alert-i';
          grid.before(preview);
          if(agendar){estado.value='Agendado';estado.dispatchEvent(new Event('change'));}
          entry.open=true;
        };
      }
      let tipoConsulta;
      if(operational){
        if(modeName===agendaMode)tipoConsulta=field(grid,'Tipo de atendimento agendado','','', ['A definir',...Object.keys(MODULOS_ATENDIMENTO).filter(t=>moduloAtivo(MODULOS_ATENDIMENTO[t].page))]);
        estado=field(grid,'Entrada','','entrada-agenda',modeName==='Cuidado compartilhado'?['Compartilhado']:modeName==='Aguardando vaga'?['Aguardando vaga']:['Aguardando atendimento','Agendado','Aguardando vaga','Compartilhado']);
        prof=field(grid,'Profissional responsável','text');prof.required=true;prof.maxLength=160;prof.value=CURRENT_USER_PROFILE?.nome||'';
        vagas=AgendaClinica.picker(grid,unit,day);
        const sync=()=>{const agendar=estado.value==='Agendado';vagas.toggle(agendar);prof.required=!agendar;prof.parentElement.hidden=agendar;};
        estado.onchange=sync;sync();
      } else {
        dia=field(grid,'Data de realização','date');dia.value=today();dia.max=today();dia.required=true;
        if(isDose){estado=field(grid,'Origem','','',['Dose aplicada','Dose transcrita']);dose=field(grid,'Dose','text');dose.required=true;
          lote=field(grid,'Lote','text');fabricante=field(grid,'Fabricante','text');proxima=field(grid,'Próxima dose pactuada','date');
          const sync=()=>{lote.required=fabricante.required=estado.value==='Dose aplicada';};
          estado.onchange=sync;sync();
        } else {count=field(grid,'Número de participantes','number');count.min='1';count.step='1';count.required=true;
          members=field(grid,'CPFs dos participantes identificados (um por linha)','textarea');}
      }
      const motivo=field(grid,isDose?'Vacina':group?'Tema e tipo de atividade':'Motivo ou questão para a equipe','textarea');motivo.required=true;motivo.maxLength=operational?1000:300;
      if(operational)motivo.placeholder='Ex.: testes rápidos, pré-natal ou demanda espontânea';
      const save=node('button','Salvar');save.type='submit';save.className='btn btn-p';form.append(save);
      form.onsubmit=e=>{
        e.preventDefault();
        const selection=patientPicker?.value,u=unit.value;
        if(operational&&!selection){state.textContent='Selecione um paciente nos resultados da busca.';return;}
        const id=selection?.id||(useInternal?.checked?internal.value.trim().toLowerCase():'');
        const patient=selection?(id?'':selection.cpf):cpf&&!useInternal.checked?normalizarCPF(cpf.value):'';
        if(id&&identidadeCompativel.get(operational?'agenda_ubs':'acoes_ubs')!==true){
          state.textContent='A identificação interna depende da compatibilidade do banco. Atualize a lista e aguarde a confirmação antes de salvar.';
          return;
        }
        if(id&&!window.IdentidadePaciente?.uuid(id)){state.textContent='Confira o identificador interno do prontuário.';internal?.focus();return;}
        if(cpf&&!useInternal.checked&&patient.length!==11){state.textContent='Informe o CPF com 11 dígitos.';cpf.focus();return;}
        if(isDose&&proxima.value&&proxima.value<=dia.value){state.textContent='A próxima dose precisa ter uma data posterior à realização.';return;}
        const vaga=estado?.value==='Agendado'?vagas?.value():null;
        if(estado?.value==='Agendado'&&!vaga){state.textContent='Selecione uma vaga disponível.';return;}
        const payload=operational?{id:key,cpf:patient||null,unidade:u,estado:estado.value,profissional:vaga?.profissional||prof.value.trim(),motivo:tipoConsulta&&tipoConsulta.value!=='A definir'?'Consulta · '+tipoConsulta.value+' · '+motivo.value.trim():motivo.value.trim(),horario:vaga?.inicio||null,horario_id:vaga?.id||null}
          :{id:key,unidade:u,tipo:isDose?estado.value:'Atividade coletiva',dia:dia.value,descricao:motivo.value.trim(),cpf:patient||null,
            participantes:group?Number(count.value):null,participantes_cpf:group?members.value.split(/\n/).filter(v=>v.trim()).map(v=>normalizarCPF(v)):[],
            dose:dose?.value.trim()||null,lote:lote?.value.trim()||null,fabricante:fabricante?.value.trim()||null,proxima:proxima?.value||null};
        if(id)payload.paciente_id=id;
        escrever(save,()=>_sb.from(operational?'agenda_ubs':'acoes_ubs').insert(payload).select('id').maybeSingle(),fillForm);
      };
    }
    function transitions(row,line,open=false){
      const options=flows[row.estado]?.filter(o=>o!=='Cancelado'&&!(row.estado==='Triagem concluída'&&o==='Em atendimento')&&!(row.estado==='Agendado'&&o==='Aguardando atendimento'));if(!options?.length)return;
      const details=node('details');details.open=open;details.append(node('summary',row.estado==='Agendado'?'Reagendar ou registrar falta':row.estado==='Em escuta'?'Registrar triagem':'Atualizar ou passar o caso'));line.append(details);
      const form=node('form');details.append(form);
      const next=field(form,'Próxima situação','','',options),prof=field(form,'Passar para / responsável','text');
      prof.required=true;prof.value=row.profissional;prof.maxLength=160;
      const vagas=AgendaClinica.picker(form,unit,day,row),ssvv=AgendaClinica.triage(form);
      const note=field(form,'Escuta ou devolutiva','textarea');note.maxLength=2000;note.value=row.devolutiva||'';
      const sync=()=>{const booking=next.value==='Agendado';vagas.toggle(booking&&details.open);prof.required=!booking;prof.parentElement.hidden=booking;ssvv.toggle(next.value==='Triagem concluída');note.required=next.value==='Respondido';};
      next.onchange=sync;details.ontoggle=sync;sync();
      const save=node('button','Confirmar mudança');save.type='submit';save.className='btn btn-s';form.append(save);
      form.onsubmit=e=>{e.preventDefault();const patch={estado:next.value,profissional:prof.value.trim(),devolutiva:note.value.trim()};
        if(next.value==='Agendado'){const vaga=vagas.value();if(!vaga)return;Object.assign(patch,{horario:vaga.inicio,horario_id:vaga.id,profissional:vaga.profissional});}
        if(next.value==='Triagem concluída'){patch.triagem=ssvv.value();if(!Object.keys(patch.triagem).length){state.textContent='Registre os sinais vitais ou o motivo de não aferição.';return;}}
        escrever(save,()=>_sb.from('agenda_ubs').update(patch).eq('id',row.id).eq('versao',row.versao).select('id').maybeSingle());
      };
    }
    function readReception(row,body){
      const table='agenda_ubs_informacoes',closed=fase(row.estado)==='Encerrados';
      const fields=node('div');fields.className='agenda-recepcao';body.append(fields);
      const text=field(fields,'Informações da recepção','textarea');
      text.placeholder='Ex.: testes rápidos, pré-natal ou demanda espontânea';
      text.maxLength=500;
      const feedback=node('p');feedback.setAttribute('role','status');
      let revision=null,ready=false,busy=false;
      const save=btn('Salvar informações',async()=>{
        const value=text.value.trim();
        if(!ready||busy||closed||!value||!isCurrent())return;
        busy=true;save.disabled=true;text.readOnly=true;feedback.textContent='Salvando…';
        try{
          const query=_sb.from(table);
          const request=revision===null?query.insert({agenda_id:row.id,texto:value}):
            query.update({texto:value}).eq('agenda_id',row.id).eq('versao',revision);
          const {data,error}=await request.select('texto,versao').maybeSingle();
          if(!isCurrent())return;
          if(error?.code==='23505'||(!error&&!data)){
            ready=false;feedback.textContent='Outro profissional atualizou estas informações. Copie seu texto, se necessário, e recarregue antes de salvar.';
            reload.hidden=false;
            return;
          }
          if(error)throw error;
          revision=data.versao;text.value=data.texto;feedback.textContent='Informações salvas.';
        }catch(error){if(isCurrent())feedback.textContent=PrumoSchema.unavailable(error)?
          'O banco da UBS precisa de uma atualização para salvar as informações da recepção.':'Não foi possível confirmar o salvamento.';}
        finally{busy=false;if(isCurrent())syncEditor();}
      });
      const reload=btn('Recarregar informações',load);reload.hidden=true;
      const isCurrent=()=>current()&&body.isConnected&&unit.value===row.unidade;
      function syncEditor(){text.readOnly=closed||!ready||busy;save.disabled=text.readOnly||!text.value.trim();}
      async function load(){
        ready=false;syncEditor();reload.hidden=true;feedback.textContent='Carregando informações…';
        try{
          const {data,error}=await _sb.from(table).select('texto,versao').eq('agenda_id',row.id).maybeSingle();
          if(!isCurrent())return;
          if(error)throw error;
          revision=data?.versao??null;text.value=data?.texto||'';ready=true;
          feedback.textContent=closed&&!data?'Nenhuma informação complementar registrada.':'';
        }catch(error){
          if(!isCurrent())return;
          feedback.textContent=PrumoSchema.unavailable(error)?
            'As informações da recepção ficam disponíveis após a atualização do banco.':'Não foi possível carregar as informações.';
          reload.hidden=false;
        }
        if(isCurrent())syncEditor();
      }
      text.oninput=syncEditor;fields.append(save,reload,feedback);if(closed)save.hidden=true;
      load();
    }
    function agendaRow(row){
      const card=node('article');card.className='agenda-linha';
      const summary=node('div');summary.className='agenda-resumo';
      const metrics=node('time',row.horario?AgendaClinica.clock(row.horario):AgendaClinica.clock(row.criado_em));
      const identity=node('div');identity.className='agenda-resumo-paciente';
      const badge=node('span',row.estado);badge.className='agenda-estado';badge.dataset.fase=fase(row.estado);
      identity.append(node('strong',patientName(row.cpf,row)),badge,node('p',[row.profissional,row.motivo].filter(Boolean).join(' · ')));
      const controls=node('div');controls.className='agenda-atalhos';
      controls.append(btn('Prontuário completo',()=>row.paciente_id?
        ProntuarioAPS.abrirIdentidade(row.paciente_id,row.unidade):abrirPaciente(row.cpf,row.unidade)));
      const panel=node('div');panel.className='agenda-expansao';panel.id='eq-detalhes-'+row.id;
      panel.hidden=expanded?.id!==row.id;
      for(const kind of ['Triagem','Informações']){
        const toggle=btn(kind,()=>{
          expanded=expanded?.id===row.id&&expanded.kind===kind?null:{id:row.id,kind};
          draw();
          for(const button of list.querySelectorAll('[aria-controls]')){
            if(button.getAttribute('aria-controls')===panel.id&&button.textContent===kind){button.focus();break;}
          }
        });
        toggle.setAttribute('aria-controls',panel.id);
        toggle.setAttribute('aria-expanded',String(!panel.hidden&&expanded.kind===kind));
        controls.append(toggle);
      }
      summary.append(metrics,identity,controls);card.append(summary,panel);
      if(panel.hidden)return card;
      panel.append(node('h3',expanded.kind));
      if(expanded.kind==='Triagem'){
        if(row.triagem){
          panel.append(node('p',['Triagem registrada',row.triado_em&&new Date(row.triado_em).toLocaleString('pt-BR'),
            row.triado_profissional,AgendaClinica.summary(row)].filter(Boolean).join(' · ')));
        }
        if(row.estado==='Agendado'||row.estado==='Aguardando atendimento'){
          const next=row.estado==='Agendado'?'Aguardando atendimento':'Em escuta';
          const quick=btn(row.estado==='Agendado'?'Registrar chegada':'Iniciar triagem',()=>escrever(quick,()=>
            _sb.from('agenda_ubs').update({estado:next}).eq('id',row.id).eq('versao',row.versao).select('id').maybeSingle()));
          panel.append(quick);
        }
        ChamadorAPS.caller(row,unit.value,panel);
        if(row.estado==='Em escuta')transitions(row,panel,true);
        if(['Triagem concluída','Em atendimento'].includes(row.estado)){
          const type=field(panel,'Tipo de consulta','','',Object.keys(MODULOS_ATENDIMENTO).filter(t=>moduloAtivo(MODULOS_ATENDIMENTO[t].page)));
          type.value=window.ESFUsability?.appointmentModule(row)||AgendaClinica.tipoRetorno(row)||'Consulta Geral';
          const open=btn(row.estado==='Em atendimento'?'Abrir atendimento':'Iniciar atendimento',()=>{
            if(!type.value)return;
            if(row.estado==='Em atendimento')AgendaClinica.encounter(row,type.value);
            else escrever(open,()=>_sb.from('agenda_ubs').update({estado:'Em atendimento'}).eq('id',row.id).eq('versao',row.versao)
              .select('id').maybeSingle(),()=>AgendaClinica.encounter(row,type.value));
          });
          panel.append(open);
        } else if(!row.triagem&&!['Agendado','Aguardando atendimento','Em escuta'].includes(row.estado)){
          panel.append(node('p','Nenhuma triagem registrada neste atendimento.'));
        }
        return card;
      }

      if(row.devolutiva)panel.append(node('p',row.devolutiva));
      readReception(row,panel);
      const history=node('details');history.append(node('summary','Histórico da passagem de caso'));
      history.ontoggle=async()=>{
        if(!history.open||history.childElementCount>1)return;
        const {data,error}=await _sb.from('agenda_ubs_historico').select('estado,responsavel,anotacao,registrado_em').eq('agenda_id',row.id).order('versao');
        if(!current()||!history.isConnected)return;
        if(error){state.textContent='Falha ao consultar histórico. Feche e reabra para tentar novamente.';return;}
        for(const event of data)history.append(node('p',[new Date(event.registrado_em).toLocaleString('pt-BR'),
          event.estado,event.responsavel,event.anotacao].filter(Boolean).join(' · ')));
      };panel.append(history);
      if(fase(row.estado)!=='Encerrados'){
        const removal=node('details'),toggle=node('summary','Remover da agenda');toggle.className='agenda-cancelar';
        const cancel=btn('Confirmar remoção',()=>escrever(cancel,()=>_sb.from('agenda_ubs')
          .update({estado:'Cancelado'}).eq('id',row.id).eq('versao',row.versao).select('id').maybeSingle()));
        const keep=btn('Manter na agenda',()=>{removal.open=false;toggle.focus();});
        removal.append(toggle,node('p','Remover '+patientName(row.cpf,row)+' desta agenda? A passagem ficará registrada como cancelada.'),cancel,keep);
        panel.append(removal);
      }
      if(row.estado!=='Em escuta')transitions(row,panel);
      return card;
    }
    function draw(){
      list.replaceChildren();const q=search.value.trim().toLocaleLowerCase('pt-BR');
      const identityQuery=patientQuery(q);
      let filtered=rows.filter(r=>professional.hidden||!professional.value||r.profissional===professional.value).filter(r=>
        (identityQuery&&matchesPatient(patientForRow(r),identityQuery))||
        normalize([r.cpf,r.paciente_id,patientName(r.cpf,r),r.descricao,r.profissional,r.motivo,r.estado,r.microarea,r.endereco,r.complemento].join(' ')).includes(normalize(q)));
      if(mode.value===agendaMode){
        const strip=node('nav');strip.className='agenda-segmentos';strip.setAttribute('aria-label','Etapas da agenda');
        const matches=(r,label)=>label==='Todos'||(label==='Fila'?['Triagem','Atendimento'].includes(fase(r.estado)):fase(r.estado)===label);
        for(const label of ['Todos','Fila','Agendados','Encerrados']){
          const total=filtered.filter(r=>matches(r,label)).length;
          const tab=btn(label+' ('+total+')',()=>{segment=label;draw();list.querySelector('.agenda-segmentos [aria-pressed="true"]')?.focus();});
          tab.setAttribute('aria-pressed',String(segment===label));strip.append(tab);
        }
        list.append(strip);filtered=filtered.filter(r=>matches(r,segment));
      }
      if(expanded&&!filtered.some(row=>row.id===expanded.id))expanded=null;
      if(mode.value===agendaMode&&['Todos','Agendados'].includes(segment)&&!q){
        const livres=vagasDia.filter(x=>Date.parse(x.inicio)>Date.now()&&(!professional.value||x.profissional===professional.value)&&!x.agenda_ubs?.some(a=>!['Cancelado','Faltou'].includes(a.estado)));
        if(livres.length){const free=node('details');free.append(node('summary','Horários livres ('+livres.length+')'));
          for(const prof of new Set(livres.map(x=>x.profissional)))free.append(node('p',prof+' · '+livres.filter(x=>x.profissional===prof).map(x=>AgendaClinica.clock(x.inicio)).join(', ')));list.append(free);}
      }
      if(mode.value===agendaMode&&filtered.length){
        const columns=node('div');columns.className='agenda-colunas';columns.setAttribute('aria-hidden','true');
        columns.append(node('span','Horário'),node('span','Paciente'),node('span','Ações'));
        list.append(columns);
      }
      if(mode.value==='Produção'){
        const counts=new Map();for(const r of filtered){const tipo=r.tipo||r.estado;counts.set(tipo,(counts.get(tipo)||0)+1);}
        for(const [tipo,total] of counts)list.append(node('p',tipo+' · '+total+' registro(s)'));
      } else for(const row of filtered){
        if(row.estado){list.append(agendaRow(row));continue;}
        const card=node('article');card.className='support-section';
        if(mode.value==='Imóveis'){
          card.append(node('strong',row.endereco+' '+row.complemento),node('p',row.microarea+' · '+(row.ativo?'Ativo':'Inativo')+(row.justificativa?' · '+row.justificativa:'')));
          const details=node('details');details.append(node('summary',row.ativo?'Inativar imóvel':'Reativar imóvel'));card.append(details);
          const motivo=field(details,'Motivo da alteração','text');const save=btn('Confirmar situação',()=>{
            if(!motivo.value.trim()){motivo.focus();return;}
            escrever(save,()=>_sb.from('imoveis_ubs').update({ativo:!row.ativo,justificativa:motivo.value.trim()}).eq('id',row.id).eq('versao',row.versao).select('id').maybeSingle());
          });details.append(save);
        } else card.append(node('strong',row.descricao+' · '+(row.cpf||row.paciente_id?patientName(row.cpf,row):row.participantes+' participantes')),
          node('p',[row.dia,row.tipo,row.dose,row.lote&&'Lote '+row.lote,row.fabricante,row.proxima&&'Próxima dose '+row.proxima].filter(Boolean).join(' · ')));
        if(row.participantes_cpf?.length){const members=node('details');members.append(node('summary','Participantes identificados'));
          for(const cpf of row.participantes_cpf)members.append(node('p',patientName(cpf)));card.append(members);}
        list.append(card);
      }
      if(!filtered.length&&!list.querySelector('details,article')&&(mode.value===agendaMode||!list.childElementCount))list.append(node('p',mode.value===agendaMode?'Nenhum atendimento para esta data.':'Nenhum registro neste recorte.'));
    }
    async function loadPages(build){
      const result=[];
      for(let offset=0;;offset+=500){const {data,error}=await build().order('id').range(offset,offset+499);
        if(error)throw error;result.push(...data);if(data.length<500)return result;}
    }
    async function refresh(reset=true){
      const ticket=++sequence,key=filterKey(),u=unit.value,m=mode.value,d=day.value;
      if(reset){if(viewKey!==key)expanded=null;rows=[];vagasDia=[];list.replaceChildren();state.textContent='Carregando…';}
      if(!current())return;
      if(!d||!u){state.textContent='Selecione o dia e a unidade da agenda.';return;}
      try{
        const start=new Date(d+'T00:00:00-03:00');
        const a=start.toISOString(),b=new Date(+start+86400000).toISOString();
        const period='and(horario.gte.'+a+',horario.lt.'+b+'),and(horario.is.null,criado_em.gte.'+a+',criado_em.lt.'+b+')';
        const compatibilidade=new Map(identidadeCompativel);
        const touched=new Set();
        async function read(table, filter){
          const {rows,supportsIdentity}=await PrumoSchema.readWithIdentity(
            cols=>loadPages(()=>filter(_sb.from(table).select(cols).eq('unidade',u))),
            compatibilidade.get(table));
          compatibilidade.set(table,supportsIdentity);
          touched.add(table);
          return rows;
        }
        const queue=filter=>read('agenda_ubs',filter);
        const tasks=filter=>read('acoes_ubs',query=>filter(query.eq('dia',d)));
        const wait=m==='Aguardando vaga',share=m==='Cuidado compartilhado',prod=m==='Produção';
        let data;
        if(m==='Imóveis')data=await loadPages(()=>_sb.from('imoveis_ubs').select('*').eq('unidade',u));
        else if(wait||share)data=await queue(query=>query.in('estado',wait?['Aguardando vaga']:['Compartilhado','Respondido']));
        else if(m==='Retornos de vacina'){
          const doses=await read('acoes_ubs',query=>query.in('tipo',['Dose aplicada','Dose transcrita']).lte('dia',d));
          const ultimas=new Map();
          for(const r of doses){
            const key=JSON.stringify([r.cpf||r.identidade?.cpf||r.paciente_id,r.descricao.trim().toLocaleLowerCase('pt-BR')]),old=ultimas.get(key);
            if(!old||r.dia>old.dia||r.dia===old.dia&&r.criado_em>old.criado_em)ultimas.set(key,r);
          }
          data=[...ultimas.values()].filter(r=>r.proxima&&r.proxima<=d);
        }else if(m==='Vacinação'||m==='Atividades coletivas')data=await tasks(query=>query.in('tipo',m==='Vacinação'?['Dose aplicada','Dose transcrita']:['Atividade coletiva']));
        else {
          const scheduled=(await queue(query=>query.or(period))).filter(row=>{
            const instant=Date.parse(row.horario||row.criado_em);
            return Number.isFinite(instant)&&calendarDay.format(new Date(instant))===d;
          });
          data=prod?[...scheduled,...await tasks(query=>query)]:scheduled;
        }
        if(!current()||ticket!==sequence||key!==filterKey())return;
        const vagas=m===agendaMode?await AgendaClinica.slots(u,d):[];
        if(!current()||ticket!==sequence||key!==filterKey())return;
        vagasDia=vagas;patients=carregarPacientes();
        data.sort((a,b)=>(a.horario||a.criado_em).localeCompare(b.horario||b.criado_em));
        rows=data;viewKey=key;
        for(const table of touched)identidadeCompativel.set(table,compatibilidade.get(table));
        if(!professional.hidden){
          const selected=professional.value,names=[...new Set([selected,...[...rows,...vagasDia].map(r=>r.profissional)].filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
          professional.replaceChildren(new Option('Todos os profissionais',''),...names.map(name=>new Option(name,name)));
          professional.value=names.includes(selected)?selected:'';
        }
        draw();state.textContent=[...touched].some(table=>!compatibilidade.get(table))
          ?'Identificação interna indisponível nesta visão. Os registros com CPF continuam acessíveis.'
          :'Atualizado às '+new Date().toLocaleTimeString('pt-BR')+'.';
      }catch(error){if(current()&&ticket===sequence){if(viewKey!==key)list.replaceChildren();
        state.textContent=PrumoSchema.unavailable(error)?'Esta visão depende de uma atualização do banco. As demais visões podem ser acessadas normalmente.':'Não foi possível atualizar. Confira a conexão e tente novamente.';}}
    }
    function switchView(){
      const display=mode.value;
      list.className=display===agendaMode?'agenda-lista':'card';
      actions.hidden=display!==agendaMode;
      professional.hidden=professional.parentElement.hidden=display!==agendaMode;
      fillForm();day.parentElement.hidden=['Aguardando vaga','Cuidado compartilhado','Imóveis'].includes(display);
      dates.hidden=day.parentElement.hidden;refresh();
    }
    unit.onchange=()=>{professional.value='';segment='Todos';switchView();};mode.onchange=switchView;professional.onchange=draw;
    day.onchange=()=>{segment='Todos';refresh();};search.oninput=draw;
    ChamadorAPS.panel(toolbar,unit,current);
    AgendaClinica.availability(toolbar,unit,day,current,()=>{refresh();fillForm();});
    toolbar.append(btn('Atualizar lista',()=>{identidadeCompativel.clear();refresh();}));switchView();
    retomar={
      scope:s.chave,atualizar:()=>refresh(false),
      iniciar(paciente,acao){
        if(![...unit.options].some(option=>option.value===paciente.unidade))return;
        unit.value=paciente.unidade;
        mode.value=acao==='vacina'?'Vacinação':agendaMode;
        segment='Todos';switchView();
        preencherPaciente?.(paciente,acao==='agenda');
      }
    };
    timer=setInterval(()=>{if(current()&&!document.hidden&&!entry.open&&!expanded&&!list.querySelector('details[open]')&&!writeLock)refresh(false);},20000);
  }
  function abrirParaPaciente(paciente,acao){
    if(!_sb||window.MODO_OFFLINE||!temPermissao('ver_historico')||!moduloAtivo('equipe'))return;
    const scope=escopoDadosClinicos();
    if(!scope.permitido||(!scope.municipal&&scope.unidade!==paciente.unidade))return;
    go('equipe');
    if(retomar?.scope===scope.chave)retomar.iniciar(paciente,acao);
  }
  window.EquipeAPS={navegar,limpar,abrirParaPaciente};
})();
