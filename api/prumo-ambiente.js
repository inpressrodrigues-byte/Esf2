const {homologacao}=require('../assets/ambiente-prumo');

module.exports=function(req,res){
  res.setHeader('Cache-Control','no-store');
  const config=process.env.VERCEL_ENV==='preview'?homologacao({
    url:process.env.PRUMO_HOMOLOG_SUPABASE_URL,
    key:process.env.PRUMO_HOMOLOG_SUPABASE_ANON_KEY
  }):null;
  if(req.method!=='GET'){
    res.setHeader('Allow','GET');
    return res.status(405).json({message:'Método não permitido'});
  }
  if(!config)return res.status(503).json({code:'PRUMO_HOMOLOGACAO_SEM_BANCO',message:'Homologação sem banco isolado'});
  return res.status(200).json(config);
};
