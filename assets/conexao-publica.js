const producaoPrumo=PrumoAmbiente.producaoPublica(location);
let _SB_URL=producaoPrumo?PrumoAmbiente.producao:'';
let _SB_KEY=producaoPrumo?'sb_publishable_E6SrzpJ09LIiIq1PJJAP8A_sq9_98Lb': '';
let conexaoPrumo;

async function carregarConexaoPrumo(){
  if(_SB_URL&&_SB_KEY)return true;
  if(!conexaoPrumo)conexaoPrumo=fetch('/api/prumo-ambiente',{cache:'no-store',credentials:'same-origin',redirect:'error'})
    .then(async resposta=>resposta.ok?PrumoAmbiente.homologacao(await resposta.json()):null)
    .catch(()=>null);
  const config=await conexaoPrumo;
  if(!config)return false;
  _SB_URL=config.url;
  _SB_KEY=config.key;
  return true;
}
