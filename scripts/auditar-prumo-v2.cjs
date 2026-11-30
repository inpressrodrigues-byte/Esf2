const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require(process.env.ESF_PLAYWRIGHT_PATH||'playwright');

const before=process.argv[2];
const after=process.argv[3];
const output=process.argv[4];
if(!before||!after||!output)throw Error('Informe as pastas antes/depois e o caminho do relatório JSON.');

const cases=[
  ['Abertura de pré-natal','pna','pn-abertura',{'dum':'2026-09-01','data':'2026-11-28','g':'1','p':'0','a':'0'}],
  ['Retorno de pré-natal','pnc','pn-consulta',{'dum':'2026-07-10','data':'2026-11-28','pa':'118/76','bcf':'145'}],
  ['Alarme obstétrico','pnc','pn-consulta',{'dum':'2026-05-10','data':'2026-11-28','pa':'168/112','queixas':'Cefaleia e sangramento vaginal','sang-atual':'Sim'}],
  ['Recém-nascido','pu','puericultura',{'nasc':'2026-11-25','data':'2026-11-28','ig':'39','sexo':'Menino','peso':'3.4','alt':'50','pc':'34','posicao-medida':'L'}],
  ['Puericultura de prematuro','pu','puericultura',{'nasc':'2026-01-01','data':'2026-11-28','ig':'32','ig-dias':'3','sexo':'Menina','peso':'7.6','alt':'69.1','pc':'43','posicao-medida':'L'}],
  ['Preventivo citopatológico','prev','preventivo',{'mat':'Material vaginal','conduta':'Outra conduta (especificar abaixo)','encam':'Retorno após o laudo.'}],
  ['Testes rápidos','ist','ist',{'motivo':'Rastreamento fictício','tr-p-sif-res':'REAGENTE','conduta':'Aconselhamento documentado.'}],
  ['Saúde mental','sm','saude-mental',{'queixa':'Ansiedade referida','ev-crise':{checked:true,value:'on'}}],
  ['Idoso com IVCF-20','id','idoso',{'nasc':'1950-02-28','data':'2026-11-28'}],
  ['Visita domiciliar','vd','visita-domiciliar',{'motivo':'Rotina / acompanhamento','queixa':'Solicita avaliação de mobilidade','pa':'126/76'}],
  ['Acompanhamento de hipertensão','hip','hiperdia',{'diagnostico':'Hipertensão registrada','pa-atual':'148/88','conduta':'Revisão do diário de pressão.'}],
  ['Acompanhamento de diabetes','hip','hiperdia',{'diagnostico':'Diabetes tipo 2 registrado','glicemia':'140','conduta':'Revisão do diário glicêmico.'}],
  ['Avaliação de ferida','fer','feridas',{'local':'Perna direita','comprimento':'2','largura':'1.5','conduta':'Curativo documentado.'}],
  ['Puerpério','puerp','puerperio',{'motivo':'Seguimento puerperal','retorno':'Data pactuada em consulta','conduta':'Avaliação das condições referidas.'}],
  ['Ficha SINAN','sinan','sinan',{}],
  ['Pré-natal com procedimentos','pna','pn-abertura',{'dum':'2026-08-15','data':'2026-11-28','pa':'114/72','vac-ref':'Carteira apresentada para revisão','manual-conduta':'Retorno e orientações registrados.'}]
];

function serverFor(root){
  return http.createServer((req,res)=>{
    const route=new URL(req.url,'http://local.test').pathname;
    const file=path.resolve(root,'.'+(route==='/'?'/index.html':route));
    if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
    const type={'.js':'application/javascript','.cjs':'application/javascript','.json':'application/json','.css':'text/css','.html':'text/html','.png':'image/png','.webp':'image/webp','.pdf':'application/pdf'}[path.extname(file)];
    fs.readFile(file,(error,data)=>{
      if(error)return res.writeHead(404).end();
      res.writeHead(200,{'content-type':type||'application/octet-stream'}).end(data);
    });
  });
}
async function measure(browser,root){
  const server=serverFor(path.resolve(root)),context=await browser.newContext({timezoneId:'America/Sao_Paulo'});
  try{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const base='http://127.0.0.1:'+server.address().port;
    await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
    const page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base,{waitUntil:'load'});
    await page.waitForSelector('#ger-stage-p',{state:'attached'});
    const domReady=await page.evaluate(()=>performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd);
    await page.evaluate(()=>{
      CURRENT_AUTH_USER_ID='qa-comparacao-ficticia';
      CURRENT_USER_PROFILE={nome:'Profissional fictícia',unidade:'ESFSB Cosmos',cargo:'Enfermeira'};
      PERMISSOES_ATUAIS={...PERMISSOES_PADRAO,ver_historico:true,gerar_documentos:true};
      _sb=null;
      document.getElementById('auth-screen').classList.remove('visible');
      window.qaClicks=0;
      document.addEventListener('click',()=>window.qaClicks++,true);
    });
    const results=[];
    for(const [name,p,route,fixture] of cases){
      const row=await page.evaluate(({name,p,route,fixture})=>{
        const started=performance.now(),before=qaClicks;
        go(route);
        if(p==='sinan'){
          document.getElementById('sinan-ficha-modelo').value='sifilis-adquirida';
          sinanAplicarFichaSelecionada();
          for(const [key,value] of Object.entries({'nome':'Pessoa fictícia','data-notif':'2026-11-28','data-diagnostico':'2026-11-28','nasc':'1990-01-01'}))sinanSet('sinan-'+key,value);
          return {name,manualFixture:4,clicks:qaClicks-before,setupMs:performance.now()-started,soapMs:null,kind:'preenchimento parcial da ficha'};
        }
        const values=Object.fromEntries(Object.entries({nome:'Paciente fictício',cpf:'00000000023',...fixture}).map(([key,v])=>[p+'-'+key,v]));
        const fields=Object.keys(values).filter(id=>document.getElementById(id));
        restaurarDadosModulo(p,values);
        const setupMs=performance.now()-started,generation=performance.now();
        quickGerarSoap();
        const soapMs=performance.now()-generation;
        const soap=textoSoapAtual(false),ids=SOAP_IDS_MODULO[p];
        const length=Object.fromEntries(Object.entries(ids).map(([key,id])=>[key,document.getElementById(id)?.value.trim().length||0]));
        return {name,manualFixture:fields.length,clicks:qaClicks-before,setupMs,soapMs,length,
          kind:'geração de SOAP com formulário carregado',
          flags:{soap:!!soap,planPactuado:/foi pactuado plano de cuidado/i.test(document.getElementById(ids.p)?.value||''),
            protocolosNoPlano:/CONDUTAS PROTOCOLARES ACIONADAS/i.test(document.getElementById(ids.p)?.value||''),
            riscoGrave:/faixa grave|avaliação imediata|urgênc/i.test(soap),avaliacaoNaoRegistrada:/não avaliado/i.test(soap)}};
      },{name,p,route,fixture});
      results.push(row);
    }
    assert.equal(results.length,16);
    assert.deepEqual(errors,[]);
    return {root,domReady,results};
  }finally{
    await context.close();server.close();
  }
}
(async()=>{
  const browser=await chromium.launch({headless:true,channel:process.env.ESF_BROWSER_CHANNEL||'chrome'});
  try{
    const result={before:await measure(browser,before),after:await measure(browser,after)};
    fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n');
    console.log('16 percursos executados em cada revisão. Evidência: '+output);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
