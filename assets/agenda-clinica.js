(() => {
  'use strict';
  const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
  const measurements=[['pas','PA sistólica','mmHg'],['pad','PA diastólica','mmHg'],['fc','Frequência cardíaca','bpm'],['fr','Frequência respiratória','irpm'],['temp','Temperatura','°C'],['spo2','Saturação','%']];
  const clock=value=>new Date(value).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'});
  const dayOf=value=>new Date(value).toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'});
  const instant=(day,time)=>new Date(day+'T'+time+':00-03:00');
  function input(parent,label,type){
    const wrap=el('label',label),n=el(type==='select'?'select':'input');if(type!=='select')n.type=type;n.setAttribute('aria-label',label);wrap.className='f';wrap.append(n);parent.append(wrap);return n;
  }
  async function slots(unit,day,until){
    const start=instant(day,'00:00'),end=until?instant(until,'00:00'):new Date(+start+86400000),all=[];
    for(let i=0;;i+=200){
      const {data,error}=await _sb.from('agenda_horarios').select('id,inicio,profissional,profissional_id,agenda_ubs(id,estado)').eq('unidade',unit).gte('inicio',start.toISOString()).lt('inicio',end.toISOString()).order('inicio').order('id').range(i,i+199);
      if(error)throw error;all.push(...data);if(data.length<200)return all;
    }
  }
  function picker(parent,unit,day,row){
    const group=el('div');group.className='g3';parent.append(group);
    const date=input(group,'Dia da vaga','date'),who=input(group,'Agenda do profissional','select'),time=input(group,'Horário disponível','select');
    date.value=row?.horario?dayOf(row.horario):day.value;let choices=[],ticket=0;
    function render(){
      time.replaceChildren(new Option('Selecione o horário',''),...choices.filter(x=>x.profissional===who.value).map(x=>new Option(clock(x.inicio),x.id)));
      if(row?.horario_id&&choices.some(x=>x.id===row.horario_id&&x.profissional===who.value))time.value=row.horario_id;
    }
    async function load(){
      const key=++ticket,u=unit.value,scope=escopoDadosClinicos().chave;choices=[];time.replaceChildren();who.replaceChildren(new Option('Carregando…',''));
      try{const data=await slots(u,date.value);if(!group.isConnected||ticket!==key||unit.value!==u||scope!==escopoDadosClinicos().chave)return;
        choices=data.filter(x=>Date.parse(x.inicio)>Date.now()&&!x.agenda_ubs?.some(a=>a.id!==row?.id&&!['Cancelado','Faltou'].includes(a.estado)));
        const names=[...new Set(choices.map(x=>x.profissional))];
        who.replaceChildren(new Option(names.length?'Selecione o profissional':'Sem vagas neste dia',''),...names.map(n=>new Option(n,n)));
        if(names.includes(row?.profissional))who.value=row.profissional;else if(names.length===1)who.value=names[0];render();
      }catch{if(ticket===key)who.replaceChildren(new Option('Falha ao consultar vagas',''));}
    }
    date.onchange=load;who.onchange=render;
    group.hidden=true;
    return {toggle(visible){const changed=group.hidden===visible;group.hidden=!visible;date.required=who.required=time.required=visible;if(visible&&changed)load();},
      value:()=>choices.find(x=>x.id===time.value&&x.profissional===who.value)};
  }
  function availability(toolbar,unit,day,current,onSaved){
    const details=el('details');details.className='support-section';details.append(el('summary','Meus horários de atendimento'));
    const form=el('form'),grid=el('div');grid.className='g3';form.append(grid);
    const date=input(grid,'Data da agenda','date'),start=input(grid,'Início','time'),end=input(grid,'Fim','time'),step=input(grid,'Intervalo por consulta (min)','number');
    date.value=day.value;date.min=dayOf(Date.now());step.min=1;step.max=480;
    for(const n of [date,start,end,step])n.required=true;
    const save=el('button','Abrir horários'),status=el('p'),list=el('div');save.className='btn btn-s';status.setAttribute('role','status');form.append(save);details.append(form,status,list);toolbar.append(details);
    let sequence=0;
    async function show(){
      const t=++sequence;list.replaceChildren();if(!current()||!details.open||!date.value)return;
      try{const data=await slots(unit.value,date.value);if(!current()||t!==sequence)return;
        for(const s of data.filter(x=>x.profissional_id===CURRENT_AUTH_USER_ID)){
          const used=s.agenda_ubs?.some(x=>!['Faltou','Cancelado'].includes(x.estado));
          const b=el('button',clock(s.inicio)+(used?' · reservado':' · retirar'));b.type='button';b.className='btn btn-s';b.disabled=used||s.agenda_ubs?.length>0||Date.parse(s.inicio)<=Date.now();
          b.onclick=async()=>{b.disabled=true;const r=await _sb.from('agenda_horarios').delete().eq('id',s.id).select('id').maybeSingle();if(!current())return;status.textContent=r.error||!r.data?'Não foi possível retirar a vaga.':'Horário retirado.';show();onSaved();};list.append(b);
        }
      }catch{if(current())status.textContent='Não foi possível consultar os horários.';}
    }
    details.ontoggle=show;date.onchange=show;unit.addEventListener('change',()=>{sequence++;details.open=false;list.replaceChildren();status.textContent='';});
    form.onsubmit=async e=>{
      e.preventDefault();const u=unit.value,owner=CURRENT_USER_PROFILE;
      if(!current()||owner?.unidade!==u||!owner?.nome){status.textContent='Escolha a UBS vinculada ao seu perfil.';return;}
      const a=instant(date.value,start.value),b=instant(date.value,end.value),ms=Number(step.value)*60000;
      if(+a<=Date.now()||!ms||+b-+a<ms){status.textContent='Confira o período futuro e a duração da consulta.';return;}
      save.disabled=true;
      try{const existing=await slots(u,date.value);if(!current()||unit.value!==u)return;
        const used=new Set(existing.filter(x=>x.profissional_id===CURRENT_AUTH_USER_ID).map(x=>Date.parse(x.inicio)));
        const rows=[];for(let t=+a;t+ms<=+b;t+=ms)if(!used.has(t))rows.push({unidade:u,profissional:owner.nome.trim(),inicio:new Date(t).toISOString(),duracao:ms/60000});
        if(rows.length){const {error}=await _sb.from('agenda_horarios').insert(rows);if(error)throw error;}
        if(current()){status.textContent=rows.length+' horário(s) aberto(s).';show();onSaved();}
      }catch{if(current())status.textContent='Horários não confirmados. Confira sobreposições na sua agenda.';}finally{save.disabled=false;}
    };
  }
  function triage(form){
    const group=el('fieldset');group.className='g3';group.append(el('legend','Sinais vitais da triagem'));form.append(group);
    const fields=measurements.map(([k,label,unit])=>{const n=input(group,label+' ('+unit+')','number');n.min=k==='temp'?'0.1':'1';n.max=k==='spo2'?100:999;n.step=k==='temp'?'0.1':'1';return [k,n];});
    const note=input(group,'Observações ou motivo de medida não aferida','text');note.maxLength=500;fields.push(['obs',note]);
    return {toggle(on){group.hidden=!on;group.disabled=!on;},value(){return Object.fromEntries(fields.filter(([,n])=>n.value.trim()).map(([k,n])=>[k,n.value.trim()]));}};
  }
  function summary(r){return [...measurements.filter(([k])=>r.triagem?.[k]).map(([k,l,u])=>l+' '+r.triagem[k]+' '+u),r.triagem?.obs].filter(Boolean).join(' · ');}
  function encounter(row,type){
    const cfg=MODULOS_ATENDIMENTO[type],scope=escopoDadosClinicos();
    if(!cfg||!moduloAtivo(cfg.page)||!scope.permitido||(!scope.municipal&&scope.unidade!==row.unidade))return;
    const p=cfg.prefix,registro=row.paciente_id&&row.identidade;
    if(row.paciente_id&&!registro){showToast('Cadastro interno indisponível para esta agenda.');return;}
    const cpf=registro?.cpf||row.cpf||'';
    const pac=registro?{...registro,nasc:registro.nascimento,cpf}:carregarPacientes()[cpf]||{};
    const dados=valoresIdentificacaoPaciente(p,pac);
    dados[cfg.cpf]=formatarCPF(cpf);dados[cfg.nome]=registro?.nome||row.pacientes?.nome||pac.nome||'';
    if(registro)dados[p+'-identidade']=JSON.stringify({id:row.paciente_id,unidade:row.unidade,cpf,escopo:scope.chave});
    dados[p+'-triagem-agenda']=JSON.stringify({id:row.id,cpf:row.cpf||'',paciente_id:row.paciente_id||'',unidade:row.unidade,em:row.triado_em,autor:row.triado_por||'',profissional:row.triado_profissional||'',origem:'Acolhimento da UBS',medidas:row.triagem});
    const tri=row.triagem||{};
    for(const key of ['fc','fr','temp','spo2'])if(tri[key])dados[p+'-'+key]=tri[key];
    if(tri.pas&&tri.pad)dados[p+(p==='hip'?'-pa-atual':'-pa')]=tri.pas+'/'+tri.pad;
    if(tri.spo2&&document.getElementById(p+'-sat'))dados[p+'-sat']=tri.spo2;
    ATENDIMENTO_EM_EDICAO=null;go(cfg.page);
    const page=document.getElementById('pg-'+cfg.page);page.querySelectorAll('.ux-draft-prompt').forEach(x=>x.remove());
    const draft=window.ESFUsability?.readAppointmentDraft(page,row);
    if(draft){
      const triagem=dados[p+'-triagem-agenda'],identity=dados[p+'-identidade'];
      Object.assign(dados,draft.values,{__interface:draft.interface,[p+'-triagem-agenda']:triagem});
      if(registro){dados[p+'-identidade']=identity;dados[cfg.cpf]=formatarCPF(cpf);}
      try{dados.__ciap2=JSON.parse(draft.values[p+'-ciap-registro']||'[]');}catch{}
    }
    restaurarDadosModulo(p,dados);
    sugerirIdentificacaoProfissional(p);
    if(draft)window.ESFUsability.markAppointmentResumed(page,draft);
    else document.getElementById(cfg.nome)?.dispatchEvent(new Event('input',{bubbles:true}));
    renderEncounter(p);
  }
  function registroTriagem(p){
    let data;try{data=JSON.parse(document.getElementById(p+'-triagem-agenda')?.value);}catch{}
    const scope=escopoDadosClinicos();
    if(!data||!scope.permitido||(!scope.municipal&&scope.unidade!==data.unidade))return null;
    const samePatient=data.paciente_id
      ?window.IdentidadePaciente?.contexto(p,true)?.id===data.paciente_id
      :!!data.cpf&&data.cpf===normalizarCPF(document.getElementById(p+'-cpf')?.value);
    return samePatient?data:null;
  }
  function triagemSoap(p){
    const data=registroTriagem(p);
    const medidas=summary({triagem:data?.medidas});
    if(!data||!medidas)return [];
    const instant=new Date(data.em);
    const when=data.em&&Number.isFinite(instant.getTime())?instant.toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'Data e hora não registradas';
    const fields={pas:null,pad:null,fc:p+'-fc',fr:p+'-fr',temp:p+'-temp',spo2:document.getElementById(p+'-sat')?p+'-sat':p+'-spo2'};
    const diferencas=measurements.filter(([k])=>{
      if(!fields[k]||!data.medidas[k])return false;
      const current=document.getElementById(fields[k])?.value.trim().replace(',','.');
      return Boolean(current)&&Number(current)!==Number(data.medidas[k]);
    }).map(([k,label,unit])=>label+' '+document.getElementById(fields[k]).value.trim()+' '+unit);
    const pa=document.getElementById(p+(p==='hip'?'-pa-atual':'-pa'))?.value.trim();
    if(pa&&data.medidas.pas&&data.medidas.pad&&pa.replace(/\s+/g,'').replace('x','/')!==data.medidas.pas+'/'+data.medidas.pad)diferencas.unshift('PA '+pa+' mmHg');
    return [[when,data.profissional||'Profissional não informado no registro',medidas].join(' · '),
      diferencas.length?'Medidas diferentes registradas na consulta: '+diferencas.join(' · '):''].filter(Boolean);
  }
  function renderEncounter(p){
    const out=document.getElementById(p+'-triagem-resumo'),caller=document.getElementById(p+'-triagem-chamador');
    if(!out||!caller)return;
    const data=registroTriagem(p);
    out.hidden=!data;
    out.textContent=data?['Triagem',...triagemSoap(p).slice(0,1)].filter(Boolean).join(' · '):'';
    caller.replaceChildren();
    caller.hidden=out.hidden||!data?.id||!_sb;
    if(!caller.hidden){
      const call=el('button','Chamar paciente');call.type='button';call.className='btn btn-s';
      call.onclick=async()=>{
        call.disabled=true;const scope=escopoDadosClinicos().chave;
        try{
          const query=_sb.from('agenda_ubs').select('id,estado,versao,unidade,profissional').eq('id',data.id).eq('unidade',data.unidade);
          const r=await (data.paciente_id?query.eq('paciente_id',data.paciente_id):query.eq('cpf',data.cpf)).maybeSingle();
          if(!call.isConnected||scope!==escopoDadosClinicos().chave)return;
          if(r.error||!r.data||r.data.estado!=='Em atendimento'){showToast('A chamada está disponível durante o atendimento na fila.');return;}
          const controls=ChamadorAPS.caller(r.data,data.unidade,caller);
          if(controls){call.remove();controls.open=true;}
        }catch{if(call.isConnected)showToast('Não foi possível consultar a fila.');}finally{call.disabled=false;}
      };caller.append(call);
    }
  }
  function contextoRetorno(p){
    const tipo=Object.keys(MODULOS_ATENDIMENTO).find(t=>MODULOS_ATENDIMENTO[t].prefix===p);
    const scope=escopoDadosClinicos();
    if(!tipo||!scope.permitido||!CURRENT_AUTH_USER_ID)return null;
    const interno=window.IdentidadePaciente?.contexto(p,true);
    const cpf=normalizarCPF(val(MODULOS_ATENDIMENTO[tipo].cpf));
    const unidade=interno?.unidade||registroTriagem(p)?.unidade||scope.unidade;
    if(!unidade||(!scope.municipal&&scope.unidade!==unidade)||(!interno?.id&&cpf.length!==11))return null;
    return {scope:scope.chave,unidade,paciente:interno?.id||cpf,cpf:interno?.id?null:cpf,id:interno?.id||null,tipo:tipo==='Abertura PN'?'Consulta PN':tipo};
  }
  function retornoSoap(p){
    const ctx=contextoRetorno(p);
    const store=document.getElementById(p+'-retorno-agenda');
    let dado;
    try{dado=JSON.parse(store?.value||'null');}catch{return [];}
    if(!ctx||!dado?.id||dado.paciente!==ctx.paciente||dado.unidade!==ctx.unidade)return [];
    if(dado.estado==='Aguardando vaga')return ['Retorno incluído na lista de espera para '+dado.tipo+'.'];
    if(dado.estado!=='Agendado'||!Number.isFinite(Date.parse(dado.horario)))return [];
    const data=new Date(dado.horario).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'});
    return ['Retorno agendado em '+data+' com '+dado.profissional+' · '+dado.tipo+'.'];
  }
  function mountRetorno(p,host){
    const details=el('details');details.className='card retorno-agenda';
    details.append(el('summary','Agendar retorno'));
    const store=el('textarea'),status=el('p'),body=el('div');
    store.id=p+'-retorno-agenda';store.className='aps-new';store.hidden=true;
    status.setAttribute('role','status');
    details.append(store,status,body);
    host.append(details);
    details.ontoggle=()=>{
      body.replaceChildren();
      if(!details.open)return;
      const saved=retornoSoap(p);
      if(saved.length){status.textContent=saved.join(' ');return;}
      const ctx=contextoRetorno(p),client=_sb;
      if(!ctx||!client||window.MODO_OFFLINE){status.textContent='Identifique o paciente e conecte à agenda da UBS para registrar o retorno.';return;}
      status.textContent='Selecione uma vaga ou registre a necessidade na lista de espera.';
      const form=el('form');body.append(form);
      const unit={value:ctx.unidade},day={value:new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'})};
      const mode=input(form,'Como registrar o retorno','select');
      mode.append(new Option('Agendar em vaga disponível','Agendado'),new Option('Enviar para lista de espera','Aguardando vaga'));
      const slots=picker(form,unit,day,{profissional:CURRENT_USER_PROFILE?.nome});
      mode.onchange=()=>slots.toggle(mode.value==='Agendado');
      slots.toggle(true);
      const reason=input(form,'Motivo do retorno','text');reason.maxLength=600;
      const submit=el('button','Confirmar retorno');submit.type='submit';submit.className='btn btn-p';form.append(submit);
      const current=()=>_sb===client&&JSON.stringify(contextoRetorno(p))===JSON.stringify(ctx)&&host.closest('.pg')?.classList.contains('on');
      let requestId=crypto.randomUUID(),lastPayload;
      form.onsubmit=async event=>{
        event.preventDefault();
        if(!current()||submit.disabled||retornoSoap(p).length)return;
        const vacancy=mode.value==='Agendado'?slots.value():null;
        const profissional=vacancy?.profissional||CURRENT_USER_PROFILE?.nome;
        if(!profissional||mode.value==='Agendado'&&!vacancy){status.textContent='Selecione uma vaga e um profissional para continuar.';return;}
        const payload={unidade:ctx.unidade,cpf:ctx.cpf,profissional,estado:mode.value,
          motivo:['Retorno · '+ctx.tipo,reason.value.trim()].filter(Boolean).join(' · '),
          horario:vacancy?.inicio||null,horario_id:vacancy?.id||null};
        if(ctx.id)payload.paciente_id=ctx.id;
        const signature=JSON.stringify(payload);
        if(lastPayload&&signature!==lastPayload)requestId=crypto.randomUUID();
        lastPayload=signature;
        submit.disabled=true;status.textContent='Confirmando na agenda…';
        const resultFields='id,estado,horario,horario_id,profissional,unidade,motivo,cpf'+(ctx.id?',paciente_id':'');
        const matches=record=>record?.id===requestId&&record.unidade===ctx.unidade&&record.estado===payload.estado
          &&record.profissional===profissional&&record.motivo===payload.motivo
          &&(record.horario_id||null)===payload.horario_id
          &&(ctx.id?record.paciente_id===ctx.id:(record.cpf||null)===(ctx.cpf||null));
        try{
          let result;
          try{
            result=await client.from('agenda_ubs').insert({...payload,id:requestId}).select(resultFields).maybeSingle();
          }catch{}
          if(!current()||!form.isConnected)return;
          if(result?.error||!matches(result?.data)){
            result=await client.from('agenda_ubs').select(resultFields).eq('id',requestId).eq('unidade',ctx.unidade).maybeSingle();
          }
          if(!current()||!form.isConnected)return;
          if(result.error||!matches(result.data))throw Error('Retorno não localizado');
          store.value=JSON.stringify({...result.data,paciente:ctx.paciente,tipo:ctx.tipo});
          store.dispatchEvent(new Event('input',{bubbles:true}));
          window.SOAPEtapas?.syncRecord(p);
          status.textContent=retornoSoap(p).join(' ');
          body.replaceChildren();
        }catch{if(current()&&form.isConnected)status.textContent='Retorno sem confirmação. Verifique a vaga ou a conexão antes de tentar novamente.';}
        finally{submit.disabled=false;}
      };
    };
  }
  async function finalizarNaAgenda(p,registroId){
    const ctx=registroTriagem(p),client=_sb,scope=escopoDadosClinicos().chave;
    if(!ctx||!client||window.MODO_OFFLINE||!registroId)return false;
    const current=()=>_sb===client&&scope===escopoDadosClinicos().chave&&registroTriagem(p)?.id===ctx.id
      &&window.ESFUsability?.registroSalvo()===registroId;
    try{
      await sincronizarAtendimentosPendentes();
      if(!current())return false;
      const registro=carregarAtendimentos().find(a=>a.id===registroId&&a.synced===true&&a.unidade===ctx.unidade);
      if(!registro)return false;
      const link=JSON.parse(registro.dados?.[p+'-triagem-agenda']||'null');
      if(!link||link.id!==ctx.id||link.unidade!==ctx.unidade||link.cpf!==ctx.cpf||link.paciente_id!==ctx.paciente_id)return false;
      const campos='id,versao,estado,cpf'+(ctx.paciente_id?',paciente_id':'');
      const consultar=()=>client.from('agenda_ubs').select(campos).eq('id',ctx.id).eq('unidade',ctx.unidade).maybeSingle();
      const mesmaIdentidade=resultado=>!resultado?.error&&resultado?.data?.id===ctx.id&&
        (ctx.paciente_id?resultado.data.paciente_id===ctx.paciente_id:resultado.data.cpf===ctx.cpf);
      const consulta=await consultar();
      if(!current()||!mesmaIdentidade(consulta))return false;
      if(consulta.data.estado==='Concluído')return true;
      if(!['Em atendimento','Em observação','Respondido'].includes(consulta.data.estado))return false;
      let fim;
      try{
        fim=await client.from('agenda_ubs').update({estado:'Concluído'})
          .eq('id',ctx.id).eq('unidade',ctx.unidade).eq('versao',consulta.data.versao).select('id,estado').maybeSingle();
      }catch{}
      if(!current())return false;
      if(!fim?.error&&fim?.data?.id===ctx.id&&fim.data.estado==='Concluído')return true;
      const conciliado=await consultar();
      return current()&&mesmaIdentidade(conciliado)&&conciliado.data.estado==='Concluído';
    }catch{return false;}
  }
  function tipoRetorno(row){
    const tipo=String(row?.motivo||'').match(/^(?:Retorno|Consulta) · ([^·]+?)(?: · |$)/)?.[1]?.trim();
    return tipo&&Object.hasOwn(MODULOS_ATENDIMENTO,tipo)&&moduloAtivo(MODULOS_ATENDIMENTO[tipo].page)?tipo:'';
  }
  document.addEventListener('DOMContentLoaded',()=>{
    for(const cfg of Object.values(MODULOS_ATENDIMENTO)){
      const page=document.getElementById('pg-'+cfg.page),tabs=page?.querySelector('.tabs');if(!tabs)continue;
      const store=el('textarea'),out=el('div'),caller=el('div');
      store.hidden=true;store.className='aps-new';store.id=cfg.prefix+'-triagem-agenda';
      out.id=cfg.prefix+'-triagem-resumo';out.className='alert alert-i';out.hidden=true;
      caller.id=cfg.prefix+'-triagem-chamador';caller.className='brow';caller.hidden=true;tabs.before(store,out,caller);
      const cpf=document.getElementById(cfg.cpf);cpf?.addEventListener('input',()=>{if(store.value){renderEncounter(cfg.prefix);if(out.hidden)store.value='';}});
    }
  });
  window.AgendaClinica={slots,clock,picker,availability,triage,summary,encounter,renderEncounter,triagemSoap,mountRetorno,retornoSoap,tipoRetorno,finalizarNaAgenda};
})();
