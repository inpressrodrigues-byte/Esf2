(() => {
  'use strict';
  const doc=id=>document.getElementById(id);
  const table='pacientes_sem_cpf';
  const columns='id,unidade,nome,nascimento,nome_mae,cns,cpf';
  const schemaMessage='A identificação interna depende de uma atualização do banco. Os cadastros com CPF continuam acessíveis.';
  const uuid=id=>/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(String(id||''));
  let request=0;
  const connected=()=>!!_sb&&!window.MODO_OFFLINE&&navigator.onLine;
  const current=scope=>escopoDadosClinicos().chave===scope.chave&&temPermissao('ver_historico');
  const el=(tag,text)=>{
    const node=document.createElement(tag);
    if(text)node.textContent=text;
    return node;
  };
  function button(text,action){
    const b=el('button',text);b.type='button';b.className='btn btn-s';b.onclick=action;return b;
  }
  function paciente(row){
    if(!row||!uuid(row.id)||!row.unidade)return null;
    return {id:row.id,unidade:row.unidade,cpf:row.cpf||'',nome:row.nome,nasc:row.nascimento||'',nome_mae:row.nome_mae||'',cns:row.cns||''};
  }
  async function buscar(id,unidade){
    const scope=escopoDadosClinicos();
    if(!uuid(id)||!connected()||!scope.permitido||!current(scope))return null;
    const unit=scope.municipal?unidade:scope.unidade;
    if(!unit)return null;
    const {data,error}=await _sb.from(table).select(columns).eq('id',id).eq('unidade',unit).maybeSingle();
    if(!current(scope))return null;
    if(error)throw error;
    return paciente(data);
  }
  async function listar(){
    const panel=doc('pac-identidades'),out=doc('pac-identidades-lista');
    if(!panel?.open||!out)return;
    const scope=escopoDadosClinicos(),ticket=++request;
    if(!scope.permitido||!current(scope)){out.replaceChildren();return;}
    if(!connected()){out.textContent='Conecte-se para localizar cadastros com identificação interna.';return;}
    const query=doc('pac-busca').value.trim();
    const termo=query.replace(/[^\p{L}\p{N} .-]/gu,'').trim();
    const digits=query.replace(/\D/g,'');
    out.textContent='Buscando cadastros…';
    try{
      let base=_sb.from(table).select(columns).order('nome').limit(30);
      if(!scope.municipal)base=base.eq('unidade',scope.unidade);
      if(uuid(query))base=base.eq('id',query);
      else if(/^\d{4}-\d{2}-\d{2}$/.test(query))base=base.eq('nascimento',query);
      else if(digits.length===15)base=base.eq('cns',digits);
      else if(digits.length===11)base=base.eq('cpf',digits);
      else if(termo)base=base.or('nome.ilike.%'+termo+'%,nome_mae.ilike.%'+termo+'%');
      const {data,error}=await base;
      if(!current(scope)||ticket!==request)return;
      if(error)throw error;
      out.replaceChildren();
      for(const row of data||[]){
        const p=paciente(row);if(!p)continue;
        const line=el('div');line.className='brow';
        line.append(button(p.nome,()=>ProntuarioAPS.abrirIdentidade(p.id,p.unidade)),
          el('span',[p.nasc&&formatarDataBR(p.nasc),p.cpf?'CPF vinculado':'Identificação interna'].filter(Boolean).join(' · ')));
        out.append(line);
      }
      if(!out.childElementCount)out.textContent='Nenhum cadastro encontrado nesta busca.';
    }catch(error){
      if(current(scope)&&ticket===request)out.textContent=PrumoSchema.unavailable(error)?schemaMessage:'A busca de identificação interna está indisponível.';
    }
  }
  function field(form,key,label,type='text'){
    const box=el('div');box.className='f';
    const input=el('input'),caption=el('label',label);
    input.type=type;input.id=key;caption.htmlFor=key;
    if(type==='text')input.maxLength=180;
    box.append(caption,input);form.append(box);return input;
  }
  function normalized(v){return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toLowerCase();}
  function cadastrar(form,inputs,status){
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      const scope=escopoDadosClinicos(),unit=scope.unidade,submit=form.querySelector('button[type=submit]');
      if(!connected()||!unit||!current(scope)){status.textContent='Entre em uma unidade com conexão para cadastrar.';return;}
      const identity={unidade:unit,nome:inputs.nome.value.trim().replace(/\s+/g,' '),nascimento:inputs.nasc.value||null,
        nome_mae:inputs.mae.value.trim()||null,cns:inputs.cns.value.replace(/\D/g,'')||null};
      if(!identity.nome||identity.cns&&!/^\d{15}$/.test(identity.cns)){status.textContent='Confira o nome e os 15 números do CNS, se informado.';return;}
      submit.disabled=true;status.textContent='Conferindo o cadastro…';
      try{
        const duplicate=p=>identity.cns&&identity.cns===String(p.cns||'').replace(/\D/g,'')||
          identity.nascimento&&identity.nascimento===(p.nasc||p.nascimento)&&normalized(p.nome)===normalized(identity.nome);
        const known=Object.values(carregarPacientes()).some(p=>p.unidade===unit&&duplicate(p));
        const remote=_sb.from(table).select(columns).eq('unidade',unit);
        const {data,error}=await (identity.cns?remote.eq('cns',identity.cns):identity.nascimento?remote.eq('nascimento',identity.nascimento).limit(100):remote.eq('nome',identity.nome).limit(10));
        if(!current(scope))return;if(error)throw error;
        if(known||(data||[]).some(duplicate)){
          status.textContent='Já existe um cadastro semelhante. Confira na busca antes de criar outro.';return;
        }
        const id=crypto.randomUUID();
        const result=await _sb.from(table).insert({...identity,id});
        if(!current(scope))return;if(result.error)throw result.error;
        form.reset();status.textContent='Cadastro criado.';listar();ProntuarioAPS.abrirIdentidade(id,unit);
      }catch(error){
        if(current(scope))status.textContent=error?.code==='23505'?'CNS já cadastrado nesta UBS.':
          PrumoSchema.unavailable(error)?schemaMessage:'Não foi possível confirmar o cadastro. Confira a listagem antes de repetir.';
      }finally{submit.disabled=false;}
    });
  }
  function complementar(p,root){
    if(!p.id||p.cpf||!connected())return;
    const details=el('details');details.className='support-section';
    details.append(el('summary','Complementar CPF'));
    const form=el('form'),cpf=field(form,'prontuario-vincular-cpf','CPF confirmado');
    cpf.inputMode='numeric';cpf.maxLength=14;cpf.required=true;
    const submit=el('button','Vincular CPF'),status=el('p');submit.type='submit';submit.className='btn btn-s';status.setAttribute('role','status');
    form.append(submit,status);details.append(form);root.append(details);
    form.onsubmit=async event=>{
      event.preventDefault();
      const scope=escopoDadosClinicos(),value=normalizarCPF(cpf.value);
      if(!current(scope)||!connected())return;
      if(!validarCPFReal(value)){status.textContent='Confira o CPF informado.';return;}
      if(!confirm('Confirma que este CPF pertence à pessoa deste prontuário?'))return;
      submit.disabled=true;
      try{
        const {error}=await _sb.rpc('complementar_cpf_cadastro',{p_id:p.id,p_cpf:value});
        if(!current(scope)||!form.isConnected)return;if(error)throw error;
        ProntuarioAPS.abrirIdentidade(p.id,p.unidade);
      }catch(error){
        if(current(scope)&&form.isConnected)status.textContent=error?.code==='23505'?'Esse CPF já possui cadastro. Solicite revisão do vínculo à gestão.':
          PrumoSchema.unavailable(error)?schemaMessage:'Vínculo indisponível. Atualize o prontuário antes de repetir.';
      }finally{submit.disabled=false;}
    };
  }
  function contexto(prefix,quiet=false){
    const raw=doc(prefix+'-identidade')?.value;
    if(!raw)return null;
    let p;
    try{p=JSON.parse(raw);}catch{}
    const scope=escopoDadosClinicos();
    if(uuid(p?.id)&&p.escopo===scope.chave&&(scope.municipal||p.unidade===scope.unidade)
      &&p.cpf===normalizarCPF(doc(prefix+'-cpf')?.value))return p;
    if(!quiet)showToast('Reabra o atendimento pelo prontuário para conferir a identificação.');
    return false;
  }
  function atualizarFormulario(prefix){
    const cpf=doc(prefix+'-cpf'),notice=doc(prefix+'-identidade-aviso');
    if(!cpf||!notice)return;
    const ctx=contexto(prefix,true);
    notice.hidden=!ctx||!!ctx.cpf;
    cpf.readOnly=!!ctx;
    if(ctx)cpf.removeAttribute('required');
    else if(cpf.dataset.cpfObrigatorio==='1')cpf.required=true;
  }
  function iniciar(p,tipo,modo){
    const cfg=MODULOS_ATENDIMENTO[tipo],scope=escopoDadosClinicos();
    if(!cfg||!scope.permitido||(!scope.municipal&&p.unidade!==scope.unidade)||!current(scope))return;
    const dados=valoresIdentificacaoPaciente(cfg.prefix,p);
    dados[cfg.nome]=p.nome;dados[cfg.cpf]=formatarCPF(p.cpf);
    if(p.id)dados[cfg.prefix+'-identidade']=JSON.stringify({id:p.id,unidade:p.unidade,cpf:p.cpf||'',escopo:scope.chave});
    dados[cfg.prefix+'-modalidade']=modo;
    const page=doc('pg-'+cfg.page);
    window.ESFUsability?.preparePatientStart(page);
    ATENDIMENTO_EM_EDICAO=null;go(cfg.page);
    restaurarDadosModulo(cfg.prefix,dados);
    sugerirIdentificacaoProfissional(cfg.prefix);
  }
  function acoes(p,root){
    const types=Object.entries(MODULOS_ATENDIMENTO).filter(([,cfg])=>cfg.prefix!=='acol'&&moduloAtivo(cfg.page));
    if(!types.length)return;
    const box=el('details'),form=el('form'),grid=el('div');box.className='support-section';grid.className='g2';
    const choices=(key,label,options)=>{
      const group=el('div'),caption=el('label',label),select=el('select');
      group.className='f';select.id=key;caption.htmlFor=key;
      for(const [value,name] of options)select.add(new Option(name,value));
      group.append(caption,select);grid.append(group);
      return select;
    };
    const typesSelect=choices('prontuario-atendimento-tipo','Consulta',types.map(([tipo])=>[tipo,tipo]));
    typesSelect.value=types.some(([t])=>t==='Consulta Geral')?'Consulta Geral':types[0][0];
    const mode=choices('prontuario-atendimento-modalidade','Modalidade',[['','Consulta completa'],['acompanhamento','Consulta de acompanhamento']]);
    const refresh=()=>{
      const options=MODULOS_ATENDIMENTO[typesSelect.value]?.prefix;
      const canQuick=['ger','ist'].includes(options),opt=[...mode.options].find(o=>o.value==='rapido');
      if(canQuick&&!opt)mode.add(new Option('Atendimento rápido','rapido'));
      if(!canQuick&&opt)opt.remove();
    };
    typesSelect.onchange=refresh;refresh();
    const submit=el('button','Abrir consulta');submit.type='submit';submit.className='btn btn-p';
    form.append(grid,submit);form.onsubmit=e=>{e.preventDefault();iniciar(p,typesSelect.value,mode.value);};
    box.append(el('summary','Iniciar atendimento'),form);
    root.append(box);
    if(connected()&&moduloAtivo('equipe')){
      const options=el('div');options.className='brow';
      options.append(
        button('Agendar consulta',()=>EquipeAPS.abrirParaPaciente(p,'agenda')),
        button('Registrar vacina',()=>EquipeAPS.abrirParaPaciente(p,'vacina'))
      );
      root.append(options);
    }
    complementar(p,root);
  }
  function limpar(){
    request++;
    const form=doc('pac-identidades-form');form?.reset();
    doc('pac-identidades-lista')?.replaceChildren();doc('pac-identidades-status')?.replaceChildren();
    const panel=doc('pac-identidades');if(panel)panel.open=false;
    for(const {prefix} of Object.values(MODULOS_ATENDIMENTO))atualizarFormulario(prefix);
  }
  function mount(){
    const list=doc('pac-lista'),panel=el('details'),form=el('form'),grid=el('div'),results=el('div'),status=el('p');
    panel.id='pac-identidades';panel.className='card';form.id='pac-identidades-form';grid.className='g2';
    results.id='pac-identidades-lista';status.id='pac-identidades-status';status.setAttribute('role','status');
    const inputs={nome:field(grid,'pac-interno-nome','Nome completo'),nasc:field(grid,'pac-interno-nasc','Nascimento','date'),
      mae:field(grid,'pac-interno-mae','Nome da mãe'),cns:field(grid,'pac-interno-cns','CNS, se disponível')};
    inputs.nome.required=true;inputs.cns.inputMode='numeric';inputs.cns.maxLength=15;
    const cadastro=el('details'),submit=el('button','Criar cadastro');submit.type='submit';submit.className='btn btn-p';
    form.append(grid,submit,status);cadastro.append(el('summary','Cadastrar pessoa sem CPF'),form);
    panel.append(el('summary','Cadastros por identificação interna'),cadastro,results);
    panel.ontoggle=()=>{if(panel.open)listar();};
    list.before(panel);
    cadastrar(form,inputs,status);
    for(const cfg of Object.values(MODULOS_ATENDIMENTO)){
      const cpf=doc(cfg.cpf);if(!cpf)continue;
      const store=el('input'),notice=el('small','Identificação confirmada pelo prontuário interno.');
      store.id=cfg.prefix+'-identidade';store.type='hidden';store.className='aps-new';
      notice.id=cfg.prefix+'-identidade-aviso';notice.hidden=true;
      cpf.dataset.cpfObrigatorio=cpf.required?'1':'0';cpf.after(store,notice);
    }
  }
  window.IdentidadePaciente={listar,buscar,acoes,contexto,atualizarFormulario,limpar,uuid};
  document.addEventListener('DOMContentLoaded',mount);
})();
