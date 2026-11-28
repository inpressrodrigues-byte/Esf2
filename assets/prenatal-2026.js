/* Protocolo Municipal de Enfermagem de Toledo, 5ª edição. As páginas abaixo são as impressas. */
(() => {
  'use strict';
  const source = 'https://www.toledo.pr.gov.br/sites/default/files/paginabasica-2026-11/protocolo_pre_natal_final_assinado.pdf';
  const missingDuration = 'O quadro não informa duração em dias.';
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
    ['Queixas urinárias ou ITU', /disuria|\bitu\b|infeccao urinaria|bacteriuria|urocultura positiva|queixa urinaria|urgencia miccional|nicturia/, 30,
      'Diferenciar frequência urinária isolada, bacteriúria assintomática e sintomas de ITU. Em caso de disúria, colher urocultura antes do antibiótico se possível. Febre, dor lombar com sintomas urinários ou suspeita de pielonefrite requerem avaliação imediata.',
      (ig, text) => {
        if (/bacteriuria assintomatica|urocultura positiva/.test(text) && !/disuria|sintomas urinarios/.test(text)) return 'Na bacteriúria assintomática confirmada, escolher antibiótico pelo antibiograma e repetir a urocultura após o tratamento. A duração depende do esquema escolhido.';
        if (!/disuria|\bitu\b|infeccao urinaria/.test(text)) return 'Para frequência ou urgência miccional isolada, o quadro orienta avaliar os sintomas associados antes de indicar antibiótico.';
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
    a.href = source+'#page='+(page+2);
    a.target = '_blank';
    a.rel = 'noopener';
    return a;
  }
  function panel(title) {
    const aside = node('aside');
    aside.className = 'pn-2026';
    aside.append(node('span','Novo protocolo · 2026'),node('h3',title));
    return aside;
  }
  function row(parent,label,text) {
    const p = node('p');
    p.append(node('strong',label+' '),document.createTextNode(text));
    parent.append(p);
  }
  function advice(text, context) {
    const {ig, alarm, allergies} = context;
    return rules.filter(([,pattern])=>pattern.test(text)).map(([title,,page,care,scheme,related])=>{
      const medication = typeof scheme === 'function' ? scheme(ig,text) : scheme;
      return {title,page,care,related,alarm,
        medication: alarm ? '' : medication && allergies.trim()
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
  function mount() {
    for (const [prefix, examPane] of [['pna','pna-4'],['pnc','pnc-3']]) {
      const opening=prefix==='pna';
      const historyBox=panel(opening?'O que registrar na primeira consulta':'O que registrar no retorno de pré-natal');
      for(const [label,text] of records[prefix]) row(historyBox,label,text);
      historyBox.append(reference(opening?66:67,opening?'Seção 15.1 · p. 66':'Seção 15.2 · p. 67'));
      const historyPane=document.getElementById(opening?'pna-3':'pnc-2');
      historyPane.prepend(historyBox);
      const educationBox=panel('Orientações para conversar com a gestante');
      for(const [trimester,page,lines] of education[prefix]){
        const details=node('details');
        details.append(node('summary',trimester),listOf(lines),reference(page));
        educationBox.append(details);
      }
      historyPane.append(educationBox);
      const examBox = panel('Roteiro do exame físico e obstétrico');
      for (const [label, text] of exam) row(examBox,label,text);
      examBox.append(reference(19,'Seção 9.1 · pp. 19–20'));
      document.getElementById(examPane).prepend(examBox);
      const riskBox = panel('Estratificação e vinculação assistencial');
      riskBox.append(node('p','Confirme a maternidade de referência na abertura e reavalie o risco em todas as consultas.'));
      row(riskBox,'Mudança em raça/cor','Autodeclaração parda, isoladamente, mantém o risco habitual. O critério de risco intermediário se aplica à autodeclaração preta.');
      if(prefix==='pna') row(riskBox,'Comparação','A classificação automática abaixo ainda usa a 4ª edição. Confira os critérios de 2026 antes de definir a conduta.');
      for (const [title,page,followup,criteria] of risk) {
        const group = node('details');
        group.append(node('summary',title),node('p',followup),listOf(criteria),reference(page));
        riskBox.append(group);
      }
      const flow = node('div');
      flow.className = 'care-links';
      flow.append(reference(86,'Encaminhamento na EAP'),reference(87,'Encaminhamento na ESF'));
      riskBox.append(flow);
      if (prefix === 'pna') document.getElementById('pna-risco-automatico').before(riskBox);
      else (document.getElementById('pnc-risco-reavaliado')?.parentElement || document.getElementById(examPane)).before(riskBox);
    }
  }
  const options = rules.map(([title,rx])=>({title,rx}));
  window.Prenatal2026 = {advice,renderAdvice,options};
  document.addEventListener('DOMContentLoaded',mount);
})();
