const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=process.env.ESF_PLAYWRIGHT_PATH?require(process.env.ESF_PLAYWRIGHT_PATH):require('playwright');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
  if(req.url==='/api/prumo-ambiente')return res.writeHead(503,{'Content-Type':'application/json'}).end(JSON.stringify({code:'PRUMO_HOMOLOGACAO_SEM_BANCO'}));
  const file=path.resolve(root,'.'+(req.url==='/'?'/index.html':req.url.split('?')[0]));
  if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
  try{
    const types={'.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png'};
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'text/html'}).end(fs.readFileSync(file));
  }catch{res.writeHead(404).end();}
});

(async()=>{
  let browser;
  try{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const base='http://127.0.0.1:'+server.address().port;
    browser=await chromium.launch({headless:true,channel:process.env.ESF_BROWSER_CHANNEL||'chrome'});
    const page=await browser.newPage({viewport:{width:1366,height:768},serviceWorkers:'block'});
    const errors=[],network=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',route=>{
      const url=route.request().url();network.push(url);
      return url.startsWith(base+'/')?route.continue():route.abort();
    });
    await page.goto(base,{waitUntil:'domcontentloaded'});
    await page.getByText(/O login do Preview aguarda a configuração/).waitFor();
    assert.equal(await page.locator('#auth-credenciais').isHidden(),true);
    assert.equal(await page.getByRole('link',{name:'Abrir site principal'}).getAttribute('href'),'https://esf2.vercel.app/');
    await page.evaluate(async()=>{
      document.getElementById('auth-email').value='pessoa@example.test';
      document.getElementById('auth-pass').value='sequencia-ficticia';
      await authLogin();
      await recuperarSenha();
      await diagnosticarConexao();
    });
    assert.equal(await page.locator('#auth-err-login').isHidden(),true);
    assert.equal(await page.locator('#auth-email').inputValue(),'');
    assert.equal(await page.locator('#auth-pass').inputValue(),'');
    assert.equal(await page.evaluate(()=>inicializarSupabase()),false);
    assert.ok(!network.some(url=>url.includes('mcmletzjgykhwknshacg.supabase.co')));
    console.log('PASS Preview sem banco oculta as credenciais, indica o site principal e bloqueia ações de autenticação');

    const preview=await browser.newPage({serviceWorkers:'block'});
    let response={status:502,body:{message:'Falha fictícia na configuração'}};
    await preview.route('**/*',route=>{
      const url=route.request().url();
      if(url===base+'/api/prumo-ambiente')return route.fulfill({status:response.status,json:response.body});
      return url.startsWith(base+'/')?route.continue():route.abort();
    });
    await preview.addInitScript(()=>{
      window.supabase={createClient(url){
        window.backendUsadoNoTeste=url;
        return {auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange(){},
          async signInWithPassword({email}){window.loginFicticio=email;return {data:null,error:{message:'Invalid login credentials'}};}}};
      }};
    });
    await preview.goto(base,{waitUntil:'domcontentloaded'});
    await preview.getByText(/A configuração do login no Preview está indisponível/).waitFor();
    assert.equal(await preview.locator('#auth-credenciais').isHidden(),true);
    const staging='https://dddddddddddddddddddd.supabase.co';
    response={status:200,body:{url:staging,key:'sb_publishable_chave_sintetica_teste'}};
    await preview.reload({waitUntil:'domcontentloaded'});
    await preview.getByText('Acesse sua conta.',{exact:true}).waitFor();
    await preview.getByLabel('Email ou usuário').fill('pessoa@example.test');
    await preview.getByLabel('Senha',{exact:true}).fill('sequencia-ficticia');
    await preview.getByRole('button',{name:'Entrar',exact:true}).click();
    await preview.getByText('Email ou senha incorretos.',{exact:true}).waitFor();
    assert.deepEqual(await preview.evaluate(()=>[window.backendUsadoNoTeste,window.loginFicticio]),[staging,'pessoa@example.test']);
    assert.equal(await preview.locator('#auth-preview-acoes').isHidden(),true);
    await preview.close();
    console.log('PASS Falha temporária tem mensagem própria e banco isolado válido habilita o login');

    await page.evaluate(()=>{
      CURRENT_AUTH_USER_ID='prumo-teste-v4';
      CURRENT_USER_PROFILE={nome:'Enfermeira fictícia',unidade:'ESFSB Cosmos',cargo:'Enfermeira'};
      PERMISSOES_ATUAIS={...PERMISSOES_PADRAO,ver_historico:true};
      window.MODO_OFFLINE=false;
      document.getElementById('auth-screen').classList.remove('visible');
      go('pn-abertura');
      restaurarDadosModulo('pna',{'pna-cpf':'00000000023','pna-nome':'Pessoa fictícia V4','pna-nasc':'1996-01-09','pna-dum':'2026-09-10','pna-data':'2026-11-30'});
      window.registrosV4=[];window.atualizacoesV4=[];
      window.exemploNaAgenda={id:'agenda-v4',estado:'Em atendimento',versao:1,cpf:'00000000023',unidade:'ESFSB Cosmos'};
      _sb={from(table){
        let payload,update;
        const query={select(){return query;},eq(){return query;},gte(){return query;},lt(){return query;},order(){return query;},
          range(){return Promise.resolve({data:[{id:'vaga-v4',inicio:'2099-01-01T12:00:00.000Z',profissional:'Enfermeira fictícia',agenda_ubs:[]} ]});},
          insert(values){payload=values;return query;},
          update(values){update=values;return query;},
          async maybeSingle(){
            if(table!=='agenda_ubs')return {error:{message:'Operação fora da fixture'}};
            if(payload){
              if(!window.permitirRetornoV4)return {error:{message:'Falha fictícia'}};
              registrosV4.push(payload);return {data:payload};
            }
            if(update){atualizacoesV4.push(update);Object.assign(exemploNaAgenda,update);}
            return {data:exemploNaAgenda};
          }};
        return query;
      }};
    });
    const tab=name=>page.getByRole('tab',{name,exact:true});
    await page.locator('#pna-queixas').fill('Gestante apresentou sangramento há uma hora.');
    const alert=page.locator('#pg-pn-abertura .ux-patient-alert');
    await alert.waitFor();
    assert.match(await alert.textContent(),/Sangramento gestacional registrado/);
    await page.waitForFunction(()=>!/trimestre · 2026|4ª edição/.test(document.getElementById('pna-protocolo-atual').textContent));
    await tab('Objetivo').click();
    await alert.waitFor();
    for(const [width,height] of [[1366,768],[1366,900],[1920,1080],[390,844]]){
      await page.setViewportSize({width,height});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    }
    const out=process.env.ESF_V4_SCREENSHOTS;
    if(out){fs.mkdirSync(out,{recursive:true});await page.screenshot({path:path.join(out,'alerta-obstetrico.png')});}
    await tab('Subjetivo').click();
    await page.locator('#pna-queixas').fill('');
    await page.waitForFunction(()=>/trimestre · 2026/.test(document.getElementById('pna-protocolo-atual').textContent));
    assert.doesNotMatch(await page.locator('#pna-protocolo-atual').textContent(),/4ª edição/);
    await page.locator('#quick-actions .ux-action-menu:not(.ux-copy-menu) summary').click();
    await page.getByRole('button',{name:'Agendar retorno',exact:true}).click();
    assert.equal(await tab('Planejamento').getAttribute('aria-selected'),'true');
    const retorno=page.locator('.pg.on .retorno-agenda');
    await retorno.getByLabel('Horário disponível').selectOption('vaga-v4');
    await retorno.getByLabel('Motivo do retorno').fill('Revisar exames e evolução');
    await retorno.getByRole('button',{name:'Confirmar retorno'}).click();
    await retorno.getByText(/Retorno sem confirmação/).waitFor();
    assert.deepEqual(await page.evaluate(()=>AgendaClinica.retornoSoap('pna')),[]);
    await page.evaluate(()=>{window.permitirRetornoV4=true;});
    await retorno.getByRole('button',{name:'Confirmar retorno'}).click();
    await retorno.getByText(/Retorno agendado em/).waitFor();
    if(out){
      await page.setViewportSize({width:1366,height:900});
      await retorno.evaluate(painel=>painel.scrollIntoView({block:'center'}));
      await page.screenshot({path:path.join(out,'retorno-no-planejamento.png')});
    }
    const agenda=await page.evaluate(()=>{
      document.getElementById('pna-soap-p').value='P: Revisada a evolução.';
      SOAPEtapas.syncRecord('pna');
      return {registro:registrosV4[0],soap:textoSoapAtual(false)};
    });
    assert.equal(agenda.registro.cpf,'00000000023');
    assert.equal(agenda.registro.horario_id,'vaga-v4');
    assert.match(agenda.registro.motivo,/^Retorno · Consulta PN/);
    assert.match(agenda.soap,/Retorno agendado.*Enfermeira fictícia/);
    assert.doesNotMatch(agenda.soap,/\[Retorno na agenda\]/);
    console.log('PASS Retorno sem sair do Planejamento, com vaga confirmada e registro no SOAP somente após resposta positiva');

    await page.evaluate(()=>{
      const link={id:'agenda-v4',cpf:'00000000023',paciente_id:'',unidade:'ESFSB Cosmos',medidas:{}};
      const store=document.getElementById('pna-triagem-agenda');store.value=JSON.stringify(link);
      const item={id:'registro-v4',user_id:CURRENT_AUTH_USER_ID,unidade:'ESFSB Cosmos',tipo:'Abertura PN',dados:{'pna-triagem-agenda':store.value},synced:false};
      localStorage.setItem(chaveAtendimentosAtual(),JSON.stringify([item]));ESFUsability.onSaved('pna',item.id);
      window.sincronizarAtendimentosPendentes=async()=>{};
    });
    const finish=page.getByRole('button',{name:'Finalizar na agenda',exact:true});
    await finish.click();
    await page.getByText(/Agenda ainda em aberto/).waitFor();
    assert.deepEqual(await page.evaluate(()=>atualizacoesV4),[]);
    await page.evaluate(()=>{
      localStorage.setItem(chaveAtendimentosAtual(),JSON.stringify(carregarAtendimentos().map(a=>({...a,synced:true}))));
    });
    await finish.click();
    await page.getByText(/Atendimento finalizado na agenda/).waitFor();
    assert.deepEqual(await page.evaluate(()=>atualizacoesV4),[{estado:'Concluído'}]);
    assert.deepEqual(errors,[]);
    console.log('PASS Finalização só muda a agenda após confirmação do registro clínico e volta à agenda');
  }finally{await browser?.close();server.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
