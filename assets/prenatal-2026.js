/* Protocolo Municipal de Enfermagem de Toledo, 5ª edição. As páginas abaixo são as impressas. */
(() => {
  'use strict';
  const source = 'https://www.toledo.pr.gov.br/sites/default/files/paginabasica-2026-11/protocolo_pre_natal_final_assinado.pdf';
  const missingDuration = 'O quadro não informa duração em dias.';
  const urlForPage = page => source+'#page='+(page+2);
  const afterCare = 'Considerar após avaliar o quadro, afastar sinais de alarme e verificar alergias e contraindicações.';
  const analgesia = 'Paracetamol 500 mg a cada 6 horas, se dor. O quadro cita também dipirona 500 mg a cada 6 horas, se dor. Conferir a bula e a idade gestacional antes de considerar dipirona.';
  const rules = [
    ['Náuseas e vômitos', /nausea|vomito|enjoos?|hiperemese/, 29, 'Avaliar hidratação, tolerância oral, perda de peso e sinais de hiperêmese. Orientar refeições fracionadas, sem jejum prolongado.',
      ig => 'Se os cuidados iniciais forem insuficientes: 1ª escolha, metoclopramida 10 mg a cada 8 horas. 2ª escolha, bromoprida 10 mg a cada 8 horas ou dimenidrinato + piridoxina 50 + 10 mg a cada 6 horas. O quadro orienta tomar as opções 30 minutos antes das principais refeições. '+
        (Number.isFinite(ig) && ig >= 14 ? '3ª escolha, ondansetrona 8 mg (2 comprimidos de 4 mg) a cada 8 horas. ' : 'A terceira escolha do quadro é ondansetrona. Evitar no primeiro trimestre e confirmar a idade gestacional. ')+
        'Conferir alergias e histórico de reações extrapiramidais. '+missingDuration],
    ['Cefaleia', /cefaleia|dor de cabeca/, 26, 'Aferir a pressão arterial e avaliar sinais de pré-eclâmpsia. Investigar fatores desencadeantes. Se recorrente, solicitar avaliação médica.', analgesia+' '+missingDuration],
    ['Desmaio, tontura e fraqueza', /desmaio|tontura|fraqueza/, 27, 'Avaliar pressão arterial, glicemia, anemia, hidratação e circunstâncias do episódio. Orientar mudanças lentas de posição e decúbito lateral esquerdo se sintomática.'],
    ['Sonolência', /sonolencia/, 28, 'Revisar repouso, rotina e fatores emocionais. Orientar atividade física e técnicas de relaxamento conforme avaliação.'],
    ['Insônia', /insonia|dificuldade (?:para|de) dormir/, 28, 'Investigar estresse, posição para dormir e desconfortos. Orientar higiene do sono, relaxamento e evitar telas antes de dormir.'],
    ['Queixas urinárias ou ITU na gestação', /disuria|\bitu\b|infeccao urinaria|bacteriuria|urocultura positiva|queixa urinaria|urgencia miccional|nicturia/, 30,
      'Diferenciar frequência urinária isolada, bacteriúria assintomática e sintomas de ITU. Em caso de disúria, colher urocultura antes do antibiótico se possível. Febre, dor lombar com sintomas urinários ou suspeita de pielonefrite requerem avaliação imediata.',
      (ig, text, context) => {
        if (/bacteriuria assintomatica/.test(text) && !/disuria|sintomas urinarios/.test(text))
          return context.ituConfirmed?'Na bacteriúria assintomática confirmada, a escolha segue o antibiograma e o quadro municipal.': '';
        if (!context.ituConfirmed) return '';
        if (!Number.isFinite(ig)) return 'Registre a idade gestacional para consultar o esquema aplicável.';
        const first = Number.isFinite(ig) && ig < 36 ? 'Nitrofurantoína 100 mg VO a cada 6 horas por 5 a 7 dias. ' : 'A nitrofurantoína exige conferência da idade gestacional. O fluxograma orienta evitá-la após 36 semanas. ';
        return 'No fluxo de ITU sintomática, as primeiras escolhas são, em ordem: '+first+
          'Cefalexina 500 mg VO a cada 6 horas por 7 dias ou amoxicilina/clavulanato 500/125 mg VO a cada 8 horas por 7 dias. Solicitar urocultura de controle 5 a 7 dias após o fim do tratamento.';
      }, 92],
    ['Dor abdominal e cólicas', /dor abdominal|\bcolicas?\b/, 30, 'Avaliar febre, sangramento, sinais peritoneais, sintomas urinários e dinâmica uterina. Dor progressiva ou contrações antes do termo exigem avaliação obstétrica.',
      'Para cólica após avaliação: butilbrometo de escopolamina simples 10 mg a cada 8 horas, se cólica. A combinação com dipirona citada no PDF exige conferência da idade gestacional e da bula. '+missingDuration],
    ['Edema de membros inferiores', /edema (?:de |em )?(?:membros inferiores|mmii|pernas|pes|tornozelos)|\bedema\b/, 31, 'Avaliar localização do edema, sinais inflamatórios, peso, pressão arterial e proteinúria. Orientar elevação das pernas, movimentos dos tornozelos e avaliar indicação de meia de compressão. Edema de face ou mãos associado a outros sinais exige avaliação para pré-eclâmpsia.'],
    ['Pirose e azia', /pirose|\bazia\b|refluxo/, 32, 'Revisar hábitos alimentares e medicamentos. Fracionar refeições, evitar deitar logo depois de comer e elevar a cabeceira.',
      'Hidróxido de alumínio 60 mg/mL, 10 a 15 mL após as refeições e ao deitar. O quadro também apresenta a combinação de hidróxido de alumínio com magnésio na mesma faixa de volume e horário. '+missingDuration],
    ['Dor lombar ou pélvica', /dor lombar|lombalgia|dor pelvica/, 33, 'Investigar trauma, febre, sintomas urinários, contrações e déficit neurológico. Após avaliação, orientar postura, calor local e alongamento.', analgesia+' '+missingDuration],
    ['Cãibras', /c[ai]+m?bras?\b/, 34, 'Revisar fatores posturais e alimentação. Orientar massagem, calor local e alongamento.'],
    ['Constipação e flatulência', /constipacao|flatulencia|prisao de ventre/, 35, 'Orientar fibras, líquidos e rotina para evacuar. Reavaliar se não melhorar.',
      'Lactulose 667 mg/mL, 1 colher de sopa, no máximo 3 vezes ao dia. O quadro orienta evitar Lactulona no diabetes gestacional e evitar óleo mineral pelo efeito sobre a absorção de vitaminas. '+missingDuration],
    ['Salivação excessiva', /sialorreia|ptialismo|salivacao excessiva/, 35, 'Orientar hidratação, fracionar a alimentação e avaliar o impacto na alimentação e na deglutição.'],
    ['Hiperpigmentação da pele', /hiperpigmentacao|cloasma|melasma/, 36, 'Orientar proteção solar e reduzir a exposição direta ao sol.'],
    ['Dispneia', /dispneia|falta de ar/, 36, 'Avaliar intensidade e início, aferir sinais vitais e auscultar coração e pulmões. Encaminhar para avaliação médica se houver alterações ou piora.'],
    ['Hemorroidas', /hemorroid/, 37, 'Investigar dor intensa, nódulo endurecido e sangramento retal. Orientar fibras, líquidos, higiene e banho de assento morno.', 'Supositório de glicerina se necessário. O quadro não especifica dose, frequência ou duração.'],
    ['Corrimento vaginal', /corrimento|leucorreia|vulvovaginit|candidiase|vaginose|tricomon[ií]ase/, 37,
      'Avaliar mudança de aspecto ou odor, prurido e outros sintomas. Examinar conforme achados. Para escolher o tratamento, confirme a causa na avaliação de corrimento.',
      (_, text) => {
        const regimens = [
          [/candidiase/, 'Para candidíase confirmada, miconazol 2% em creme vaginal por 10 a 14 dias.'],
          [/vaginose/, 'Para vaginose bacteriana confirmada, metronidazol 500 mg VO (2 de 250 mg) a cada 12 horas por 7 dias ou 400 mg VO a cada 8 horas por 7 dias. Consulte o quadro e confirme a apresentação se considerar a alternativa vaginal.'],
          [/tricomon[ií]ase/, 'Para tricomoníase confirmada, metronidazol 400 mg VO a cada 8 horas por 7 dias ou 500 mg VO (2 de 250 mg) a cada 12 horas por 7 dias. O protocolo também orienta tratar a parceria.']
        ].filter(([pattern]) => pattern.test(text));
        return regimens.length === 1 ? regimens[0][1] : 'O esquema depende do diagnóstico. Consulte a avaliação de corrimento e o quadro do protocolo.';
      }, 38],
    ['Epistaxe', /epistaxe|sangramento nasal/, 39, 'Avaliar intensidade e frequência. O quadro sugere compressa fria e avaliação médica quando necessário.', 'Soro nasal, 2 a 4 gotas em cada narina, 3 a 4 vezes ao dia ou conforme necessidade de umidificação. '+missingDuration],
    ['Tenossinovite de De Quervain', /quervain|dor no polegar/, 39, 'Avaliar dor próxima ao polegar e atividades que agravam. Orientar repouso e frio local.'],
    ['Síndrome do túnel do carpo', /tunel do carpo/, 39, 'Avaliar dor e alterações de sensibilidade nas mãos. Orientar posicionamento e exercícios conforme avaliação.'],
    ['Estrias', /\bestrias?\b/, 39, 'Orientar hidratação da pele e ganho de peso adequado. O protocolo contraindica ácido retinoico durante a gravidez.'],
    ['Sangramento gengival', /sangramento gengival|gengivite/, 40, 'Orientar escova macia e higiene suave. Encaminhar para avaliação odontológica quando indicada.'],
    ['Alergia cutânea', /alergia cutanea|reacao alergica|urticaria|prurido cutaneo/, 40, 'Investigar exposição a desencadeantes, localização e extensão. Orientar hidratação da pele e evitar banhos muito quentes.', 'Loratadina 10 mg, 1 comprimido ao dia por 5 dias, conforme avaliação.'],
    ['Hipotireoidismo', /hipotireoidismo/, 41, 'Conferir TSH, T4 livre, tratamento em uso e idade gestacional. O fluxograma 14 define a conduta com levotiroxina conforme exames e peso.', '', 97],
    ['Anemia', /\banemia\b/, 41, 'Revisar hemoglobina, gravidade e tolerância ao ferro. O fluxograma 8 define tratamento e seguimento conforme avaliação.', '', 91]
  ];

  function node(tag, text) {
    const element = document.createElement(tag);
    element.textContent = text || '';
    return element;
  }
  function reference(page, label = 'Protocolo de Toledo · p. '+page) {
    const a = node('a',label);
    a.href = urlForPage(page);
    a.target = '_blank';
    a.rel = 'noopener';
    return a;
  }
  function panel(title) {
    const aside = node('aside');
    aside.className = 'pn-2026';
    aside.append(node('span','Pré-natal de Toledo · 5ª edição (2026)'),node('h3',title));
    return aside;
  }
  function row(parent,label,text) {
    const p = node('p');
    p.append(node('strong',label+' '),document.createTextNode(text));
    parent.append(p);
  }
  function advice(text, context) {
    const {ig, alarm, allergies, hypothesis} = context;
    return rules.filter(([,pattern])=>pattern.test(text)).map(([title,,page,care,scheme,related])=>{
      const medication = hypothesis||alarm?'':typeof scheme === 'function'?scheme(ig,text,context):scheme;
      return {title,page,care:alarm?'Priorizar a avaliação e o fluxo de urgência correspondente aos sinais registrados.':care,related,alarm,
        medication: medication && allergies.trim()
          ? 'Há alergias registradas. Confira compatibilidade no quadro original antes de escolher um esquema.'
          : medication};
    });
  }
  function renderAdvice(item) {
    const box = panel(item.title);
    if (item.alarm) row(box,'Prioridade','A presença de sinal de alarme exige avaliação médica ou obstétrica antes do tratamento sintomático.');
    row(box,'Avaliação e cuidados',item.care);
    if (item.medication) row(box,'Prescrição de referência',afterCare+' '+item.medication);
    const links = node('div');
    links.className = 'care-links';
    links.append(reference(item.page));
    if(item.related) links.append(reference(item.related));
    box.append(links);
    return box;
  }

  const exam = [
    ['Avaliação geral','Aferir os sinais vitais. Avaliar estado nutricional e registrar o consumo alimentar. Examinar região cervical, boca e mamas por inspeção e palpação.'],
    ['Edema e circulação','Observar face e membros inferiores, varizes e sinais inflamatórios.'],
    ['Avaliação obstétrica','Palpar para identificar situação e apresentação fetal, acompanhar altura uterina e auscultar BCF conforme a idade gestacional.'],
    ['O que perguntar','Investigar perdas vaginais, corrimento e sintomas urinários.'],
    ['Exame especular','Realizar avaliação ginecológica com exame clínico do colo na primeira consulta ou nas subsequentes. A coleta de rastreamento segue as indicações da seção 9.2.']
  ];
  const risk = [
    ['Habitual',60,'Acompanhamento pela APS. Reavaliar o risco em todas as consultas.',[
      'Obesidade grau I ou II (IMC abaixo de 40). Até dois abortos precoces anteriores (até 12 semanas).',
      'Ameaça de aborto com avaliação na maternidade de referência. Hipotireoidismo conforme fluxograma. Tabagismo com Fagerström abaixo de 8 ou etilismo com T-ACE abaixo de 2.',
      'Anemia leve (Hb de 9 a 11 g/dL). Depressão ou ansiedade leve. Sífilis sem critério de alto risco.',
      'No critério de raça/cor, autodeclaração parda permanece no risco habitual quando é o único fator.']],
    ['Intermediário',61,'Acompanhamento compartilhado entre APS e atenção especializada.',[
      'Idade abaixo de 15 ou acima de 40 anos. Menos de três anos de estudo. Vulnerabilidade (situação de rua, indígenas, quilombolas ou migrantes). Raça/cor autodeclarada preta.',
      'Fagerström de 8 a 10 ou T-ACE de 2 ou mais. Natimorto prévio. Até dois abortos tardios entre 13 e 20 semanas. Pré-eclâmpsia grave ou eclâmpsia anterior. Bariátrica estabilizada há mais de dois anos e sem comorbidades.',
      'Diabetes gestacional sem insulina. Anemia moderada (Hb de 8 a 8,9 g/dL).']],
    ['Alto risco',63,'Encaminhar conforme o fluxo do AMI e manter o acompanhamento na APS.',[
      'Dependência de drogas ilícitas ou IMC a partir de 40. Cardiopatia em acompanhamento, cirurgia bariátrica não estabilizada ou com comorbidades, cirurgia uterina prévia, colelitíase com repercussão, diabetes tipo 1 ou 2, doença autoimune, doença falciforme (exceto traço), hepatopatias ou doenças neurológicas.',
      'Hipertensão crônica, hipertireoidismo, tromboembolismo prévio, malformação uterovaginal, nefropatia com repercussão, neoplasia, pneumopatia grave ou descompensada, psicose ou depressão grave. Lesão cervical de alto grau ou BI-RADS a partir de 4. Três ou mais abortos espontâneos consecutivos ou três ou mais cesáreas.',
      'Hb abaixo de 8 g/dL, diabetes gestacional com insulina, infecções listadas no quadro, sífilis terciária, resistente à penicilina ou com achado fetal suspeito. Doença hemolítica perinatal, Coombs indireto positivo, gemelaridade, três ou mais ITUs na gestação atual ou um episódio de pielonefrite.',
      'Incompetência cervical, malformação fetal, alteração de crescimento ou volume de líquido, acretismo, placenta prévia após 22 semanas, síndrome hipertensiva da gestação, trabalho de parto prematuro persistente, tromboembolismo, trombofilia ou senescência placentária com comprometimento fetal.']]
  ];
  const records = {
    pna: [
      ['Histórico e relato da gestante','Pergunte se a gestação foi planejada. Registre gestações, abortos, partos e cesáreas, e o que aconteceu nas gestações anteriores. Inclua antecedentes pessoais, doenças prévias e história familiar.'],
      ['Gestação atual','Registre DUM, idade gestacional e data provável do parto. Pergunte sobre medicamentos, substâncias que podem causar dependência, vacinas e data ou tipo do último rastreamento do colo (preventivo ou DNA-HPV).'],
      ['Antes de fechar a evolução','Revise exame físico, realização e resultados dos testes rápidos, Teste da Mãezinha, classificação de risco e seus motivos. Registre orientações, pedidos de exames e prescrições realizadas.']
    ],
    pnc: [
      ['História da consulta','Confira DUM, idade gestacional e data provável do parto. Registre as queixas atuais e pergunte sobre perdas vaginais.'],
      ['Exame e resultados','Registre movimentos fetais, BCF, altura uterina, edema, apresentação fetal e resultados dos exames. Revise o registro de exame especular e de exame clínico das mamas ao longo do seguimento.'],
      ['Avaliação e plano','Reestratifique o risco e registre os fatores encontrados, a conduta e as orientações dadas nesta consulta.']
    ]
  };
  const education = {
    pna: [
      ['1º trimestre',67,[
        'Explique as mudanças do corpo, sintomas comuns, desenvolvimento fetal e cuidados com alimentação, atividade física e higiene. Converse sobre álcool, tabaco e outras substâncias e como a gestante está se sentindo.',
        'Revise calendário vacinal, exames e tratamentos indicados (incluindo parceria quando necessário). Converse sobre ganho de peso e sua relação com diabetes e pré-eclâmpsia.',
        'Pergunte sobre dor em baixo ventre, explique sinais de alerta e onde procurar atendimento. Use a Caderneta da Gestante como apoio.',
        'Converse sobre sexualidade, preparo para a amamentação e benefícios do aleitamento. Oriente sobre a presença e o direito de acompanhante. Incentive a gestante a anotar dúvidas para a próxima consulta.'
      ]]
    ],
    pnc: [
      ['2º trimestre',68,[
        'Explique a importância de avaliar corrimento, sintomas urinários e problemas dentários pelo risco de parto prematuro. Pergunte sobre dor em baixo ventre e oriente quando procurar atendimento.',
        'Revise a suplementação de ferro, o ganho de peso e os riscos de anemia, diabetes e pré-eclâmpsia.',
        'Converse sobre o papel do acompanhante nas consultas, nos grupos e durante a internação. Convide a gestante a trazer suas dúvidas.'
      ]],
      ['3º trimestre',69,[
        'Converse sobre amamentação, doação de leite, visita à maternidade de referência e documentos para levar.',
        'Explique contrações de treinamento, fases do trabalho de parto, opções de posição, alimentação e boas práticas obstétricas. Converse sobre as indicações de intervenções e o direito ao acompanhante.',
        'Oriente a procurar a maternidade de referência diante de contrações frequentes, perda de sangue ou líquido ou redução dos movimentos fetais. Reforce o seguimento semanal a partir de 36 semanas e o fluxo da maternidade se chegar a 41 semanas sem entrar em trabalho de parto.',
        'Planeje o acompanhamento no puerpério. Converse sobre planejamento reprodutivo, consultas após o parto e dúvidas da gestante.'
      ]]
    ]
  };
  function listOf(lines) {
    const ul = node('ul');
    for (const text of lines) ul.append(node('li',text));
    return ul;
  }
  const byId = id => document.getElementById(id);
  const read = (p, key) => byId(p+'-'+key)?.value || '';
  const riskLabels = {habitual:'Habitual',inter:'Intermediário',alto:'Alto risco'};
  const topicTitles = {
    1:['Mudanças do corpo, desenvolvimento fetal, hábitos e bem-estar emocional','Vacinas, exames, tratamento da parceria e ganho de peso','Dor em baixo ventre, sinais de alerta e fluxo de atendimento','Sexualidade, amamentação, acompanhante e dúvidas'],
    2:['Corrimento, sintomas urinários, saúde bucal e sinais de alerta','Ferro, anemia, ganho de peso, diabetes e pré-eclâmpsia','Papel do acompanhante e dúvidas'],
    3:['Amamentação, doação de leite, visita à maternidade e documentos','Contrações, trabalho de parto, boas práticas e acompanhante','Sinais de alerta, retorno semanal e fluxo após 41 semanas','Puerpério e planejamento reprodutivo']
  };
  const visitDate = (p,d={}) => String(d[p+'-data'] || d[p+'-data-hora'] || '').slice(0,10);
  const dateLabel = d => String(d||'').slice(0,10).split('-').reverse().join('/');
  const prefixOf = record => MODULOS_ATENDIMENTO[record.tipo]?.prefix;
  function parse(raw) {
    try {return JSON.parse(raw);} catch {return null;}
  }
  function samePregnancy(p,records=FluxoAPS.registros(p)) {
    const dum=read(p,'dum'), scope=escopoDadosClinicos();
    const date=visitDate(p,{[p+'-data']:read(p,'data'),[p+'-data-hora']:read(p,'data-hora')})||new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'});
    const revised=dating(p);
    if((!dum&&!revised)||!scope.unidade||!temPermissao('ver_historico'))return [];
    return records.filter(record=>{
      const prefix=prefixOf(record), fields=record.dados||{}, seen=visitDate(prefix,fields)||String(record.data||'').slice(0,10);
      const same=!!dum&&fields[prefix+'-dum']===dum||!!revised&&fields[prefix+'-pn26-data-revisada']===revised;
      return ['pna','pnc'].includes(prefix)&&record.unidade===scope.unidade&&same&&seen&&seen<=date;
    });
  }
  function educationItems(p) {
    return education[p].flatMap(([trimester,,topics])=>topics.map((topic,index)=>({
      id:p+'-pn26-edu-'+trimester[0]+'-'+index,trimester,topic,title:topicTitles[trimester[0]][index]
    })));
  }
  function educationSoap(p) {
    const covered=educationItems(p).filter(item=>byId(item.id)?.checked);
    return covered.length?'Orientações realizadas nesta consulta (protocolo 2026)\n'+covered.map(({trimester,title})=>'- '+trimester+' · '+title).join('\n'):'';
  }
  function previousField(records,key) {
    for(const record of records){
      const p=prefixOf(record), data=record.dados;
      const value=data[p+'-pn26-'+key]||data[p+'-'+key];
      if(typeof value==='string'&&value.trim())return value.trim();
    }
    return '';
  }
  function previousRisk(records) {
    for(const record of records){
      const p=prefixOf(record), data=record.dados;
      const confirmed=data[p+'-pn26-risco-confirmado']||data[p+'-risco-reavaliado'];
      if(confirmed)return riskLabels[confirmed]||confirmed;
      if(p==='pna'){
        const controls=window.ESFUsability?.legacyControls('pna')||[];
        const old=Object.entries(data).find(([key,value])=>value?.checked&&key.startsWith('@')&&controls[Number(key.slice(1))]?.name==='risco-pna');
        if(old&&riskLabels[old[1].value])return riskLabels[old[1].value];
      }
    }
    return '';
  }
  function recordedResults(p,records) {
    const cpf=normalizarCPF(read(p,'cpf')),birth=read(p,'nasc'),patientId=window.IdentidadePaciente?.contexto(p,true)?.id;
    const rows=records.flatMap(record=>SeguimentoAPS.resultados(record.dados[prefixOf(record)+'-resultados-vinculados'],cpf,birth,patientId));
    rows.push(...SeguimentoAPS.resultados(read(p,'resultados-vinculados'),cpf,birth,patientId));
    return new Set(rows.map(SeguimentoAPS.keyOf));
  }
  function requested(p,trimester) {
    if(!['pna','pnc'].includes(p))return new Map();
    const records=samePregnancy(p), results=recordedResults(p,records);
    const once=new Set(['abo','eletro','tsh','epf','htlv','us1','us2','us2m','usColo','us3','usData','totg','gbs']);
    const seen=new Map();
    for(const record of records){
      const order=parse(record.dados[prefixOf(record)+'-exkit-order']);
      if(!order?.confirmedAt||!Array.isArray(order.items))continue;
      for(const item of order.items){
        if(item.status!=='solicitar'||['coombs','vdrl'].includes(item.id))continue;
        const sameTrimester=Number.isFinite(order.ig)&&(order.ig<98?1:order.ig<196?2:3)===trimester;
        if(!once.has(item.id)&&(!sameTrimester||!/^pn[123](?:-2026)?$/.test(item.kit||'')))continue;
        const key=SeguimentoAPS.keyOf({origem:record.id,confirmadoEm:order.confirmedAt,exameId:item.id});
        const id=item.id==='us2'?'us2m':item.id;
        if(!seen.has(id))seen.set(id,(results.has(key)?'Resultado registrado':'Pedido confirmado · resultado ainda não vinculado')+' em '+dateLabel(order.confirmedAt)+'.');
      }
    }
    return seen;
  }
  function followup(p,records) {
    if(!['pna','pnc'].includes(p))return;
    const summary=byId(p+'-pn26-retorno');
    const current=samePregnancy(p,records);
    for(const item of educationItems(p)){
      const status=byId(item.id+'-historico');
      if(!status)continue;
      const covered=current.some(record=>record.dados[item.id]?.checked);
      const tracked=current.some(record=>Object.hasOwn(record.dados,item.id));
      status.textContent=covered?'Já abordado nesta gestação':tracked?'Para retomar':'';
    }
    if(summary){
      const gestation=read(p,'ig'), due=read(p,'dpp');
      const maternity=read(p,'pn26-maternidade')||previousField(current,'maternidade');
      const referralStatus=read(p,'pn26-encaminhamento-status')||previousField(current,'encaminhamento-status');
      const referral=referralStatus==='Concluído'?'':read(p,'pn26-encaminhamento')||previousField(current,'encaminhamento');
      const pastRisk=previousRisk(current);
      const results=recordedResults(p,current);
      const pending=[...SeguimentoAPS.pedidos(current)].filter(([key])=>!results.has(key)).map(([,req])=>req.nome+' · '+dateLabel(req.dataPedido));
      const expanded=[...summary.querySelectorAll('details[open]')].map(item=>item.querySelector('summary')?.textContent);
      summary.replaceChildren();
      const trimester=byId('pnc-trim-big')?.textContent;
      row(summary,'IG e DPP',gestation&&due?[gestation,due,trimester==='—'?'':trimester].filter(Boolean).join(' · '):'Preencha a DUM ou confira a datação.');
      if(maternity)row(summary,'Maternidade de referência',maternity);
      if(pastRisk)row(summary,'Último risco registrado',pastRisk);
      if(referral)row(summary,'Encaminhamento em acompanhamento',referral);
      if(pending.length){
        const details=node('details');
        details.append(node('summary','Exames sem resultado vinculado ('+pending.length+')'),listOf(pending));
        summary.append(details);
      }
      const first=educationItems('pna'), opening=current.filter(record=>prefixOf(record)==='pna');
      if(opening.some(record=>first.some(item=>Object.hasOwn(record.dados,item.id)))){
        const topics=first.map(item=>item.title+' · '+(opening.some(record=>record.dados[item.id]?.checked)?'Já abordado':'Para retomar'));
        const details=node('details');details.append(node('summary','Orientações registradas desde a abertura'),listOf(topics));summary.append(details);
      }
      if(!current.length)summary.append(node('p','Informe o CPF e a DUM da gestação atual para localizar registros anteriores.'));
      else if(!maternity)summary.append(node('p','Maternidade de referência ainda sem registro nesta gestação.'));
      const revised=dating(p),previousDating=previousField(current,'data-revisada');
      if(revised)row(summary,'Data de início revista por ultrassom',dateLabel(revised));
      else if(previousDating){
        row(summary,'Datação registrada anteriormente',dateLabel(previousDating));
        const use=node('button','Usar datação registrada');use.type='button';use.className='btn btn-s';
        use.onclick=()=>{
          const field=byId(p+'-pn26-data-revisada');
          if(previousField(samePregnancy(p),'data-revisada')!==previousDating)return;
          field.value=previousDating;
          field.dispatchEvent(new Event('change',{bubbles:true}));
        };
        summary.append(use);
      }
      else summary.append(node('p','No primeiro retorno após o ultrassom, confira a idade gestacional e registre a data revisada quando indicada.'));
      for(const details of summary.querySelectorAll('details'))details.open=expanded.includes(details.querySelector('summary').textContent);
    }
    updateRisk(p);
  }
  function input(label,id,type='text') {
    const wrap=node('label',label),control=node('input');
    control.id=id;control.type=type;control.className='aps-new';
    wrap.className=type==='checkbox'?'pn-2026-check':'f';
    if(type==='checkbox')wrap.prepend(control);else wrap.append(control);
    return {wrap,control};
  }
  function returnPanel() {
    const box=panel('Resumo da gestação atual'),body=node('div'),edit=node('details');
    body.id='pnc-pn26-retorno';
    edit.append(node('summary','Registrar datação, maternidade ou encaminhamento'));
    for(const [key,label,type] of [
      ['data-revisada','Data provável de início da gestação após revisão do ultrassom','date'],
      ['maternidade','Maternidade de referência','text'],
      ['encaminhamento','Encaminhamento pendente ou em acompanhamento','text']
    ]){
      const {wrap,control}=input(label,'pnc-pn26-'+key,type);
      if(type==='text')control.maxLength=200;
      if(type==='date')control.addEventListener('change',()=>calcIG('pnc'));
      edit.append(wrap);
    }
    const status=node('select'),label=node('label','Situação do encaminhamento');
    status.id='pnc-pn26-encaminhamento-status';status.className='aps-new';label.className='f';
    for(const caption of ['','Pendente','Em acompanhamento','Concluído'])status.add(new Option(caption||'Não informado',caption));
    label.append(status);edit.append(label);
    box.append(body,edit,reference(16,'Datação e prontuário · p. 16'));
    byId('pnc-2').closest('.pg').querySelector('.tabs').before(box);
    byId('pnc-ig-banner').hidden=true;
    box.dataset.prenatalFollowup='';
  }
  function dating(p) {
    const revised=read(p,'pn26-data-revisada');
    if(!revised)return '';
    const date=read(p,'data')||new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'});
    const days=(Date.parse(date)-Date.parse(revised))/86400000;
    return Number.isFinite(days)&&days>=0&&days<=307?revised:'';
  }
  function dateText(p) {
    const revised=dating(p);
    return revised?'Datação revista após ultrassom. Data provável de início da gestação: '+dateLabel(revised)+'.':'';
  }
  const comorbidity = key => !!document.querySelector('#pna-comorbidades-list [data-comorb="'+key+'"]:checked');
  const age = p => parseInt(read(p,'idade'),10);
  const bmi = () => parseFloat(read('pna','imc').replace(',','.'));
  const race = p => read(p,'raca') || (p==='pnc'?previousField(samePregnancy(p),'raca'):'');
  function riskFacts(p) {
    const known=[
      ['inter','Idade abaixo de 15 ou acima de 40 anos',age(p)<15||age(p)>40],
      ['inter','Raça/cor autodeclarada preta',race(p)==='Preta']
    ];
    if(p==='pna'){
      known.push(
        ['inter','Sem escolaridade',read(p,'escol')==='Sem escolaridade'],
        ['inter','Óbito fetal anterior',comorbidity('obito')],
        ['alto','IMC a partir de 40',bmi()>=40],
        ['alto','Três ou mais cesáreas anteriores',Number(read(p,'ces'))>=3],
        ['alto','Hipertensão arterial crônica',comorbidity('has')],
        ['alto','Diabetes prévio à gestação',comorbidity('dm')],
        ['alto','Hipertireoidismo',comorbidity('hipertireoide')],
        ['alto','HIV',comorbidity('hiv')]
      );
    }
    const checked=[...byId(p+'-pn26-risk-review').querySelectorAll('input[data-risk]:checked')];
    return known.filter(([, ,applies])=>applies).map(([level,label])=>({level,label}))
      .concat(checked.map(field=>({level:field.dataset.risk,label:field.dataset.label})));
  }
  function updateRisk(p) {
    const view=byId(p+'-pn26-risk-result');
    if(!view)return;
    const facts=riskFacts(p),reviewed=byId(p+'-pn26-risk-reviewed')?.checked;
    const newRisk=facts.some(f=>f.level==='alto')?'alto':facts.length?'inter':reviewed?'habitual':'';
    const previous=p==='pna'?window.ultimoRiscoPna: null;
    const previousLabel=p==='pna'?riskLabels[previous?.nivel]:read('pnc','risco-reavaliado')||previousRisk(samePregnancy(p));
    const rows=p==='pnc'&&previousLabel?[node('p','Referência registrada anteriormente · '+previousLabel)]:[];
    rows.push(node('p','5ª edição · '+(newRisk?riskLabels[newRisk]+' pelos critérios '+(reviewed?'revisados':'já identificados'):'Revise os critérios de 2026 antes de concluir.')));
    if(facts.length)rows.push(listOf([...new Set(facts.map(f=>f.label))]));
    if(race(p)==='Parda'&&(previous?.criterios?.some(f=>/parda/i.test(f.motivo))||p==='pnc'))rows.push(node('p','Diferença em raça/cor: a edição de 2026 retira a autodeclaração parda como critério isolado. Outros fatores continuam valendo.'));
    view.replaceChildren(...rows);
  }
  function confirmedRisk(p) {
    const level=read(p,'pn26-risco-confirmado');
    if(!Object.hasOwn(riskLabels,level))return null;
    return {level,label:riskLabels[level],criteria:read(p,'pn26-risco-justificativa').trim()};
  }
  const riskExtra = {
    inter:[
      'Menos de três anos de estudo','Vulnerabilidade conforme Quadro 15','Raça/cor autodeclarada preta',
      'Tabagismo com Fagerström de 8 a 10','Etilismo com T-ACE a partir de 2','Óbito fetal anterior',
      'Até dois abortos tardios (13–20 semanas)','Pré-eclâmpsia grave ou eclâmpsia na gestação anterior',
      'Bariátrica estabilizada há mais de 2 anos sem comorbidades','Diabetes gestacional sem insulina','Anemia moderada (Hb de 8 a 8,9 g/dL)'
    ],
    alto:[
      'Dependência de drogas ilícitas ou obesidade com IMC a partir de 40','Condição clínica prévia de alto risco (Quadro 16)',
      'Três ou mais abortos espontâneos consecutivos ou três ou mais cesáreas','Anemia grave (Hb abaixo de 8 g/dL)',
      'Diabetes gestacional com insulina','Infecção com critério de alto risco (Quadro 16)','Gestação gemelar',
      'Três ou mais ITUs na gestação atual ou pielonefrite','Isoimunização Rh ou doença hemolítica perinatal',
      'Síndrome hipertensiva na gestação','Outra complicação obstétrica ou fetal de alto risco (Quadro 16)'
    ]
  };
  function riskReview(p,box) {
    const view=node('div'),check=node('details'),form=node('div');
    view.id=p+'-pn26-risk-result';view.className='pn-2026-result';
    check.id=p+'-pn26-risk-review';
    check.append(node('summary','Marcar critérios encontrados'));
    for(const [level,labels] of Object.entries(riskExtra)){
      check.append(node('h4',riskLabels[level]));
      labels.forEach((label,index)=>{
        const {wrap,control}=input(label,p+'-pn26-risk-'+level+'-'+index,'checkbox');
        control.dataset.risk=level;control.dataset.label=label;check.append(wrap);
      });
    }
    check.append(input('Revisei os critérios de 2026 para esta consulta',p+'-pn26-risk-reviewed','checkbox').wrap);
    const select=node('select'),reason=node('textarea'),label=node('label','Classificação confirmada pelo profissional (2026)'),
      reasonLabel=node('label','Critérios confirmados e justificativa, se necessário');
    for(const [name,caption] of [['','Selecionar após avaliar'],...Object.entries(riskLabels)])select.add(new Option(caption,name));
    select.id=p+'-pn26-risco-confirmado';reason.id=p+'-pn26-risco-justificativa';reason.rows=2;
    select.className=reason.className='aps-new';
    label.className=reasonLabel.className='f';label.append(select);reasonLabel.append(reason);
    form.append(label,reasonLabel);box.append(view,check,form);
  }
  const peFactors = [
    ['previa','Pré-eclâmpsia na gestação anterior',()=>comorbidity('peprev')],
    ['has','Hipertensão arterial crônica',()=>comorbidity('has')],
    ['gemelar','Gestação gemelar atual',null],
    ['diabetes','Diabetes tipo 1 ou 2 anterior à gestação',()=>comorbidity('dm')],
    ['assistida','Fertilização in vitro ou reprodução assistida',null],
    ['imc','IMC acima de 30',()=>bmi()>30],
    ['renal','Doença renal',()=>comorbidity('nefro')],
    ['autoimune','Doença autoimune (ex.: lúpus ou SAF)',null],
    ['usg','Morfológico de 1º trimestre com alto risco de pré-eclâmpsia',null],
    ['primeira','Primeira gestação',()=>Number(read('pna','g'))===1],
    ['idade','Idade materna a partir de 35 anos',()=>age('pna')>=35],
    ['intervalo','Intervalo interpartal maior que 10 anos',null],
    ['familia','Pré-eclâmpsia em mãe ou irmã',null],
    ['desfecho','Gestação anterior com desfecho adverso previsto no anexo',null],
    ['raca','Raça/cor autodeclarada preta',()=>read('pna','raca')==='Preta']
  ];
  function preeclampsia(anchor) {
    const box=panel('Avaliar prevenção de pré-eclâmpsia na abertura'),list=node('details'),result=node('div');
    result.id='pna-pn26-pe-result';result.setAttribute('role','status');
    list.append(node('summary','Conferir e confirmar fatores do Anexo 8'));
    peFactors.forEach(([key,label],index)=>{
      if(index===0||index===9)list.append(node('h4',index===0?'Um fator já atinge o critério':'São necessários dois fatores deste grupo'));
      const {wrap,control}=input(label,'pna-pn26-pe-'+key,'checkbox'),suggestion=node('small');
      suggestion.id=control.id+'-sugestao';wrap.append(suggestion);list.append(wrap);
    });
    box.append(list,result,reference(119,'Anexo 8 · p. 119'));
    anchor.after(box);updatePreEclampsia();
  }
  function updatePreEclampsia() {
    const view=byId('pna-pn26-pe-result');if(!view)return;
    const confirmed=[],suggested=[];
    peFactors.forEach(([key,label,hint],index)=>{
      const field=byId('pna-pn26-pe-'+key),fromRecord=hint?.()&&!field.checked;
      byId(field.id+'-sugestao').textContent=fromRecord?'Identificado no formulário · conferir':'';
      if(fromRecord)suggested.push(label);
      if(field.checked)confirmed.push({label,group:index<9?1:2});
    });
    const qualifies=confirmed.some(item=>item.group===1)||confirmed.filter(item=>item.group===2).length>=2;
    view.replaceChildren(node('p',qualifies?'Critérios atingidos. Conferir indicação e contraindicações do AAS conforme o Anexo 8.':
      confirmed.length?'Critérios não atingidos com os fatores confirmados até aqui.':'Confirme os fatores encontrados. Nenhuma profilaxia foi registrada.'));
    if(confirmed.length)view.append(listOf(confirmed.map(item=>item.label)));
    if(suggested.length)view.append(node('p','Dados a conferir: '+suggested.join(' · ')));
  }
  const schedule = ['Manhã','Meio-dia / tarde','Noite'];
  const medicationEditors = new Map();
  function savedMedications(p) {
    const rows=parse(read(p,'pn26-med-list'));
    return Array.isArray(rows)?rows.filter(row=>row&&typeof row.name==='string'&&typeof row.strength==='string'&&
      ['mg','g','mcg','mg/mL','UI','%'].includes(row.unit)&&Array.isArray(row.turns)&&row.turns.length===3):[];
  }
  function medicationText(p) {
    const structured=savedMedications(p).filter(row=>row.name.trim()).map(row=>{
      const values=row.turns.map(v=>String(v??'').trim().replace(',','.'));
      const turns=values.map(v=>v===''?0:/^\d{1,2}(?:\.\d{1,2})?$/.test(v)?Number(v):NaN);
      const frequency=turns.filter(Boolean).length;
      const dose=turns.map(n=>String(n).replace('.',',')).join('-');
      const timing=turns.some(Number.isNaN)?'horários a conferir':frequency?frequency+'×/dia · '+dose:'horário não registrado';
      return [row.name.trim(),row.strength.trim()&&row.strength.trim()+' '+row.unit,timing].filter(Boolean).join(' · ');
    });
    return [...structured,read(p,'med').trim()].filter(Boolean).join('\n');
  }
  function medicationEditor(p) {
    const box=node('div'),list=node('div'),add=node('button','Adicionar medicamento'),state=node('textarea');
    box.className='pn-med-editor';add.type='button';add.className='btn btn-s';
    state.hidden=true;state.id=p+'-pn26-med-list';state.className='aps-new';
    box.append(node('h3','Medicamentos em uso'),node('p','Informe a quantidade que a paciente usa em cada turno. Use 0 nos turnos sem dose.'),list,add,state);
    function save() {
      const rows=[...list.children].map(row=>{
        const fields=row.querySelectorAll('input,select');
        return {name:fields[0].value,strength:fields[1].value,unit:fields[2].value,turns:[...fields].slice(3).map(control=>control.value)};
      });
      state.value=rows.some(row=>row.name||row.strength||row.turns.some(v=>Number(v)>0))?JSON.stringify(rows):'';
      state.dispatchEvent(new Event('input',{bubbles:true}));
    }
    function addRow(record={name:'',strength:'',unit:'mg',turns:['0','0','0']}) {
      const row=node('div'),unit=node('select'),unitLabel=node('label','Unidade'),frequency=node('output'),remove=node('button','Remover');
      row.className='pn-med-row';unitLabel.className='f';remove.type='button';remove.className='btn btn-s';
      const named=input('Nome do medicamento','');named.control.removeAttribute('id');named.control.value=record.name;named.control.maxLength=120;
      const strength=input('Concentração','');strength.control.removeAttribute('id');strength.control.value=record.strength;strength.control.inputMode='decimal';strength.control.maxLength=16;
      for(const item of ['mg','g','mcg','mg/mL','UI','%'])unit.add(new Option(item,item));unit.value=record.unit;unitLabel.append(unit);
      const turns=schedule.map((caption,index)=>{
        const item=input(caption,'','number');item.control.removeAttribute('id');
        item.control.min='0';item.control.max='99';item.control.step='0.01';item.control.value=record.turns[index]??'0';
        return item;
      });
      const update=()=>{const count=turns.filter(({control})=>control.validity.valid&&Number(control.value)>0).length;
        frequency.textContent=count?count+' vez'+(count===1?'':'es')+' ao dia':'Turnos a informar';};
      for(const control of [named.control,strength.control,unit,...turns.map(item=>item.control)])control.classList.add('aps-new');
      row.addEventListener('input',()=>{update();save();});
      remove.onclick=()=>{row.remove();save();add.focus();};
      row.append(named.wrap,strength.wrap,unitLabel,...turns.map(item=>item.wrap),frequency,remove);list.append(row);update();
      return named.control;
    }
    add.onclick=()=>addRow().focus();
    medicationEditors.set(p,()=>{list.replaceChildren();for(const row of savedMedications(p))addRow(row);});
    const legacy=byId(p+'-med')?.closest('.f');
    if(legacy){
      const history=node('details'),container=node('div');history.append(node('summary','Registro em texto livre'));
      legacy.before(container);container.append(box,history);history.append(legacy);
    }else byId(p+'-2').append(box);
  }
  function familyEditor() {
    const group=byId('pna-familiares-list'),choices=node('datalist');
    choices.id='pn26-familiares';
    for(const family of ['Mãe','Pai','Irmã','Irmão','Avó','Avô','Tia','Tio','Filha','Filho','Outro familiar'])choices.append(new Option(family));
    group.after(choices);
    [...group.querySelectorAll(':scope > label')].forEach((label,index)=>{
      const checkbox=label.querySelector('input'),name=label.textContent.trim(),row=node('div');
      const {wrap,control}=input('Familiar que teve','pna-pn26-familiar-'+index);
      control.setAttribute('list',choices.id);control.setAttribute('aria-label','Familiar que teve '+name);
      control.placeholder='Ex.: mãe ou pai';control.maxLength=100;
      row.className='pn-family-entry';row.dataset.condition=name;
      label.before(row);row.append(label,wrap);
      const update=()=>{wrap.hidden=!checkbox.checked;control.disabled=!checkbox.checked;};checkbox.addEventListener('change',update);update();
    });
  }
  function familyText() {
    return [...document.querySelectorAll('#pna-familiares-list .pn-family-entry')].filter(row=>row.querySelector('input[type=checkbox]').checked)
      .map(row=>[row.dataset.condition,row.querySelector('input[type=text]').value.trim()].filter(Boolean).join(' — ')).join('; ');
  }
  function mount() {
    for (const [prefix, examPane] of [['pna','pna-4'],['pnc','pnc-3']]) {
      const opening=prefix==='pna';
      const historyBox=panel(opening?'O que registrar na primeira consulta':'O que registrar no retorno de pré-natal');
      for(const [label,text] of records[prefix]) row(historyBox,label,text);
      historyBox.append(reference(opening?66:67,opening?'Seção 15.1 · p. 66':'Seção 15.2 · p. 67'));
      const historyPane=document.getElementById(opening?'pna-3':'pnc-2');
      historyPane.prepend(historyBox);
      const educationBox=panel('Orientações para conversar com a gestante');
      for(const [trimester,page] of education[prefix]){
        const details=node('details');
        details.append(node('summary',trimester));
        educationItems(prefix).filter(item=>item.trimester===trimester).forEach(item=>{
          const {wrap}=input(item.title,item.id,'checkbox'),status=node('small');
          status.id=item.id+'-historico';
          wrap.append(status,node('small',item.topic));details.append(wrap);
        });
        details.append(reference(page));
        educationBox.append(details);
      }
      educationBox.append(node('p','Marque os temas abordados para incluir no Plano do SOAP.'));
      historyPane.append(educationBox);
      const examBox = panel('Roteiro do exame físico e obstétrico');
      for (const [label, text] of exam) row(examBox,label,text);
      examBox.append(reference(19,'Seção 9.1 · pp. 19–20'));
      document.getElementById(examPane).prepend(examBox);
      const riskBox = panel('Estratificação e vinculação assistencial');
      riskBox.append(node('p','Confirme a maternidade de referência na abertura e reavalie o risco em todas as consultas.'));
      row(riskBox,'Mudança em raça/cor','Autodeclaração parda, isoladamente, mantém o risco habitual. O critério de risco intermediário se aplica à autodeclaração preta.');
      for (const [title,page,followup,criteria] of risk) {
        const group = node('details');
        group.append(node('summary',title),node('p',followup),listOf(criteria),reference(page));
        riskBox.append(group);
      }
      const flow = node('div');
      flow.className = 'care-links';
      flow.append(reference(86,'Encaminhamento na EAP'),reference(87,'Encaminhamento na ESF'));
      riskBox.append(flow);
      riskReview(prefix,riskBox);
      if (opening) {
        const card=byId('pna-risco-automatico').closest('.card');
        const previous=node('details');
        previous.className='ux-clinical-details';
        previous.append(node('summary','Consultar classificação e critérios anteriores'));
        const heading=card.querySelector(':scope > .ct');
        const fields=[...card.children].filter(child=>child!==heading);
        previous.append(...fields);
        card.append(riskBox,previous);
        preeclampsia(riskBox);
      }
      else (document.getElementById('pnc-risco-reavaliado')?.parentElement || document.getElementById(examPane)).before(riskBox);
      medicationEditor(prefix);
      const shortcut=node('button','Preparar exames de 2026');
      shortcut.className='btn btn-s';shortcut.type='button';
      shortcut.onclick=()=>{
        const {ig}=ESFExames.context(prefix);
        if(!Number.isFinite(ig)||ig<0||ig>43){showToast('Confirme a idade gestacional antes de escolher o kit de exames.');return;}
        const id='pn'+(ig<14?1:ig<28?2:3)+'-2026';
        ESFExames.build(prefix,id);ESFExames.open(prefix,id);
      };
      const action=node('div');action.className='brow';action.append(shortcut);historyBox.append(action);
      const module=historyPane.closest('.pg');
      let cpf='',timer;
      for(const event of ['input','change'])module.addEventListener(event,e=>{
        if(e.target.id===prefix+'-cpf'){
          const next=normalizarCPF(e.target.value);
          if(cpf&&cpf!==next){
            module.querySelectorAll('[id^="'+prefix+'-pn26-"].aps-new').forEach(control=>{
              if(control.type==='checkbox')control.checked=false;else control.value='';
            });
            medicationEditors.get(prefix)?.();
            calcIG(prefix);
          }
          cpf=next.length===11?next:'';
        }
        if(e.target.closest('[id$="-pn26-retorno"],.consultation-protocol')||Object.values(SOAP_IDS_MODULO[prefix]||{}).includes(e.target.id))return;
        clearTimeout(timer); timer=setTimeout(()=>{
          if(prefix==='pnc')followup(prefix,FluxoAPS.registros(prefix));
          else {updateRisk(prefix);updatePreEclampsia();}
        },60);
      });
      module.addEventListener('prenatal-record-restored',()=>{cpf=normalizarCPF(read(prefix,'cpf'));});
    }
    familyEditor();returnPanel();
    const restore=window.restaurarDadosModulo;
    window.restaurarDadosModulo=function(p,...args){
      const result=restore.call(this,p,...args);
      if(['pna','pnc'].includes(p)){
        byId(p+'-2').closest('.pg').dispatchEvent(new Event('prenatal-record-restored'));
        if(p==='pnc'){medicationEditors.get(p)?.();followup(p,FluxoAPS.registros(p));}
        else clear(p);
      }
      return result;
    };
    updateRisk('pna');followup('pnc',[]);
  }
  function clear(p) {
    if(!p||p==='pna'){
      medicationEditors.get('pna')?.();syncFamilyFields();updatePreEclampsia();updateRisk('pna');
    }
    if(!p||p==='pnc'){
      medicationEditors.get('pnc')?.();
      if(byId('pnc-pn26-retorno'))followup('pnc',[]);
    }
  }
  function syncFamilyFields() {
    for(const control of document.querySelectorAll('#pna-familiares-list .pn-family-entry input[type=checkbox]')){
      const row=control.closest('.pn-family-entry'),relative=row.querySelector('input[type=text]');
      relative.disabled=!control.checked;relative.closest('label').hidden=!control.checked;
    }
  }
  const options = rules.map(([title,rx])=>({title,rx}));
  window.Prenatal2026 = {source,urlForPage,advice,renderAdvice,options,requested,followup,dating,dateText,confirmedRisk,educationSoap,medicationText,familyText,clear};
  document.addEventListener('DOMContentLoaded',mount);
})();
