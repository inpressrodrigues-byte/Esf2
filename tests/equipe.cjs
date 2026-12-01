const assert=require('node:assert/strict');
module.exports=async page=>{
  const result=await page.evaluate(()=>{
    PERMISSOES_ATUAIS.ver_admin=true;CURRENT_USER_PROFILE.unidade='ESFSB Cosmos';ESFEscopo.atualizar();
    go('hiperdia');const cpf='00000000023',nasc='1995-01-01';
    restaurarDadosModulo('hip',{'hip-cpf':cpf,'hip-nasc':nasc});
    ESFCiap.incluirCodigo('hip','K86');
    const box=document.getElementById('hip-resumo-longitudinal');
    [...box.querySelectorAll('button')].find(b=>b.textContent==='Acompanhar problema').click();
    const data=coletarDadosModulo('hip');
    salvarAtendimentos([{id:'teste-hip',tipo:'Hiperdia',cpf,unidade:CURRENT_USER_PROFILE.unidade,user_id:CURRENT_AUTH_USER_ID,data:'2026-11-10T10:00:00Z',dados:{...data,'hip-alergias':'Alergia fictícia'}}]);
    go('ist');restaurarDadosModulo('ist',{'ist-cpf':cpf,'ist-nasc':nasc});
    const retorno=document.getElementById('ist-resumo-longitudinal'),antes=retorno.textContent;
    [...retorno.querySelectorAll('button')].find(b=>b.textContent==='Avaliar nesta consulta').click();
    retorno.querySelector('select').value='Resolvido';
    [...retorno.querySelectorAll('button')].find(b=>b.textContent==='Registrar evolução').click();
    const resolvido=document.getElementById('ist-condicoes-acompanhadas').value;
    const troca=document.getElementById('ist-cpf');troca.value='00000000044';troca.dispatchEvent(new Event('input',{bubbles:true}));
    const results={antes,resolvido,limpo:retorno.hidden,grupos:ContinuidadeAPS.gruposFamilia([{familia:'02',microarea:'1',unidade:'A'},{familia:'02',microarea:'1',unidade:'A'},{familia:'02',microarea:'1',unidade:'B'}]).grupos.size};
    const atual=dadosGestao;window.dadosGestao=()=>[{cpf,nome:'Pessoa fictícia',consultas:[{tipo:'IST / Testes Rápidos',data:'2026-11-10',dados:{'ist-tr-p-hiv-res':'NÃO REAGENTE','ist-tr-c-hiv-res':'REAGENTE'},soap:'HIV não reagente'}]}];
    results.istNeg=alertasBuscaAtiva().filter(a=>a.linha==='IST/SINAN'||a.linha==='SINAN').length;
    window.dadosGestao=atual;
    return results;
  });
  assert.match(result.antes,/Alergia fictícia/);assert.match(result.antes,/K86/);assert.equal(JSON.parse(result.resolvido)[0].estado,'Resolvido');
  assert.equal(result.limpo,true);assert.equal(result.grupos,2);assert.equal(result.istNeg,0);
  await page.evaluate(()=>{
    CURRENT_USER_PROFILE.nome='Profissional de teste';window.dadosTesteEquipe=[];window.dosesTesteEquipe=[];let pending=null;
    window.informacoesRecepcaoTeste=new Map();
    salvarPacientesLocal({'00000000023':{nome:'Paciente fictício',nasc:'1995-01-01',nome_mae:'Mãe fictícia do paciente',unidade:CURRENT_USER_PROFILE.unidade}});
    window.pacienteInternoTeste={id:'00000000-0000-4000-8000-000000000021',unidade:CURRENT_USER_PROFILE.unidade,nome:'Recém-nascido fictício na agenda',nascimento:'2026-11-27',cpf:null};
    const slots=[1,2].map(i=>({id:'slot-'+i,inicio:new Date(Date.now()+i*3600000).toISOString(),profissional:'Enfermeiro fictício',agenda_ubs:[]}));
    window.callsFixture=[];window.panelFixtureKey=crypto.randomUUID();
    _sb={async rpc(name,args){
      if(name==='agenda_painel_configurar')return {data:window.panelFixtureKey};
      if(name!=='agenda_chamar')throw Error('RPC inesperado');
      const row=window.dadosTesteEquipe[0];if(row.id!==args.atendimento||args.versao!==row.versao)throw Error('Chamada desatualizada');
      window.callsFixture=[{id:args.pedido,paciente:'Paciente fictício',profissional:args.responsavel==='agenda'?row.profissional:CURRENT_USER_PROFILE.nome,sala:args.destino,etapa:args.etapa,hora:new Date().toISOString()}];
      return {data:args.pedido};
    },from(table){
      const filters={};
      let writing=false,notePayload=null;
      const api={gte(){return api;},lt(){return api;},select(){return api;},eq(k,v){filters[k]=v;return api;},in(){return api;},lte(){return api;},or(){return api;},order(){return api;},ilike(){return api;},
        limit(){return Promise.resolve({data:[],error:null});},
        range(){const data=table==='agenda_ubs'?window.dadosTesteEquipe:table==='agenda_horarios'?slots:table==='acoes_ubs'?window.dosesTesteEquipe:[];
          return Promise.resolve({data:structuredClone(data.filter(row=>Object.entries(filters).every(([k,v])=>row[k]===undefined||row[k]===v))),error:null});},
        insert(data){pending={...data,versao:1,criado_em:new Date().toISOString()};
          if(table==='agenda_ubs_informacoes'){writing=true;notePayload=data;return api;}
          if(data.paciente_id===window.pacienteInternoTeste.id)pending.identidade={...window.pacienteInternoTeste};
          return api;},
        update(delta){
          if(table==='agenda_ubs_informacoes'){writing=true;notePayload=delta;return api;}
          pending={...window.dadosTesteEquipe[0],...delta,versao:window.dadosTesteEquipe[0].versao+1,...(delta.triagem?{triado_em:new Date().toISOString(),triado_profissional:'Profissional fictício da triagem'}:{})};return api;
        },
        maybeSingle(){
          if(table==='agenda_ubs_informacoes'){
            const id=notePayload?.agenda_id||filters.agenda_id,previous=informacoesRecepcaoTeste.get(id);
            if(!writing)return Promise.resolve({data:previous||null,error:null});
            if(previous&&filters.versao!==previous.versao)return Promise.resolve({data:null,error:{code:'23505'}});
            const result={texto:notePayload.texto,versao:(previous?.versao||0)+1};
            informacoesRecepcaoTeste.set(id,result);
            return Promise.resolve({data:result,error:null});
          }
          if(table==='pacientes_sem_cpf')return Promise.resolve({data:window.pacienteInternoTeste,error:null});
          if(table==='acoes_ubs'){window.dosesTesteEquipe.push(pending);return Promise.resolve({data:{...pending},error:null});}
          window.dadosTesteEquipe=[pending];return Promise.resolve({data:{...pending},error:null});}};
      return api;}};
    go('equipe');
  });
  const root=page.locator('#equipe-painel');await root.getByText('Nova entrada',{exact:true}).click();
  const lookup=root.getByLabel('Buscar paciente',{exact:true});
  const resultRow=root.locator('.agenda-identificacao').filter({hasText:'Paciente fictício'});
  for(const query of ['Paciente ficticio','000.000.000-23','01/01/1995']){
    await lookup.fill(query);
    await resultRow.getByText('Mãe fictícia do paciente',{exact:true}).waitFor();
    assert.match(await resultRow.innerText(),/01\/01\/1995/);
  }
  await resultRow.click();
  await root.getByLabel('Entrada',{exact:true}).selectOption('Agendado');
  await root.getByLabel('Agenda do profissional').selectOption('Enfermeiro fictício');
  await root.getByLabel('Horário disponível').selectOption('slot-1');
  await root.getByLabel('Motivo ou questão para a equipe').fill('Retorno simulado');
  await root.getByRole('button',{name:'Salvar',exact:true}).click();
  await root.getByText(/Enfermeiro fictício · Retorno simulado/).waitFor();
  await root.getByRole('button',{name:'Informações',exact:true}).click();
  const reception=root.getByLabel('Informações da recepção');
  await reception.fill('Testes rápidos.');
  await root.getByRole('button',{name:'Salvar informações'}).click();
  await root.getByText('Informações salvas.',{exact:true}).waitFor();
  await root.getByRole('button',{name:'Informações',exact:true}).click();
  await root.getByRole('button',{name:'Informações',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.agenda-recepcao textarea')?.value==='Testes rápidos.');
  await root.getByText('Reagendar ou registrar falta',{exact:true}).click();
  const update=root.locator('article').filter({hasText:'Retorno simulado'});
  await update.getByLabel('Horário disponível').selectOption('slot-2');
  await update.getByRole('button',{name:'Confirmar mudança'}).click();
  await page.waitForFunction(()=>window.dadosTesteEquipe[0].horario_id==='slot-2');
  await root.getByText('Remover da agenda',{exact:true}).click();
  await root.getByRole('button',{name:'Confirmar remoção'}).click();
  await root.getByRole('button',{name:'Encerrados (1)'}).click();
  await root.getByText('Cancelado',{exact:true}).filter({visible:true}).first().waitFor();
  assert.equal(await root.getByText('Chamar para triagem',{exact:true}).count(),0);
  await root.getByRole('button',{name:'Todos (1)'}).click();
  await root.getByText('Nova entrada',{exact:true}).click();
  await lookup.fill('00000000023');await resultRow.click();
  await root.getByLabel('Entrada',{exact:true}).selectOption('Agendado');
  await root.getByLabel('Horário disponível').selectOption('slot-2');
  await root.getByLabel('Motivo ou questão para a equipe').fill('Retorno simulado');
  await root.getByRole('button',{name:'Salvar',exact:true}).click();
  await root.locator('article').filter({hasText:'Agendado'}).getByRole('button',{name:'Triagem',exact:true}).click();
  await root.getByRole('button',{name:'Registrar chegada'}).click();
  await root.getByText('Painel da sala de espera',{exact:true}).click();await root.getByRole('button',{name:'Preparar tela de chamadas'}).click();
  const href=await root.getByRole('link',{name:'Abrir painel'}).getAttribute('href');
  const tv=await page.context().browser().newContext({serviceWorkers:'block'}),monitor=await tv.newPage(),base=new URL(page.url()).origin;
  await monitor.addInitScript(()=>{
    window.ditos=[];
    Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[{voiceURI:'teste',name:'Português natural',localService:true,lang:'pt-BR'}],speak:m=>ditos.push(m.text),cancel(){},addEventListener(){}}});
    window.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
  });
  await monitor.route('**/*',async route=>{
    const req=route.request();
    if(req.url()===base+'/api/prumo-ambiente')return route.fulfill({json:{url:'https://dddddddddddddddddddd.supabase.co',key:'sb_publishable_chave_sintetica_agenda'}});
    if(req.url().endsWith('/rpc/agenda_painel_ler')&&req.method()==='POST'){
      const valid=await page.evaluate(k=>k===window.panelFixtureKey,req.postDataJSON().chave);
      const calls=await page.evaluate(()=>window.callsFixture);
      return route.fulfill({status:valid?200:403,contentType:'application/json',body:JSON.stringify({unidade:'UBS de teste',chamadas:calls.map(c=>({...c,cargo:'Enfermeira'})),historico:calls.map(c=>({...c,quemChamou:'Recepção de teste'}))})});
    }
    return req.method()==='GET'&&new URL(req.url()).origin===base?route.continue():route.abort();
  });
  await monitor.goto(href);await monitor.getByText('Aguardando chamada').waitFor();
  await monitor.getByRole('button',{name:'Ativar voz'}).click();
  await root.getByText('Chamar para triagem',{exact:true}).click();
  await root.getByLabel('Quem vai atender').selectOption('agenda');
  await root.getByLabel('Sala ou consultório').fill('Triagem 1');await root.getByRole('button',{name:'Enviar chamada'}).click();
  await monitor.getByText('Triagem 1',{exact:true}).waitFor();await monitor.getByText('Profissional · Enfermeiro fictício',{exact:true}).waitFor();await monitor.getByRole('heading',{name:'Paciente fictício'}).waitFor();
  await monitor.locator('#anteriores').getByText('Triagem · Recepção de teste').waitFor();
  assert.match(await monitor.locator('#anteriores time').textContent(),/^\d\d:\d\d$/);
  assert.doesNotMatch(await monitor.locator('body').innerText(),/00000000023|Retorno simulado/);
  await root.getByRole('button',{name:'Iniciar triagem'}).click();
  await root.getByText('Em escuta',{exact:true}).waitFor();
  await root.getByText('Registrar triagem',{exact:true}).waitFor();
  await root.getByLabel('PA sistólica (mmHg)').fill('120');await root.getByLabel('PA diastólica (mmHg)').fill('80');
  await root.getByRole('button',{name:'Confirmar mudança'}).click();
  await root.getByText('Chamar para atendimento',{exact:true}).click();
  await root.getByLabel('Sala ou consultório').fill('Consultório 3');await root.getByRole('button',{name:'Enviar chamada'}).click();
  await monitor.getByText('Consultório 3',{exact:true}).waitFor();await monitor.getByText('Profissional · Profissional de teste',{exact:true}).waitFor();
  assert.ok(await monitor.evaluate(()=>ditos.includes('Chamando Paciente fictício. Favor comparecer ao consultório 3, com a enfermeira Profissional de teste.')));
  await root.getByRole('button',{name:'Iniciar atendimento'}).click();
  await page.getByRole('button',{name:'Chamar paciente',exact:true}).click();
  await page.locator('#ger-triagem-chamador').getByLabel('Sala ou consultório').fill('Consultório 4');
  await page.locator('#ger-triagem-chamador').getByRole('button',{name:'Enviar chamada'}).click();
  await monitor.getByText('Consultório 4',{exact:true}).waitFor();await tv.close();
  await page.getByRole('tab',{name:'Objetivo',exact:true}).click();
  await page.locator('#pg-consulta-geral.on #ger-triagem-resumo').waitFor();
  assert.match(await page.locator('#ger-triagem-resumo').textContent(),/120 mmHg.*80 mmHg/);
  assert.equal(await page.locator('#ger-cpf').inputValue(),'000.000.000-23');
  const proveniencia=await page.evaluate(()=>{
    document.getElementById('ger-pa').value='148/92';
    document.getElementById('ger-complaints').value='Outros';
    document.getElementById('ger-queixa').value='Retorno para conferência da pressão.';
    document.getElementById('ger-conduta').value='Aferida a pressão em consulta. Pactuado acompanhamento.';
    document.getElementById('ger-retorno').value='Agendar retorno de enfermagem.';
    const desfecho=document.getElementById('ger-desfecho');
    desfecho.value=[...desfecho.options].find(opcao=>opcao.value).value;
    quickGerarSoap();
    return {o:val('ger-o'),exportado:textoSoapAtual(false)};
  });
  assert.match(proveniencia.o,/Profissional fictício da triagem.*120 mmHg.*80 mmHg/);
  assert.match(proveniencia.exportado,/Medidas do acolhimento da UBS/);
  assert.match(proveniencia.exportado,/Medidas diferentes registradas na consulta: PA 148\/92 mmHg/);
  assert.doesNotMatch(proveniencia.exportado,/\[Acolhimento da UBS\]/);
  console.log('PASS SOAP mantém a pressão original da triagem, autoria, unidades e nova medida');

  await page.evaluate(()=>SolicitacoesAPS.show('ger','exam'));
  const exam=page.locator('#ger-area-exam');await exam.getByRole('searchbox').fill('hemograma');
  await exam.locator('.order-results button').first().click();
  assert.match(await page.locator('#ger-exkit-cart').inputValue(),/HEMOGRAMA/i);
  await page.getByRole('button',{name:'Prescrição',exact:true}).click();
  const rx=page.locator('#ger-area-rx');await rx.getByRole('searchbox').fill('amoxicilina');await rx.locator('.order-results button').first().click();
  await rx.getByLabel('Posologia, via, duração e quantidade').fill('Instrução fictícia para teste');
  await rx.getByRole('button',{name:'Adicionar à prescrição'}).click();
  assert.match(await page.locator('#ger-prescricoes-registradas').inputValue(),/Amoxicilina.*Instrução fictícia/i);
  await page.evaluate(()=>go('equipe'));
  await root.getByLabel('Exibir').selectOption('Vacinação');await root.getByText('Registrar dose',{exact:true}).click();
  assert.equal(await root.getByLabel('Lote').evaluate(n=>n.required),true);
  await root.getByLabel('Origem').selectOption('Dose transcrita');assert.equal(await root.getByLabel('Lote').evaluate(n=>n.required),false);
  await page.evaluate(()=>ProntuarioAPS.abrirIdentidade(pacienteInternoTeste.id,pacienteInternoTeste.unidade));
  const prontuario=page.locator('#pg-prontuario');
  await prontuario.getByRole('button',{name:'Agendar consulta',exact:true}).click();
  const id=await page.evaluate(()=>pacienteInternoTeste.id);
  assert.equal(await lookup.inputValue(),'Recém-nascido fictício na agenda');
  assert.equal(await root.getByLabel('Entrada',{exact:true}).inputValue(),'Agendado');
  await root.getByLabel('Entrada',{exact:true}).selectOption('Aguardando atendimento');
  await root.getByLabel('Motivo ou questão para a equipe').fill('Puericultura fictícia sem CPF');
  await root.getByRole('button',{name:'Salvar',exact:true}).click();
  await root.locator('article').filter({hasText:'Recém-nascido fictício na agenda'}).getByRole('button',{name:'Prontuário completo'}).click();
  await prontuario.getByRole('button',{name:'Registrar vacina',exact:true}).click();
  assert.equal(await root.getByLabel('Identificador interno do paciente').inputValue(),id);
  await root.getByLabel('Origem').selectOption('Dose transcrita');
  await root.getByLabel('Vacina',{exact:true}).fill('Vacina fictícia registrada');
  await root.getByLabel('Dose',{exact:true}).fill('1');
  await root.getByRole('button',{name:'Salvar',exact:true}).click();
  await root.getByText(/Vacina fictícia registrada.*Recém-nascido fictício/).waitFor();
  await page.evaluate(()=>ProntuarioAPS.abrirIdentidade(pacienteInternoTeste.id,pacienteInternoTeste.unidade));
  await prontuario.getByText(/Vacina fictícia registrada/).waitFor();
  const savedIdentity=await page.evaluate(()=>[dadosTesteEquipe[0].cpf,dadosTesteEquipe[0].paciente_id,dosesTesteEquipe[0].cpf,dosesTesteEquipe[0].paciente_id]);
  assert.deepEqual(savedIdentity,[null,id,null,id]);
  const currentVisit=await page.evaluate(()=>{
    const row={...dadosTesteEquipe[0],estado:'Em atendimento',triagem:{obs:'Triagem da criança fictícia'},triado_em:new Date().toISOString()};
    AgendaClinica.encounter(row,'Puericultura');
    document.getElementById('pu-pulm').value='Avaliação fictícia em andamento';
    document.getElementById('pu-pulm').dispatchEvent(new Event('input',{bubbles:true}));
    ESFUsability.saveDraft(document.getElementById('pg-puericultura'));
    AgendaClinica.encounter(row,'Puericultura');
    return {identidade:IdentidadePaciente.contexto('pu')?.id,triagem:document.getElementById('pu-triagem-resumo').textContent,retomada:val('pu-pulm')};
  });
  assert.deepEqual(currentVisit,{identidade:id,triagem:currentVisit.triagem,retomada:'Avaliação fictícia em andamento'});
  assert.match(currentVisit.triagem,/Triagem da criança fictícia/);
  console.log('PASS Prontuário agenda e registra dose por UUID, recupera a vacina e retoma a triagem sem CPF');
  await page.evaluate(()=>{_sb=null;go('inicio');});
  assert.equal(await root.textContent(),'');console.log('PASS Problemas longitudinais, separação de paciente, família, teste negativo e fluxo de agenda/fila');
};
