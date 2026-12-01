const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require(process.env.ESF_PLAYWRIGHT_PATH||'playwright');
const root=path.resolve(__dirname,'..'),server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+(req.url==='/'?'/index.html':req.url.split('?')[0]));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();try{res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.json')?'application/json':file.endsWith('.css')?'text/css':'text/html');res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,channel:process.env.ESF_BROWSER_CHANNEL||'chrome'});const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());await page.goto(base);await page.waitForSelector('#smu-ciap-painel',{state:'attached'});
 await page.evaluate(()=>{CURRENT_AUTH_USER_ID='synthetic-exams';PERMISSOES_ATUAIS={...PERMISSOES_PADRAO,ver_admin:true};_sb=null;document.getElementById('auth-screen').classList.remove('visible');window.setFields=o=>Object.entries(o).forEach(([id,v])=>{const e=document.getElementById(id);if(!e)throw Error('Missing '+id);e.value=v;});go('saude-mulher');});
 assert.equal(await page.locator('.consultation-protocol').count(),13);
 assert.equal(await page.locator('.consultation-guide:visible').count(),0);
 for(const [route,p,stage,examStage,trimesters] of [
   ['pn-abertura','pna','3','4',['1º trimestre']],
   ['pn-consulta','pnc','2','3',['2º trimestre','3º trimestre']]
 ]){
   await page.evaluate(({route,p})=>{go(route);restaurarDadosModulo(p,{});},{route,p});
   await page.locator('[aria-controls="'+p+'-'+stage+'"]').evaluate(button=>button.click());
   const pane=page.locator('#'+p+'-'+stage),updated=page.locator('#'+p+'-protocolo-atual .pn-2026');
   assert.match(await pane.locator('.pn-2026').first().innerText(),/O que registrar/);
   await page.getByRole('tab',{name:'Planejamento',exact:true}).click();
   const education=page.locator('#'+p+'-stage-p .pn-2026').filter({hasText:'Orientações para conversar com a gestante'});
   assert.deepEqual(await education.locator('summary').allTextContents(),trimesters);
   await page.getByRole('tab',{name:'Subjetivo',exact:true}).click();
   const field=p==='pna'?pane.locator('#pna-queixas'):pane.getByRole('checkbox',{name:'Náuseas / vômitos'});
   if(p==='pna')await field.fill('Náuseas');else await field.check();
   await updated.getByText(/1ª escolha, metoclopramida/).waitFor();
   assert.match(await updated.innerText(),/não informa duração em dias/);
   assert.doesNotMatch(await page.evaluate(p=>ESFConsultaGuiada.orientacoes(p),p),/1ª escolha, metoclopramida/);
   await pane.locator('#'+p+'-queixas').fill('Náuseas e sangramento vaginal');
   await updated.getByText(/exige avaliação médica ou obstétrica/).waitFor();
   assert.doesNotMatch(await updated.innerText(),/Prescrição de referência/);
   await page.locator('[aria-controls="'+p+'-'+examStage+'"]').evaluate(button=>button.click());
   await page.locator('#'+p+'-'+examStage).getByRole('heading',{name:'Roteiro do exame físico e obstétrico'}).waitFor();
   await page.getByRole('tab',{name:'Avaliação',exact:true}).click();
   await page.getByText(/Autodeclaração parda, isoladamente/).filter({visible:true}).waitFor();
 }
 await page.evaluate(()=>{go('pn-abertura');restaurarDadosModulo('pna',{'pna-raca':'Parda','pna-idade':'28','pna-med':'Medicação legada'});});
 await page.locator('[aria-controls="pna-5"]').evaluate(button=>button.click());
 await page.getByText('Marcar critérios encontrados').filter({visible:true}).click();
 await page.getByRole('checkbox',{name:'Revisei os critérios de 2026 para esta consulta'}).check();
 await page.locator('#pna-pn26-risk-result').getByText(/5ª edição · Habitual/).waitFor();
 assert.doesNotMatch(await page.locator('#pna-pn26-risk-result').innerText(),/4ª edição \(automático\) · Intermediário/);
 await page.locator('#pna-pn26-risco-confirmado').selectOption('habitual');
 await page.getByText('Conferir e confirmar fatores do Anexo 8').click();
 await page.locator('#pna-pn26-pe-has').check();
 await page.locator('#pna-pn26-pe-result').getByText(/Critérios atingidos/).waitFor();
 await page.locator('[aria-controls="pna-3"]').evaluate(button=>button.click());
 await page.locator('#pna-familiares-list').getByRole('checkbox',{name:'HAS',exact:true}).check();
 await page.getByLabel('Familiar que teve HAS').fill('Mãe');
 await page.locator('#pna-3').getByRole('button',{name:'Adicionar medicamento'}).click();
 const med=page.locator('#pna-3 .pn-med-row');
 await med.getByLabel('Nome do medicamento').fill('Medicamento de teste');
 await med.getByLabel('Concentração').fill('50');
 await med.getByLabel('Unidade').selectOption('mcg');
 await med.getByLabel('Meio-dia / tarde').fill('1');
 await med.getByLabel('Noite').fill('1');
 await page.getByRole('tab',{name:'Planejamento',exact:true}).click();
 await page.locator('#pna-stage-p summary').getByText('1º trimestre',{exact:true}).click();
 await page.locator('#pna-pn26-edu-1-0').check();
 await page.evaluate(()=>gerarSoapAutomatoPna());
 assert.match(await page.locator('#pna-s').inputValue(),/Medicamento de teste · 50 mcg · 2×\/dia · 0-1-1/);
 assert.match(await page.locator('#pna-s').inputValue(),/HAS — Mãe/);
 assert.match(await page.locator('#pna-s').inputValue(),/Medicação legada/);
 assert.match(await page.locator('#pna-soap-p').inputValue(),/Orientações realizadas nesta consulta.*2026[\s\S]*Mudanças do corpo/);
 assert.match(await page.locator('#pna-a-soap').inputValue(),/confirmada pelo profissional \(protocolo de 2026\): Habitual/);
 assert.doesNotMatch(await page.locator('#pna-a-soap').inputValue(),/Gestante negra \(parda\)/);
 await page.evaluate(()=>{const saved=coletarDadosModulo('pna');restaurarDadosModulo('pna',saved);});
 assert.equal(await med.getByLabel('Nome do medicamento').inputValue(),'Medicamento de teste');
 assert.equal(await page.getByLabel('Familiar que teve HAS').inputValue(),'Mãe');
 await page.evaluate(()=>quickLimpar());
 assert.equal(await med.count(),0);
 assert.equal(await page.evaluate(()=>Prenatal2026.educationSoap('pna')),'');
 await page.evaluate(()=>{
   const cpf='00000000023',dum='2026-06-01';
   CURRENT_USER_PROFILE={nome:'Equipe fictícia',unidade:'UBS fictícia'};
   salvarAtendimentos([
     {id:'pn-ref',tipo:'Abertura PN',cpf,unidade:'UBS fictícia',data:'2026-07-01',dados:{'pna-dum':dum,'pna-maternidade':'Maternidade fictícia','pna-pn26-edu-1-0':{checked:true},
       'pna-pn26-risco-confirmado':'habitual','pna-exkit-order':JSON.stringify({ig:30,confirmedAt:'2026-07-01',items:[{id:'htlv',name:'HTLV fictício',kit:'pn1-2026',status:'solicitar'}]})}},
     {id:'pn-distinto',tipo:'Abertura PN',cpf,unidade:'UBS fictícia',data:'2026-08-01',dados:{'pna-dum':'2026-07-01','pna-maternidade':'Outra gestação'}}
   ]);
   go('pn-consulta');restaurarDadosModulo('pnc',{'pnc-cpf':cpf,'pnc-dum':dum,'pnc-data':'2026-11-16'});
 });
 await page.getByRole('tab',{name:'Subjetivo',exact:true}).click();
 const summary=page.locator('#pnc-pn26-retorno');
 await summary.getByText(/Maternidade fictícia/).waitFor();
 assert.doesNotMatch(await summary.textContent(),/Outra gestação/);
 assert.match(await summary.textContent(),/HTLV fictício/);
 assert.match(await summary.textContent(),/Último risco registrado Habitual/);
 await page.evaluate(()=>ESFExames.build('pnc','pn2-2026'));
 assert.ok(await page.evaluate(()=>ESFExames.cart('pnc').some(item=>item.id==='usColo')));
 await page.evaluate(()=>ESFExames.build('pnc','pn1-2026'));
 assert.equal(await page.evaluate(()=>ESFExames.cart('pnc').find(item=>item.id==='htlv')?.status),'feito');
 await page.getByText('Registrar datação, maternidade ou encaminhamento').click();
 await page.getByLabel('Data provável de início da gestação após revisão do ultrassom').fill('2026-06-08');
 assert.equal(await page.locator('#pnc-dum').inputValue(),'2026-06-01');
 assert.match(await page.locator('#pnc-ig').inputValue(),/^23s0d/);
 await page.evaluate(()=>{salvarAtendimentos([]);restaurarDadosModulo('pnc',{});});
 for(const [route,p,reason] of [
   ['pn-abertura','pna','Disúria'],['pn-consulta','pnc','Disúria'],['puericultura','pu','Disúria'],
   ['preventivo','prev','Otalgia'],['idoso','id','Constipação'],['saude-mental','sm','Sofrimento mental'],
   ['saude-mulher','smu','Otalgia'],['consulta-geral','ger','Dor torácica'],['hiperdia','hip','Otalgia'],
   ['feridas','fer','Febre'],['puerperio','puerp','Otalgia'],['ist','ist','Otalgia'],['visita-domiciliar','vd','Disúria']
 ]){
   await page.evaluate(({route,p})=>{go(route);restaurarDadosModulo(p,{});},{route,p});
   await page.getByRole('tab',{name:'Subjetivo',exact:true}).click();
   const pane=page.locator('#'+p+'-stage-s'),panel=page.locator('#'+p+'-protocolo-atual');
   const native=p==='ger'?pane.locator('.complaint-chip').filter({hasText:/^Dor torácica$/}):p==='pnc'?pane.getByRole('checkbox',{name:'Disúria / ITU'}):null;
   const pick=async()=>{if(native){await native.click();return;}await pane.locator('.protocol-picker>summary').click();await pane.locator('.protocol-picker [data-reason="'+reason+'"]').click();};
   if(p==='vd')await page.locator('#vd-queixa').fill('Revisão de cuidados');
   await pick();await panel.getByRole('heading',{name:reason==='Disúria'?/urinári/i:reason,exact:false}).first().waitFor({timeout:4000});
   assert.ok(await panel.evaluate(el=>el.closest('[data-soap-stage]')?.dataset.soapStage==='s'),p+' protocolo no Subjetivo');
   assert.match(await panel.innerText(),/Exames e avaliação/);
   if(p==='pna'||p==='pnc')assert.match(await panel.innerText(),/gestação[\s\S]*urocultura/i);
   if(p==='pu')assert.match(await panel.innerText(),/pediátrica/);
   assert.equal(await page.evaluate(p=>ESFExames.order(p),p),null);
   if(p==='vd'){
     const stored=await page.evaluate(()=>coletarDadosModulo('vd'));assert.match(stored['vd-queixa'],/Revisão de cuidados\nDisúria/);
     await page.locator('[aria-controls="vd-prio"]').evaluate(button=>button.click());await panel.getByRole('heading',{name:/urinári/i}).waitFor();
     await page.locator('[aria-controls="vd-aval"]').evaluate(button=>button.click());
   }
   await pick();await panel.getByRole('heading',{name:reason==='Disúria'?/urinári/i:reason}).first().waitFor({state:'hidden',timeout:4000});
   if(p==='vd')assert.equal(await page.locator('#vd-queixa').inputValue(),'Revisão de cuidados');
   console.log('PASS '+route+' → '+reason+' → orientação na avaliação → desmarcação');
 }
 await page.evaluate(()=>go('saude-mulher'));
 await page.evaluate(()=>{restaurarDadosModulo('smu',{'smu-guide-motivo':'iniciar','smu-motivo-consulta':'iniciar'});});
 assert.match(await page.locator('#smu-protocolo-atual').innerText(),/Anticoncepção/);
 await page.evaluate(()=>restaurarDadosModulo('smu',{'smu-nome':'Registro legado fictício'}));assert.equal(await page.inputValue('#smu-guide-motivo'),'');
 console.log('PASS Um ponto de orientação por consulta e restauração de históricos');
 await page.evaluate(()=>{go('preventivo');document.querySelector('input[name="prev-motivo"][value="rastr"]').click();});assert.ok(await page.evaluate(()=>ESFCiap.suggestModule('prev').some(c=>c.code==='A98')));
 await page.evaluate(()=>{go('pn-abertura');setFields({'pna-nome':'Registro sintético exames','pna-data':'2026-11-05','pna-ig':'22s0d','pna-exkit-diabetes':'Não','pna-exkit-rh':'negativo','pna-exkit-coombs':'negativo','pna-exkit-toxo':'imune','pna-exkit-totg':'Não'});ESFExames.build('pna','pn2');});
 assert.equal(await page.evaluate(()=>ESFExames.cart('pna').find(x=>x.id==='totg').date),'2026-11-19');
 assert.equal(await page.evaluate(()=>ESFExames.cart('pna').find(x=>x.id==='toxo').status),'revisar');
 await page.evaluate(()=>{document.getElementById('pna-nome').value='';ESFExames.confirm('pna');document.getElementById('pna-nome').value='Registro sintético exames';});assert.equal(await page.evaluate(()=>ESFExames.order('pna')),null);
 await page.evaluate(()=>{document.getElementById('pna-exkit-revisado').checked=true;ESFExames.confirm('pna');});
 assert.ok(await page.evaluate(()=>ESFExames.order('pna')));assert.match(await page.inputValue('#pna-soap-p'),/Solicitações de exames/);
 const first=await page.evaluate(()=>ESFExames.requestText('pna'));assert.match(first,/19\/11\/2026/);assert.doesNotMatch(first,/Toxoplasmose IgG/);
 await page.evaluate(()=>{ESFExames.appendSoap('pna');ESFExames.appendSoap('pna');});assert.equal((await page.inputValue('#pna-soap-p')).split('[Solicitações de exames]').length,2);
 assert.equal(await page.evaluate(()=>{document.getElementById('pna-exkit-diabetes').value='Sim';return ESFExames.validate('pna');}),false);
 assert.equal(await page.evaluate(()=>ESFExames.requestText('pna')),'');
 await page.evaluate(()=>{document.getElementById('pna-exkit-revisado').checked=true;ESFExames.confirm('pna');});assert.equal(await page.evaluate(()=>ESFExames.validate('pna')),false);
 console.log('PASS Kit trimestral, data-alvo, confirmação, SOAP sem duplicação e bloqueio após mudança clínica');
 await page.evaluate(()=>{go('consulta-geral');setFields({'ger-nome':'Registro sintético urinário','ger-queixa':'Disúria há dois dias','ger-exkit-scope':'mulher','ger-exkit-gestante':'Não','ger-exkit-alerta':'Não','ger-exkit-ituSimples':'Não','ger-exkit-ituCultura':'Sim'});ESFCiap.restore('ger',[{code:'U01',s:'Disúria',o:'',a:'Queixa em avaliação',p:'Avaliação clínica'}]);ESFExames.build('ger','itu');});
 await page.evaluate(()=>{const rows=ESFExames.cart('ger');rows.forEach(x=>x.ciap='U01');document.getElementById('ger-exkit-cart').value=JSON.stringify(rows);document.getElementById('ger-exkit-revisado').checked=true;ESFExames.confirm('ger');});
 assert.equal(await page.evaluate(()=>ESFExames.order('ger').items.length),2);assert.match(await page.evaluate(()=>ESFCiap.capture('ger')[0].p),/Urocultura/);
 const saved=await page.evaluate(()=>coletarDadosModulo('ger'));await page.evaluate(data=>restaurarDadosModulo('ger',data),saved);assert.equal(await page.evaluate(()=>ESFExames.validate('ger',true)),true);
 await page.evaluate(()=>{window.examCopies=[];window.copiarTextoSeguro=t=>examCopies.push(t);document.getElementById('ger-exkit-gestante').value='Sim';[...document.querySelectorAll('#ger-ciap-selecionados button')].find(b=>b.textContent==='Copiar SOAP deste CIAP').click();});assert.equal(await page.evaluate(()=>examCopies.length),0);
 await page.evaluate(data=>restaurarDadosModulo('ger',data),saved);
 const popupPromise=page.waitForEvent('popup');await page.evaluate(()=>document.querySelector('#ger-exkit-painel [data-ex-action="print"]').click());const popup=await popupPromise;await popup.getByText(/SOLICITAÇÃO DE EXAMES/).waitFor();assert.match(await popup.locator('body').innerText(),/SOLICITAÇÃO DE EXAMES[\s\S]*Urocultura/);
 await popup.waitForFunction(()=>document.querySelector('header img')?.naturalWidth===482);
 if(process.env.ESF_SCREENSHOT_DIR){
   fs.mkdirSync(process.env.ESF_SCREENSHOT_DIR,{recursive:true});
   await popup.pdf({path:path.join(process.env.ESF_SCREENSHOT_DIR,'solicitacao-exames.pdf'),preferCSSPageSize:true,printBackground:true});
 }
 await popup.close();
 await page.evaluate(()=>document.querySelector('#ger-exkit-painel [data-ex-action="removeOrder"]').click());assert.doesNotMatch(await page.inputValue('#ger-p'),/Solicitações de exames/);assert.doesNotMatch(await page.evaluate(()=>ESFCiap.capture('ger')[0].p),/Solicitações de exames/);
 console.log('PASS ITU → CIAP → SOAP → persistência → pedido imprimível; revisão obrigatória após mudança');
 await page.evaluate(()=>{restaurarDadosModulo('ger',{'ger-nome':'Registro sintético de fluxo','ger-queixa':'Disúria sem febre'});});await page.evaluate(()=>document.querySelector('[aria-controls="ger-aval"]').click());
 const guidance=page.locator('#ger-protocolo-atual');
 await guidance.getByRole('button',{name:'Revisar pedido de exames'}).click();assert.equal(await page.inputValue('#ger-exkit-kit'),'itu');
 for(const [key,val] of Object.entries({scope:'mulher',gestante:'Não',alerta:'Não',ituSimples:'Não',ituCultura:'Sim'}))await page.selectOption('#ger-exkit-'+key,val);
 await page.locator('#ger-exkit-painel [data-ex-action=confirm]').click();assert.deepEqual(await page.evaluate(()=>ESFExames.order('ger').items.map(i=>i.id)),['eas','cultura']);
 console.log('PASS Botões reais preparam e atualizam o kit após completar o contexto clínico');
 await page.evaluate(()=>{go('pn-consulta');restaurarDadosModulo('pnc',{'pnc-nome':'Registro sintético vazio'});gerarSoapAutomatoPnc();});const empty=await page.inputValue('#pnc-s');assert.doesNotMatch(empty,/Cefaleia|Disúria|Sangramento vaginal/);
 await page.evaluate(()=>gerarSoapAutomatoPnc());assert.doesNotMatch(await page.inputValue('#pnc-s'),/GPA.*(?:Revisar|Solicita)/);
 console.log('PASS Pré-natal vazio não inventa sintomas nem reutiliza plano como paridade');
 await page.evaluate(()=>{go('consulta-geral');restaurarDadosModulo('ger',{});document.querySelector('[aria-controls="ger-aval"]').click();});
 await page.locator('#pg-consulta-geral button.complaint-chip').filter({hasText:/^Disúria$/}).click();
 const preg=page.locator('#ger-alertas-dinamicos button').filter({hasText:/^Gestante$/});await preg.click();
 await page.waitForFunction(()=>document.getElementById('ger-protocolo-atual').textContent.includes('Queixas urinárias ou ITU na gestação'));
 assert.match(await guidance.innerText(),/EAS e urocultura com antibiograma/);assert.match(await guidance.innerText(),/avaliação imediata/);
 await page.locator('#pg-consulta-geral button.complaint-chip').filter({hasText:/^Cefaleia$/}).click();assert.equal(await preg.evaluate(b=>b.classList.contains('selected')),true);
 await page.waitForFunction(()=>document.getElementById('ger-protocolo-atual').textContent.includes('Cefaleia'));await page.locator('#ger-alertas-dinamicos button').filter({hasText:/^Febre$/}).click();await page.waitForFunction(()=>document.getElementById('ger-protocolo-atual').textContent.includes('sinal de alarme'));assert.doesNotMatch(await guidance.innerText(),/500 mg/);
 await page.evaluate(()=>{go('puericultura');const e=document.getElementById('pu-manual-queixa');e.value='Disúria';e.dispatchEvent(new Event('input',{bubbles:true}));});await page.waitForFunction(()=>document.getElementById('pu-protocolo-atual').textContent.includes('pediátrica'));assert.doesNotMatch(await page.locator('#pu-protocolo-atual').innerText(),/cefalexina|nitrofurantoína/i);
 await page.evaluate(()=>{const e=document.getElementById('pu-manual-queixa');e.value='Nega disúria';e.dispatchEvent(new Event('input',{bubbles:true}));});await page.waitForFunction(()=>document.getElementById('pu-protocolo-atual').hidden);
 console.log('PASS Queixas simultâneas, gestação e febre marcadas no atendimento, criança e sintoma negado');
 await page.evaluate(()=>{go('consulta-geral');restaurarDadosModulo('ger',{});document.querySelector('[aria-controls="ger-aval"]').click();});
 const chip=name=>page.locator('#pg-consulta-geral .complaint-chip').filter({hasText:new RegExp('^'+name+'$')});
 await chip('Dor torácica').click();await guidance.getByText(/ECG em até 10 minutos/).waitFor();
 await chip('Dor torácica').click();await chip('Parasitoses intestinais').click();
 await guidance.getByText(/Parasitológico de fezes na investigação/).waitFor();
 await guidance.getByRole('button',{name:'Revisar pedido de exames'}).click();
 assert.deepEqual(await page.evaluate(()=>ESFExames.cart('ger').filter(x=>x.status==='solicitar').map(x=>x.id)),['epf']);
 await page.evaluate(()=>{go('saude-mulher');restaurarDadosModulo('smu',{});document.querySelector('[aria-controls="smu-aval"]').click();});
 const women=page.locator('#smu-protocolo-atual');
 await page.locator('#pg-saude-mulher .complaint-chip').filter({hasText:/^Dor pélvica$/}).click();await women.getByText(/Suspeita de gravidez ectópica/).waitFor();
 await page.selectOption('#smu-gestante','Sim');await page.selectOption('#smu-diagnostico-confirmado',{label:'Candidíase vulvovaginal'});
 await women.getByText(/miconazol.*10 a 14 dias/i).waitFor();assert.doesNotMatch(await women.innerText(),/fluconazol/i);
 console.log('PASS Tratamento e exames no clique: dor torácica, EPF, dor pélvica e candidíase na gestação');
 await page.evaluate(()=>{go('ist');document.querySelector('[aria-controls="ist-prio"]').click();});await page.selectOption('#ist-diagnostico-sindromico',{label:'Diagnóstico clínico confirmado: Candidíase complicada ou recorrente'});
 await page.locator('#ist-protocolo-atual').getByText(/Individualizar a conduta/).waitFor();assert.doesNotMatch(await page.locator('#ist-protocolo-atual').innerText(),/Miconazol/);
 await page.evaluate(()=>{go('hiperdia');document.querySelector('[aria-controls="hip-prio"]').click();});await page.selectOption('#hip-condicao-protocolar',{label:'Bócio multinodular'});
 await page.locator('#hip-protocolo-atual').getByRole('heading',{name:'Bócio multinodular'}).waitFor();assert.match(await page.locator('#hip-protocolo-atual').innerText(),/TSH/);
 await page.evaluate(()=>go('ist'));
 await page.locator('#ist-tr-p-hiv-res').evaluate(campo=>{
  campo.value='INVÁLIDO';campo.dispatchEvent(new Event('change',{bubbles:true}));
 });
 const invalido=await page.evaluate(()=>({laudo:dadosLaudoTR('ist-tr-p',false).hivConclusao,conduta:resumoTestesRapidosIST().conduta,alerta:document.getElementById('ist-tr-alertas').textContent,sinan:resumoSinanIntegrado('ist')}));
 assert.equal(invalido.laudo,'RESULTADO INVÁLIDO');
 assert.match(invalido.conduta,/Repetir conforme as instruções do kit/);
 assert.match(invalido.alerta,/Teste inválido/);
 assert.doesNotMatch(invalido.sinan,/HIV/);
 assert.doesNotMatch(invalido.conduta,/dois testes reagentes|realizar notificação/i);
 console.log('PASS Teste rápido inválido mantém o estado no laudo e orienta repetição');

 await page.evaluate(()=>{go('pn-abertura');restaurarDadosModulo('pna',{});});
 await page.getByRole('tab',{name:'Objetivo',exact:true}).click();
 const duo=page.locator('#tr-p-duo-hiv-marca').locator('..').locator('..');
 assert.equal(await duo.getByLabel('Nome do kit').getAttribute('list'),'tr-p-kits');
 assert.equal(await page.locator('#tr-p-kits option').getAttribute('value'),'GLOBALX - ASSURE');
 await duo.getByLabel('Nome do kit').fill('GLOBALX - ASSURE');
 await duo.getByRole('textbox',{name:'Lote'}).fill('DUO-TESTE-01');
 await duo.getByLabel('Validade').fill('2027-09-30');
 await duo.getByLabel('Resultado').selectOption('NÃO REAGENTE');
 await page.selectOption('#tr-p-duo-sif-res','INVÁLIDO');
 await page.selectOption('#tr-parceiro-presente','sim');
 assert.equal(await duo.getByRole('textbox',{name:'Lote'}).inputValue(),'DUO-TESTE-01');
 assert.equal(await page.locator('#tr-c-hiv-lote').inputValue(),'');
 const duoData=await page.evaluate(()=>dadosLaudoTR('tr-p',true));
 assert.equal(duoData.hivMarca,'GLOBALX - ASSURE · Lote: DUO-TESTE-01 · Validade: 30/09/2027');
 assert.equal(duoData.hivMarca,duoData.sifMarca);
 assert.equal(duoData.hiv1,'NÃO REAGENTE');
 assert.equal(duoData.sif,'INVÁLIDO');
 await page.selectOption('#tr-principal-condicao','naogestante');
 await page.evaluate(()=>restaurarDadosModulo('pna',{'tr-principal-condicao':'gestante','tr-p-duo-hiv-marca':'Kit legado / lote 05','tr-p-duo-hiv-res':'NÃO REAGENTE','tr-p-hepb-marca':'Outro kit','tr-p-hepb-lote':'HEPB-02','tr-p-hepb-validade':'2027-06-15'}));
 const restored=await page.evaluate(()=>dadosLaudoTR('tr-p',true));
 assert.equal(restored.hivMarca,'Kit legado / lote 05');
 assert.equal(restored.hepbMarca,'Outro kit · Lote: HEPB-02 · Validade: 15/06/2027');
 await page.evaluate(()=>{
   go('ist');
   restaurarDadosModulo('ist',{'ist-tr-condicao':'gestante','ist-tr-p-duo-hiv-marca':'GLOBALX - ASSURE','ist-tr-p-duo-hiv-lote':'IST-01','ist-tr-p-duo-hiv-validade':'2027-05-31','ist-tr-p-duo-hiv-res':'NÃO REAGENTE'});
 });
 assert.equal(await page.locator('#ist-tr-p-duo-hiv-lote').inputValue(),'IST-01');
 assert.equal(await page.locator('#ist-tr-p-duo-hiv-validade').inputValue(),'2027-05-31');
 await page.evaluate(()=>restaurarDadosModulo('ist',{}));
 assert.equal(await page.locator('#ist-tr-p-hiv-lote').inputValue(),'');
 await page.evaluate(()=>{go('pn-abertura');restaurarDadosModulo('pna',{'tr-p-duo-hiv-marca':'GLOBALX - ASSURE','tr-p-duo-hiv-lote':'DUO-TESTE-01','tr-p-duo-hiv-validade':'2027-09-30'});});
 console.log('PASS Kits dos testes rápidos no pré-natal e IST, resultado individual, DUO compartilhado e rascunhos antigos');
 const printReady=page.waitForEvent('popup');
 await page.evaluate(()=>{const open=window.open;window.open=function(...args){const popup=open.apply(this,args);popup.print=()=>{popup.__printRequested=true;};return popup;};const d=dadosLaudoTR('tr-p',true);abrirLaudosTR([paginaLaudoTR({...d,nome:'Paciente sintética',unidade:'Unidade de teste'}),paginaLaudoTR({...d,nome:'Parceria sintética'})]);});
 const report=await printReady;await report.waitForFunction(()=>window.__printRequested&&document.querySelectorAll('header img').length===2&&[...document.querySelectorAll('header img')].every(img=>img.complete&&img.naturalWidth===482));assert.equal(await report.locator('header img').count(),2);assert.match(await report.locator('header').first().innerText(),/Unidade de teste/);assert.equal(await report.locator('img.family').count(),0);assert.match(await report.locator('.page').first().innerText(),/TESTE NÃO REALIZADO/);assert.match(await report.locator('.page').first().innerText(),/GLOBALX - ASSURE · Lote: DUO-TESTE-01 · Validade: 30\/09\/2027/);
 if(process.env.ESF_SCREENSHOT_DIR){fs.mkdirSync(process.env.ESF_SCREENSHOT_DIR,{recursive:true});await report.pdf({path:path.join(process.env.ESF_SCREENSHOT_DIR,'laudos-municipais.pdf'),preferCSSPageSize:true,printBackground:true});}await report.close();
 await page.evaluate(()=>{
   go('consulta-geral');restaurarDadosModulo('ger',{'ger-nome':'Pessoa Fictícia de Almeida e da Conceição dos Santos com Nome Extenso para Conferência de Impressão','ger-nasc':'1992-11-20'});
   document.getElementById('ger-prescricoes-registradas').value='Medicação fictícia para auditoria. Este documento de teste não tem validade para dispensação.';
   SolicitacoesAPS.show('ger','rx');
 });
 const impressaoRx=page.waitForEvent('popup');
 await page.getByRole('button',{name:'Imprimir prescrição',exact:true}).click();
 const rx=await impressaoRx;
 await rx.waitForFunction(()=>window.__printRequested&&document.querySelector('img')?.naturalWidth===482);
 assert.match(await rx.locator('body').innerText(),/Nome Extenso para Conferência de Impressão[\s\S]*Medicação fictícia/);
 if(process.env.ESF_SCREENSHOT_DIR)await rx.pdf({path:path.join(process.env.ESF_SCREENSHOT_DIR,'prescricao.pdf'),preferCSSPageSize:true,printBackground:true});
 await rx.close();
 console.log('PASS Marca municipal nos laudos, na solicitação de exames e na prescrição fictícia');
 await page.evaluate(()=>{go('consulta-geral');document.querySelector('[aria-controls="ger-aval"]').click();});
 const out=process.env.ESF_SCREENSHOT_DIR;if(out){fs.mkdirSync(out,{recursive:true});await page.screenshot({path:path.join(out,'consulta-desktop.png'),fullPage:false});}
 await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);if(out)await page.screenshot({path:path.join(out,'consulta-mobile.png'),fullPage:false});
 await page.setViewportSize({width:1440,height:1000});await require('./entrevista.cjs')(page);
 await require('./seguimento.cjs')(page);
 await require('./equipe.cjs')(page);
 await require('./avaliacoes.cjs')(page);
 await require('./prontuario.cjs')(page);
 assert.deepEqual(errors,[]);console.log('PASS Layout responsivo sem rolagem horizontal e sem erros de JavaScript');
 }finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
