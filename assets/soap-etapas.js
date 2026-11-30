(() => {
  'use strict';

  const labels={s:'Subjetivo',o:'Objetivo',a:'Avaliação',p:'Planejamento'};
  const prenatal={
    pna:{s:['1','2','3'],o:['4','tr'],a:['5'],review:'6'},
    pnc:{s:['1','2'],o:['3','4'],a:[],review:'6'}
  };
  const specialized={
    ...prenatal,
    pu:{s:['1','2'],o:['3','4'],a:['5'],review:'6'},
    prev:{s:['1','2'],o:['3','4','5'],a:[],review:'6'},
    id:{s:['1','2','4'],o:['3'],a:['5'],review:'6'},
    sm:{s:['1'],o:[],a:['2'],review:'3'}
  };
  const pages=new Map();
  const byId=id=>document.getElementById(id);
  const node=(tag,cls,text)=>{
    const e=document.createElement(tag);
    if(cls)e.className=cls;
    if(text)e.textContent=text;
    return e;
  };
  const button=(label,fn)=>{
    const b=node('button','btn btn-s',label);
    b.type='button';
    b.addEventListener('click',fn);
    return b;
  };

  function groupFields(p,fields,container,title){
    const card=node('section','card soap-stage-fields'),head=node('h3','ct',title),grid=node('div','g2');
    for(const [key,label] of fields){
      const control=byId(p+'-'+key);
      if(!control)continue;
      const field=node('div','f'),caption=node('label','',label);
      caption.htmlFor=control.id;
      const previous=control.closest('.f');
      field.append(caption,control);
      grid.append(field);
      if(previous&&!previous.querySelector('input,textarea,select,button'))previous.remove();
    }
    if(grid.childElementCount){card.append(head,grid);container.append(card);}
  }

  function moveClinicalContent(p, model) {
    const {page,slots,review,legacy}=model;
    const move=(el,step)=>{if(el&&page.contains(el))slots[step].append(el);};
    const card=(id,step)=>move(byId(id)?.closest('.card'),step);
    for(const details of page.querySelectorAll('.support-section')){
      if(details.querySelector('[id^="lab-livre-file-"],[id$="-pdf-file"],[id^="vac-texto-"]') || /^(Triagem Neonatal|Resultados de Exames)/.test(details.querySelector('summary')?.textContent||''))move(details,'o');
    }
    for(const suffix of ['antropometria-auto','triagem-resumo'])move(byId(p+'-'+suffix),'o');
    const evaluation=byId(p+'-aval');
    if(evaluation){
      for(const el of evaluation.querySelectorAll(':scope>.card')){
        const name=el.querySelector(':scope>.ct')?.textContent.trim()||'';
        if(/^(Exame físico|Sinais vitais|Testes rápidos)/i.test(name))move(el,'o');
      }
    }
    if(p==='pna'){
      card('pna-maternidade','p');move(byId('pna-dmg-doc-status')?.closest('details'),'p');
    }
    if(p==='pnc'){
      move(byId('pnc-pn26-retorno')?.closest('.pn-2026'),'s');
      move(byId('pnc-pn26-risk-result')?.closest('.pn-2026'),'a');
      move(byId('pnc-risco-reavaliado')?.closest('.f'),'a');
    }
    if(p==='pu'){
      card('pu-t-pezinho','o');move(byId('pu-vac-status-card'),'o');move(byId('vac-card-pu'),'o');
      move(byId('pu-encaminhamentos-card'),'p');
    }
    if(p==='prev')card('prev-conduta','p');
    if(p==='id'){
      groupFields(p,[['peso','Peso (kg)'],['alt','Altura (cm)'],['imc','IMC'],['pa','Pressão arterial'],['fc','Frequência cardíaca'],['fr','Frequência respiratória'],['sat','Saturação (%)'],['temp','Temperatura (°C)']],slots.o,'Medidas e sinais vitais');
    }
    if(p==='sm'){
      move(byId('sm-2')?.querySelector('.protocol-picker'),'s');
      model.legacy.before(byId('sm-agudo-alerta'));
      card('sm-ev-ts','a');
    }
    if(p==='ist')move(byId('ist-aconselhamento'),'p');
    if(p==='fer'){
      card('fer-local','o');
      groupFields(p,[['inicio','Início da ferida'],['evolucao','Evolução referida']],slots.s,'História da ferida');
      groupFields(p,[['tipo','Tipo de ferida identificado']],slots.a,'Classificação da ferida');
    }
    if(p==='puerp'){
      groupFields(p,[['loquios','Lóquios'],['mamas','Mamas'],['ferida','Ferida operatória ou episiorrafia']],slots.o,'Achados do exame puerperal');
      groupFields(p,[['depressao','Sinais de depressão pós-parto'],['ideacao-suicida','Ideação suicida avaliada']],slots.a,'Saúde mental no puerpério');
    }
    if(p==='vd'){
      const sections={
        o:['estado-geral','pele-avaliada','ferida-local','device-details','alimentacao-via','condicao-moradia'],
        a:['risco-dimensoes'],
        p:['insumos-suficientes']
      };
      groupFields(p,[['queixa','Queixa principal ou demanda da visita']],slots.s,'Queixa e relato da visita');
      for(const [step,anchors] of Object.entries(sections)){
        const home=node('div','home-visit-extra');
        for(const key of anchors){
          const section=byId('vd-'+key)?.closest('.vd-step');
          if(section)home.append(section);
        }
        if(home.childElementCount)slots[step].append(home);
      }
    }
    if(p==='smu'){
      const links=node('div','brow soap-stage-shortcuts');
      for(const [suffix,label] of [['corrimento','Avaliar corrimento'],['contracepcao','Avaliar anticoncepção'],['exames-mulher','Seguimento em saúde da mulher']]){
        const trigger=legacy.querySelector('[aria-controls="smu-'+suffix+'"]');
        if(trigger)links.append(button(label,()=>trigger.click()));
      }
      slots.a.prepend(links);
    }

    const evaluationFields={
      hip:[['diagnostico','Diagnóstico conhecido'],['condicao-protocolar','Condição clínica associada']],
      ger:[['condicao-protocolar','Condição clínica identificada']],
      ist:[['suspeita-clinica','Suspeita clínica'],['diagnostico-sindromico','Diagnóstico sindrômico']]
    };
    if(evaluationFields[p])groupFields(p,evaluationFields[p],slots.a,'Condições avaliadas');
    if(p==='hip')groupFields(p,[['pa-atual','Pressão arterial'],['glicemia','Glicemia capilar'],['hba1c','Hemoglobina glicada (%)'],['peso','Peso (kg)'],['altura','Altura (cm)'],['imc','IMC'],['circ-abdominal','Circunferência abdominal (cm)']],slots.o,'Medidas e exames de acompanhamento');

    const planFields=[
      ['conduta','Conduta adotada'],['orientacoes','Orientações realizadas'],['orientacao-paciente','Orientações ao paciente'],
      ['retorno','Retorno'],['sinais-alerta-orientados','Sinais de alerta orientados']
    ].filter(([key])=>{const el=byId(p+'-'+key);return el&&!slots.p.contains(el);});
    if(evaluation)groupFields(p,planFields,slots.p,'Conduta e seguimento');
    move(byId(p+'-pn26-edu-1-0')?.closest('.pn-2026')||byId(p+'-pn26-edu-2-0')?.closest('.pn-2026'),'p');

    const manual=byId('manual-soap-'+p);
    if(manual){
      const optional={
        s:[['manual-queixa','Queixa em texto livre'],['manual-hma','História complementar']],
        o:[['manual-objetivo','Achados objetivos em texto livre']],
        a:[['manual-avaliacao','Achados e impressão clínica']],
        p:[['manual-conduta','Orientações e plano em texto livre']]
      };
      for(const [step,fields] of Object.entries(optional))groupFields(p,fields,slots[step],step==='p'?'Registro livre do plano':'Complementar '+labels[step].toLowerCase());
      (manual.closest('.extra-record')||manual).remove();
    }
    move(byId(p+'-ciap-painel'),'a');
    // O editor final e os pedidos continuam usando os formulários existentes.
    if(review)review.dataset.soapReview='';
  }

  function selected(p) {
    const store=pages.get(p)?.store;
    try {
      const value=JSON.parse(store?.value||'[]');
      return Array.isArray(value)?value.filter(x=>typeof x==='string'&&x.trim()):[];
    } catch { return []; }
  }
  function renderOrientations(p) {
    const model=pages.get(p);
    if(!model)return;
    const marked=selected(p);
    const options=window.ESFConsultaGuiada?.patientAdvice(p)||[];
    const rows=[...new Set([...options,...marked])];
    const signature=JSON.stringify([rows,marked]);
    if(signature===model.adviceSignature)return;
    model.adviceSignature=signature;
    const {list,store}=model;
    list.replaceChildren();
    if(!rows.length){
      list.append(node('p','ux-help','As opções aparecem conforme a queixa e os achados. Você também pode registrar as orientações em texto livre.'));
      return;
    }
    for(const text of rows){
      const item=button(text,()=>{
        const values=selected(p);
        const checked=values.includes(text);
        store.value=JSON.stringify(checked?values.filter(x=>x!==text):[...values,text]);
        store.dispatchEvent(new Event('input',{bubbles:true}));
        syncRecord(p);renderOrientations(p);
        [...list.children].find(el=>el.textContent===text)?.focus({preventScroll:true});
      });
      item.classList.add('soap-orientation');
      item.setAttribute('role','checkbox');
      item.setAttribute('aria-label',text);
      item.setAttribute('aria-checked',String(marked.includes(text)));
      list.append(item);
    }
  }

  const fieldTitles={
    'Impressão clínica registrada':'',
    'Plano em texto livre':'',
    'Problemas avaliados (CIAP-2)':'Problemas avaliados (CIAP-2)',
    'Orientações registradas no Planejamento':'Orientações realizadas',
    'Resultados de exames vinculados':'Resultados de exames',
    'Acolhimento da UBS':'Medidas do acolhimento da UBS',
    'Retorno na agenda':'Retorno'
  };
  function textoFinal(raw){
    let previousBlank=false;
    const out=[];
    for(const line of String(raw||'').split(/\r?\n/)){
      const match=line.trim().match(/^\[(?:(Fim:)\s*)?(.+)\]$/);
      if(match&&(Object.hasOwn(fieldTitles,match[2])||match[2]==='Fim dos resultados vinculados')){
        if(!match[1]&&fieldTitles[match[2]])out.push(fieldTitles[match[2]]+':');
        continue;
      }
      if(line.trim()||!previousBlank)out.push(line);
      previousBlank=!line.trim();
    }
    return out.join('\n').trim();
  }
  function confirmarRegeneracao(p){
    const altered=pages.get(p)?.altered;
    if(!altered?.value&&!(typeof ATENDIMENTO_EM_EDICAO!=='undefined'&&ATENDIMENTO_EM_EDICAO))return true;
    if(!window.confirm('O SOAP tem texto editado ou recuperado do histórico. Substituir a evolução pelo texto gerado a partir dos campos atuais?'))return false;
    if(altered)altered.value='';
    return true;
  }
  function syncRecord(p){
    const ids=SOAP_IDS_MODULO[p];
    if(!ids||!pages.has(p)||!Object.values(ids).some(id=>byId(id)?.value.trim()))return;
    const manual=key=>[byId(p+'-manual-'+key)?.value.trim()].filter(Boolean);
    const keys=[['o','Acolhimento da UBS',window.AgendaClinica?.triagemSoap(p)||[]],
      ['a','Impressão clínica registrada',manual('avaliacao')],
      ['p','Plano em texto livre',manual('conduta')],
      ['a','Problemas avaliados (CIAP-2)',(window.ESFCiap?.capture(p)||[])
      .map(item=>item.code+' — '+(window.ESFCiap.description(item.code)||'')).filter(line=>!line.endsWith(' — '))],
      ['p','Orientações registradas no Planejamento',selected(p)],
      ['p','Retorno na agenda',window.AgendaClinica?.retornoSoap(p)||[]]];
    for(const [key,title,lines] of keys){
      const field=byId(ids[key]);
      if(!field)continue;
      const marker='['+title+']',end='[Fim: '+title+']';
      const text=field.value.trimEnd();
      const start=text.indexOf(marker);
      const finish=start<0?-1:text.indexOf(end,start);
      const base=finish<0?text:(text.slice(0,start).trimEnd()+'\n'+text.slice(finish+end.length).trimStart()).trim();
      const included=lines.filter(line=>!base.includes(line));
      field.value=included.length?[base||key.toUpperCase()+' — '+labels[key],marker,...included,end].join('\n') : base;
    }
  }
  function reset(p){
    const model=pages.get(p);
    if(!model)return;
    model.store.value='';
    syncRecord(p);
    renderOrientations(p);
  }

  function activate(model,step) {
    const target=model.anchors[step];
    if(!target)return;
    const trigger=[...model.legacy.querySelectorAll('.tab')].find(b=>b.getAttribute('aria-controls')===target.id);
    if(trigger)trigger.click();
    else tab(model.buttons[step],target.id);
  }
  function sync(page){
    const p=QUICK_PAGE_PREFIX[page?.id],model=pages.get(p);
    if(!model)return;
    const active=page.querySelector('.tp.on');
    const step=active?.closest('[data-soap-stage]')?.dataset.soapStage||'s';
    for(const key of Object.keys(labels)){
      model.panels[key].hidden=key!==step;
      model.buttons[key].classList.toggle('on',key===step);
      model.buttons[key].setAttribute('aria-selected',String(key===step));
      model.buttons[key].tabIndex=key===step?0:-1;
    }
    if(step==='o'&&p==='pu'&&active?.id!=='pu-3')setTimeout(()=>{initChart();updateAntropometria();},50);
    if(step==='p')renderOrientations(p);
    window.ESFConsultaGuiada?.placeForStage(p,step);
  }
  function recommendationHost(p) {
    return pages.get(p)?.protocol;
  }
  function placeCIAP(p,panel) {
    const model=pages.get(p);
    if(!model)return false;
    model.slots.a.append(panel);
    return true;
  }
  function mountMode(p,model,nav){
    const quick=p==='ger'||p==='ist';
    const row=node('div','f soap-mode'),label=node('label','','Modalidade do atendimento');
    const control=node('select','aps-new');
    control.id=p+'-modalidade';label.htmlFor=control.id;
    control.append(new Option('Consulta completa',''),new Option('Consulta de acompanhamento','acompanhamento'));
    if(quick)control.append(new Option('Atendimento rápido','rapido'));
    row.append(label,control);nav.before(row);
    model.mode=control;
    control.addEventListener('change',()=>window.FluxoAPS?.historico(p));
    if(!quick)return;
    const form=byId(p+'-aval'),guide=form?.querySelector('.clinical-guide');
    if(!guide)return;
    const extras=node('details','support-section');
    extras.append(node('summary','','Anamnese complementar'));
    guide.before(extras);
    const alerts=guide.querySelector('.clinical-alerts');
    if(alerts)extras.before(alerts);
    extras.append(guide);
    for(const key of p==='ger'?['motivo','hma','antecedentes','familiar','habitos','social','observacoes']:[]){
      const field=byId(p+'-'+key)?.closest('.f');
      if(field)extras.append(field);
    }
    model.extraInterview=extras;
    extras.open=true;
  }
  function refreshMode(p){
    const model=pages.get(p);
    if(!model?.mode)return '';
    const mode=model.mode.value;
    if(model.modeShown!==mode&&model.extraInterview){
      model.extraInterview.open=mode!=='rapido';
      const active=model.page.querySelector('.soap-stage-button[aria-selected="true"]');
      if(active)window.ESFConsultaGuiada?.placeForStage(p,active.id.split('-').at(-2));
    }
    model.modeShown=mode;
    return mode;
  }
  function mount(){
    for(const [id,p] of Object.entries(QUICK_PAGE_PREFIX)){
      const page=byId(id),legacy=page?.querySelector('.tabs');
      if(!legacy||!SOAP_IDS_MODULO[p])continue;
      const config=specialized[p]||{s:['cad','aval'],o:[],a:['prio'],review:'soap'};
      const review=byId(p+'-'+config.review);
      if(!review)continue;
      const nav=node('div','soap-stage-nav');
      nav.setAttribute('role','tablist');nav.setAttribute('aria-label','Etapas do SOAP');
      legacy.before(nav);legacy.hidden=true;
      page.querySelector('.ux-stage-label')?.setAttribute('hidden','');
      const panels={},slots={},buttons={},anchors={};
      const model={page,legacy,panels,slots,buttons,anchors,review};
      pages.set(p,model);
      for(const [step,label] of Object.entries(labels)){
        const section=node('section','soap-stage-panel'),slot=node('div','tp soap-stage-slot');
        section.id=p+'-stage-'+step;
        section.dataset.soapStage=step;section.setAttribute('role','tabpanel');
        const control=button(label,()=>activate(model,step));
        control.id=section.id+'-tab';control.className='soap-stage-button';control.setAttribute('role','tab');
        control.setAttribute('aria-controls',section.id);section.setAttribute('aria-labelledby',control.id);
        slot.id=section.id+'-content';
        panels[step]=section;slots[step]=slot;buttons[step]=control;
        for(const suffix of config[step]||[]){
          const pane=byId(p+'-'+suffix);if(!pane)continue;
          if(!anchors[step])anchors[step]=pane;
          pane.removeAttribute('role');pane.removeAttribute('aria-labelledby');
          section.append(pane);
        }
        anchors[step]||=slot;
        section.append(slot);nav.append(control);page.append(section);
        const bridge=button(label,()=>tab(bridge,slot.id));
        bridge.className='tab';bridge.setAttribute('aria-controls',slot.id);legacy.append(bridge);
      }
      for(const suffix of ['corrimento','contracepcao','exames-mulher']){
        const flow=byId(p+'-'+suffix);if(!flow)continue;
        flow.dataset.soapReview='';panels[suffix==='exames-mulher'?'p':'a'].append(flow);
      }
      panels.p.append(review);
      const plan=node('section','card soap-orientations'),title=node('h3','ct','Orientações realizadas');
      const list=node('div','soap-orientation-list'),store=node('input','aps-new');
      store.type='hidden';store.id=p+'-soap-orientacoes-realizadas';
      plan.append(title,list,store);
      const altered=node('input','aps-new');
      altered.type='hidden';altered.id=p+'-soap-editado';review.append(altered);model.altered=altered;
      for(const id of Object.values(SOAP_IDS_MODULO[p]||{}))byId(id)?.addEventListener('input',e=>{
        if(e.isTrusted)altered.value='1';
      });
      model.list=list;model.store=store;model.protocol=node('div','soap-plan-protocol');
      slots.p.prepend(model.protocol,plan);
      window.AgendaClinica?.mountRetorno(p,slots.p);
      store.addEventListener('input',()=>renderOrientations(p));
      for(const key of ['avaliacao','conduta'])byId(p+'-manual-'+key)?.addEventListener('input',()=>syncRecord(p));
      const cpf=byId(p+'-cpf');
      cpf?.addEventListener('input',()=>{
        if(cpf.dataset.cpfCarregado&&normalizarCPF(cpf.value)!==cpf.dataset.cpfCarregado)reset(p);
      });
      nav.addEventListener('keydown',event=>{
        if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
        const steps=Object.keys(labels),index=steps.indexOf(event.target.closest('[role=tab]')?.id.split('-').at(-2));
        if(index<0)return;
        event.preventDefault();
        const next=event.key==='Home'?0:event.key==='End'?steps.length-1:(index+(event.key==='ArrowRight'?1:steps.length-1))%steps.length;
        buttons[steps[next]].click();buttons[steps[next]].focus();
      });
      moveClinicalContent(p,model);sync(page);
      mountMode(p,model,nav);refreshMode(p);
    }
  }
  window.SOAPEtapas={sync,reset,renderOrientations,recommendationHost,placeCIAP,syncRecord,refreshMode,textoFinal,confirmarRegeneracao,active:p=>pages.has(p)};
  document.addEventListener('DOMContentLoaded',mount);
})();
