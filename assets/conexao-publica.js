const producaoPrumo=PrumoAmbiente.producaoPublica(location);
let _SB_URL=producaoPrumo?PrumoAmbiente.producao:'';
let _SB_KEY=producaoPrumo?'sb_publishable_E6SrzpJ09LIiIq1PJJAP8A_sq9_98Lb': '';
let conexaoPrumo;
let estadoConexaoPrumo=producaoPrumo?'configurado':'pendente';

async function carregarConexaoPrumo(){
  if(_SB_URL&&_SB_KEY)return true;
  if(!conexaoPrumo)conexaoPrumo=fetch('/api/prumo-ambiente',{cache:'no-store',credentials:'same-origin',redirect:'error'})
    .then(async resposta=>{
      const dados=await resposta.json();
      if(resposta.status===503&&dados?.code==='PRUMO_HOMOLOGACAO_SEM_BANCO'){
        estadoConexaoPrumo='sem-banco';
        return null;
      }
      if(!resposta.ok)throw new Error('Configuração indisponível');
      const config=PrumoAmbiente.homologacao(dados);
      estadoConexaoPrumo=config?'configurado':'sem-banco';
      return config;
    })
    .catch(()=>{estadoConexaoPrumo='indisponivel';return null;});
  const config=await conexaoPrumo;
  if(!config)return false;
  _SB_URL=config.url;
  _SB_KEY=config.key;
  return true;
}
