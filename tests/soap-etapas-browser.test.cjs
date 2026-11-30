const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require(process.env.ESF_PLAYWRIGHT_PATH || 'playwright');

const root = path.resolve(__dirname, '..');
const mime = {'.html':'text/html','.js':'application/javascript','.json':'application/json','.css':'text/css','.webp':'image/webp'};
const server = http.createServer((req,res) => {
  const url = new URL(req.url, 'http://localhost');
  const file = path.resolve(root, '.'+(url.pathname==='/'?'/index.html':url.pathname));
  if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
  fs.readFile(file,(err,data)=>{
    if(err)return res.writeHead(404).end();
    res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
    res.end(data);
  });
});

async function test(){
  let browser;
  try{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const base=process.env.ESF_TEST_URL||'http://127.0.0.1:'+server.address().port;
    browser=await chromium.launch({channel:process.env.ESF_BROWSER_CHANNEL||'chrome',headless:true});
    const page=await browser.newPage({viewport:{width:1366,height:900},serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',route=>route.request().method()==='GET'&&new URL(route.request().url()).origin===base?route.continue():route.abort());
    await page.goto(base,{waitUntil:'domcontentloaded',timeout:60000});
    await page.waitForSelector('#pna-stage-p',{state:'attached'});
    await page.evaluate(()=>{
      CURRENT_AUTH_USER_ID='teste-etapas-soap';
      CURRENT_USER_PROFILE={nome:'Profissional fictício',unidade:'ESFSB Cosmos',cargo:'Enfermeira'};
      PERMISSOES_ATUAIS={...PERMISSOES_PADRAO,ver_historico:true};
      _sb=null;
      document.getElementById('auth-screen').classList.remove('visible');
      go('pn-abertura');
      restaurarDadosModulo('pna',{'pna-nome':'Paciente fictícia','pna-cpf':'00000000023','pna-dum':'2026-01-01','pna-data':'2026-03-01'});
    });
    const tab=name=>page.getByRole('tab',{name,exact:true});
    const stepLabels=await page.getByRole('tablist',{name:'Etapas do SOAP'}).getByRole('tab').allTextContents();
    assert.deepEqual(stepLabels,['Subjetivo','Objetivo','Avaliação','Planejamento']);
    for(const id of ['pna-nome','pna-dum','pna-ig','pna-dpp','pna-queixas'])assert.equal(await page.locator('#'+id).isVisible(),true,id);
    assert.equal(await page.locator('#pna-pa').isVisible(),false);
    assert.equal(await page.locator('#pna-4').isVisible(),false);
    await page.locator('#pna-queixas').fill('Náuseas');
    await page.locator('#pna-protocolo-atual').getByText(/Avaliação e cuidados/).filter({visible:true}).first().waitFor();
    await tab('Objetivo').click();
    assert.equal(await page.locator('#pna-4').isVisible(),true);
    assert.equal(await page.locator('#pna-tr').isVisible(),true);
    assert.equal(await page.locator('#pna-dum').isVisible(),false);
    assert.equal(await page.locator('#pna-pa').isVisible(),true);
    await tab('Objetivo').press('ArrowRight');
    assert.equal(await tab('Avaliação').getAttribute('aria-selected'),'true');
    assert.equal(await page.locator('#pna-pn26-risk-result').isVisible(),true);
    await page.getByRole('textbox',{name:'Buscar CIAP-2'}).fill('DM');
    await page.getByRole('button',{name:/^T90 —/}).click();
    await page.locator('#pna-manual-avaliacao').fill('Avaliação clínica registrada para teste.');
    await tab('Planejamento').click();
    const action=page.getByRole('checkbox',{name:/^Orientar refeições fracionadas/});
    await action.waitFor();
    assert.equal(await action.getAttribute('aria-checked'),'false');
    await action.click();
    await page.locator('#pna-manual-conduta').fill('Retorno pactuado para conferência.');
    assert.equal(await page.locator('#pna-6').isVisible(),false);
    await page.locator('#ux-primary').click();
    assert.equal(await page.locator('#pna-6').isVisible(),true);
    const subjective=await page.inputValue('#pna-s'),objective=await page.inputValue('#pna-o');
    assert.match(subjective,/DUM/);
    assert.match(subjective,/DPP/);
    assert.doesNotMatch(objective,/\b(DUM|DPP)\b/);
    const assessment=await page.inputValue('#pna-a-soap'),plan=await page.inputValue('#pna-soap-p');
    assert.match(assessment,/T90 — .*Diabetes/i);
    assert.match(assessment,/Avaliação clínica registrada para teste/);
    assert.match(plan,/Orientar refeições fracionadas/);
    assert.match(plan,/Retorno pactuado para conferência/);
    assert.doesNotMatch(plan,/Orientar sobre sinais de alerta na gestação:/);
    await page.evaluate(()=>{
      const data=coletarDadosModulo('pna');
      restaurarDadosModulo('pna',data);
    });
    await tab('Planejamento').click();
    assert.equal(await action.getAttribute('aria-checked'),'true');
    await action.click();
    assert.equal(await action.getAttribute('aria-checked'),'false');
    assert.doesNotMatch(await page.inputValue('#pna-soap-p'),/Orientar refeições fracionadas/);
    await page.locator('#pna-manual-conduta').fill('Plano revisto após o atendimento.');
    assert.match(await page.inputValue('#pna-soap-p'),/Plano revisto após o atendimento/);
    assert.doesNotMatch(await page.inputValue('#pna-soap-p'),/Retorno pactuado para conferência/);

    const planoManual=page.locator('#pna-soap-p');
    if(!await planoManual.isVisible())await page.locator('#ux-primary').click();
    await planoManual.fill('P: Plano manual fictício que precisa ser preservado.');
    page.once('dialog',dialog=>dialog.dismiss());
    await page.evaluate(()=>quickGerarSoap());
    assert.match(await planoManual.inputValue(),/Plano manual fictício/);
    const copy=await page.evaluate(()=>{
      document.getElementById('pna-manual-conduta').value='Orientação adicional fictícia.';
      SOAPEtapas.syncRecord('pna');
      return {interno:val('pna-soap-p'),texto:textoSoapAtual(false)};
    });
    assert.match(copy.interno,/\[Plano em texto livre\]/);
    assert.match(copy.texto,/Plano manual fictício[\s\S]*Orientação adicional fictícia/);
    assert.doesNotMatch(copy.texto,/\[Plano em texto livre\]|\[Fim:/);
    page.once('dialog',dialog=>dialog.accept());
    await page.evaluate(()=>quickGerarSoap());
    assert.doesNotMatch(await planoManual.inputValue(),/Plano manual fictício/);
    console.log('PASS Regeneração pede confirmação para texto manual e exportação omite marcadores internos');

    for(const route of ['pn-consulta','puericultura','preventivo','idoso','saude-mental','saude-mulher','consulta-geral','hiperdia','feridas','puerperio','ist','visita-domiciliar']){
      await page.evaluate(id=>go(id),route);
      assert.equal(await page.getByRole('tablist',{name:'Etapas do SOAP'}).getByRole('tab').count(),4);
      for(const name of stepLabels){
        await tab(name).click();
        assert.equal(await tab(name).getAttribute('aria-selected'),'true');
      }
    }
    for(const [width,height] of [[1366,768],[1366,900],[1920,1080],[360,800]]){
      await page.setViewportSize({width,height});
      for(const route of ['agenda','pn-abertura','consulta-geral','puericultura','hiperdia']){
        await page.evaluate(id=>go(id),route);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,route+' em '+width+'x'+height);
      }
    }
    assert.deepEqual(errors,[]);
    console.log('PASS SOAP em quatro guias; pré-natal, CIAP-2, registro e restauração das orientações, 13 módulos e tela móvel');
  }finally{
    await browser?.close();
    server.close();
  }
}
test().catch(error=>{console.error(error);process.exitCode=1;});
