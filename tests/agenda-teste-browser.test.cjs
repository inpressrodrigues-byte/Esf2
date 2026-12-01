const {createServer}=require('node:http');
const {readFile}=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require(process.env.ESF_PLAYWRIGHT_PATH || 'playwright');

const root=path.resolve(__dirname,'..');
const files=new Map([
  ['/agenda-teste.html','text/html; charset=utf-8'],
  ['/assets/chamador.css','text/css'],
  ['/assets/prumo.css','text/css'],
  ['/assets/agenda-teste.css','text/css'],
  ['/assets/schema-prumo.js','text/javascript'],
  ['/assets/agenda-clinica.js','text/javascript'],
  ['/assets/equipe.js','text/javascript'],
  ['/assets/agenda-teste.js','text/javascript']
]);
const server=createServer(async (req,res)=>{
  try {
    const type=files.get(req.url);
    if(!type)return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':type}).end(await readFile(path.join(root,req.url)));
  } catch {
    res.writeHead(500).end();
  }
});

async function test(){
  let browser;
  try {
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const base='http://127.0.0.1:'+server.address().port;
    browser=await chromium.launch({headless:true,channel:process.env.ESF_BROWSER_CHANNEL || 'chrome'});
    const page=await browser.newPage({viewport:{width:1366,height:768}});
    const errors=[], external=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',route=>{
      if(route.request().url().startsWith(base+'/'))return route.continue();
      external.push(route.request().url());
      return route.abort();
    });
    await page.goto(base+'/agenda-teste.html');
    const agenda=page.locator('#equipe-painel'), section=page.getByRole('region',{name:'Pacientes fictícios'});
    const dialog=page.getByRole('dialog');
    const tomorrow=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date(Date.now()+86400000));
    const row=agenda.locator('.agenda-linha').filter({hasText:'Paciente Teste 4'});
    await agenda.getByText('Paciente Teste 1',{exact:true}).waitFor();
    assert.equal(await agenda.getByText('Paciente Teste 2',{exact:true}).count(),0);
    await section.getByRole('button',{name:'Criar paciente fictício'}).click();
    await section.getByText('Paciente Teste 4',{exact:true}).waitFor();
    await agenda.getByLabel('Dia da agenda').fill(tomorrow);
    await agenda.getByRole('button',{name:'Novo agendamento'}).click();
    const search=agenda.getByLabel('Buscar paciente',{exact:true});
    const result=()=>agenda.getByRole('button',{name:/Paciente Teste 4.*15\/04\/1990.*Mãe Fictícia 4/});
    for(const searchTerm of ['Paciente Teste 4','00000000004','15/04/1990']){
      await search.fill(searchTerm);
      await result().waitFor();
    }
    await result().click();
    await agenda.getByLabel('Dia da vaga').fill(tomorrow);
    await agenda.getByLabel('Agenda do profissional').selectOption('Enfermeira de teste');
    await agenda.getByLabel('Horário disponível').selectOption({label:'08:00'});
    await agenda.getByLabel('Motivo ou questão para a equipe').fill('Testes rápidos de treino');
    await agenda.getByRole('button',{name:'Salvar',exact:true}).click();
    await row.getByText('Agendado',{exact:true}).waitFor();

    await row.getByRole('button',{name:'Informações',exact:true}).click();
    await row.getByLabel('Informações da recepção').fill('Nota fictícia de recepção');
    await row.getByRole('button',{name:'Salvar informações'}).click();
    await row.getByText('Informações salvas.').waitFor();
    await row.getByRole('button',{name:'Triagem',exact:true}).click();
    await row.getByRole('button',{name:'Registrar chegada'}).click();
    await row.getByRole('button',{name:'Iniciar triagem'}).click();
    await row.getByLabel('PA sistólica (mmHg)').fill('120');
    await row.getByLabel('PA diastólica (mmHg)').fill('80');
    await row.getByRole('button',{name:'Confirmar mudança'}).click();
    await row.getByText('Triagem concluída',{exact:true}).waitFor();
    await row.getByRole('button',{name:'Prontuário completo'}).click();
    assert.match(await dialog.innerText(),/Nota fictícia de recepção/);
    assert.match(await dialog.innerText(),/PA sistólica 120 mmHg/);
    await dialog.getByRole('button',{name:'Fechar'}).click();

    await page.reload();
    await agenda.getByLabel('Dia da agenda').fill(tomorrow);
    await row.getByText('Triagem concluída',{exact:true}).waitFor();
    await section.getByRole('button',{name:'Excluir Paciente Teste 4'}).click();
    await dialog.getByRole('button',{name:'Cancelar'}).click();
    await row.waitFor();
    await section.getByRole('button',{name:'Excluir Paciente Teste 4'}).click();
    await dialog.getByRole('button',{name:'Excluir paciente',exact:true}).click();
    await section.getByText('Paciente Teste 4 excluído do ambiente de teste.').waitFor();
    await agenda.getByLabel('Dia da agenda').fill(tomorrow);
    await agenda.getByRole('button',{name:'Todos (0)',exact:true}).waitFor();
    assert.equal(await row.count(),0);
    await agenda.getByRole('button',{name:'Novo agendamento'}).click();
    await search.fill('00000000004');
    await agenda.getByText('Nenhum paciente encontrado nesta UBS.').waitFor();
    const state=await page.evaluate(()=>({
      key:Object.keys(sessionStorage),
      localKeys:Object.keys(localStorage),
      notes:JSON.parse(sessionStorage.getItem('prumo-agenda-teste-v1')).notes,
      history:JSON.parse(sessionStorage.getItem('prumo-agenda-teste-v1')).history
    }));
    assert.deepEqual(state,{key:['prumo-agenda-teste-v1'],localKeys:[],notes:[],history:[]});
    await page.setViewportSize({width:390,height:844});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
    assert.deepEqual(external,[]);
    assert.deepEqual(errors,[]);
    console.log('PASS Agenda de teste reutiliza a agenda, mantém os dados na aba e exclui paciente, agendamentos, triagem e notas.');
  } finally {
    await browser?.close();
    server.close();
  }
}

test().catch(error=>{console.error(error);process.exitCode=1;});
