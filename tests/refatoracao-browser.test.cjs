const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require(process.env.ESF_PLAYWRIGHT_PATH||'playwright');

const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html','.js':'application/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,'.'+(req.url==='/'?'/index.html':req.url.split('?')[0]));
 if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
 fs.readFile(file,(error,data)=>{
  if(error)return res.writeHead(404).end();
  res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
  res.end(data);
 });
});

async function run(){
 let browser;
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,channel:process.env.ESF_BROWSER_CHANNEL||'chrome'});
  const page=await browser.newPage({viewport:{width:1366,height:900},serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',dialog=>dialog.accept());
  await page.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
  await page.goto(base,{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForSelector('#pna-stage-p',{state:'attached'});
  await page.evaluate(()=>{
   CURRENT_AUTH_USER_ID='refatoracao-ficticia';
   CURRENT_USER_PROFILE={nome:'Enfermeira Fictícia da Silva',unidade:'ESFSB Cosmos',cargo:'Enfermeira'};
   PERMISSOES_ATUAIS={...PERMISSOES_PADRAO,ver_historico:true,gerar_documentos:true};
   _sb=null;
   document.getElementById('auth-screen').classList.remove('visible');
  });
  const date=await page.evaluate(()=>{
   go('pn-abertura');
   restaurarDadosModulo('pna',{'pna-nome':'Pessoa Gestante Fictícia','pna-cpf':'00000000023','pna-dum':'2026-02-28','pna-data':'2026-03-01'});
   const valid=[val('pna-ig'),val('pna-dpp')];
   document.getElementById('pna-dum').value='';calcIG('pna');
   return {valid,cleared:[val('pna-ig'),val('pna-dpp')],invalid:dataISOEmUTC('2026-02-29'),leap:!!dataISOEmUTC('2028-02-29')};
  });
  assert.deepEqual(date,{valid:['0s1d (1 dias)','05/12/2026'],cleared:['',''],invalid:null,leap:true});
  assert.equal(await page.evaluate(()=>{
   restaurarDadosModulo('pnc',{'pna-nome':'Campo de outro módulo'});
   return val('pna-nome');
  }),'Pessoa Gestante Fictícia');
  const uncertain=await page.evaluate(()=>{
   const tsh=document.querySelector('#exr-tsh .ex-val');
   tsh.value='2.8';avaliaExame(tsh,'tsh','gestante');
   return [document.getElementById('est-tsh').textContent,document.getElementById('ex-ai-out-pnc').textContent];
  });
  assert.match(uncertain[0],/Conferir IG/);
  assert.match(uncertain[1],/Confirme a idade gestacional/);
  console.log('PASS Datação em UTC, DUM vazia, data impossível e dia bissexto');

  const events=await page.evaluate(()=>{
   go('saude-mental');restaurarDadosModulo('sm',{'sm-nome':'Pessoa Fictícia em Avaliação'});
   const review=document.getElementById('sm-ersm-revisado');
   const crisis=document.getElementById('sm-ev-crise');
   const score=id=>document.getElementById(id).textContent;
   const pending=score('sm-ersm-classificacao');
   review.checked=true;calcERSM();
   const complete=score('sm-ersm-classificacao');
   crisis.click();review.checked=true;calcERSM();gerarSoapSM();
   const acute=[score('sm-ersm-classificacao'),score('sm-ersm-score'),val('sm-a'),val('sm-p')];
   document.querySelector('#sm-stage-s-tab').click();
   const alert=document.getElementById('sm-agudo-alerta').querySelector('[role=alert]');
   const visible=!!alert?.getClientRects().length;
   crisis.click();
   return {pending,complete,acute,visible,cleared:!document.querySelector('#sm-agudo-alerta [role=alert]')};
  });
  assert.match(events.pending,/pendente/);
  assert.match(events.complete,/BAIXO RISCO/);
  assert.match(events.acute[0],/avaliação imediata/);
  assert.equal(events.acute[1],'—');
  assert.doesNotMatch(events.acute.slice(2).join(' '),/baixo risco/i);
  assert.match(events.acute[2],/urgência/i);
  assert.equal(events.visible,true);assert.equal(events.cleared,true);
  console.log('PASS Evento agudo prevalece no alerta, formulário e SOAP');

  await page.evaluate(()=>{
   go('pn-consulta');restaurarDadosModulo('pnc',{'pnc-nome':'Gestante Fictícia A','pnc-cpf':'00000000023'});
   document.getElementById('pnc-stage-o-tab').click();
   window.pdfjsLib={getDocument:()=>({promise:Promise.resolve({
    numPages:1,getPage:async()=>({getTextContent:async()=>({items:[
     {str:'HEMOGLOBINA 10,5 g/dL',hasEOL:true},
     {str:'GLICEMIA DE JEJUM 87 mg/dL',hasEOL:true}
    ]})}),destroy:async()=>{}
   })})};
  });
  const files={name:'laudo-ficticio.pdf',mimeType:'application/pdf',buffer:Buffer.from('controle sintético do leitor PDF')};
  await page.locator('#pnc-pdf-file').evaluate(input=>{const group=input.closest('details');if(group)group.open=true;});
  await page.locator('#pnc-pdf-file').setInputFiles(files);
  await page.evaluate(()=>extrairExamesPDF());
  const review=page.locator('#pnc-exames-alert');
  const apply=review.getByRole('button',{name:'Registrar resultados conferidos'});
  assert.equal(await apply.isDisabled(),true);
  assert.equal(await page.locator('#exr-hb .ex-val').inputValue(),'');
  await review.getByRole('checkbox',{name:/Hemoglobina/}).check();
  assert.equal(await apply.isDisabled(),true);
  await review.getByRole('checkbox',{name:/Conferi paciente/}).check();
  await apply.click();
  assert.equal(await page.locator('#exr-hb .ex-val').inputValue(),'10.5');
  assert.equal(await page.locator('#exr-glic .ex-val').inputValue(),'');
  await page.evaluate(()=>extrairExamesPDF());
  await review.getByRole('checkbox',{name:/Glicemia/}).check();
  await review.getByRole('checkbox',{name:/Conferi paciente/}).check();
  await page.evaluate(()=>{document.getElementById('pnc-nome').value='Outra pessoa fictícia';});
  await apply.click();
  assert.equal(await page.locator('#exr-glic .ex-val').inputValue(),'');
  assert.match(await review.innerText(),/atendimento ou os resultados mudaram/);
  console.log('PASS Laudo PDF só altera valores escolhidos após confirmação; troca de paciente bloqueia importação');

  await page.evaluate(()=>{
   go('consulta-geral');restaurarDadosModulo('ger',{'ger-s':'S: Relato fictício.','ger-o':'O: Observação fictícia.','ger-a':'A: Avaliação fictícia.','ger-p':'P: Orientação fictícia.'});
   window.copiarTextoSeguro=text=>window.__copySafetyTest=text;
  });
  await page.locator('#ux-primary').click();
  await page.locator('#quick-actions .ux-copy-menu summary').click();
  await page.locator('#ux-copy-format').selectOption('p');
  await page.getByRole('button',{name:'Copiar texto',exact:true}).click();
  assert.equal(await page.evaluate(()=>window.__copySafetyTest),'P: Orientação fictícia.');
  console.log('PASS Cópia por seção entrega somente o texto selecionado');

  const reports=await page.evaluate(async()=>{
   const owner=CURRENT_AUTH_USER_ID,original=_sb,permissions=PERMISSOES_ATUAIS;
   const toast=window.showToast;let message='';
   window.showToast=text=>{message=text;};
   PERMISSOES_ATUAIS={...PERMISSOES_ATUAIS,ver_admin:true,reportar_erro:true};
   localStorage.setItem(REPORTES_KEY,JSON.stringify([{id_local:'rep-outra-conta',user_id:'outra-conta',titulo:'Outro relato fictício'}]));
   document.getElementById('rep-titulo').value='Relato fictício atual';
   document.getElementById('rep-descricao').value='Erro simulado sem dados assistenciais.';
   _sb={from:()=>({upsert:async()=>({error:{message:'Banco de teste indisponível'}}),select:()=>({order:async()=>({error:true})})})};
   try{
    await salvarReporte();await carregarReportes();
    return {message,text:document.getElementById('reportes-lista').textContent,preserved:reportesLocais().some(row=>row.user_id===owner)};
   }finally{
    window.showToast=toast;_sb=original;PERMISSOES_ATUAIS=permissions;localStorage.removeItem(REPORTES_KEY);
   }
  });
  assert.match(reports.message,/Envio ainda pendente/);
  assert.match(reports.text,/Relato fictício atual/);
  assert.doesNotMatch(reports.text,/Outro relato fictício/);
  assert.equal(reports.preserved,true);
  console.log('PASS Relato pendente é identificado e cache de outra conta não aparece');

  const docLimits=await page.evaluate(async()=>{
   go('idoso');restaurarDadosModulo('id',{'id-nome':'Pessoa Fictícia','id-nasc':'1965-02-28','id-data':'2024-02-27'});
   document.querySelectorAll('.ivcf-item').forEach(field=>{if(field.id!=='ivcf-idade')field.value='0';});
   const ivcf=calcularIVCF20();await gerarIVCF20PDF();
   const ageStatus=document.getElementById('ivcf20-pdf-status').textContent;
   go('preventivo');restaurarDadosModulo('prev',{'prev-nome':'Pessoa Fictícia Maria da Conceição Pereira dos Santos Albuquerque'});
   await gerarFichaRosa();
   const overflow=document.getElementById('ficha-rosa-status').textContent;
   return {ivcf,ageStatus,overflow};
  });
  assert.equal(docLimits.ivcf.total,null);
  assert.match(docLimits.ageStatus,/a partir de 60 anos/);
  assert.match(docLimits.overflow,/excede as .* quadrículas/);
  console.log('PASS IVCF-20 não enquadra automaticamente menor de 60 e Ficha Rosa sinaliza nome extenso');

  const cadastro=await page.evaluate(async()=>{
   const cpf='00000000023',unit=CURRENT_USER_PROFILE.unidade;
   salvarPacientesLocal({[cpf]:{cpf,nome:'Paciente Fictício',nome_social:'Nome Social Fictício',
    nasc:'1990-01-01',acs:'ACS Fictícia',cronicas:'Diagnóstico histórico deve ser conferido',unidade:unit}});
   go('consulta-geral');
   restaurarDadosModulo('ger',{'ger-cpf':cpf,'ger-data-hora':'2026-11-28T10:00'});
   await buscarPacientePorCPF(document.getElementById('ger-cpf'));
   const lookup=[val('ger-nome'),val('ger-nome-social'),val('ger-acs'),document.getElementById('ger-idade-entrevista').textContent];
   AgendaClinica.encounter({id:'agendamento-de-teste',cpf,unidade:unit,triagem:{pas:120,pad:78}},
    Object.keys(MODULOS_ATENDIMENTO).find(k=>MODULOS_ATENDIMENTO[k].prefix==='hip'));
   return {lookup,agenda:[val('hip-nome-social'),val('hip-acs'),val('hip-diagnostico'),val('hip-pa-atual')]};
  });
  assert.deepEqual(cadastro.lookup,['Paciente Fictício','Nome Social Fictício','ACS Fictícia','36 anos']);
  assert.deepEqual(cadastro.agenda,['Nome Social Fictício','ACS Fictícia','','120/78']);
  console.log('PASS CPF e agenda reutilizam cadastro; condições anteriores ficam para revisão e triagem atual é visível');

  await page.evaluate(()=>{
   const cpf='00000000023',unidade=CURRENT_USER_PROFILE.unidade,tipo=MODULOS_CLINICOS.ger.tipo;
   salvarAtendimentos([{id:'anterior-ficticio',cpf,tipo,unidade,user_id:CURRENT_AUTH_USER_ID,data:'2026-06-01T11:00:00Z',
    soap:'Retorno de teste',dados:{'ger-cpf':cpf,'ger-nasc':'1990-01-01','ger-pa':'149/91',
     'ger-p':'Orientação anterior fictícia','ger-retorno':'Retorno fictício','__ciap2':[{code:'K86'}]}}]);
   go('consulta-geral');
   restaurarDadosModulo('ger',{'ger-cpf':cpf,'ger-nasc':'1990-01-01','ger-queixa':'Queixa fictícia',
    'ger-hma':'Anamnese de teste preservada'});
   document.querySelector('#ger-stage-s-tab').click();
  });
  await page.selectOption('#ger-modalidade','rapido');
  assert.ok(await page.locator('#ger-queixa').isVisible());
  assert.equal(await page.locator('#ger-hma').isVisible(),false);
  await page.selectOption('#ger-modalidade','acompanhamento');
  assert.ok(await page.locator('#ger-hma').isVisible());
  assert.equal(await page.inputValue('#ger-hma'),'Anamnese de teste preservada');
  assert.equal(await page.inputValue('#ger-pa'),'');
  const history=page.locator('#ger-historico-consulta');
  assert.ok(await history.getByText(/Orientação anterior fictícia/).isVisible());
  assert.ok(await history.getByText(/K86/).isVisible());
  await page.evaluate(()=>{
   const data=coletarDadosModulo('ger');restaurarDadosModulo('ger',data);
  });
  assert.equal(await page.inputValue('#ger-modalidade'),'acompanhamento');
  assert.ok(await history.getByText(/Orientação anterior fictícia/).isVisible());
  await page.fill('#ger-cpf','00000000024');
  assert.doesNotMatch(await history.textContent(),/Orientação anterior fictícia/);
  console.log('PASS Rápido, completo e acompanhamento reaproveitam o mesmo SOAP e o histórico respeita o CPF');

  await page.evaluate(()=>{
   const tipo=MODULOS_CLINICOS.ger.tipo;
   _sb={};window.MODO_OFFLINE=false;
   window.consultarEquipeOriginal=ProntuarioAPS.consultarAtendimentos;
   window.consultasEquipeTeste=[];
   ProntuarioAPS.consultarAtendimentos=(cpf,unit)=>new Promise(resolve=>{
    const record={id:'equipe-'+cpf,cpf,tipo,unidade:unit,profissional:'Outro profissional fictício',
     data:'2026-07-10T12:00:00Z',dados:{'ger-p':'Plano da equipe '+cpf.slice(-2)}};
    window.consultasEquipeTeste.push({cpf,unit,respond:()=>resolve([record])});
   });
   for(const cpf of ['00000000031','00000000032']){
    document.getElementById('ger-cpf').value=cpf;
    FluxoAPS.historico('ger');
   }
   window.consultasEquipeTeste[1].respond();
  });
  await history.getByText(/Plano da equipe 32/).waitFor();
  const teamScope=await page.evaluate(async()=>{
   window.consultasEquipeTeste[0].respond();
   await Promise.resolve();
   const queries=window.consultasEquipeTeste.map(({cpf,unit})=>[cpf,unit]);
   ProntuarioAPS.consultarAtendimentos=window.consultarEquipeOriginal;_sb=null;
   return queries;
  });
  assert.deepEqual(teamScope,[['00000000031','ESFSB Cosmos'],['00000000032','ESFSB Cosmos']]);
  assert.doesNotMatch(await history.textContent(),/Plano da equipe 31/);
  console.log('PASS Acompanhamento busca a equipe da mesma UBS e ignora a resposta de um CPF anterior');

  await page.evaluate(()=>{
   go('consulta-geral');
   restaurarDadosModulo('ger',{'ger-cpf':'00000000023','ger-nome':'Pessoa Fictícia','ger-queixa':'Disúria','ger-p':'Plano fictício'});
   document.getElementById('ger-stage-p-tab').click();
  });
  const action=page.locator('#ux-primary');
  if(await action.textContent()==='Revisar registro')await action.click();
  assert.equal(await action.textContent(),'Salvar atendimento');
  await action.click();
  await page.locator('#pre-save-review-ok').check();
  await page.locator('#pre-save-confirm').click();
  const provenance=await page.evaluate(()=>{
   const tipo=MODULOS_CLINICOS.ger.tipo;
   const initial=carregarAtendimentos().find(a=>a.tipo===tipo&&a.soap.includes('Plano fictício'));
   if(!initial)throw Error('Consulta Geral não apareceu no histórico após salvar.');
   ATENDIMENTO_EM_EDICAO=initial.id;
   document.getElementById('ger-queixa').value='Cefaleia';
   const reopened=criarAtendimento(tipo);ATENDIMENTO_EM_EDICAO=null;
   return {sources:initial.dados.__referenciasProtocolo,after:reopened.dados.__referenciasProtocolo};
  });
  assert.ok(provenance.sources.some(ref=>ref.url.includes('demanda_espontanea_aps_2026.pdf#page=40')&&ref.versao==='2026'),
   JSON.stringify(provenance.sources));
  assert.deepEqual(provenance.after,provenance.sources);
  console.log('PASS Consulta mantém a edição e página da referência exibida quando reaberta');

  const profissionais=await page.evaluate(()=>{
   CURRENT_USER_PROFILE.conselho='COREN-PR fictício';
   go('preventivo');
   for(const id of ['prev-data','prev-hora','prev-enf','prev-us','prev-us-mun','prev-cnes']){
    document.getElementById(id).value='';
   }
   sugerirIdentificacaoProfissional('prev');
   const official=[val('prev-enf'),val('prev-us'),val('prev-us-mun'),val('prev-cnes'),val('prev-data')];
   document.getElementById('prev-us').value='Unidade fictícia sem CNES';
   document.getElementById('prev-cnes').value='';
   buscarCNES();
   const notFound=val('prev-cnes');
   const date=dataHoraToledo(new Date('2026-11-28T01:30:00Z'));
   return {official,notFound,date};
  });
  assert.match(profissionais.official[0],/COREN-PR fictício/);
  assert.deepEqual(profissionais.official.slice(1,3),['ESFSB Cosmos','Toledo / PR']);
  assert.match(profissionais.official[3],/^\d{7}$/);
  assert.match(profissionais.official[4],/^\d{4}-\d{2}-\d{2}$/);
  assert.equal(profissionais.notFound,'');
  assert.deepEqual(profissionais.date,{data:'2026-11-27',hora:'22:30'});
  console.log('PASS Perfil autenticado e CNES exato preenchem a identificação com data civil de Toledo');

  const feridas=await page.evaluate(()=>{
   const cpf='00000000023',outro='00000000024',unidade=CURRENT_USER_PROFILE.unidade,tipo=MODULOS_CLINICOS.fer.tipo;
   const visit=(id,cpf,local,exsudato,unidadeRegistro=unidade)=>({id,cpf,tipo,unidade:unidadeRegistro,user_id:CURRENT_AUTH_USER_ID,
    data:'2026-06-01T10:00:00Z',dados:{'fer-local':local,'fer-comprimento':'3','fer-largura':'2','fer-exsudato':exsudato}});
   salvarAtendimentos([visit('outro',outro,'Perna direita','Dado de outro paciente'),
    visit('outro-local',cpf,'Perna esquerda','Dado de outra ferida'),visit('outra-ubs',cpf,'Perna direita','Dado de outra UBS','Outra UBS fictícia'),
    visit('correto',cpf,'Perna direita','Exsudato anterior fictício')]);
   go('feridas');restaurarDadosModulo('fer',{'fer-local':'Perna direita','fer-comprimento':'2','fer-largura':'2'});
   gerarEvolucaoComparativaFerida();const semCpf=val('fer-evolucao');
   document.getElementById('fer-cpf').value=cpf;
   gerarEvolucaoComparativaFerida();
   return {semCpf,comparacao:val('fer-evolucao')};
  });
  assert.equal(feridas.semCpf,'');
  assert.match(feridas.comparacao,/Exsudato anterior fictício/);
  assert.doesNotMatch(feridas.comparacao,/outro paciente|outra ferida|outra UBS/);
  console.log('PASS Comparação de ferida exige CPF, mesma localização e prontuário autorizado');

  const output=process.env.ESF_PDF_TEST_DIR;
  if(output){
   fs.mkdirSync(output,{recursive:true});
   const downloads=[
    ['gerarPdfERSM','sm','saude-mental','ersm'],
    ['gerarIVCF20PDF','id','idoso','ivcf20'],
    ['gerarFichaRosa','prev','preventivo','ficha-rosa']
   ];
   for(const [generator,prefix,route,filename] of downloads){
    const downloadEvent=page.waitForEvent('download',{timeout:20000});
    await page.evaluate(async ({generator,prefix,route})=>{
     go(route);
     const nome=prefix==='prev'?'Maria da Conceição Fictícia':'Pessoa Fictícia Maria da Conceição Pereira dos Santos Albuquerque';
     const data={[prefix+'-nome']:nome,[prefix+'-cpf']:'00000000023',[prefix+'-nasc']:prefix==='id'?'1950-02-28':'1970-02-28'};
     if(prefix==='sm')data['sm-ocupacao']='Ocupação fictícia';
     restaurarDadosModulo(prefix,data);
     await window[generator]();
    },{generator,prefix,route});
    await (await downloadEvent).saveAs(path.join(output,filename+'.pdf'));
   }
   console.log('PASS Geração ERSM, IVCF-20 e Ficha Rosa com dados fictícios adequados aos campos');
  }
  const alertas=await page.evaluate(()=>{
   go('pn-consulta');
   restaurarDadosModulo('pnc',{'pnc-queixas':'Nega sangramento vaginal e perda de líquido. Sífilis: não reagente.','pnc-pa':'120/70','pnc-sang-atual':'Não'});
   const negados=alertasVermelhosSoap('pnc');gerarSoapAutomatoPnc();
   const avaliacao=val('pnc-a-soap');
   document.getElementById('pnc-pa').value='161/85';
   const sistolica=alertasVermelhosSoap('pnc');
   document.getElementById('pnc-pa').value='129/111';
   const diastolica=alertasVermelhosSoap('pnc');
   document.getElementById('pnc-pa').value='120/80';
   document.getElementById('pnc-queixas').value='VDRL: reagente. Sem movimentos fetais.';
   const positivos=alertasVermelhosSoap('pnc');
   document.getElementById('ger-queixa').value='Nega dor torácica ou alteração neurológica.';
   const demandaNegada=corDemandaPorDados().cor;
   document.getElementById('ger-queixa').value='Nega febre, mas refere dor torácica.';
   const demandaAlarme=corDemandaPorDados().cor;
   return {negados,avaliacao,sistolica,diastolica,positivos,demandaNegada,demandaAlarme};
  });
  assert.deepEqual(alertas.negados,[]);
  assert.doesNotMatch(alertas.avaliacao,/sífilis reagente|alarme obstétrico/i);
  assert.match(alertas.sistolica.join(' '),/gravidade na gestação/);
  assert.match(alertas.diastolica.join(' '),/gravidade na gestação/);
  assert.match(alertas.positivos.join(' '),/movimentos fetais/);
  assert.match(alertas.positivos.join(' '),/Teste reagente/);
  assert.notEqual(alertas.demandaNegada,'Vermelho');
  assert.equal(alertas.demandaAlarme,'Vermelho');
  console.log('PASS Alertas distinguem negação, exame reagente e elevação isolada de cada componente da pressão');

  const prioridades=await page.evaluate(()=>{
   document.getElementById('ger-queixa').value='Desvio da rima labial e dificuldade súbita para falar.';
   const avc=corDemandaPorDados().cor;
   document.getElementById('ger-queixa').value='Nega desvio da rima labial e dificuldade súbita para falar.';
   const negado=corDemandaPorDados().cor;
   document.getElementById('pnc-sang-atual').value='Sim';
   const sangramento=alertasVermelhosSoap('pnc');
   go('puericultura');
   restaurarDadosModulo('pu',{'pu-nasc':'2026-11-12','pu-data':'2026-11-20','pu-pulm':'Tiragem subcostal acentuada e gemência'});
   const respiratorio=alertasVermelhosSoap('pu');
   const card=document.getElementById('pu-alerta-respiratorio');
   const visivel=!card.hidden;
   const pulmonar=document.getElementById('pu-pulm');
   pulmonar.value='Sem tiragem subcostal ou gemência';pulmonar.dispatchEvent(new Event('input',{bubbles:true}));
   const oculto=card.hidden;
   restaurarDadosModulo('pu',{'pu-nasc':'2025-03-20','pu-data':'2026-11-20'});
   const mchatVazio=calcMCHAT();
   document.getElementById('pu-mchat-total').value='4';
   const pendente=calcMCHAT();
   document.getElementById('pu-mchat-followup').value='2';
   const positivo=calcMCHAT();
   go('hiperdia');restaurarDadosModulo('hip',{'hip-glicemia':'45'});
   const hipo=avaliarPrioridadeModulo('hip');
   return {avc,negado,sangramento,respiratorio,visivel,oculto,mchatVazio,pendente,positivo,hipo};
  });
  assert.equal(prioridades.avc,'Vermelho');
  assert.notEqual(prioridades.negado,'Vermelho');
  assert.match(prioridades.sangramento.join(' '),/Sangramento gestacional registrado/);
  assert.match(prioridades.respiratorio.join(' '),/recém-nascido/);
  assert.equal(prioridades.visivel,true);assert.equal(prioridades.oculto,true);
  assert.equal(prioridades.mchatVazio,null);
  assert.match(prioridades.pendente,/seguimento pendente/);
  assert.match(prioridades.positivo,/rastreio positivo/);
  assert.match(prioridades.hipo.grau,/Urgência clínica/);
  assert.ok(prioridades.hipo.motivos.includes('Hipoglicemia importante'));
  console.log('PASS Déficit neurológico, sangramento, perigo respiratório neonatal, hipoglicemia e M-CHAT incompleto exercitados');

  const alergia=await page.evaluate(()=>{
   go('pn-abertura');
   restaurarDadosModulo('pna',{'pna-queixas':'Náuseas e vômitos','pna-alergia':'Metoclopramida'});
   ESFConsultaGuiada.refresh('pna');
   return document.getElementById('pna-protocolo-atual').textContent;
  });
  assert.match(alergia,/alergia/i);assert.doesNotMatch(alergia,/metoclopramida\s+10\s*mg/i);
  console.log('PASS O painel de náuseas na gestação não exibe posologia do medicamento registrado como alergia');

  const alarmes=await page.evaluate(()=>{
   go('feridas');
   restaurarDadosModulo('fer',{'fer-local':'Perna direita','fer-infeccao':'Exsudato purulento e suspeita de infecção'});
   [...document.querySelectorAll('#pg-feridas .alert-chip')].find(el=>el.textContent.trim()==='Suspeita de infecção').click();
   const ferida=avaliarPrioridadeModulo('fer');
   go('puerperio');
   restaurarDadosModulo('puerp',{'puerp-sangramento':'Sangramento intenso registrado'});
   const puerperio=avaliarPrioridadeModulo('puerp');
   return {ferida,puerperio};
  });
  assert.equal(alarmes.ferida.grau,'Prioridade alta');
  assert.match(alarmes.puerperio.grau,/Urgência clínica/);
  assert.match(alarmes.puerperio.acao,/avaliação clínica imediata/);
  console.log('PASS Ferida com suspeita de infecção e sangramento puerperal priorizam avaliação');

  const evolucoes=await page.evaluate(()=>{
   const casos=[
    ['hiperdia','hip',{'diagnostico':'Hipertensão e diabetes','adesao':'Parcial','glicemia':'130','hba1c':'7.1','tfg':'64','pendencias':'Confirmar retorno à unidade'}],
    ['feridas','fer',{'tipo':'Venosa','local':'Perna direita','comprimento':'3','largura':'2','infeccao':'Secreção amarelada','cobertura':'Cobertura registrada para revisão'}],
    ['puerperio','puerp',{'data-parto':'2026-11-10','tipo-parto':'Cesárea','loquios':'Serosos','pega':'Necessitam apoio','planejamento':'Preferência discutida em consulta'}]
   ];
   return Object.fromEntries(casos.map(([rota,p,campos])=>{
    go(rota);restaurarDadosModulo(p,Object.fromEntries(Object.entries(campos).map(([k,v])=>[p+'-'+k,v])));gerarSoapGenerico(p);
    return [p,Object.fromEntries(['s','o','a','p'].map(k=>[k,val(p+'-'+k)]))];
   }));
  });
  assert.match(evolucoes.hip.s,/Adesão ao tratamento: Parcial/i);
  assert.match(evolucoes.hip.o,/Glicemia capilar: 130[\s\S]*Hemoglobina glicada.*7[.,]1[\s\S]*TFG estimada.*64/i);
  assert.match(evolucoes.hip.a,/Hipertensão e diabetes/i);
  assert.match(evolucoes.hip.p,/Confirmar retorno à unidade/i);
  assert.match(evolucoes.fer.o,/Perna direita[\s\S]*Comprimento.*3/i);
  assert.match(evolucoes.fer.a,/Venosa[\s\S]*Secreção amarelada/i);
  assert.match(evolucoes.fer.p,/Cobertura registrada para revisão/i);
  assert.match(evolucoes.puerp.s,/Cesárea/i);
  assert.match(evolucoes.puerp.o,/Lóquios: Serosos[\s\S]*Pega e posicionamento: Necessitam apoio/i);
  assert.match(evolucoes.puerp.p,/Preferência discutida em consulta/i);
  console.log('PASS SOAP preserva valores e condutas já registrados em Hiperdia, Feridas e Puerpério');

  const comorbidades=await page.evaluate(()=>{
   go('pn-abertura');
   restaurarDadosModulo('pna',{});
   for(const chave of ['has','peprev','dm'])document.querySelector('#pna-comorbidades-list input[data-comorb="'+chave+'"]').checked=true;
   checkPnaAnamneseAlerts();
   const painel=document.getElementById('pna-anamnese-alerts');
   return {texto:painel.textContent,links:[...painel.querySelectorAll('a')].map(link=>link.href)};
  });
  assert.match(comorbidades.texto,/5ª edição/);
  assert.match(comorbidades.texto,/Manejo da hipertensão/);
  assert.match(comorbidades.texto,/Manejo do diabetes/);
  assert.doesNotMatch(comorbidades.texto,/Metildopa VO|4ª Ed/i);
  assert.ok(comorbidades.links.every(link=>link.includes('final_assinado.pdf')));
  console.log('PASS Hipertensão e diabetes gestacionais apontam para os fluxos vigentes na anamnese');

  const estratificacao=await page.evaluate(()=>{
   go('pn-abertura');
   restaurarDadosModulo('pna',{'pna-raca':'Parda','pna-nasc':'1996-04-05','pna-data':'2026-11-20'});
   const anterior=avaliarProtocolosPna();
   gerarSoapAutomatoPna();
   const pendente=val('pna-a-soap');
   document.getElementById('pna-pn26-risk-reviewed').checked=true;
   document.getElementById('pna-pn26-risco-confirmado').value='habitual';
   gerarSoapAutomatoPna();
   return {antigo:anterior.nivel,pendente,atual:val('pna-a-soap')};
  });
  assert.equal(estratificacao.antigo,'inter');
  assert.match(estratificacao.pendente,/2026 pendente de confirmação/);
  assert.doesNotMatch(estratificacao.pendente,/RISCO INTERMEDIÁRIO/);
  assert.match(estratificacao.atual,/2026\): Habitual/);
  console.log('PASS Estratificação histórica fica disponível e só o risco de 2026 confirmado entra no SOAP');

  const molecular=await page.evaluate(()=>{
   go('preventivo');
   restaurarDadosModulo('prev',{'prev-nome':'Pessoa Fictícia','prev-metodo':'dna','prev-hpv-resultado':'positivo','prev-hpv-genotipo':'hpv16',
    'prev-hpv-contexto':{checked:true,value:'on'},'prev-conduta':'Falso retorno citopatológico anterior','prev-normal':'sim'});
   document.querySelector('input[name="prev-motivo"][value="rastr"]').checked=true;
   RastreamentoColo.render();gerarSoapPreventivo();
   const before={alert:document.getElementById('prev-hpv-orientacao').textContent,objective:val('prev-o'),plan:val('prev-p')};
   document.querySelector('#prev-indicacao-sintomas').checked=true;
   RastreamentoColo.render();
   const symptomatic=document.getElementById('prev-hpv-orientacao').textContent;
   document.getElementById('prev-hpv-conduta').value='Programado retorno após revisão do laudo fictício.';
   gerarSoapPreventivo();
   const saved=coletarDadosModulo('prev'),plan=val('prev-p');
   restaurarDadosModulo('prev',{});
   const legacyVisible=!document.getElementById('prev-citologia-resultado').hidden;
   restaurarDadosModulo('prev',saved);
   return {before,symptomatic,plan,legacyVisible,restored:val('prev-hpv-genotipo')};
  });
  assert.match(molecular.before.alert,/colposcopia/);
  assert.match(molecular.before.objective,/DNA-HPV.*detectado[\s\S]*HPV 16/);
  assert.doesNotMatch(molecular.before.objective,/normalidade/);
  assert.doesNotMatch(molecular.before.plan,/colposcopia|Falso retorno/);
  assert.match(molecular.symptomatic,/fluxo próprio/);
  assert.match(molecular.plan,/Programado retorno/);
  assert.equal(molecular.legacyVisible,true);assert.equal(molecular.restored,'hpv16');
  console.log('PASS DNA-HPV registra laudo e contexto separados da citologia e exige registro da conduta');

  await page.evaluate(()=>{
   window.qaCadastroInterno=null;
   const unit=CURRENT_USER_PROFILE.unidade;
   _sb={from(table){
    let records=table==='pacientes_sem_cpf'&&window.qaCadastroInterno?[window.qaCadastroInterno]:[];
    const q={select(){return q;},eq(k,v){records=records.filter(row=>row[k]===v);return q;},order(){return q;},limit(){return q;},
     maybeSingle:async()=>({data:records[0]||null}),range:async()=>({data:records}),
     then(resolve,reject){return Promise.resolve({data:records}).then(resolve,reject);},
     insert(row){window.qaCadastroInterno={...row,unidade:unit};return Promise.resolve({error:null});}
    };
    return q;
   }};
   go('pacientes');
  });
  await page.getByText('Cadastros por identificação interna',{exact:true}).click();
  await page.getByText('Cadastrar pessoa sem CPF',{exact:true}).click();
  await page.locator('#pac-interno-nome').fill('Recém-nascido fictício');
  await page.locator('#pac-interno-nasc').fill('2026-11-27');
  await page.getByRole('button',{name:'Criar cadastro',exact:true}).click();
  const chart=page.locator('#pg-prontuario');
  await chart.getByText('Iniciar atendimento',{exact:true}).waitFor({state:'visible',timeout:10000}).catch(async error=>{
   throw new Error(JSON.stringify({chart:(await chart.textContent()).slice(0,1300),status:await page.locator('#pac-identidades-status').textContent(),errors,
    env:await page.evaluate(()=>({scope:escopoDadosClinicos().permitido,online:navigator.onLine,offline:window.MODO_OFFLINE,stored:!!window.qaCadastroInterno}))}),{cause:error});
  });
  const idRegistro=await page.evaluate(()=>window.qaCadastroInterno.id);
  assert.match(await chart.textContent(),new RegExp(idRegistro));
  await chart.getByText('Iniciar atendimento',{exact:true}).click();
  await chart.locator('#prontuario-atendimento-tipo').selectOption('Puericultura');
  await chart.getByRole('button',{name:'Abrir consulta',exact:true}).click();
  const registro=await page.evaluate(()=>{
   const identity=IdentidadePaciente.contexto('pu');
   document.getElementById(SOAP_IDS_MODULO.pu.s).value='Registro fictício do recém-nascido.';
   const visit=criarAtendimento('Puericultura');_sb=null;
   return {id:identity.id,nome:val('pu-nome'),cpf:visit.cpf,patient:visit.paciente_id,readonly:document.getElementById('pu-cpf').readOnly};
  });
  assert.deepEqual(registro,{id:idRegistro,nome:'Recém-nascido fictício',cpf:'',patient:idRegistro,readonly:true});
  console.log('PASS Cadastro sem CPF abre prontuário e consulta com identificador interno');

  await page.evaluate(id=>{
   const sameName='Recém-nascido fictício',unit=CURRENT_USER_PROFILE.unidade;
   const visit=(key,paciente_id,exam)=>({id:key,tipo:'Puericultura',nome:sameName,cpf:'',paciente_id,unidade:unit,user_id:CURRENT_AUTH_USER_ID,
    data:'2026-11-28T10:00:00Z',dados:{'pu-data':'2026-11-28','pu-nasc':'2026-11-27','pu-exkit-order':JSON.stringify({confirmedAt:'2026-11-28T10:00:00Z',
       items:[{name:exam,id:'teste',status:'solicitar'}]})}});
   const wrong='00000000-0000-4000-8000-000000000022';
   salvarAtendimentos([visit('exame-certo',id,'Exame da criança fictícia'),visit('exame-outro',wrong,'Exame de outra criança')]);
   FluxoAPS.historico('pu');
   document.querySelector('[aria-controls="pu-1"]').click();
  },idRegistro);
  const results=page.locator('#pu-seguimento-exames');
  await results.locator(':scope > summary').click();
  assert.equal(await results.locator('option').count(),1);
  assert.match(await results.locator('option').textContent(),/Exame da criança fictícia/);
  await results.getByLabel('Data de realização').fill('2026-11-29');
  await results.getByLabel('Resultado do laudo').fill('Resultado fictício vinculado à criança');
  await results.getByRole('button',{name:'Incluir resultado nesta consulta'}).click();
  assert.match(await page.inputValue('#pu-o'),/Resultado fictício vinculado à criança/);
  const linkedResult=await page.evaluate(id=>{
   const raw=val('pu-resultados-vinculados'),nasc=val('pu-nasc');
   return {
    valid:SeguimentoAPS.resultados(raw,'52998224725',nasc,id).map(r=>r.paciente_id),
    wrong:SeguimentoAPS.resultados(raw,'','2026-11-27','00000000-0000-4000-8000-000000000022').length
   };
  },idRegistro);
  assert.deepEqual(linkedResult,{valid:[idRegistro],wrong:0});
  console.log('PASS Resultado de exame sem CPF permanece vinculado por UUID após complemento e exclui homônimos');

  const sincronizacao=await page.evaluate(async()=>{
   clearTimeout(syncTimer);
   const anterior=localStorage.getItem(chaveAtendimentosAtual());
   const scope=escopoDadosClinicos();
   const primeira={id:'qa-sync-1',nome:'Pessoa fictícia',cpf:'',unidade:scope.unidade,user_id:CURRENT_AUTH_USER_ID,soap:'Primeira evolução fictícia',synced:false};
   localStorage.setItem(chaveAtendimentosAtual(),JSON.stringify([primeira]));
   let confirmar;
   const rede=new Promise(resolve=>{confirmar=resolve;});
   _sb={from:()=>({upsert:()=>rede})};
   const envio=sincronizarAtendimentosPendentes();
   await Promise.resolve();
   localStorage.setItem(chaveAtendimentosAtual(),JSON.stringify([{...primeira,soap:'Segunda evolução fictícia'}]));
   confirmar({error:null});await envio;
   const pendente=carregarAtendimentos()[0];
   clearTimeout(syncTimer);
   _sb={from:()=>({upsert:async()=>({error:null})})};
   await sincronizarAtendimentosPendentes();
   const enviado=carregarAtendimentos()[0];
   if(anterior===null)localStorage.removeItem(chaveAtendimentosAtual());
   else localStorage.setItem(chaveAtendimentosAtual(),anterior);
   _sb=null;
   return {pendente:pendente.synced,enviado:enviado.synced,conteudo:enviado.soap};
  });
  assert.deepEqual(sincronizacao,{pendente:false,enviado:true,conteudo:'Segunda evolução fictícia'});
  console.log('PASS Sincronização confirma somente a revisão enviada e preserva edições concorrentes');

  const logout=await page.evaluate(async()=>{
   const owner=CURRENT_AUTH_USER_ID;
   localStorage.setItem(SESSAO_OFFLINE_KEY,JSON.stringify({uid:'legado-de-teste',ts:Date.now()}));
   invalidarSessaoOffline();
   localStorage.setItem(SESSAO_OFFLINE_KEY,JSON.stringify({uid:'legado-de-teste',ts:Date.now()}));
   const legacy=entrarModoOffline();
   _cacharSessaoOffline({id:owner});
   const draftKey='rascunho-ficticio-pendente';localStorage.setItem(draftKey,'preservado');
   const cache=JSON.parse(sessionStorage.getItem(SESSAO_OFFLINE_KEY));
   const unidade=CURRENT_USER_PROFILE.unidade;
   const atk=chaveAtendimentosAtual(),pk=chavePacientesAtual(),pendentes=chavePacientesPendentes();
   const registros=[{id_local:'cache-ok',paciente:'Pessoa fictícia',unidade,user_id:owner,data:'2026-11-20'}];
   const cadastros=[{cpf:'00000000023',dados:{nome:'Cadastro fictício sincronizado'},unidade},
     {cpf:'00000000024',dados:{nome:'Versão antiga do cadastro fictício'},unidade}];
   const api=items=>({select(){return this;},eq(){return this;},order:async()=>({data:items})});
   _sb={from:table=>api(table==='atendimentos'?registros:cadastros)};
   localStorage.setItem(atk,JSON.stringify([{id:'pendente',unidade,user_id:owner,synced:false,data:'2026-11-21'}]));
   await baixarAtendimentosNuvem();
   await baixarPacientesNuvem();
   const cadastral=JSON.parse(localStorage.getItem(pk));
   cadastral['00000000024'].nome='Cadastro fictício editado posteriormente';
   localStorage.setItem(pk,JSON.stringify(cadastral));
   localStorage.setItem(pendentes,JSON.stringify(['00000000024']));
   _sb={auth:{signOut:async()=>{throw Error('offline simulado');}}};
   await encerrarSessaoAtual();
   return {legacy,owner:cache?.uid,restored:entrarModoOffline(),draft:localStorage.getItem(draftKey),
    visible:document.getElementById('auth-screen').classList.contains('visible'),active:CURRENT_AUTH_USER_ID,
    atendimentos:JSON.parse(localStorage.getItem(atk)).map(row=>row.id),
    cadastros:Object.keys(JSON.parse(localStorage.getItem(pk)))};
  });
  assert.deepEqual(logout,{legacy:false,owner:'refatoracao-ficticia',restored:false,draft:'preservado',visible:true,active:'',atendimentos:['pendente'],cadastros:['00000000024']});
  console.log('PASS Saída encerra a sessão offline, apaga cópias confirmadas e preserva dados pendentes');
  assert.deepEqual(errors,[]);
 }finally{
  await browser?.close();
  server.close();
 }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
