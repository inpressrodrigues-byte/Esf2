(() => {
  'use strict';
  const id=key=>document.getElementById('prev-'+key);
  const value=key=>id(key)?.value||'';
  const isMolecular=()=>value('metodo')==='dna';
  const source='https://www.gov.br/saude/pt-br/assuntos/pcdt/c/cancer-de-colo-do-utero-parte-I/view';
  const resultText={negativo:'não detectado',positivo:'detectado',invalido:'inválido ou inconclusivo'};
  const types={hpv16:'HPV 16',hpv18:'HPV 18',ambos:'HPV 16 e 18',outros:'outros tipos oncogênicos',indefinido:'sem genotipagem discriminada'};
  const sampleText={profissional:'coleta por profissional',autocoleta:'autocoleta'};
  const reflexText={negativa:'negativa',alterada:'ASC-US ou alteração mais grave',insatisfatoria:'insatisfatória'};
  const reason=()=>document.querySelector('input[name="prev-motivo"]:checked')?.value||'';
  function advice(){
    if(!isMolecular()||!value('hpv-resultado'))return '';
    if(reason()==='sint'||value('sang-rel')==='sim'||value('sang-menop')==='sim'){
      return 'A investigação de sintomas tem fluxo próprio. O resultado molecular não encerra a avaliação clínica.';
    }
    if(reason()!=='rastr'||!id('hpv-contexto')?.checked)return 'Confira a indicação, o histórico e o fluxo da unidade para interpretar o resultado.';
    if(value('hpv-resultado')==='invalido')return 'Conferir o motivo da amostra inválida e o fluxo de nova coleta previsto no laudo.';
    if(value('hpv-resultado')!=='positivo')return 'Conferir idade, critérios de encerramento e intervalo aplicável na diretriz.';
    const genotype=value('hpv-genotipo');
    if(['hpv16','hpv18','ambos'].includes(genotype))return 'A diretriz recomenda colposcopia após detecção de HPV 16 ou 18. Confira o acesso e registre a decisão.';
    if(genotype!=='outros')return 'Conferir se o laboratório discriminou HPV 16 e 18 antes de selecionar o fluxo.';
    const reflex=value('hpv-reflexa');
    if(['alterada','insatisfatoria'].includes(reflex))return 'A diretriz recomenda colposcopia quando a citologia reflexa é alterada ou insatisfatória.';
    if(reflex==='negativa')return 'Confira se é a triagem inicial ou um controle de persistência antes de definir o intervalo.';
    if(value('hpv-amostra')==='autocoleta')return 'A citologia reflexa requer uma nova amostra coletada por profissional após autocoleta.';
    return 'Verifique se já existe citologia reflexa processada pelo laboratório.';
  }
  function render(){
    if(!id('metodo'))return;
    const hpv=isMolecular();
    for(const key of ['hpv-coleta','hpv-laudo','hpv-plano'])id(key).hidden=!hpv;
    for(const key of ['citologia-instrucao','citologia-resultado'])id(key).hidden=hpv;
    for(const key of ['mat','conduta'])id(key)?.closest('.f')?.toggleAttribute('hidden',hpv);
    document.getElementById('btn-ficha-rosa')?.toggleAttribute('hidden',hpv||reason()==='sint');
    id('hpv-genotipo').closest('.f').hidden=value('hpv-resultado')!=='positivo';
    id('hpv-reflexa').closest('.f').hidden=value('hpv-resultado')!=='positivo'||value('hpv-genotipo')!=='outros';
    const text=advice();
    id('hpv-orientacao').textContent=text;id('hpv-orientacao').hidden=!text;
    id('sintomas-fluxo').hidden=reason()!=='sint';
  }
  function objetivo(){
    if(!isMolecular())return [];
    const res=value('hpv-resultado'),sample=sampleText[value('hpv-amostra')],genotype=value('hpv-genotipo');
    return [
      sample&&'Amostra DNA-HPV: '+sample+'.',
      res&&'Resultado DNA-HPV oncogênico: '+resultText[res]+(value('hpv-data')?' em '+formatarDataBR(value('hpv-data')):'')+'.',
      res==='positivo'&&types[genotype]&&'Genotipagem: '+types[genotype]+'.',
      res==='positivo'&&genotype==='outros'&&reflexText[value('hpv-reflexa')]&&'Citologia reflexa: '+reflexText[value('hpv-reflexa')]+'.',
      value('hpv-laudo-obs')&&'Observação do laudo molecular: '+finalizarFraseSoap(value('hpv-laudo-obs'))
    ].filter(Boolean);
  }
  function reference(){
    if(!isMolecular()||!value('hpv-resultado'))return null;
    return {titulo:'Diretrizes brasileiras de rastreamento com DNA-HPV oncogênico',url:source,origem:'Referência de laudo molecular',versao:'Parte I · 2025'};
  }
  function mount(){
    const pane=document.getElementById('pg-preventivo'),pill=pane.querySelector('input[name="prev-motivo"]').closest('.rpills');
    pill.insertAdjacentHTML('beforeend','<label class="rp"><input type="radio" class="aps-new" id="prev-indicacao-sintomas" name="prev-motivo" value="sint"> Investigação de sintomas</label>');
    pill.insertAdjacentHTML('afterend',`
      <div class="f"><label for="prev-metodo">Método do exame</label>
        <select id="prev-metodo" class="aps-new"><option value="">Citopatológico</option><option value="dna">DNA-HPV oncogênico</option></select>
      </div>
      <p class="alert alert-w" id="prev-sintomas-fluxo" hidden>Registre sintomas, achados e a avaliação clínica. A investigação diagnóstica tem fluxo próprio.</p>`);
    id('mat').closest('.f').insertAdjacentHTML('afterend',`
      <div class="f" id="prev-hpv-coleta" hidden><label for="prev-hpv-amostra">Amostra de DNA-HPV</label>
        <select class="aps-new" id="prev-hpv-amostra"><option value="">Não informado</option><option value="profissional">Coleta por profissional</option><option value="autocoleta">Autocoleta</option></select>
      </div>`);
    id('citologia-resultado').insertAdjacentHTML('afterend',`
      <section class="card" id="prev-hpv-laudo" hidden>
        <h3 class="ct">Laudo de DNA-HPV oncogênico</h3>
        <div class="g2">
          <div class="f"><label for="prev-hpv-resultado">Resultado do laudo</label>
            <select class="aps-new" id="prev-hpv-resultado"><option value="">Sem resultado registrado</option><option value="negativo">Não detectado</option><option value="positivo">Detectado</option><option value="invalido">Inválido ou inconclusivo</option></select>
          </div>
          <div class="f"><label for="prev-hpv-data">Data do resultado</label><input type="date" class="aps-new" id="prev-hpv-data"></div>
          <div class="f"><label for="prev-hpv-genotipo">Genotipagem do laudo</label>
            <select class="aps-new" id="prev-hpv-genotipo"><option value="">Não informada</option><option value="hpv16">HPV 16</option><option value="hpv18">HPV 18</option><option value="ambos">HPV 16 e 18</option><option value="outros">Outros tipos oncogênicos, 16 e 18 ausentes</option><option value="indefinido">Sem genotipagem discriminada</option></select>
          </div>
          <div class="f"><label for="prev-hpv-reflexa">Citologia reflexa</label>
            <select class="aps-new" id="prev-hpv-reflexa"><option value="">Sem resultado registrado</option><option value="negativa">Negativa</option><option value="alterada">ASC-US ou alteração mais grave</option><option value="insatisfatoria">Insatisfatória</option></select>
          </div>
        </div>
        <div class="f"><label for="prev-hpv-laudo-obs">Observações do laudo molecular</label><textarea class="aps-new" id="prev-hpv-laudo-obs"></textarea></div>
        <label class="cki"><input type="checkbox" class="aps-new" id="prev-hpv-contexto"> Revisei a aplicabilidade do fluxo de rastreamento e a disponibilidade na UBS</label>
        <p class="alert alert-i" id="prev-hpv-orientacao" role="status" hidden></p>
        <a href="${source}" target="_blank" rel="noopener">Diretrizes nacionais de rastreamento com DNA-HPV</a>
      </section>`);
    id('conduta').closest('.f').insertAdjacentHTML('afterend',`
      <div class="f" id="prev-hpv-plano" hidden><label for="prev-hpv-conduta">Conduta definida após o DNA-HPV</label>
        <textarea class="aps-new" id="prev-hpv-conduta"></textarea>
      </div>`);
    pane.addEventListener('change',event=>{
      if(event.target.matches('[id^="prev-hpv-"],#prev-metodo,[name="prev-motivo"],#prev-sang-rel,#prev-sang-menop'))render();
    });
    render();
  }
  window.RastreamentoColo={isMolecular,render,objetivo,reference};
  document.addEventListener('DOMContentLoaded',mount);
})();
