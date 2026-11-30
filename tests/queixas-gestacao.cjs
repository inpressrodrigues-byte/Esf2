const assert=require('node:assert/strict');

module.exports=async page=>{
  await page.evaluate(()=>{go('pn-consulta');restaurarDadosModulo('pnc',{});document.querySelector('[aria-controls="pnc-2"]').click();});
  const painel=page.locator('#pnc-protocolo-atual');
  const selecionar=async nome=>{
    await page.locator('#pnc-queixas-clin label').filter({hasText:nome}).locator('input').click();
  };
  await selecionar('Náuseas');
  await painel.getByText(/bromoprida 10 mg/).filter({visible:true}).waitFor();
  const previous=painel.getByText('Consultar orientação anterior',{exact:true});
  assert.equal(await previous.count(),1);
  assert.doesNotMatch(await painel.innerText(),/1ª escolha: bromoprida/i);
  await previous.click();
  assert.doesNotMatch(await painel.innerText(),/1ª escolha: bromoprida/i);
  assert.match(await painel.getByRole('link',{name:'4ª edição · referência histórica'}).getAttribute('href'),/2022-08/);
  await previous.click();
  assert.doesNotMatch(await painel.innerText(),/Diarreia e\/ou|ondansetrona 8 mg/i);
  await page.evaluate(()=>{document.getElementById('pnc-ig').value='21s0d';ESFConsultaGuiada.refresh('pnc');});
  assert.match(await painel.innerText(),/ondansetrona 8 mg/i);
  await selecionar('Alterações visuais');
  await painel.getByText(/Sinal de alerta:|A presença de sinal de alarme/i).filter({visible:true}).first().waitFor();
  assert.doesNotMatch(await painel.innerText(),/bromoprida|metoclopramida|ondansetrona 8 mg/i);
  await selecionar('Alterações visuais');await selecionar('Náuseas');
  for(const [nome,esperado] of [['Pirose',/hidróxido de alumínio/i],['Dor lombar',/paracetamol 500 mg/i],
    ['Dor abdominal',/escopolamina simples/i],['Constipação',/lactulose/i],['Hemorroidas',/supositório de glicerina/i],
    ['Cãibras',/massagem, calor local/i],['Cefaleia',/paracetamol 500 mg/i],['Tontura',/pressão arterial, glicemia/i],
    ['Dispneia',/ausculta/i]]){
    await selecionar(nome);await painel.getByText(esperado).filter({visible:true}).first().waitFor();await selecionar(nome);
  }
  await page.evaluate(()=>{go('pn-abertura');restaurarDadosModulo('pna',{'pna-queixas':'Refere náuseas','pna-pa':'110/70'});ESFConsultaGuiada.refresh('pna');});
  assert.match(await page.locator('#pna-protocolo-atual').innerText(),/bromoprida 10 mg/i);
  await page.evaluate(()=>{document.getElementById('pna-alergia').value='bromoprida';ESFConsultaGuiada.refresh('pna');});
  assert.match(await page.locator('#pna-protocolo-atual').innerText(),/alergias registradas/i);
  assert.doesNotMatch(await page.locator('#pna-protocolo-atual').innerText(),/bromoprida 10 mg/i);
  await page.evaluate(()=>{document.getElementById('pna-queixas').value='Nega náuseas';ESFConsultaGuiada.refresh('pna');});
  assert.doesNotMatch(await page.locator('#pna-protocolo-atual').textContent(),/bromoprida/i);
  const read=async(text,ig='20s0d',pa='110/70')=>page.evaluate(({text,ig,pa})=>{
    document.getElementById('pna-queixas').value=text;
    document.getElementById('pna-ig').value=ig;
    document.getElementById('pna-pa').value=pa;
    document.getElementById('pna-alergia').value='';
    ESFConsultaGuiada.refresh('pna');
    const root=document.getElementById('pna-protocolo-atual');
    return {text:root.innerText,links:[...root.querySelectorAll('a:not(details a)')].map(a=>a.href),
      refs:ESFConsultaGuiada.captureReferences('pna'),kit:[...root.querySelectorAll('button')].some(n=>n.textContent==='Revisar pedido de exames')};
  },{text,ig,pa});
  for(const text of ['Nega disúria.','Apresentou disúria há dois meses.','Parceiro apresentou disúria.','Paciente sem sintomas urinários.']){
    const data=await read(text);assert.doesNotMatch(data.text,/Queixas urinárias ou ITU/i,text);
  }
  const suspected=await read('Suspeita de infecção urinária.');
  assert.match(suspected.text,/urocultura/);
  assert.doesNotMatch(suspected.text,/nitrofurantoína|cefalexina|\d+ mg/i);
  const confirmed=await read('Infecção urinária confirmada.');
  assert.match(confirmed.text,/nitrofurantoína 100 mg/i);
  assert.ok(confirmed.links.some(url=>url.endsWith('final_assinado.pdf#page=94')));
  assert.ok(confirmed.refs.some(ref=>ref.url.endsWith('final_assinado.pdf#page=94')));
  assert.doesNotMatch((await read('Infecção urinária confirmada.','37s0d')).text,/nitrofurantoína 100 mg/i);
  const asymptomatic=await read('Bacteriúria assintomática confirmada.');
  assert.match(asymptomatic.text,/antibiograma/);
  assert.doesNotMatch(asymptomatic.text,/nitrofurantoína 100 mg/i);
  const urgent=await read('Infecção urinária confirmada.','20s0d','165/85');
  assert.doesNotMatch(urgent.text,/nitrofurantoína 100 mg/i);assert.equal(urgent.kit,false);
  console.log('PASS Pré-natal de 2026, histórico separado, ITU em hipótese ou confirmada, bacteriúria, idade gestacional e urgência');
};
