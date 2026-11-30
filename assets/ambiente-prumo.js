(function(root,factory){
  const config=factory();
  if(typeof module==='object'&&module.exports)module.exports=config;
  else root.PrumoAmbiente=config;
})(globalThis,function(){
  'use strict';
  const producao='https://mcmletzjgykhwknshacg.supabase.co';
  const dominiosProducao=new Set([
    'esf2.vercel.app',
    'esf2-inpressrodrigues-bytes-projects.vercel.app',
    'esf2-git-main-inpressrodrigues-bytes-projects.vercel.app'
  ]);

  function producaoPublica(location){
    return location?.protocol==='https:'&&dominiosProducao.has(location.hostname);
  }

  function chavePublica(key,ref){
    if(/^sb_publishable_[A-Za-z0-9_-]{16,}$/.test(key))return true;
    const payload=key.match(/^[A-Za-z0-9_-]+\.([A-Za-z0-9_-]+)\.[A-Za-z0-9_-]+$/)?.[1];
    if(!payload)return false;
    try{
      const claims=JSON.parse(atob(payload.replace(/-/g,'+').replace(/_/g,'/')));
      return claims.role==='anon'&&claims.ref===ref;
    }catch{return false;}
  }

  function homologacao(config){
    const url=String(config?.url||'').trim().replace(/\/$/,'');
    const ref=url.match(/^https:\/\/([a-z0-9]{20})\.supabase\.co$/)?.[1];
    const key=String(config?.key||'').trim();
    if(!ref||url===producao||!chavePublica(key,ref))return null;
    return {url,key};
  }
  return Object.freeze({producao,producaoPublica,homologacao});
});
