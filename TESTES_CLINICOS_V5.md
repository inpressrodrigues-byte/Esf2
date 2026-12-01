# Testes clínicos e simulação da V5

Dados fictícios e ambiente local. As suítes da linha de base cobrem recortes do atendimento já implementados. A rodada de 50 atendimentos completos, iniciados e encerrados por interação, continua pendente.

| Recorte | Regra verificada | Evidência técnica | Escopo restante |
|---|---|---|---|
| Abertura e retorno de pré-natal | Datação, triagem com procedência, risco com revisão e rotina de exame por edição. | `tests/estratificacao.test.cjs`, `tests/exames-browser.test.cjs`, `tests/soap-etapas-browser.test.cjs`. | Percursos completos com revisão profissional e registro de tempo, cliques e redundâncias. |
| Gravidade obstétrica e sinais recentes | Sangramento, perda de líquido, convulsão, PA grave e distinção de histórico e negação. | `tests/prumo-v4.test.cjs`, `tests/refatoracao-browser.test.cjs`. | Homologação dos cenários, sinais combinados e referência local. |
| Urinário, ginecológico e contracepção | Hipótese e confirmação separadas, contexto da gestação, alergias e critérios de elegibilidade. | `tests/exames.test.cjs`, `tests/saude-mulher.test.cjs`, `tests/corrimento-prenatal-browser.test.cjs`. | Validação institucional por medicação, contraindicação e competência. |
| Puericultura e avaliação geral | Crescimento, medida ausente, gravidade respiratória e rastreio de desenvolvimento incompleto. | `tests/crescimento.test.cjs`, `tests/refatoracao-browser.test.cjs`. | Avaliação específica de prematuros, erros de unidade e atendimentos completos. |
| Demanda, Hiperdia, feridas e puerpério | Alertas e achados salvos no SOAP com o contexto disponível. | `tests/clinical-review-browser.test.cjs`, `tests/fluxo-browser.test.cjs`. | Validação da fonte por cenário, seguimento, prontuário e retorno. |
| Testes rápidos, Preventivo e documentos | Resultado explícito, DNA-HPV separado, impressão fictícia e preservação da identidade. | `tests/refatoracao-browser.test.cjs`. | Fechamento do percurso com documentos e notificação avaliados pela equipe. |
| Agenda integrada | Retorno confirmado antes do SOAP, finalização após persistência do atendimento, compatibilidade por CPF e visões do calendário. | `tests/prumo-v4-browser.test.cjs`, `tests/ubs-access.test.cjs`. | Concorrência real, perda de resposta, métricas e usuários simultâneos em banco isolado. |

As fontes e páginas mapeadas constam na [matriz protocolar](MATRIZ_PROTOCOLAR_PRUMO_APS.md). Teste de comportamento do código, simulação assistencial completa e validação clínica pela equipe são etapas distintas.
