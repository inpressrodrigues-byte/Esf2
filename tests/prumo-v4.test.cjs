const test=require('node:test');
const assert=require('node:assert/strict');
const Ambiente=require('../assets/ambiente-prumo.js');
const Protocolo=require('../assets/protocolo-consulta.js');

test('homologação aceita apenas um projeto distinto e uma chave pública',()=>{
  const url='https://dddddddddddddddddddd.supabase.co';
  const key='sb_publishable_chave_apenas_ficticia';
  assert.deepEqual(Ambiente.homologacao({url,key}),{url,key});
  assert.equal(Ambiente.homologacao({url:Ambiente.producao,key}),null);
  assert.equal(Ambiente.homologacao({url:url+'/rest/v1',key}),null);
  assert.equal(Ambiente.homologacao({url:url.replace('https:','http:'),key}),null);
  assert.equal(Ambiente.homologacao({url,key:'sb_secret_apenas_ficticia'}),null);
  assert.equal(Ambiente.homologacao({url,key:''}),null);
  const tokenFor=(role,ref)=>['eyJhbGciOiJIUzI1NiJ9',Buffer.from(JSON.stringify({role,ref})).toString('base64url'),'ficticio'].join('.');
  assert.equal(Ambiente.homologacao({url,key:tokenFor('service_role','dddddddddddddddddddd')}),null);
  assert.equal(Ambiente.homologacao({url,key:tokenFor('anon','mcmletzjgykhwknshacg')}),null);
  assert.ok(Ambiente.homologacao({url,key:tokenFor('anon','dddddddddddddddddddd')}));
  assert.ok(Ambiente.producaoPublica(new URL('https://esf2.vercel.app/')));
  assert.equal(Ambiente.producaoPublica(new URL('https://esf2-git-review-prumo-aps-v4.vercel.app/')),false);
  assert.equal(Ambiente.producaoPublica(new URL('http://esf2.vercel.app/')),false);
});

test('configuração de Vercel fechada por padrão e disponível apenas em Preview isolado',()=>{
  const handler=require('../api/prumo-ambiente.js');
  const fields=['VERCEL_ENV','PRUMO_HOMOLOG_SUPABASE_URL','PRUMO_HOMOLOG_SUPABASE_ANON_KEY'];
  const original=Object.fromEntries(fields.map(x=>[x,process.env[x]]));
  const request=(method)=>{
    const outcome={};
    handler({method},{setHeader(name,value){outcome[name]=value;},status(status){outcome.status=status;return this;},json(json){outcome.json=json;}});
    return outcome;
  };
  try{
    process.env.VERCEL_ENV='preview';
    for(const field of fields.slice(1))delete process.env[field];
    assert.equal(request('GET').status,503);
    process.env.PRUMO_HOMOLOG_SUPABASE_URL='https://dddddddddddddddddddd.supabase.co';
    process.env.PRUMO_HOMOLOG_SUPABASE_ANON_KEY='sb_publishable_chave_apenas_ficticia';
    assert.equal(request('GET').status,200);
    assert.equal(request('GET')['Cache-Control'],'no-store');
    assert.equal(request('POST').status,405);
    process.env.VERCEL_ENV='production';
    assert.equal(request('GET').status,503);
  }finally{
    for(const [key,value] of Object.entries(original)){if(value===undefined)delete process.env[key];else process.env[key]=value;}
  }
});

test('eventos recentes de gravidade não se confundem com histórico, negação ou hipótese',()=>{
  const casos=[
    ['Gestante apresentou sangramento há uma hora.','recente'],
    ['Paciente apresentou convulsão há 20 minutos.','recente'],
    ['Paciente teve dor torácica durante o trajeto.','recente'],
    ['Gestante apresentou perda de líquido durante a madrugada.','recente'],
    ['Paciente refere dispneia e nega febre.','atual'],
    ['Paciente nega disúria.','negado'],
    ['Parceiro apresentou disúria.','terceiro'],
    ['Paciente teve disúria há dois meses.','historico'],
    ['Suspeita de ITU.','hipotese'],
    ['ITU confirmada.','confirmado'],
    ['Histórico de convulsão no mês passado.','historico'],
    ['Nega crise convulsiva hoje.','negado']
  ];
  for(const [report,status] of casos)assert.equal(Protocolo.clinicalClauses(report)[0]?.status,status,report);
  assert.equal(Protocolo.convulsaoRecente(casos[1][0]),true);
  assert.equal(Protocolo.convulsaoRecente(casos[10][0]),false);
  assert.deepEqual(Protocolo.positive(casos[4][0]),['paciente refere dispneia']);
});
