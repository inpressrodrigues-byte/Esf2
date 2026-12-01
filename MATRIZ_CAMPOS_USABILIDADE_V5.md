# Matriz de campos e usabilidade da V5

Recorte inicial para validar reaproveitamento e duplicidades. Identificadores usam o prefixo do módulo nos controles compartilhados. O inventário completo por campo, incluindo controles gerados, continua pendente.

| Módulo e etapa | Campo ou identificador | Finalidade e origem | Exibição e obrigatoriedade atuais | Recuperação ou cálculo | Decisão inicial |
|---|---|---|---|---|---|
| Consultas, Subjetivo | `<prefixo>-nome`, `<prefixo>-cpf`, `<prefixo>-identidade`, `<prefixo>-nasc` | Identificação e vínculo em consulta, documentos e prontuário. | CPF ou identidade interna nos fluxos compatíveis. Nascimento depende do fluxo e do documento. | Cadastro, agenda ou prontuário. | Essencial e recuperável. Preservar fonte de identificação e alternativa sem CPF. |
| Pré-natal, Subjetivo | `pna-dum`, `pnc-dum`, IG e DPP | Datação gestacional e contexto para regras. | Abertura e seguimento, conforme dados conhecidos. | DUM recuperada quando válida; IG e DPP calculáveis. | Manter no Subjetivo e evitar nova digitação em retorno quando a origem for conhecida. |
| Consultas, Subjetivo | Queixa principal e dados da entrevista | Registro do motivo na fala da pessoa, história e contexto. | Conforme módulo. Queixas estruturadas acionam avaliação. | Motivo da agenda disponível como contexto. | Registrar relato livre e sintomas estruturados quando prestam funções distintas. Conferir repetição no SOAP. |
| Consultas, Objetivo | `<prefixo>-triagem-agenda`, PA, FC, FR, temperatura, SpO₂ | Origem da triagem e nova medida quando realizada. | Após acolhimento e conforme tipo de consulta. | Agenda preenche a medida original. | Recuperável. Preservar a diferença entre medida de acolhimento e da consulta. |
| Preventivo, Objetivo e Planejamento | `prev-metodo`, `prev-hpv-amostra`, `prev-hpv-conduta` | Coleta, resultado molecular e plano documentado. | Fluxo condicional por método e resultado. | Registro prévio quando vinculado à pessoa. | Preservar caminhos de citologia, DNA-HPV e investigação de sintomas. |
| IST, Objetivo | Controles de teste rápido por agravo | Resultado, laudo e notificação quando pertinente. | Resultado explícito, inclusive inválido. | Mesmo resultado pode alimentar SOAP e documento. | Fonte compartilhada. Auditar o vínculo em todas as variantes de ficha. |
| Saúde da Mulher, Avaliação | Perguntas de elegibilidade contraceptiva | Excluir contraindicações e contextualizar método. | Dependem do motivo e do método. | Histórico pode apoiar revisão. Estado ausente continua sem confirmação. | Preservar perguntas essenciais. Verificar repetição com anamnese e sinais vitais. |
| Puericultura, Objetivo e Avaliação | `pu-peso`, `pu-alt`, `pu-pc`, `pu-posicao-medida` | Medidas, posição e cálculo antropométrico. | Contexto de idade e medida disponível. | Cálculo com dados registrados. | Preservar unidade e posição. Medida ausente não se torna normal. |
| Hiperdia, Objetivo | `hip-pa-atual` e origem da PA | Medida da consulta, histórico e triagem. | Parte do acompanhamento. | Dado anterior mantém data e autoria. | Uma entrada atual. Manter leitura do campo legado em registros existentes. |
| Consultas, Avaliação | `<prefixo>-ciap-registro` | Problemas selecionados pelo profissional. | Dependente do contexto da consulta. | Sugestões e história autorizada. | Confirmar antes de registrar. Preservar um registro por problema. |
| Consultas, Planejamento | Orientações selecionadas, pedidos, prescrições e retorno | Rastrear o que foi realizado na consulta. | Condicional conforme decisão e confirmação. | Exames e retorno já confirmados alimentam o SOAP. | Reutilizar a ação original e revisar após mudança clínica. |
| Agenda | `eq-dia`, `eq-unidade`, `eq-profissional`, `eq-busca` | Delimitar o trabalho por recorte. | Busca de paciente no dia e lista; calendário por profissional. | Data e filtro reaproveitados ao mudar modo. | Manter filtros. Preservar a busca para quando voltar à lista, com calendários sem dados clínicos. |

## Inventário a completar

Enumerar controles dos módulos e dos documentos, inclusive elementos inseridos em execução. Confirmar obrigatoriedade, condição de exibição, finalidade clínica e documental, fonte por campo, alternativas do legado e invariantes de restauração. Validar cada remoção com testes de registro, histórico, cópia, impressão e acessibilidade.
