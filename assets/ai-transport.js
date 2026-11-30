(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ESFAITransport=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 function error(message,status=0,code=''){return Object.assign(new Error(message),{status,code});}
 function protectSoap(soap,identifiers=[]){
  const escape=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const values=[...new Set(identifiers.map(value=>String(value||'').trim()).filter(value=>value.length>=3))].sort((a,b)=>b.length-a.length);
  const patterns=[
   ...values.map(value=>'(?<![\\p{L}\\p{N}])'+escape(value)+'(?![\\p{L}\\p{N}])'),
   '(?<!\\d)\\d{3}\\.\\d{3}\\.\\d{3}-\\d{2}(?!\\d)',
   '(?<!\\d)\\d{11}(?!\\d)',
   '(?<!\\d)\\d{15}(?!\\d)',
   '(?<!\\d)\\(\\d{2}\\) ?\\d{4,5}-?\\d{4}(?!\\d)',
   '[\\w.+-]+@[\\w.-]+\\.[a-z]{2,}'
  ];
  const originals=new Map();
  const text=soap.replace(new RegExp(patterns.join('|'),'giu'),value=>{
   const marker='[[DADO_PRIVADO_'+(originals.size+1)+']]';
   originals.set(marker,value);return marker;
  });
  return {text,restore(candidate){
   const markers=candidate.match(/\[\[DADO_PRIVADO_\d+\]\]/g)||[];
   if(markers.length!==originals.size||markers.some((marker,index)=>marker!=='[[DADO_PRIVADO_'+(index+1)+']]'))
    throw error('A revisão não preservou os marcadores do texto. O SOAP local foi preservado.',502,'SOAP_MARKERS_CHANGED');
   return candidate.replace(/\[\[DADO_PRIVADO_\d+\]\]/g,marker=>originals.get(marker));
  }};
 }
 async function readResponse(response){
  let json;try{json=await response.json();}catch{throw error('O servidor retornou uma resposta que não pôde ser lida.',response.status,'INVALID_JSON_RESPONSE');}
  const data=json?.data||json;
  if(!response.ok||data?.erro||data?.error)throw Object.assign(error(String(data?.erro||data?.error||'A API recusou a solicitação.').slice(0,300),response.status>=400?response.status:502,data?.codigo||json?.codigo||'API_ERROR'),{requestId:json?.requestId||data?.requestId||''});
  if(typeof data?.soap!=='string'||!data.soap.trim())throw error('A API respondeu sem um SOAP válido. O texto local foi preservado.',502,'EMPTY_RESPONSE');
  return{...data,requestId:json.requestId||data.requestId||'',pendencias:Array.isArray(data.pendencias)?data.pendencias:[],bloqueado:!!data.bloqueado};
 }
 function explain(e){
  const detail=e?.requestId?' Identificador: '+e.requestId+'.':'';
  if(e?.name==='AbortError'||e?.name==='TimeoutError'||/GEMINI_TIMEOUT|AUTH_TIMEOUT|QUOTA_TIMEOUT/.test(e?.code||''))return 'Tempo de resposta excedido. A função ou a Gemini demorou além do limite; o SOAP local foi preservado. Tente novamente. Não é confirmação de chave inválida nem de erro de CORS.'+detail;
  if(e?.status===401)return 'Sessão recusada ou expirada. Saia e entre novamente no programa. A função deve receber a sessão autenticada; mantenha a autenticação habilitada.'+detail;
  if(e?.status===403&&e?.code==='IA_NOT_ALLOWED')return 'Sua sessão foi reconhecida, mas seu perfil não tem permissão de IA no servidor. Um administrador precisa habilitar IA SOAP no seu perfil do Supabase. O SOAP local foi preservado.'+detail;
  if(e?.status===403&&e?.code==='ACCOUNT_INACTIVE')return 'A revisão por IA está disponível para contas ativas e desbloqueadas. O SOAP local foi preservado.'+detail;
  if(e?.status===403&&e?.code==='ORIGIN_NOT_ALLOWED')return 'Este endereço do site não está autorizado no servidor. Confira o endereço permitido na configuração da função. O SOAP local foi preservado.'+detail;
  if(e?.status===403)return 'O servidor não autorizou a solicitação. A resposta não identificou se a recusa foi do usuário ou do endereço do site. O SOAP local foi preservado.'+detail;
  if(e?.status===404)return 'A função configurada não foi encontrada. Confira o endereço e a implantação no Supabase.'+detail;
  if(e?.status===429)return 'Limite de uso ou cota atingido. Aguarde e confira a cota no Supabase/Gemini.'+detail;
  if(e?.status===504)return 'A função excedeu o tempo de resposta. O SOAP local foi preservado.'+detail;
  if(e instanceof TypeError||/failed to fetch|networkerror|load failed/i.test(e?.message||''))return 'O navegador não recebeu uma resposta da função. Pode haver falha de rede, bloqueio do navegador ou CORS; esta mensagem sozinha não identifica qual deles. O SOAP local foi preservado.';
  return 'Falha na IA: '+(e?.message||'Resposta indisponível.')+detail;
 }
 return Object.freeze({readResponse,explain,protectSoap});
});
