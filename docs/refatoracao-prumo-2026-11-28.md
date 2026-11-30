# Refatoração do PRUMO APS

Auditoria e refatoração de 28/11/2026. Referência de produção `46b2762`. A candidata reúne correções de segurança clínica, melhorias no SOAP e a revisão dos fluxos de cadastro, agenda e acompanhamento. A publicação clínica e o teste com a Gemini real ficam para a homologação.

## Arquitetura e inventário

| Camada | Estrutura encontrada |
| --- | --- |
| Interface | `index.html` concentra navegação, cadastro, formulários, geradores e inicialização. `assets/` contém módulos JavaScript para as quatro etapas do SOAP, entrevista, CIAP-2, agenda, prontuário, regras assistenciais, exames e documentos. `painel.html` é a tela pareada de chamadas. |
| Entrada clínica | São 13 módulos. Abertura e consulta de pré-natal, puericultura, preventivo, pessoa idosa, saúde mental, Saúde da Mulher, consulta geral, Hiperdia, feridas, puerpério, IST e visita domiciliar. |
| Gestão e apoio | Início, equipe/agenda, pacientes, prontuário, histórico, território, busca ativa, vacinação, SINAN, indicadores, relatórios, editor de protocolos, revisão clínica, relatos e administração. A navegação é interna à página, com controle de acesso na interface e escopo no banco. |
| Backend | Supabase Auth, Data API e funções RPC. O catálogo ao vivo mostrou 11 tabelas em `public`, todas com RLS. Pacientes e atendimentos são relacionados à unidade, e a leitura de equipe no prontuário exige permissão. O banco também tem esquemas privados para acesso, cota da IA e chamador. O frontend referencia uma tabela de relatos ausente no catálogo consultado. |
| IA | Edge Function `clever-processor`. Valida sessão, consulta permissões, aplica cota e chama Gemini com chave do servidor. A interface mantém o SOAP local e oferece comparação antes da aplicação. |
| Documentos | PDF-lib sob demanda para Ficha Rosa, ERSM, IVCF-20, fichas SINAN e outros documentos. Impressão HTML para laudos, exames e prescrições. Os modelos e coordenadas SINAN têm arquivos próprios. |
| Persistência | Supabase para dados sincronizados. Cache e rascunhos no navegador por conta e escopo. A agenda reaproveita a triagem do próprio atendimento e retoma o rascunho vinculado ao agendamento. |

O inventário cobriu o repositório oficial, metadados do projeto, dependências principais e a navegação dos 13 módulos. A conferência clínica item a item e a calibração visual de todas as páginas de todos os modelos são atividades separadas, listadas em pendências.

## Constatações e mudanças

| Prioridade | Constatação | Entrega desta versão |
| --- | --- | --- |
| P0 · Privacidade na IA | O transporte já limitava o corpo ao SOAP, mas enviava identificadores presentes no próprio texto. | Identificadores conhecidos da consulta são substituídos por marcadores antes da chamada e restaurados no navegador depois de uma resposta válida. O servidor restringe o tipo de consulta encaminhado ao provedor. Texto livre ainda pode conter identificadores desconhecidos. |
| P0 · Integridade na IA | A validação protegia a organização do CIAP-2, mas aceitava alterações em medidas, doses, resultados, negações e ações. | O servidor aceita diferenças de apresentação e recusa alteração lexical do registro. Uma resposta que muda o conteúdo é descartada. A redação clínica continua editável pelo profissional. |
| P0 · Autorização da IA | A função conferia permissões em `perfis` sem consultar se a conta estava ativa ou bloqueada em `profiles`. | Exige sessão, perfil autorizado único e conta ativa e desbloqueada antes da cota ou chamada ao provedor. A integração alterada foi exercitada com Supabase e Gemini simulados. |
| P0 · Laudo laboratorial | Leitura de PDF no retorno pré-natal e na puericultura preenchia campos e iniciava a interpretação imediatamente. | Hemoglobina e glicemia de jejum só são aplicadas se houver valor e unidade reconhecidos, escolha explícita dos resultados e confirmação de identidade, data da coleta e unidade. Extração ambígua segue para conferência manual. Mudança de consulta ou edição posterior impede sobrescrita pelo laudo antigo. |
| P0 · TSH sem datação | Sem IG, a interpretação dependente do trimestre usava uma faixa padrão, podendo afirmar normalidade com contexto ausente. | A interface pede IG e referência do laudo para os valores que dependem do trimestre. Os alertas existentes para valores extremos continuam disponíveis. A divergência entre limites dos módulos estruturado e livre fica para homologação clínica. |
| P0 · Saúde mental | Evento agudo podia aparecer ao lado de escore e conduta de rotina. | A avaliação imediata precede a classificação por pontos e fica visível entre as etapas. SOAP e documento deixam de emitir uma classificação de rotina nesse cenário. As perguntas, pesos e cortes existentes do ERSM continuam disponíveis para as aplicações concluídas sem evento agudo. [Fluxograma municipal de Toledo, 2025](https://pmt.toledo.pr.gov.br/sites/default/files/paginabasica-2026-01/fluxograma_sm_cer_2_2025.pdf) |
| P0 · Datação gestacional | O conversor normalizava datas impossíveis. Entrada removida ou inválida podia deixar a IG anterior na tela. | Datas civis são verificadas em UTC, com descarte de datas impossíveis. Limpar ou invalidar a data de origem limpa os cálculos anteriores. Para consulta sem data preenchida, o dia é obtido no fuso de Toledo. [Pré-natal de Toledo, 5ª edição, §9.2 e §15](https://www.toledo.pr.gov.br/sites/default/files/paginabasica-2026-11/protocolo_pre_natal_final_assinado.pdf) |
| P0 · Relatos locais | Falha de sincronização aparecia como envio concluído, e cache antigo de gestão podia ficar visível após mudança de conta. | Estados de envio e de falha aparecem explicitamente. O cache mostrado é filtrado por conta, e a lista de gestão retornada pelo servidor não é copiada para o armazenamento local. |
| P0 · Restauração de registro | Campos carregados por ID podiam atingir controles de um módulo diferente. | A restauração por ID ou posição aplica valores exclusivamente aos controles do formulário de destino, inclusive nos dispositivos da visita domiciliar. |
| P0 · Aplicabilidade e impressão | Um nascimento abaixo de 60 anos selecionava a faixa de 60–74 no IVCF-20. A inspeção visual também encontrou nome do usuário sobre a linha de ocupação no ERSM e truncamento silencioso de nome na Ficha Rosa. | O IVCF-20 não pontua nem imprime a aplicação para quem tinha menos de 60 anos na data da avaliação. O ERSM ajusta a fonte à largura de cada campo fixo. A Ficha Rosa preserva acentos que a fonte suporta, alerta se o nome ultrapassa as quadrículas e usa a nacionalidade quando informada. [Ministério da Saúde, ficha IVCF-20](https://bvsms.saude.gov.br/bvs/publicacoes/ficha_indice_vulnerabilidade_treino_INVCF-20.pdf) |
| P1 · SOAP | O seletor de cópia entregava o SOAP integral e suas variantes. | O mesmo seletor também permite copiar S, O, A ou P e reaproveita a checagem de prontidão já usada na cópia integral. |

### Segurança do banco e migrações

- A inspeção de produção usou catálogo e avisos do Supabase, sem consultar registros clínicos. RLS e isolamento por unidade foram também reproduzidos em PostgreSQL local com contas sintéticas. O Storage do projeto tinha zero buckets na inspeção.
- O Advisor apontou 11 funções privilegiadas com permissão de execução anônima. Algumas são funções de trigger ou auxiliares. A exposição deve ser revisada assinatura por assinatura, verificando dependências, políticas e monitor de chamadas antes de revogar permissões. [Supabase Advisor, execução anônima](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable)
- O Advisor também listou quatro chaves estrangeiras sem índice de apoio e duas políticas com execução repetida de `auth.uid()`. Índices e mudanças nas políticas devem ser medidos em réplica ou homologação, principalmente em agenda, histórico e cadastro. [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
- Na primeira etapa, a auditoria do banco ficou no catálogo. A segunda etapa aplicou a restrição de funções públicas descrita adiante. A restauração de backup e o isolamento para operação em múltiplos municípios seguem pendentes.
- O armazenamento local ainda contém dados de saúde em texto legível para quem controla o perfil do navegador. Uma mudança para armazenamento protegido exige projeto de chave, rotação, recuperação offline, migração de rascunhos e política de retenção. A substituição de identificadores na IA é minimização, sem equivaler a anonimização nem a uma avaliação jurídica. [LGPD, arts. 5º e 46](https://planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm)

### Pré-natal anterior e 5ª edição

| Tema | Comparação com evidência | Estado no app |
| --- | --- | --- |
| Datação | A 5ª edição pede conferir DUM e ultrassom no primeiro retorno e registrar a data adotada quando revisada. Página impressa 16. | O retorno já oferece revisão da datação. A candidata corrige o tratamento de datas inválidas no cálculo. |
| Exames | A 5ª edição inclui a triagem anti-HTLV no primeiro trimestre e especifica janelas e tipos de ultrassonografia. Páginas 44–49. | Os kits de 2026 já estão presentes e têm testes por trimestre, contexto e elegibilidade. |
| Raça/cor | A observação do Quadro 15 explicita que a autodeclaração parda isolada permanece no risco habitual. Quadros 15–17, pp. 62–65. | A interface de 2026 já apresenta e permite confirmar esse critério. A edição anterior continua disponível como referência. O uso da classificação anterior como fallback merece revisão municipal antes da substituição definitiva. |
| Suplementação e competência | O texto da 5ª edição descreve prescrição de ferro e ácido fólico pelo enfermeiro. Quadros 4 e 5, p. 25. O quadro de ácido fólico traz apresentações e quantidades que exigem conferência farmacêutica. | Conferência de divergências de apresentação, equivalência e vigência pendente. A candidata não introduz alteração de dose ou esquema. |
| Sinais de alerta, encaminhamento e desconfortos | Seção 12.3 e fluxos p. 86 em diante trazem cuidados, prescrições de referência e vinculação. | Já há cartões de orientação e referências. Falta conferir cada alerta, contraindicação, competência e encaminhamento com a equipe municipal e a versão aprovada. |

Foram usadas as cópias locais dos dois documentos, com 129 páginas na versão nova e 75 na edição anterior. O acesso direto pelo indexador web falhou. A paginação na tabela é a impressa, e pode diferir da numeração do leitor PDF. [5ª edição de Toledo, novembro de 2026](https://www.toledo.pr.gov.br/sites/default/files/paginabasica-2026-11/protocolo_pre_natal_final_assinado.pdf) · [Edição anterior de Toledo](https://www.toledo.pr.gov.br/sites/default/files/paginabasica-2022-08/protocolo_pre-natal_alteracao_2021_versao_final-2_pdf.pdf)

### Cobertura por módulo e pendências

| Área | Funcionalidades constatadas | Próxima validação ou entrega |
| --- | --- | --- |
| Pré-natal | Abertura, datação revista no retorno, rotina de exames, risco, orientações e histórico por gestação. | Matriz completa da 5ª edição, interpretação por trimestre e unidade, receituário e teste de todos os sinais de gravidade. |
| Puericultura | Antropometria, curvas OMS, seguimento, triagem neonatal, DNPM e avaliação por idade. | Conferir prematuridade e limites por faixa etária, trajetória de crescimento e cobertura além do primeiro ano. |
| Preventivo e Saúde da Mulher | Entrevista, exame clínico, Ficha Rosa, seguimento da coleta, CIAP-2 e fluxo de corrimento e contracepção. | Validar transição para DNA-HPV por unidade e documentar fluxos de rastreamento, diagnóstico em sintomáticas e seguimento. [INCA, diretrizes nacionais](https://www.gov.br/inca/pt-br/assuntos/gestor-e-profissional-de-saude/controle-do-cancer-do-colo-do-utero/legislacao) |
| Saúde mental | ERSM, eventos agudos, contexto e SOAP. | Homologar a correção de precedência, conferir instrumento e geometria do PDF completos e documentar aplicação em atendimentos simulados. |
| Saúde da pessoa idosa e visita domiciliar | IVCF-20, escore territorial, escalas complementares, tipo de visita e histórico. | Conferir instrumento por instrumento, aplicabilidade, respostas ausentes e separação paciente, cuidador e ambiente. |
| IST e testes rápidos | Resultados estruturados, laudos e associação com SOAP e fichas. | Revisar resultados inválidos/inconclusivos, algoritmos vigentes e todo o percurso da parceria. [Ministério da Saúde, PCDT de IST](https://www.gov.br/saude/pt-br/assuntos/brasil-saudavel/transmissao-vertical/protocolo-clinico-e-diretrizes-terapeuticas-para-atencao-integral-as-pessoas-com-infeccoes-sexualmente-transmissiveis-ist) |
| Hiperdia, feridas e puerpério | Formulários, medidas, orientação vinculada à queixa e SOAP. | Validar estratificação, cuidados de enfermagem e protocolos locais com casos longitudinais. Confirmar requisitos de fotos de feridas com a unidade antes de criar armazenamento. |
| SINAN e documentos | Geração e impressão a partir de modelos com mapeamento, opções de laudos e calibração local. | Validar versão e cada campo de todas as fichas com documento oficial e vários comprimentos. Homologação de um impresso não comprova envio ao sistema oficial. |
| Cadastro, modalidades e gestão | Cadastro central, reaproveitamento cadastral, confirmação de alergias/medicamentos no histórico, agenda, rascunho e formulários por módulo. | Completar matriz de nome social, ACS e CNES; validar perfil do profissional por formulário; desenhar atendimento rápido, consulta completa e acompanhamento integrados ao mesmo prontuário. |

O roteiro de próximas entregas mantém P0 para regras de urgência, validação de protocolos, rascunhos e banco. P1 cobre modalidades, reaproveitamento longitudinal, campos condicionais e desempenho. P2 cobre calibração integral e validação das escalas por instrumento. Busca global, indicadores de produtividade e integrações com equipamentos dependem das etapas anteriores.

## Testes e comparação

| Caso fictício | Esperado | Verificação |
| --- | --- | --- |
| Linha de base local | Preservar RLS, agenda, regras de exames, CIAP-2 e SOAP em quatro guias. | 69 testes Node/PostgreSQL e simulação dos 13 módulos concluídos. |
| Gestante, DUM no fim do mês e datas inválidas | Calcular com datas civis válidas, aceitar dia bissexto válido e limpar datação removida. | Asserções no navegador e teste das rotinas de kits já existentes. |
| Gestante, laudo de hemoglobina e glicemia | Valor sugerido permanece pendente até seleção e conferência; troca de paciente não aplica resultado. | Teste de interação em navegador com a saída do leitor de PDF simulada. |
| Paciente em avaliação de saúde mental com crise | Alerta de avaliação imediata sem classificação habitual concorrente. | Asserções no formulário, navegação e SOAP. |
| Conta bloqueada e resposta de IA que altera PA, dose, negação ou ação | Conta recusada antes do provedor; resposta alterada recusada. | Testes do servidor com sessão, Supabase e provedor sintéticos. |
| Cópia do Plano e relato fora de conexão | Copiar apenas P; relato aparece como pendente e outra conta não vê o cache. | Asserções no navegador com clipboard e falha de rede simulados. |
| Ficha Rosa e ERSM com nome extenso e IVCF-20 em avaliação anterior aos 60 anos | Sinalizar nome que não cabe, manter nome e ocupação em linhas distintas, e não enquadrar idade inelegível. | Simulação no navegador, geração a partir dos modelos preservados e renderização A4 para inspeção. |

Antes, o laudo extraído podia ser usado com zero confirmação; agora exige selecionar resultados, confirmar os dados do laudo e registrar. A conferência adicional é uma troca de segurança. Antes, a cópia parcial exigia selecionar manualmente o trecho no editor; agora pode ser feita no seletor de cópia. A abertura conserva as otimizações já existentes de PDF sob demanda e imagem de login comprimida. Não houve cronometragem de atendimentos reais nem teste de economia de tempo dos profissionais em UBS.

O lote de Node/PostgreSQL passou de 69 para 72 testes. A checagem de IA no navegador concluiu 19 grupos com respostas simuladas. Os 13 módulos abriram e mantiveram as quatro etapas do SOAP. Os testes do novo fluxo restauraram orientações, checaram isolamento entre formulários e verificaram a conferência de resultados do laudo antes de aplicá-los.

A suíte de documentos gerou 16 variantes SINAN com dados fictícios e verificou a legibilidade e a contagem de páginas. A inspeção visual desta etapa incluiu as duas páginas da ERSM, uma do IVCF-20 e uma sobreimpressão da Ficha Rosa. A segunda renderização confirmou que nome e ocupação cabem em linhas separadas no ERSM, que a amostra aplicável do IVCF-20 marca a faixa esperada e que a Ficha Rosa preserva os caracteres acentuados do nome de teste. A Ficha Rosa é uma sobreimpressão em página A4; a conferência com o impresso físico na escala de 100% fica para homologação. O renderizador local emitiu avisos de fontes de substituição; a inspeção não substitui a validação na impressora da unidade.

Os casos neonatais, hipertensão, diabetes, fragilidade, IST, dependência e feridas têm cobertura anterior parcial nos testes de módulos e regras. Essa cobertura não substitui a bateria clínica com todas as combinações solicitadas na especificação. Os critérios para aceite institucional incluem teste em homologação com casos fictícios, revisão do responsável clínico e registro de fontes, vigência, aprovação e histórico por regra.

## Avaliação de maturidade

As notas são uma avaliação técnica de 0 a 10 para a candidata e usam a evidência disponível. 10 pressupõe validação de todos os fluxos em ambiente de homologação, parecer quando aplicável e evidência operacional.

| Dimensão | Nota | Evidência e limite |
| --- | ---: | --- |
| Usabilidade | 7 | Quatro etapas testadas nos 13 módulos e em tela móvel. Modalidades e reaproveitamento cadastral verificados com casos fictícios. |
| Funcionalidade | 7 | Cadastro, agenda, acompanhamento, prontuário, CIAP-2, SOAP, exames e impressão exercitados. Integrações e cobertura de documentos têm pendências. |
| Segurança clínica | 6 | Conferência de laudos, precedência de urgência mental e datação revisadas. Ainda falta validação integral dos protocolos e alertas. |
| Segurança da informação | 7 | RLS, isolamento por unidade e autorização da IA com testes. Funções públicas privilegiadas fechadas para anônimos. Cache local, revisão dos auxiliares autenticados, backup e isolamento multimunicipal seguem pendentes. |
| Qualidade do SOAP | 7 | Cópia individual, validação da IA e revisão pelo profissional. Outros geradores precisam de revisão de normalidade, duplicação e distinção entre sugestão e conduta. |
| Fidelidade dos documentos | 5 | Modelos principais gerados com casos fictícios. Aprovação visual de todos os campos, tipos, escalas de impressão e variantes ainda incompleta. |
| Adequação aos protocolos | 6 | Referências municipais e kits da 5ª edição presentes, com registro da fonte em novas consultas. Aplicabilidade e validação institucional ainda parciais. |
| Desempenho | 6 | PDFs sob demanda e busca de avisos de banco documentadas. Faltam medições em equipamentos e conexões de UBS. |
| Economia de tempo | 5 | Há atalhos e reaproveitamento demonstráveis. A nota não estima minutos economizados. |
| Manutenibilidade | 5 | Regras e módulos já extraídos convivem com um HTML extenso, funções globais e sobreposições de comportamento. |
| Maturidade institucional | 4 | Há testes e segregação por UBS, com lacunas de homologação clínica, documentação, retaguarda e privacidade. |

A documentação do Processo de Enfermagem e a interpretação dos resultados continuam sob responsabilidade profissional, inclusive na revisão do SOAP antes de seu registro. [Resolução Cofen nº 736/2024](https://www.cofen.gov.br/resolucao-cofen-no-736-de-17-de-janeiro-de-2024/)

## Arquivos da entrega

- `index.html`, `assets/exames.js`, `assets/soap-etapas.js` e `assets/usability.js` para datação, laudos, precedência de urgência, relatos e cópia.
- `assets/ai-transport.js` e `supabase/functions/clever-processor/handler.mjs` para minimização no navegador e proteção no servidor.
- `tests/refatoracao-browser.test.cjs`, `tests/ai-transport.test.cjs`, `tests/gemini-api.test.cjs`, `tests/permission-repair.test.cjs` e `tests/usability-browser.test.cjs` para evidência e compatibilidade.

## Segunda etapa da refatoração

| Fluxo | Correção |
| --- | --- |
| Identificação e agenda | O mesmo cadastro fornece nome civil, nome social, nascimento, ACS e os dados cadastrais já mapeados. O cabeçalho mostra o nome social e a unidade quando disponíveis. A agenda e a busca por CPF usam o mesmo filtro de identificação. As condições clínicas anteriores ficam no histórico. As medidas da triagem do agendamento atual continuam visíveis para o atendimento. |
| Modalidades e SOAP | Consulta completa é o padrão. O atendimento rápido está disponível em Consulta Geral e IST, com anamnese complementar recolhida, sinais de alerta acessíveis e as quatro guias do SOAP preservadas. Em acompanhamento, o Subjetivo abre o histórico com plano anterior, problemas, encaminhamento, retorno, meta e exames pendentes quando registrados. |
| Histórico da equipe | Consulta o prontuário pelo CPF e pela unidade de referência, usando a mesma política da tela de prontuário. Respostas atrasadas são descartadas quando o paciente ou o escopo muda. Os registros remotos da equipe ficam em memória durante o acompanhamento. |
| Cadastro profissional | A abertura dos formulários usa o perfil autenticado, o COREN disponível e a data e hora civil de Toledo. O CNES da unidade é sugerido quando há uma correspondência inequívoca no catálogo municipal. O preenchimento automático aproveita campos vazios. |
| Curativos | A comparação de evolução exige CPF e um registro autorizado da mesma localização e lateralidade. O registro que já está sendo editado fica fora da comparação. |
| Chamador | O comando de chamada fica acessível durante a consulta. As medidas da triagem ficam junto dos achados do Objetivo. |
| Salvamento da Consulta Geral | O botão passou a identificar o atendimento com a mesma chave usada no histórico e no prontuário. O título da tela continua indicando a demanda espontânea e o acolhimento. |
| Fontes protocolares | Novas consultas guardam o link, a página e a edição conhecida das orientações exibidas pelo motor de queixas e das fontes de exames registrados no kit. A consulta reaberta mantém seu conjunto original de referências no prontuário. O vínculo registra a fonte exibida ou usada pelo pedido de exame. A validação e aprovação de cada regra clínica continuam sendo etapas próprias. |

### Supabase em produção

A migração `20261128204322_restringir_funcoes_anonimas.sql` foi testada em PostgreSQL local, aplicada pelo registro de migrações e conferida no catálogo de produção. As funções públicas privilegiadas executáveis pelo papel anônimo passaram de 11 para 0. As 13 funções públicas privilegiadas conservaram o acesso autenticado. Foram preservadas a permissão de leitura do chamador e a permissão da cota de IA. Quatro políticas de perfis e de escrita na configuração passaram a declarar o papel autenticado. A operação só alterou permissões e políticas. Nenhum prontuário foi consultado no ambiente real.

O catálogo ainda sinaliza funções privilegiadas disponíveis a autenticados, esquemas internos com RLS sem políticas de acesso direto e proteção contra senhas vazadas desativada. O trabalho de segurança restante envolve revisar a necessidade de cada auxiliar autenticado, validar retenção e recuperação de backups e tratar cache local em dispositivos compartilhados. [Supabase Security Advisor](https://supabase.com/docs/guides/database/database-advisors)

A consulta por unidade e CPF aproveita o índice de prontuário existente em produção. A paginação desambigua registros com o mesmo horário pelo identificador da consulta. As demais sugestões de índice do Advisor ficam para medição em homologação. A referência de dengue foi direcionada para a publicação de manejo clínico do Ministério da Saúde. [Manual de dengue, 6ª edição](https://www.gov.br/saude/pt-br/centrais-de-conteudo/publicacoes/svsa/dengue/dengue-diagnostico-e-manejo-clinico-adulto-e-crianca)

### Estado da validação

A comparação operacional usa simulações e asserções, incluindo o preenchimento por CPF e por agendamento, a manutenção da anamnese ao alternar modalidades e a seleção de um registro autorizado para curativos. A suíte de servidor e PostgreSQL concluiu 73 testes. Para estimar minutos economizados, faltam medições de atendimentos em homologação.

O fluxo da Consulta Geral foi concluído pelo botão principal da interface, com checklist, gravação no histórico e preservação da referência ao reabrir. Os testes também cobriram a troca de CPF com uma resposta de equipe pendente, o perfil autenticado, a data de Toledo, o CNES e a comparação de curativos. As quatro guias passaram nos 13 módulos, e a suíte de usabilidade aprovou 24 grupos. A simulação da agenda cobriu reagendamento, cancelamento, triagem, atendimento, chamados da recepção e do consultório, voz simulada e histórico no painel. Na suíte de documentos foram geradas 16 variantes de SINAN e os PDFs de IVCF-20, ERSM e Ficha Rosa.

Os formulários e as correções clínicas continuam na versão candidata. Faltam homologação das regras e alertas com a referência técnica da UBS, calibração dos impressos físicos e das combinações de campos que ainda não passaram por inspeção visual, ensaio de restauração de backup e configuração oficial de eventual interoperabilidade com SIGSS/e-SUS. A tabela remota de relatos segue fora do esquema verificado nesta etapa.
