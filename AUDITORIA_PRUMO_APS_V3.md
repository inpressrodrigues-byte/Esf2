# Auditoria PRUMO APS V3

30 de novembro de 2026 · Candidata local · Dados fictícios nas simulações.

## 1. Resumo executivo

A Etapa 3 corrigiu a convivência de orientações pré-natais de edições diferentes nos temas mapeados, separou suspeita de diagnóstico confirmado nos gatilhos clínicos, retirou marcadores técnicos do SOAP entregue e trouxe a procedência da triagem para o Objetivo. O código está na candidata local. Esta auditoria é técnica e a aprovação clínica municipal permanece pendente.

| Dimensão | Nota | Fundamentação |
| --- | ---: | --- |
| Usabilidade | 7,8 | Quatro guias, ações por contexto e testes com teclado, desktop e mobile. Falta observação na UBS. |
| Funcionalidade | 7,5 | Treze percursos SOAP e funções de agenda, cadastro e documentos. Consolidação assistencial entre módulos ainda parcial. |
| Segurança clínica | 7,0 | Bloqueios de gravidade, indicação farmacológica com contexto e fontes visíveis. Faltam validação humana e revisão de regras remanescentes. |
| Segurança da informação | 7,5 | Isolamento por unidade, privilégios mínimos e escopo testados. Rascunho local pendente ainda contém dados clínicos. |
| Qualidade do SOAP | 8,0 | Guias coerentes, planos selecionados e procedência de sinais vitais testados. Falta revisão de evoluções variadas por profissionais. |
| Fidelidade documental | 7,6 | Documentos institucionais gerados com dados fictícios e comparados digitalmente. Impressão física pendente. |
| Adequação aos protocolos | 7,2 | Precedência da 5ª edição aplicada às regras mapeadas. Inventário integral e revisão municipal pendentes. |
| Economia de tempo | 6,2 | Reuso da triagem reduz a necessidade de redigitação. Comparação automatizada em campo clínico ainda insuficiente para quantificar minutos economizados. |
| Desempenho | 6,5 | Geração local rápida na simulação. Carregamento inicial e massa de HTML ainda merecem medição em estação de UBS. |
| Arquitetura | 6,8 | Responsabilidades separadas nos módulos existentes. O index.html ainda agrega inicialização, UI e regras. |
| Manutenibilidade | 7,2 | Testes repetíveis e protocolos identificados. Restam variantes de regras e seletores globais. |
| Maturidade institucional | 6,0 | Histórico de auditoria e autenticação por perfil. Homologação municipal e integração operacional ainda pendentes. |

## 2. Versão inicial analisada

Branch principal local e cópia preservada da candidata inicial em ../prumo-v3-base-2026-11-30. A cópia inclui as alterações anteriores presentes no trabalho e exclui dependências e configurações ignoradas.

## 3. Commit inicial

46b27621159a356aefbf6ce3e73d115d2a0b59bf. A implantação de produção consultada na Vercel informa o mesmo commit.

## 4. Alterações anteriores identificadas

A candidata inicial já continha as quatro guias, CIAP-2 com vários problemas, alertas, pré-natal da 5ª edição, vínculo por identificador interno, separação de agenda por unidade e consultório, cancelamento, chamador e triagem. Também trazia escopo de rascunho por usuário, regras antropométricas e ajustes SINAN da [auditoria V2](AUDITORIA_PRUMO_APS_V2.md). Parte desse conjunto permanece local.

## 5. Problemas efetivamente confirmados

- Orientação urinária antiga podia competir com a fonte pré-natal mais recente.
- O reconhecimento textual misturava antecedente, hipótese, observações de terceiros e queixa atual.
- Marcadores de sincronização podiam aparecer no SOAP copiado ou exportado.
- Regeneração direta podia substituir texto previamente editado.
- A triagem era reaproveitada para preencher campos, com procedência insuficiente no Objetivo.
- Hiperdia, Feridas e Puerpério tinham campos estruturados presentes na avaliação que ficavam fora da evolução.
- Teste inválido era registrado, mas faltava orientação de repetição e distinção explícita na conclusão do laudo de HIV. O resumo SINAN podia associar o resultado ao exame errado.
- Um rascunho podia continuar oferecendo retomada depois de uma mudança de identidade no formulário.

## 6. Problemas que já estavam resolvidos

A suíte de navegador já inclui as quatro guias e o GitHub Actions já executa testes Node e Playwright. A candidata inicial já incluía cadastro sem CPF, complemento posterior, fila de chamador, fontes de crescimento OMS, separação por perfil e unidade, preservação das seleções do Planejamento e cancelamento de pedidos desatualizados. O teste de base confirmou o funcionamento automatizado desses fluxos.

## 7. Problemas não reproduzidos

Na linha de base, as 12 entradas da suíte de navegador passaram. As falhas simuladas de IA não apagaram o SOAP local. Os testes de isolamento não reproduziram acesso de profissional de outra UBS, de conta sem unidade ou de perfil bloqueado. A consulta de metadados em produção encontrou zero tabelas públicas sem RLS, zero rotinas SECURITY DEFINER executáveis por anon no escopo consultado e zero buckets listados.

## 8. Correções implementadas

- Separação textual entre achado atual, negação, hipótese, condição confirmada, histórico e informação de terceiro.
- Priorização da recomendação gestacional vigente em temas mapeados, inclusive fora da consulta específica de pré-natal.
- Supressão de esquema empírico automático em hipótese textual, alarme e contextos urinários gestacionais insuficientes.
- Geração, salvamento e cópia com SOAP apresentável. O preenchimento interno preserva a sincronização de campos.
- Confirmação antes de substituir SOAP editado ou recuperado e manutenção da versão original quando o profissional cancela.
- Conferência de identidade do rascunho na oferta e no momento da retomada.
- Procedência no Objetivo com medidas originais da triagem, momento disponível e profissional. Uma nova medida divergente aparece separada.
- Os campos preenchidos de seguimento do Hiperdia, descrição de feridas e avaliação puerperal passaram a integrar suas respectivas seções do SOAP.
- O teste inválido é distinguido no alerta e no laudo de HIV, com orientação de repetição. O resumo SINAN associa o resultado ao exame correspondente.
- O painel de hipertensão, antecedente de pré-eclâmpsia e diabetes na gestação passou a abrir os fluxos da 5ª edição.

## 9. Arquivos modificados

Comparação com a candidata de entrada, sem contar mudanças das etapas anteriores.

| Área | Arquivos |
| --- | --- |
| Regras e exames | assets/protocolo-consulta.js, assets/consulta-guiada.js, assets/prenatal-2026.js, assets/exames.js |
| SOAP, identificação e triagem | index.html, assets/soap-etapas.js, assets/usability.js, assets/agenda-clinica.js, assets/fluxo-assistencial.js |
| Banco de dados | supabase/migrations/202611290001_identificacao_sem_cpf.sql |
| Cobertura | tests/exames.test.cjs, tests/exames-browser.test.cjs, tests/queixas-gestacao.cjs, tests/equipe.cjs, tests/soap-etapas-browser.test.cjs, tests/saude-mulher-browser.test.cjs, tests/usability-browser.test.cjs, tests/refatoracao-browser.test.cjs, tests/ubs-access.test.cjs |

## 10. Alterações na arquitetura

O motor existente de conduta aplica o reconhecimento contextual e consulta a regra gestacional versionada. O formatador usado por cópia e armazenamento fica no módulo SOAP. O módulo de agenda mantém o snapshot da triagem e entrega sua representação clínica ao SOAP. A reorganização completa do index.html, o catálogo universal de protocolos e o identificador compartilhado para todos os módulos continuam pendentes.

## 11. Alterações no banco de dados

A migração candidata acrescenta triado_profissional para guardar o nome do perfil no momento da triagem, usando as permissões do agente autenticado. Identidade e horário de origem são protegidos em alterações posteriores. O vínculo por identificador interno dessa mesma migração precede a Etapa 3. Registros anteriores sem autoria nominal continuam legíveis. A migração foi testada no PostgreSQL local via PGlite e permanece sem aplicação em produção.

## 12. Regras clínicas atualizadas

- Para gestação confirmada, a 5ª edição tem precedência onde há regra correspondente. O material anterior fica disponível como referência histórica.
- Disúria ou suspeita de ITU propõe avaliação e investigação apropriadas ao contexto. A hipótese textual por si só não habilita esquema terapêutico. ITU confirmada exige idade gestacional conhecida para exibir o esquema existente específico da 5ª edição.
- Bacteriúria assintomática confirmada recebe orientação associada à urocultura e ao antibiograma. Ela permanece distinguível da ITU sintomática.
- PA grave e outros alarmes reconhecidos priorizam avaliação imediata e suprimem propostas rotineiras nos percursos testados.
- O plano do SOAP registra as orientações efetivamente selecionadas e o texto livre do profissional.

## 13. Referências e páginas utilizadas

- [Protocolo municipal de pré-natal de Toledo, 5ª edição assinada](https://www.toledo.pr.gov.br/sites/default/files/paginabasica-2026-11/protocolo_pre_natal_final_assinado.pdf), seção 12.3, pp. impressas 26–40, trato urinário p. 30 e fluxograma p. 92, exames pp. 44–48, estratificação pp. 61–65, hipertensão e diabetes pp. 94–96, prevenção de pré-eclâmpsia p. 119. O PDF tem duas páginas de diferença em relação à numeração impressa nas seções revisadas.
- [Protocolo anterior de pré-natal de Toledo](https://www.toledo.pr.gov.br/sites/default/files/paginabasica-2022-08/protocolo_pre-natal_alteracao_2021_versao_final-2_pdf.pdf), referência de histórico.
- [Protocolo municipal de saúde da mulher de Toledo](https://www.toledo.pr.gov.br/sites/default/files/paginabasica-2026-09/protocolo_municipal_de_enf_cuidado_em_saude_da_mulher_2026.pdf), orientações de consulta e contracepção preservadas da candidata anterior.
- [Protocolo municipal de avaliação e manejo da demanda espontânea](https://www.toledo.pr.gov.br/sites/default/files/paginabasica-2026-06/protocolo_avaliacao_e_manejo_da_demanda_espontanea_aps_2026.pdf), p. 56, ECG nos primeiros dez minutos se houver equipamento na UBS e acionamento imediato diante de suspeita de IAM ou instabilidade.
- [Ministério da Saúde, Testes Rápidos](https://www.gov.br/aids/pt-br/assuntos/testes-rapidos), seção de interpretação de resultados, e [Linha de Cuidado HIV](https://linhasdecuidado.saude.gov.br/portal/hiv/unidade-de-pronto-atendimento/prevencao-combinada/), seção de testagem e seguimento de resultado inválido.
- [Resolução COFEN 736/2024](https://www.cofen.gov.br/resolucao-cofen-no-736-de-17-de-janeiro-de-2024/), processo de enfermagem e registro profissional.

## 14. Testes unitários executados

Linha de base de 77 testes Node aprovados. Na conferência de entrega, a candidata aprovou os 79 testes dos 10 arquivos da suíte Node, incluindo distinções textuais clínicas, isolamento e migrações, transporte e resposta da IA, estratificação, crescimento e exportação.

## 15. Testes de navegador executados

A linha de base aprovou as 12 entradas de npm run test:browser. Na conferência de entrega, as 12 entradas de test:browser passaram numa única execução sequencial com Playwright e Chrome local. A suíte cobriu API, usabilidade, unidades, CIAP-2, isolamento por UBS, Saúde da Mulher, corrimento no pré-natal, revisão clínica, exames e agenda, fluxos e SINAN, etapas do SOAP e regressões da refatoração. As quatro guias foram abertas nos 13 módulos. Foram verificadas as dimensões 1366 × 768, 1366 × 900 e 1920 × 1080 em cinco rotas, além de larguras móveis. Os testes verificam exceções de JavaScript nos percursos e usam Chrome local com tráfego externo bloqueado ou simulado. O CI existente usa Chromium.

## 16. Testes de segurança executados

Foram testados isolamento entre duas UBS, profissional sem unidade, gestão, bloqueio de conta, autopromoção, retomada com escopo por conta, cadastro sem CPF, troca de sessão e resposta atrasada da IA. A Edge Function exige autenticação e autorização, limite de uso e confere a resposta. As falhas simuladas preservaram o texto local. A leitura de produção foi limitada ao catálogo técnico de permissões, sem consultar prontuários. Nenhum exercício de restauração de backup ou testes de carga foi executado no projeto de produção.

## 17. Testes clínicos executados

Casos fictícios. Cobertura indicada por cenário e sem equivalência com validação assistencial.

| Cenário solicitado | Evidência |
| --- | --- |
| 1. Abertura de PN habitual | Simulação do módulo, DUM, IG, DPP, plano e revisão do risco. |
| 2. Gestante com hipertensão grave | Alerta e bloqueio de farmacoterapia de rotina. |
| 3. Gestante com sangramento | Sinal obstétrico exercitado nas rotinas de revisão e prioridade. |
| 4. Suspeita de ITU gestacional | Avaliação exibida sem antibiótico sugerido automaticamente. |
| 5. Bacteriúria assintomática | Cenário distinto, com urocultura e avaliação do antibiograma. |
| 6. Gestante com alergia | Validação automatizada no protocolo estruturado de corrimento. |
| 7. Recém-nascido | Puericultura e alarme de desconforto respiratório exercitados. |
| 8. Prematuridade | Idade corrigida e faixa neonatal testadas. |
| 9. Alteração antropométrica | Parâmetros LMS, limites e cortes testados. |
| 10. Hipertensão | Diagnóstico incluído no SOAP do Hiperdia. Para gestantes, a anamnese abre o fluxo vigente. |
| 11. Diabetes | Registro de adesão, glicemia, HbA1c e TFG no SOAP e seleção de CIAP. Cobertura parcial do seguimento. |
| 12. Hipoglicemia | Glicemia capilar de 45 mg/dL aciona urgência no Hiperdia. Reavaliação ponta a ponta pendente. |
| 13. Dor torácica grave | Regra e bloqueio de proposta rotineira exercitados. |
| 14. Suspeita de AVC | Gatilho neurológico focal exercitado na rotina de revisão. |
| 15. Idoso frágil | Casos sintéticos de IVCF-20 e emissão de documento. |
| 16. Risco iminente de suicídio | Gatilho de avaliação de gravidade exercitado. |
| 17. Teste rápido reagente | Alertas, laudo e registro de IST exercitados. |
| 18. Teste rápido inválido | TR1 inválido mantém o estado no laudo e apresenta orientação de repetição. |
| 19. Ferida com infecção | Suspeita de infecção e exsudato purulento dão prioridade alta. Medidas, tipo e cobertura registrada entram no SOAP. |
| 20. Puerpério com alerta | Sangramento intenso mantém a ação de avaliação imediata. Parto, lóquios e pega entram no SOAP. |
| 21. Múltiplos procedimentos | Separação de CIAP e pedidos/revisão testada. Vínculo global entre módulos pendente. |
| 22. Paciente sem CPF | Cadastro, atendimento e complemento posterior exercitados. |
| 23. Troca de profissional | Agenda, chamada e triagem em percurso fictício. |
| 24. Troca de unidade | Casos permitidos e negados no banco e navegador. |
| 25. Recuperação de rascunho | Retomada explícita, isolamento por profissional e recusa após troca do paciente. |

## 18. Documentos renderizados e verificados

A Etapa 2 registrou uma amostra visual de 47 páginas, com 16 fichas SINAN, ERSM, IVCF-20, Ficha Rosa, laudos, pedido e prescrição. A Etapa 3 gerou 22 PDFs e conferiu 47 páginas rasterizadas, incluindo laudos municipais, solicitação e prescrição. A Ficha Rosa usa sobreposição para formulário pré-impresso. Poppler registrou avisos de fontes substituídas para alguns modelos oficiais. A conferência em impressora da UBS, o restante dos documentos gestacionais e os encaminhamentos ainda exigem amostragem própria.

## 19. Comparação de usabilidade antes e depois

A simulação executou 16 roteiros por revisão, incluindo 15 gerações SOAP com o formulário previamente preenchido. Houve 15 acionamentos somados para gerar os 15 SOAP e 90 campos de fixture nesses roteiros em ambas as versões. Em uso real, a melhoria observável é a inclusão automática no Objetivo de dados já coletados no acolhimento e a redução de decisões entre condutas duplicadas. A quantidade total de campos, cliques e retornos durante uma consulta completa ainda precisa ser medida com profissionais.

## 20. Comparação de desempenho antes e depois

| Medida da execução automatizada local | Antes | Depois |
| --- | ---: | ---: |
| DOM pronto na amostra | 10,21 s | 9,04 s |
| Mediana de geração SOAP, 15 percursos | 78,2 ms | 72,2 ms |
| Maior tempo de geração SOAP | 237,8 ms | 287,8 ms |
| Mediana do preenchimento automatizado dos 15 formulários | 100,4 ms | 109,8 ms |
| Testes Node da suíte | 77 | 79 |

Os dados foram registrados em ../auditoria-prumo-v3-comparacao.json. A medição da candidata antecede os últimos ajustes de fidelidade do SOAP. A amostra de navegador em execução concorrente mede este ambiente e tem variação suficiente para impedir uma conclusão de ganho de desempenho. Tempo em estação de UBS, memória, requisições reais e tempo da impressão física não foram medidos nesta etapa.

## 21. Funcionalidades preservadas

Foram exercitados agenda, chamador e triagem, consulta por guias, seleção explícita de CIAP e orientações, prontuário, pedidos, prescrição, IA em modo de teste, cadastro sem CPF, cálculos de crescimento e emissão digital. A leitura dos registros antigos e a possibilidade de consultar a edição anterior continuam disponíveis.

## 22. Pendências de validação humana

Homologar a precedência e os gatilhos clínicos com a coordenação municipal, revisar os temas fora do recorte e registrar a data de aprovação de cada regra. Conferir uma amostra de notas com enfermagem, medir tempo em uso representativo e comparar a impressão física com os modelos de referência. Confirmar com a TI o ambiente de homologação do SIGSS/e-SUS.

## 23. Riscos remanescentes

- Texto livre é heurístico e pode deixar de reconhecer frases complexas. Contexto clínico e confirmação continuam exigindo revisão profissional.
- Nem toda conduta gestacional e de demanda foi reconciliada com sua fonte. Não há declaração de validação clínica integral.
- Rascunhos pendentes e cache legado podem conter informações no dispositivo. Isolamento por conta e limpeza após confirmação não equivalem a proteção criptográfica de armazenamento.
- Simulações de IA não cobrem toda a variedade de respostas do provedor. A versão candidata depende de homologação com dados fictícios.
- As mudanças de schema da candidata precisam de migração coordenada e verificação prévia de compatibilidade antes da publicação.

## 24. Limitações da auditoria

Ambiente local, casos fictícios, catálogo técnico do Supabase em leitura, sem pacientes reais, sem teste de carga em produção e sem medição representativa em UBS. Os testes dos 13 módulos comprovam caminhos funcionais específicos. Protocolo, rotina assistencial e documento precisam de revisão pelas áreas responsáveis.

## 25. Status da versão publicada

A linha de base de produção na Vercel estava READY na implantação dpl_BnPN1ufXmJPKJaCErzhBswzfxLiG, ligada ao commit 46b27621159a356aefbf6ce3e73d115d2a0b59bf da branch main. A candidata foi reunida na branch de avaliação `review/prumo-aps-v3` do repositório inpressrodrigues-byte/Esf2, com destino Preview. O conjunto do commit preserva as alterações anteriores que servem de base para a V3. O escopo desta entrega inclui o site de avaliação, sem nova migração do Supabase ou promoção para produção.

Na conferência antes do commit, foram executados `git status`, `git diff` incluindo a área de preparação, `git log -5 --oneline` e `git branch --show-current`. Havia 35 arquivos modificados e 11 novos, todos fora de commits Git. O main local e o main consultado no GitHub tinham o mesmo hash. A verificação confirmou que o lockfile corresponde às dependências declaradas e que as duas suítes cobrem as 22 entradas de testes.

O Preview está sujeito à autenticação de implantação da Vercel. O código usa o mesmo endereço de Supabase configurado no app. Por isso, a verificação clínica e os testes com gravação foram executados localmente, com dados fictícios e banco simulado. A homologação online de operações com gravação requer um ambiente de dados separado.

## 26. Recomendações futuras

Concluir primeiro a validação da precedência clínica, os casos específicos restantes da matriz e a proteção dos rascunhos pendentes. Depois, integrar episódios com vários procedimentos sem reabrir identificação e anamnese, validar nos fluxos usuais de Hiperdia, Puericultura, Feridas e Puerpério e calibrar a impressão em estação municipal. Medir cliques, digitação e tempo em atendimentos fictícios operados pela enfermagem.
