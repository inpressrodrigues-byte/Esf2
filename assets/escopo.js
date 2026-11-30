/* Limpeza de tela e gestão de vínculo. A autorização efetiva permanece na RLS. */
(()=>{
 'use strict';
 let anterior='';
 const confirmados=new Map();
 function confirmarCopias(chave,registros,pendentes=''){
  if(!registros.length||!CURRENT_AUTH_USER_ID)return;
  const cache=confirmados.get(chave)||{linhas:new Map(),pendentes};
  for(const [id,registro] of registros)cache.linhas.set(id,JSON.stringify(registro));
  confirmados.set(chave,cache);
 }
 function limparCopiasConfirmadas(){
  for(const [chave,{linhas,pendentes}] of confirmados){
   try{
    const dados=JSON.parse(localStorage.getItem(chave)||'null');
    if(!dados)continue;
    const fila=new Set(pendentes?JSON.parse(localStorage.getItem(pendentes)||'[]'):[]);
    const manter=(id,registro)=>fila.has(id)||linhas.get(id)!==JSON.stringify(registro);
    const restantes=Array.isArray(dados)
      ?dados.filter(registro=>manter(registro?.id,registro))
      :Object.fromEntries(Object.entries(dados).filter(([id,registro])=>manter(id,registro)));
    if(Object.keys(restantes).length) localStorage.setItem(chave,JSON.stringify(restantes));
    else localStorage.removeItem(chave);
   }catch{}
  }
  confirmados.clear();
 }
 function atualizar(){
  const atual=escopoDadosClinicos().chave;
  if(anterior&&anterior!==atual){
   limparCopiasConfirmadas();
   window.EquipeAPS?.limpar();
   for(const key of ['terr-familias-resumo','ba-acompanhados','ba-tbody','terr-kpis','ba-kpis'])document.getElementById(key)?.replaceChildren();
   for(const cfg of Object.values(MODULOS_ATENDIMENTO)){
    const page=document.getElementById('pg-'+cfg.page);window.ESFUsability?.beforeRestore(page);window.ESFCiap?.restore(cfg.prefix,[]);
    window.ESFUsability?.updatePatient(page);
    window.ESFExames?.cancelPdfReview(cfg.prefix);
    window.FluxoAPS?.historico(cfg.prefix);
    page?.querySelectorAll('.ux-draft-prompt').forEach(e=>e.remove());
   }
   window.Prenatal2026?.clear();
   ATENDIMENTO_EM_EDICAO=null;window.ProntuarioAPS?.limpar();limparCadastroTerritorial();
   sinanInicializar();
   const foto=document.getElementById('fer-foto-preview');
   if(foto?.getAttribute('src')?.startsWith('blob:'))URL.revokeObjectURL(foto.src);
   foto?.removeAttribute('src');
   if(foto)foto.style.display='none';
   const anexo=document.getElementById('fer-foto');if(anexo)anexo.value='';
   window.IdentidadePaciente?.limpar();
   document.querySelectorAll('.edit-modal.open').forEach(e=>e.classList.remove('open'));
   for(const id of ['pac-lista','hist-lista','rel-conteudo','terr-lista','ind-ciap'])document.getElementById(id)?.replaceChildren();
  }
  anterior=atual;
 }
 async function vincular(cpf){
  if(!escopoDadosClinicos().municipal)return showToast('Somente a gestão municipal pode vincular a UBS.');
  if(!_sb||!navigator.onLine||window.MODO_OFFLINE)return showToast('Conecte-se para alterar o vínculo de UBS.');
  const unidade=document.getElementById('pac-vinculo-ubs')?.value||null,escopo=escopoDadosClinicos().chave;
  try{
   const {data,error}=await _sb.from('pacientes').update({unidade,updated_by:CURRENT_AUTH_USER_ID}).eq('cpf',cpf).select('cpf,unidade').maybeSingle();
   if(escopo!==escopoDadosClinicos().chave)return;if(error)throw error;if(!data)throw Error('Cadastro indisponível.');
   await baixarPacientesNuvem();if(escopo!==escopoDadosClinicos().chave)return;abrirPaciente(cpf);renderPacientes();showToast('Vínculo de UBS atualizado.');
  }catch{showToast('Não foi possível alterar a UBS. Confira a permissão e sincronize o cadastro.');}
 }
 function mostrarVinculo(cpf,p,out){
   if(!escopoDadosClinicos().municipal)return;
   const box=document.createElement('details');box.className='chart-transfer';
   const title=document.createElement('summary');title.textContent='Alterar vínculo de UBS';box.append(title);
   const select=document.createElement('select');select.id='pac-vinculo-ubs';select.setAttribute('aria-label','UBS do cadastro');select.innerHTML=ESFUnidades.options(p.unidade||'');
   const button=document.createElement('button');button.type='button';button.className='btn btn-s';button.textContent='Salvar vínculo de UBS';button.onclick=()=>vincular(cpf);box.append(select,button);
   out.append(box);
 }
 window.ESFEscopo={atualizar,vincular,mostrarVinculo,confirmarCopias,limparCopiasConfirmadas};
 document.addEventListener('DOMContentLoaded',()=>{
  anterior=escopoDadosClinicos().chave;
  const go=window.go;window.go=function(...args){atualizar();return go.apply(this,args);};
 });
})();
