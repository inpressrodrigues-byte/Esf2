const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),vm=require('node:vm');
const {chromium}=process.env.ESF_PLAYWRIGHT_PATH?require(process.env.ESF_PLAYWRIGHT_PATH):require('playwright');
const root=path.resolve(__dirname,'..'),results=[],errors=[];
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
for(const [i,m] of [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].entries())if(m[1].trim())new vm.Script(m[1],{filename:'inline-'+i});
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+(req.url==='/'?'/index.html':req.url.split('?')[0]));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();try{res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}});
const success={apiVersion:2,requestId:'synthetic-request',data:{soap:'DESCRIÇÃO DA CONSULTA\nTeste fictício\nS: Registro fictício.\nO: Não avaliado.\nA: Teste técnico.\nP: Revisar.',modelo:'gemini-2.5-flash',modoTeste:true,bloqueado:false}};
let browser;
async function main(){try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,...(process.env.ESF_BROWSER_CHANNEL==='chromium'?{}:{channel:process.env.ESF_BROWSER_CHANNEL||'msedge'})});
 const context=await browser.newContext();await context.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.dismiss());await page.goto(base);await page.waitForTimeout(1300);
 await page.evaluate(()=>{
  _SB_URL='https://dddddddddddddddddddd.supabase.co';_SB_KEY='sb_publishable_chave_sintetica_ia';
  CURRENT_AUTH_USER_ID='synthetic-user';CURRENT_USER_PROFILE={nome:'Profissional Fictício',cargo:'Enfermeiro'};PERMISSOES_ATUAIS={...PERMISSOES_PADRAO,ver_admin:true,usar_ia_soap:true};window.MODO_OFFLINE=false;
  window.makeSession=()=>({data:{session:{user:{id:CURRENT_AUTH_USER_ID},access_token:'synthetic-token'}}});_sb={auth:{getSession:async()=>makeSession()}};
  document.getElementById('auth-screen').classList.remove('visible');document.querySelectorAll('.edit-modal.open').forEach(e=>e.remove());
  document.getElementById('admin-screen').classList.add('visible');adminTab(null,'ia-soap');
 });
 const check=async(name,fn)=>{await fn();results.push({name,passed:true});console.log('PASS '+name);};
 const mock=async(data,status=200,delay=0)=>page.evaluate(({data,status,delay})=>{window.sent=[];window.fetch=async(url,options)=>{sent.push({url,headers:options.headers,body:JSON.parse(options.body)});if(delay)await new Promise(resolve=>setTimeout(resolve,delay));return new Response(JSON.stringify(data),{status});};},{data,status,delay});
 await check('Configuração antiga perde chave e URL, e o cliente usa somente a função fixa',async()=>{
  await mock(success);
  const state=await page.evaluate(async()=>{
   localStorage.setItem(AI_SOAP_CONFIG_KEY,JSON.stringify({enabled:false,apiKey:'apenas-ficticia',endpoint:'https://provedor.invalid',extra:'preferência fictícia'}));
   const config=lerConfigAISoap();
   const stored=JSON.parse(localStorage.getItem(AI_SOAP_CONFIG_KEY));
   let rejected=false;
   try{await chamarIASoap({endpoint:'https://provedor.invalid'},{tipoAcao:'testar_conexao'});}catch{rejected=true;}
   localStorage.removeItem(AI_SOAP_CONFIG_KEY);preencherAdminAISoap();
   return {enabled:config.enabled,endpoint:config.endpoint,stored,rejected,calls:sent.length,field:!!document.querySelector('#admin-sec-ia-soap input[type=password]')};
  });
  assert.equal(state.enabled,false);assert.match(state.endpoint,/\/functions\/v1\/clever-processor$/);
  assert.deepEqual(state.stored,{enabled:false});assert.equal(state.rejected,true);assert.equal(state.calls,0);assert.equal(state.field,false);
 });
 await check('Botão real envia sessão e exemplo fictício; mostra resposta Gemini',async()=>{
  await mock(success);await page.getByRole('button',{name:'Testar conexão',exact:true}).click();await page.waitForFunction(()=>document.getElementById('ai-soap-status').textContent.includes('Teste de geração concluído'));
  const r=await page.evaluate(()=>({sent:sent[0],status:document.getElementById('ai-soap-status').textContent}));assert.equal(r.sent.headers.Authorization,'Bearer synthetic-token');assert.ok(r.sent.headers.apikey);assert.equal(r.sent.body.tipoAcao,'testar_conexao');assert.match(r.sent.body.dadosConsulta.soapLocal,/fictício/);assert.match(r.status,/gemini-2.5-flash/);
 });
 await check('HTTP 200 com erro é falha, sem sucesso falso',async()=>{await mock({erro:'Controle não instalado'});await page.evaluate(()=>testarConfigAISoap());assert.match(await page.locator('#ai-soap-status').textContent(),/Controle não instalado/);});
 await check('401, 403, 429 e 504 têm mensagens distintas',async()=>{for(const [status,match]of [[401,/Sessão/],[403,/não autorizou/],[429,/Limite/],[504,/tempo/]]){await mock({erro:'Falha fictícia'},status);await page.evaluate(()=>testarConfigAISoap());assert.match(await page.locator('#ai-soap-status').textContent(),match);}});
 await check('403 identifica permissão de perfil e mantém código e identificador no diagnóstico',async()=>{
  await mock({erro:'Sem permissão',codigo:'IA_NOT_ALLOWED',requestId:'synthetic-403'},403);await page.evaluate(()=>testarConfigAISoap());
  const status=await page.locator('#ai-soap-status').textContent();assert.match(status,/perfil não tem permissão/);assert.doesNotMatch(status,/endereço/);assert.match(status,/synthetic-403/);
  const diagnostic=await page.evaluate(()=>ULTIMO_DIAGNOSTICO_IA);assert.equal(diagnostic.codigo,'IA_NOT_ALLOWED');assert.equal(diagnostic.requestId,'synthetic-403');
 });
 await check('Proprietário usa permissão real do perfil, inclusive recusa e falha de leitura',async()=>{
  const r=await page.evaluate(async()=>{
   const out=[];for(const result of [{data:null},{data:{permissoes:{usar_ia_soap:false}}},{data:{permissoes:{usar_ia_soap:'true'}}},{data:{permissoes:{usar_ia_soap:true}}},{data:{permissoes:{ver_admin:true}}},{error:{message:'Falha fictícia'}}]){
    _sb.from=()=>({select:()=>({eq:()=>({maybeSingle:async()=>result})})});
    await carregarPermissoesUsuario({id:CURRENT_AUTH_USER_ID,email:'inpress.rodrigues@gmail.com'});
    out.push({ia:temPermissao('usar_ia_soap'),admin:temPermissao('ver_admin')});
   }return out;
  });assert.deepEqual(r.map(x=>x.ia),[false,false,false,true,true,false]);assert.ok(r.every(x=>x.admin));
 });
 await check('Resposta de permissão da sessão anterior não libera IA para outra conta',async()=>{
  const r=await page.evaluate(async()=>{
   let resolve;const pending=new Promise(r=>resolve=r);_sb.from=()=>({select:()=>({eq:()=>({maybeSingle:()=>pending})})});
   const read=carregarPermissoesUsuario({id:CURRENT_AUTH_USER_ID,email:'conta@example.test'});CURRENT_AUTH_USER_ID='other-user';
   resolve({data:{permissoes:{usar_ia_soap:true}}});await read;const allowed=temPermissao('usar_ia_soap');
   CURRENT_AUTH_USER_ID='synthetic-user';PERMISSOES_ATUAIS={...PERMISSOES_PADRAO,ver_admin:true,usar_ia_soap:true};return allowed;
  });assert.equal(r,false);
 });
 await check('Sessão ausente, offline ou de outro usuário não envia requisição',async()=>{
  await mock(success);const errors=await page.evaluate(async()=>{const cfg={endpoint:endpointAISoapPadrao()},out=[];for(const setup of [()=>{window.MODO_OFFLINE=true;},()=>{window.MODO_OFFLINE=false;_sb.auth.getSession=async()=>({data:{session:null}});},()=>{_sb.auth.getSession=async()=>({data:{session:{access_token:'synthetic',user:{id:'other'}}}});}]){setup();try{await chamarIASoap(cfg,{tipoAcao:'testar_conexao'});}catch(e){out.push(e.message);}}_sb.auth.getSession=async()=>makeSession();return{errors:out,calls:sent.length};});assert.equal(errors.errors.length,3);assert.equal(errors.calls,0);
 });
 await check('Endpoint de outro projeto não recebe sessão',async()=>{await mock(success);const r=await page.evaluate(async()=>{try{await chamarIASoap({endpoint:'https://other.supabase.co/functions/v1/test'},{tipoAcao:'testar_conexao'});}catch(e){return{error:e.message,calls:sent.length};}});assert.match(r.error,/função oficial/);assert.equal(r.calls,0);});
 await check('Prazo também cobre corpo da resposta que nunca termina',async()=>{
  const r=await page.evaluate(async()=>{const timer=window.setTimeout;window.setTimeout=(fn,ms,...args)=>timer(fn,ms===45000?25:ms,...args);let aborted=false;window.fetch=async(url,options)=>{options.signal.addEventListener('abort',()=>aborted=true);return{ok:true,status:200,json:()=>new Promise(()=>{})};};try{await chamarIASoap({endpoint:endpointAISoapPadrao()},{tipoAcao:'testar_conexao'});}catch(e){return{name:e.name,aborted,message:explicarFalhaAISoap(e)};}finally{window.setTimeout=timer;}});assert.equal(r.name,'TimeoutError');assert.equal(r.aborted,true);assert.match(r.message,/Tempo de resposta/);
 });
 await page.evaluate(()=>{
  fecharAdmin();aplicarPermissoesInterface();go('pn-abertura');const ids=SOAP_IDS_MODULO[prefixoPaginaAtual()];for(const [key,id]of Object.entries(ids))if(document.getElementById(id))document.getElementById(id).value=key.toUpperCase()+': Texto fictício para teste.';
  localStorage.removeItem(AI_SOAP_CONFIG_KEY);window.localBefore=obterSOAPLocalAtual();
 });
 await check('Primeiro acesso autorizado permite gerar pela etapa SOAP e respeita desativação explícita',async()=>{
  assert.equal(await page.evaluate(()=>lerConfigAISoap().enabled),true);
  await page.locator('#ux-primary').click();
  const button=page.getByRole('button',{name:'Gerar SOAP com IA',exact:true});
  assert.equal(await button.isVisible(),true);
  await page.evaluate(()=>localStorage.setItem(AI_SOAP_CONFIG_KEY,JSON.stringify({enabled:false})));
  await mock(success);await button.click();assert.equal(await page.evaluate(()=>sent.length),0);
  await page.evaluate(()=>localStorage.removeItem(AI_SOAP_CONFIG_KEY));
  await mock({...success,data:{...success.data,modoTeste:false}},200,850);await button.click();
  await page.locator('#ia-soap-compare').waitFor();assert.equal(await page.evaluate(()=>sent.length),1);
  await page.getByRole('button',{name:'Manter local'}).click();
 });
 await check('Gerar SOAP usa transporte autenticado e aguarda revisão antes de aplicar',async()=>{
  await mock({...success,data:{...success.data,modoTeste:false}});await page.evaluate(()=>gerarSoapPorIA());const r=await page.evaluate(()=>({sent:sent[0],local:obterSOAPLocalAtual(),before:localBefore,compare:!!document.getElementById('ia-soap-compare')}));assert.equal(r.sent.body.tipoAcao,'gerar_soap');assert.deepEqual(Object.keys(r.sent.body.dadosConsulta),['soapLocal']);assert.equal(r.sent.headers.Authorization,'Bearer synthetic-token');assert.equal(r.local,r.before);assert.ok(r.compare);
 });
 await check('Troca de usuário impede aplicar a resposta da sessão anterior',async()=>{await page.evaluate(()=>{CURRENT_AUTH_USER_ID='other-user';aplicarSOAPIARevisado('pn');});assert.equal(await page.evaluate(()=>obterSOAPLocalAtual()),await page.evaluate(()=>localBefore));await page.evaluate(()=>{CURRENT_AUTH_USER_ID='synthetic-user';document.getElementById('ia-soap-compare')?.remove();});});
 await check('Mudança de paciente, avaliação ou SOAP invalida aplicação e cópia da IA',async()=>{
  for(const id of ['pna-nome','pna-queixas','pna-s']){
   await mock({...success,data:{...success.data,modoTeste:false}});await page.evaluate(()=>gerarSoapPorIA());assert.equal(await page.locator('#ia-soap-compare').count(),1);
   const r=await page.evaluate(id=>{const el=document.getElementById(id),old=el.value;el.value+=' Alteração fictícia';const before=obterSOAPLocalAtual();const copy=window.copiarTextoSeguro;let copies=0;window.copiarTextoSeguro=()=>copies++;try{aplicarSOAPIARevisado(prefixoPaginaAtual());copiarSOAPIARevisado();return{before,after:obterSOAPLocalAtual(),copies};}finally{el.value=old;window.copiarTextoSeguro=copy;document.getElementById('ia-soap-compare')?.remove();}},id);
   assert.equal(r.after,r.before);assert.equal(r.copies,0);
  }
 });
 await check('Resposta em andamento é descartada se a consulta mudar',async()=>{
  const r=await page.evaluate(async response=>{let release;window.fetch=()=>new Promise(r=>release=r);const before=obterSOAPLocalAtual();const task=gerarSoapPorIA();while(!release)await new Promise(r=>setTimeout(r,10));const el=document.getElementById('pna-nome'),old=el.value;el.value='Outra paciente fictícia';release(new Response(JSON.stringify(response),{status:200}));await task;el.value=old;return{before,after:obterSOAPLocalAtual(),compare:!!document.getElementById('ia-soap-compare')};},{...success,data:{...success.data,modoTeste:false}});
  assert.equal(r.after,r.before);assert.equal(r.compare,false);
 });
 await check('Consulta inalterada aplica todas as seções; formatos em linha e com título preservam conteúdo',async()=>{await mock({...success,data:{...success.data,modoTeste:false}});await page.evaluate(()=>gerarSoapPorIA());const r=await page.evaluate(()=>{aplicarSOAPIARevisado(prefixoPaginaAtual());const after=obterSOAPLocalAtual();for(const [key,id]of Object.entries(SOAP_IDS_MODULO[prefixoPaginaAtual()]))document.getElementById(id).value=key.toUpperCase()+': Texto fictício para teste.';return after;});for(const text of ['Registro fictício','Não avaliado','Teste técnico','Revisar'])assert.ok(r.includes(text),text);assert.equal(await page.locator('#ia-soap-compare').count(),0);
  for(const text of ['S:\nRelato\nO:\nExame\nA:\nAvaliação\nP:\nPlano','S — SUBJETIVO\nRelato\nO — OBJETIVO\nExame\nA — AVALIAÇÃO\nAvaliação\nP — PLANO\nPlano']){assert.deepEqual(await page.evaluate(t=>extrairSoapTextoIA(t),text),{descricao:'',s:'Relato',o:'Exame',a:'Avaliação',p:'Plano'});}
 });
 await check('Resposta incompleta não apaga seções do SOAP local',async()=>{for(const soap of ['S: Apenas relato','S: Relato\nO: Exame\nA:\nP: Plano']){await mock({...success,data:{...success.data,soap,modoTeste:false}});await page.evaluate(()=>gerarSoapPorIA());const r=await page.evaluate(()=>{const before=obterSOAPLocalAtual();aplicarSOAPIARevisado(prefixoPaginaAtual());return{before,after:obterSOAPLocalAtual(),compare:!!document.getElementById('ia-soap-compare')};});assert.equal(r.after,r.before);assert.equal(r.compare,true);await page.evaluate(()=>document.getElementById('ia-soap-compare')?.remove());}});
 await check('Bloqueio do servidor e erro de cota preservam o SOAP local',async()=>{for(const response of [{...success,data:{...success.data,bloqueado:true,pendencias:['Dados insuficientes']}},{erro:'Cota indisponível'}]){await mock(response);await page.evaluate(()=>gerarSoapPorIA());assert.equal(await page.evaluate(()=>obterSOAPLocalAtual()),await page.evaluate(()=>localBefore));assert.equal(await page.locator('#ia-soap-compare').count(),0);}});
 await check('Saúde da Mulher gera o SOAP local do atendimento e abre a revisão pela IA',async()=>{
  await page.locator('[data-ux-page="saude-mulher"]').click();
  await page.evaluate(()=>{document.getElementById('smu-queixa-principal').value='Consulta fictícia sobre planejamento reprodutivo';});
  await page.locator('#ux-primary').click();
  await mock({...success,data:{...success.data,modoTeste:false}});
  await page.getByRole('button',{name:'Gerar SOAP com IA',exact:true}).click();
  await page.locator('#ia-soap-compare').waitFor();assert.match(await page.evaluate(()=>sent[0].body.dadosConsulta.soapLocal),/planejamento reprodutivo/);
  await page.getByRole('button',{name:'Aplicar SOAP IA revisado'}).click();
  assert.match(await page.locator('#smu-p').inputValue(),/Revisar/);
 });
 await check('Nenhuma exceção JavaScript nos percursos testados',async()=>assert.deepEqual(errors,[]));
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));fs.mkdirSync(path.join(root,'test-results'),{recursive:true});fs.writeFileSync(path.join(root,'test-results/api-browser.json'),JSON.stringify({time:new Date().toISOString(),environment:'Dados fictícios, serviços simulados e rede externa bloqueada',tests:results,pageErrors:errors},null,2));}console.log(results.length+'/'+results.length+' grupos aprovados');}
main().catch(e=>{console.error(e);process.exitCode=1;});
