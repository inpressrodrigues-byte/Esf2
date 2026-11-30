# Auditoria PRUMO APS V2

29–30/11/2026. Todos os atendimentos de teste usaram dados fictícios.

## 1. Resumo executivo

A versão candidata remove afirmações automáticas do SOAP, limita a retomada offline, retira a configuração de chaves da IA no navegador e acrescenta cadastro sem CPF, DNA-HPV estruturado e curvas pediátricas oficiais. O frontend publicado permanece no commit `46b2762`. A restrição de funções anônimas já está em produção. A migração de cadastro interno e sua extensão à agenda e às doses foram exercitadas no banco de testes.

## 2. Alterações desde a primeira refatoração

A comparação partiu do histórico Git, dos metadados da Vercel e de uma cópia íntegra do commit `46b2762`. Essa revisão organizou as quatro guias SOAP. A primeira candidata local já continha correções de datação, introdução de laudo, saúde mental, IA, restauração, agenda e documentos. A V2 acrescenta as mudanças da seção 6. [Auditoria anterior](docs/refatoracao-prumo-2026-11-28.md)

## 3. Funcionalidades preservadas

SOAP local em quatro guias, CIAP-2 e revisão opcional pela IA. Agenda, triagem e prontuário da equipe por UBS. Navegação direta pelos módulos. Fluxo cadastral por CPF, citopatologia, Ficha Rosa, laudos, escalas e SINAN. A edição anterior do protocolo de pré-natal permanece como referência identificada, com versão e página no atendimento salvo.

## 4. Problemas confirmados

- Configuração legada guardava campos de chave da IA e URL no navegador. Autorização de entrada offline sobrevivia à saída.
- Cadastro persistente e chaves da agenda exigiam CPF. SOAP avulso sem CPF não criava identidade reutilizável.
- DNA-HPV era mencionado sem registro estruturado. Puericultura não cobria peso por comprimento/altura e podia tratar falta de avaliação como desenvolvimento adequado.
- Rascunhos afirmavam pacto ou anexavam sugestões. Alertas podiam considerar resultado negativo como positivo. Um alerta de PA obstétrica grave exigia os dois componentes alterados.
- Modelos SINAN enviam parte dos campos específicos para observação ou folha de continuação. Rascunhos e cache clínico ficam legíveis no perfil local do navegador.

## 5. Problemas não confirmados

A auditoria não encontrou RLS desligada nas tabelas públicas existentes nem acesso cruzado nas UBS testadas. O catálogo de produção foi consultado por metadados. Não foi medida falha ou sucesso na Gemini real ou na integração com SIGSS/e-SUS, disponibilidade de DNA-HPV em todas as UBS, nem economia de tempo em atendimento real.

## 6. Correções realizadas

- Preferência de IA só guarda ligado/desligado. A leitura migra dados antigos. Endpoint fixo, com recusa de redirecionamento.
- Retomada offline por aba, com validade máxima de 15 minutos. Bloqueio na saída e inatividade mesmo em falha da chamada remota. Troca de escopo descarta arquivos temporários exibidos e a revisão de PDF. Saída, inatividade e troca de escopo descartam cópias locais confirmadas na sessão, com comparação da revisão para preservar pendências e alterações posteriores. A confirmação de sincronização se aplica à revisão enviada e mantém edições posteriores na fila.
- Identidade interna pesquisável e vínculo posterior por CPF com manutenção do histórico. O prontuário abre a ficha, a agenda e o registro de vacina com o paciente preenchido. Resultados de exames, triagem e doses conservam o UUID após vincular o CPF.
- DNA-HPV com resultado, genotipagem, amostra e citologia reflexa. Rastreamento e investigação de sintomas seguem caminhos próprios. O Plano utiliza conduta registrada.
- Curvas LMS oficiais, indicador peso por comprimento/altura e linha do IMC. Faixa neonatal do prematuro requer referência específica. Desenvolvimento sem classificação automática e M-CHAT-R/F com registro de escore da aplicação oficial e seguimento.
- Menos sugestões no Plano. Alertas distinguem negação, resultado reagente e alteração isolada da pressão na gestação. Déficit neurológico atual e sinais respiratórios de perigo no recém-nascido exigem avaliação imediata.

## 7. Arquivos modificados

| Área | Arquivos |
| --- | --- |
| Entrada, escopo e IA | `index.html`, `assets/ai-transport.js`, `assets/escopo.js`, `assets/unidades.js`, `supabase/functions/clever-processor/handler.mjs` |
| Cadastro, agenda, prontuário | `assets/identidade-paciente.js`, `assets/prontuario.js`, `assets/fluxo-assistencial.js`, `assets/agenda-clinica.js`, `assets/equipe.js`, `assets/chamador.js` |
| Formulários, exames e SOAP | `assets/consulta-guiada.js`, `assets/entrevista.js`, `assets/exames.js`, `assets/prenatal-2026.js`, `assets/rastreamento-colo.js`, `assets/soap-etapas.js`, `assets/solicitacoes.js`, `assets/seguimento.js`, `assets/usability.js` |
| Curvas | `assets/crescimento.js`, `assets/oms-peso-comprimento.json` |
| Banco | `supabase/migrations/20261128204322_restringir_funcoes_anonimas.sql`, `supabase/migrations/202611290001_identificacao_sem_cpf.sql` |
| Testes e documentação | `package.json`, `scripts/auditar-prumo-v2.cjs`, `tests/refatoracao-browser.test.cjs`, `tests/crescimento.test.cjs`, suítes de IA, RLS, prontuário, impressão de exames e usabilidade, relatório anterior e este arquivo |

## 8. Regras clínicas e conferência do pré-natal

Páginas impressas da 5ª edição, quando indicadas. O teste de software verifica a condição programada. O responsável clínico homologa a regra e sua vigência.

| Tema | Regra anterior, referência atual e estado |
| --- | --- |
| Datação, exame e periodicidade | A 5ª edição orienta rever DUM/US na primeira consulta de retorno, detalha exame geral/obstétrico e roteiros de abertura, retorno e trimestres. §9, pp. 13–16 e §15–16, pp. 65–70. `assets/prenatal-2026.js` e `index.html`. Testes de datação e retorno concluídos. Conferir todos os intervalos e o puerpério com a rede local. |
| Estratificação | O motor histórico considera autodeclaração preta ou parda. Na 5ª edição, parda como único critério permanece no risco habitual. Quadros 15–17, pp. 61–65. A interface mantém o comparativo. O SOAP só usa a classificação de 2026 confirmada pelo profissional. Sem confirmação, registra a pendência. O teste separa a classificação histórica e a atual para autodeclaração parda. A revisão dos critérios completos continua pendente. |
| PA e urgência | §12.4, p. 41, e fluxos de urgência. No SOAP, o alerta agora considera PAS ≥160 ou PAD ≥110, em linha com o MS. Antes exigia ambos. Testados 161/85 e 129/111 em `index.html`. Conferir encaminhamento e manejo no puerpério. |
| Imunizações | A 5ª edição prevê dTpa a partir de 20 semanas e VSR a partir de 28 semanas. pp. 22–23. As janelas aparecem na interface e o calendário por grupo foi testado. Confirmar vigência e disponibilidade. |
| Suplementos e competência | §12.1, pp. 24–25, trata de ferro, ácido fólico e atribuições. Doses permaneceram conforme o código anterior. Confirmar apresentações, equivalência, profilaxia e dispensação com município e farmácia. |
| Diabetes e tireoide | §12.5–12.7, pp. 42–43. Kit por trimestre e exclusão de rastreio repetido em DM conhecido testados. TSH exige informação de referência e IG. Validar limites divergentes e encaminhamentos. |
| Exames e imagem | §13, pp. 44–48. A 5ª edição inclui anti-HTLV e detalha janelas de imagem. Kits com rotina, janelas e condições exercitados em `assets/exames.js` e testes. |
| ITU e desconfortos | §12.3, pp. 26–40. Quadro urinário p. 30 e ITU sintomática p. 92. Painel de 2026 considera IG e alarme. Há caminho histórico citando o quadro de 2021. Testes de disúria, IG e supressão de esquema em alarme concluídos. Homologar precedência das fontes e espectro/indicações. |
| IST, testes rápidos e sífilis | pp. 49–57. A V2 reusa a leitura estruturada de reagentes, exclui negações e testes da parceria na avaliação da gestante. Conferir fluxos, janelas e notificação com Toledo. |
| Colo do útero e criança | DNA-HPV segundo diretrizes nacionais com revisão de contexto. LMS de peso por comprimento/altura e rastreio oficial com escore documentado. Testados resultado molecular, sintomas, datação pediátrica, limites das curvas e medidas ausentes. Homologar populações especiais e protocolos de referência. |

## 9. Fontes oficiais

- Pré-natal e Saúde da Mulher. [Toledo, 5ª edição](https://www.toledo.pr.gov.br/sites/default/files/paginabasica-2026-11/protocolo_pre_natal_final_assinado.pdf) · [Edição anterior](https://www.toledo.pr.gov.br/sites/default/files/paginabasica-2022-08/protocolo_pre-natal_alteracao_2021_versao_final-2_pdf.pdf) · [Saúde da Mulher](https://www.toledo.pr.gov.br/sites/default/files/paginabasica-2026-09/protocolo_municipal_de_enf_cuidado_em_saude_da_mulher_2026.pdf)
- Rastreamento e implantação. [MS/INCA, Parte I](https://www.gov.br/saude/pt-br/assuntos/pcdt/c/cancer-de-colo-do-utero-parte-I/view) · [Parte II](https://www.gov.br/saude/pt-br/assuntos/pcdt/c/cancer-de-colo-do-utero-parte-II/view) · [SESA Paraná](https://www.saude.pr.gov.br/Pagina/Prevencao-e-Controle-de-Doencas-Cronicas-e-Tabagismo)
- Crescimento e desenvolvimento. [OMS](https://www.who.int/tools/child-growth-standards/standards/weight-for-length-height) · [Ministério da Saúde, Puericultura](https://linhasdecuidado.saude.gov.br/portal/puericultura/unidade-de-atencao-primaria/crianca/) · [SISVAN](https://www.gov.br/saude/pt-br/composicao/saps/vigilancia-alimentar-e-nutricional/arquivos/orientacoes-para-a-coleta-e-analise-de-dados-antropometricos-em-servicos-de-saude) · [M-CHAT-R/F](https://www.mchatscreen.com/mchat-rf/)
- Urgências e segurança. [MS, urgências obstétricas na APS](https://linhasdecuidado.saude.gov.br/portal/pre-natal-baixo-risco/unidade-de-atencao-primaria/situacoes-urgencia/) · [MS, Saúde do Recém-Nascido](https://bvsms.saude.gov.br/bvs/publicacoes/atencao_saude_recem_nascido_profissionais_v1.pdf) · [SAMU, suporte básico](https://www.gov.br/saude/pt-br/composicao/saes/samu-192/publicacoes/protocolo-de-suporte-basico-de-vida-1-2.pdf) · [RLS do Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security)


## 10. Duplicidades e reaproveitamento

| Dado | Resultado |
| --- | --- |
| Identificação e profissional | Cadastro preenche nome, nascimento, CNS e identificador disponível ao abrir consulta. Perfil autenticado preenche identificação profissional onde há campo próprio. Revisar lacunas de endereço, microárea e CNES nos documentos. |
| Sinais vitais e antropometria | Sinais da triagem atual continuam vinculados à agenda. Retorno mantém medidas antigas em histórico datado. Puericultura usa uma entrada única de medidas para curvas e SOAP. |
| Alergias, condições e medicamentos | Resumo do prontuário e acompanhamento reaproveitam registros anteriores como contexto para conferência. |
| Sangramento, queixas, exames e TR | Abertura e retorno reaproveitam o contexto. Campos livres e estruturados ainda se sobrepõem em alguns caminhos e têm diferentes finalidades assistenciais. |
| Desenvolvimento, alimentação e triagens | A falta de avaliação fica explícita e medidas ficam no mesmo bloco. Restam revisões de desenvolvimento, alimentação, triagens e risco neonatal. |

A contagem integral de perguntas repetidas por formulário segue aberta.

## 11. Fluxos e módulos

Abertura pelo prontuário reaproveita cadastro e histórico. Os atalhos de agendamento e vacinação também reaproveitam a identificação. Atalhos por módulo permanecem. Consulta Geral e IST têm caminho rápido. Completa e acompanhamento reutilizam o mesmo formulário. O pré-natal consolida consulta e TR no SOAP e compartilha identificação com laudos, pedidos e avaliações. Ainda falta um identificador transacional comum a todos os procedimentos e conciliação com sistema oficial.

Hiperdia tem PA, DM, estratificação e exames. Feridas tem medidas e comparação longitudinal autorizada na mesma lesão. Puerpério tem dados e condutas próprios. Demanda tem prioridade e apoio por queixa. Saúde da Mulher tem corrimento e elegibilidade contraceptiva. Visita Domiciliar tem contexto, dispositivos e estratificação. As seis áreas têm uso funcional parcial e precisam de homologação municipal dos tratamentos, atribuições e desfechos. Os 13 módulos foram exercitados nas quatro guias. Imprimir, salvar e revisar ainda podem ter ações diferentes por formulário.

## 12. Alterações do banco

| Mudança | Situação |
| --- | --- |
| `20261128204322_restringir_funcoes_anonimas.sql` | Aplicada na etapa anterior em produção. 11 funções privilegiadas acessíveis a anônimos passaram a zero nas verificações de catálogo. Chamador e cota autenticada preservados. |
| `202611290001_identificacao_sem_cpf.sql` | Migração aditiva com UUID, UBS, CNS opcional, RLS e vínculo transacional auditado. Exercitada em PostgreSQL local com perfis sintéticos, unidade diferente, duplicação e manutenção do histórico. Aguardando homologação e aplicação. |

Agenda e vacinação aceitam CPF ou UUID no agendamento e nas doses individuais. Foi verificado no catálogo de produção o nome da restrição substituída em `acoes_ubs`, usando apenas metadados. O teste local cobre leitura, inserção, vínculo entre UBS, apresentação no chamador e manutenção do UUID ao complementar o CPF. Ações coletivas continuam com a lista de CPF opcional. O projeto Supabase não lista uma branch de homologação.

## 13. Segurança da informação

| Superfície | Controle e limite |
| --- | --- |
| Supabase Auth e RLS | Conferência de políticas e RPC por perfil/unidade. Teste local lê e escreve com contas autorizadas e recusa outras. Falta exercício independente de isolamento municipal, auditoria de logs e restauração de backup. |
| Navegador e sessão | Entrada offline por aba, expiração e bloqueio na saída. Cópias confirmadas naquela sessão são descartadas na saída ou troca de escopo quando a revisão ainda coincide. Rascunhos e pendências preservados continuam legíveis para quem controla o perfil do navegador. A limpeza não é garantida se o navegador for encerrado abruptamente. |
| Arquivos, cache, IndexedDB e cookies | Fluxos auditados concentram persistência clínica no armazenamento local e autenticação pelo SDK. URLs temporárias são descartadas na troca de escopo. O Storage tinha zero buckets no catálogo. Downloads, retenção por dispositivo e limpeza física requerem política e validação. |
| IA | Chave no servidor, sessão, permissão, cota, minimização de identificadores conhecidos e recusa de mudança substantiva. Texto livre pode conter identificadores desconhecidos. Provedor real, retenção de logs e rotação precisam de verificação institucional. |
| Regras | Fontes e versões salvas no registro. Configuração local e regras distribuídas ainda existem. Falta cadastro central de identificador, vigência, aprovação, exceções e histórico. |

## 14. Documentos

Foram gerados 16 modelos SINAN, incluindo sífilis adquirida com duas páginas do modelo e continuação em caso de texto longo. As asserções verificam páginas, valores e parte das coordenadas. Amostras digitais dos 16 modelos SINAN, ERSM, IVCF-20, Ficha Rosa, os dois laudos de testes rápidos, a solicitação de exames e a prescrição fictícia foram renderizadas e inspecionadas, em 47 páginas. A marca municipal aparece nos laudos, na solicitação e na prescrição. Pedido e prescrição usam margens A4 de 14 mm. O campo idade do laudo exibe um travessão quando o nascimento foi omitido. A prescrição exibiu nascimento no formato brasileiro e acomodou o nome longo da amostra. Há folhas de continuação para campos com mapeamento parcial e avisos de fontes substitutas do renderizador. Na ERSM, foi verificada a separação entre nome e ocupação. A Ficha Rosa é uma sobreimpressão e depende da calibração física. Faltam validação quadrícula a quadrícula, todos os documentos de pré-natal/encaminhamento e impressão física na UBS.

## 15. Testes automatizados

- Node/PostgreSQL. 77 testes passaram na candidata. A base local definida no início da etapa passou em 73.
- Chrome local. 20 grupos de refatoração, 8 grupos de revisão clínica, 25 grupos do fluxo assistencial, 20 grupos da IA, 24 grupos de usabilidade, testes de CIAP-2, UBS, unidades, saúde da mulher, corrimento no pré-natal, exames, e as quatro guias em 13 módulos e tela móvel. A suíte focada cobre cadastro interno, DNA-HPV, alertas, rascunhos e sincronização.
- A aplicação é estática e a Edge Function tem verificação de empacotamento. A configuração não oferece alvo TypeScript, lint ou script isolado de build do frontend. A validação local incluiu execução do código pelo navegador, sintaxe JavaScript e o teste de compilação da função.

## 16. Usabilidade em dados fictícios

O tempo na tabela é de geração do SOAP em Chrome, com o formulário preparado pelo teste. Cada uma das 15 gerações recebeu um evento de clique. O SINAN foi preenchido parcialmente pelo roteiro e teve geração testada em suíte própria.

| Caso | Campos da amostra antes → candidata | SOAP antes → candidata | Resultado observado |
| --- | ---: | ---: | --- |
| Abertura de pré-natal | 7 → 7 | 222 → 221 ms | Calcula IG e gera evolução. |
| Retorno de pré-natal | 6 → 6 | 145 → 125 ms | Antecedentes separados de achados da consulta. |
| Alarme obstétrico | 7 → 7 | 114 → 99 ms | Preserva alerta de PA grave. |
| Recém-nascido | 10 → 10 | 101 → 91 ms | SOAP de Puericultura, sem conclusão de desenvolvimento quando não avaliado. |
| Prematuridade | 10 → 11 | 96 → 78 ms | Seleção da faixa aplicável para medidas. |
| Preventivo citopatológico | 5 → 5 | 52 → 58 ms | Registra coleta da citologia. DNA-HPV testado em fluxo próprio. |
| Testes rápidos | 5 → 5 | 82 → 72 ms | Resultado por teste. TR1/TR2 e negativos em testes específicos. |
| Saúde mental | 3 → 3 | 68 → 62 ms | Gera evolução. Evento agudo precede o escore em teste específico. |
| Idoso com IVCF-20 | 4 → 4 | 64 → 68 ms | Gera SOAP. Documento testado com idade elegível. |
| Visita domiciliar | 5 → 5 | 99 → 104 ms | Gera evolução com campos existentes. |
| Acompanhamento de hipertensão | 5 → 5 | 84 → 71 ms | Gera evolução com PA atual e Plano mais curto. |
| Acompanhamento de diabetes | 5 → 5 | 73 → 72 ms | Gera evolução com achados registrados. |
| Feridas | 6 → 6 | 56 → 48 ms | Gera SOAP. Comparação longitudinal testada separadamente. |
| Puerpério | 4 → 4 | 68 → 56 ms | Gera evolução sem anexar o bloco inteiro de protocolos. |
| SINAN | 4 → 4 | — | Preenchimento parcial do formulário. Geração testada separadamente. |
| Pré-natal com procedimentos | 7 → 7 | 183 → 136 ms | SOAP consolida os testes registrados durante a consulta. |

[Medições brutas da última execução](../auditoria-prumo-v2-medicoes-final.json) guardam entradas, tempos e comprimento por caso. Reutilização cadastral, histórico, triagem e dificuldades de tela foram verificados por testes específicos. Faltam observação profissional, contagem manual de campos/cliques e esforço para cada percurso completo.

## 17. Comparação antes e depois

| Indicador | Antes | Candidata | Diferença |
| --- | ---: | ---: | ---: |
| Eventos de clique no roteiro | 15 | 15 | 0 |
| Campos atribuídos pelo roteiro | 93 | 94 | +1 |
| Perguntas duplicadas no site | Não medido | Não medido | — |
| Preparo automatizado dos 16 casos | 1.863 ms | 1.831 ms | −32 ms |
| Mediana de geração do SOAP | 84,3 ms | 72,4 ms | −11,9 ms |
| Caracteres somados dos Planos | 9.186 | 2.929 | −6.257 |
| Plano que declarou pacto automaticamente | 14 | 0 | −14 |
| Bloco completo de protocolos anexado ao Plano | 1 | 0 | −1 |
| Tempo de geração de PDF | Não medido | Não medido | — |
| Testes Node/PostgreSQL aprovados | 73, base local | 77 | +4 |
| Funções privilegiadas acessíveis a anônimos | 11 | 0, produção | −11 |
| DOM pronto, uma execução local por revisão | 10.551 ms | 8.997 ms | −1.554 ms |

Os tempos são da amostra local e variam com a concorrência e os recursos do navegador. Eles não permitem inferir redução de tempo de atendimento humano nem tempo da Vercel.

## 18. Evidências de segurança clínica

| Cenário | Evidência e resultado |
| --- | --- |
| Hipertensão grave na gestação | PA 161/85 e 129/111 geraram aviso. |
| Sangramento gestacional | Alternativas atuais e negações exercitadas. |
| Suspeita de AVC | Achados registrados de desvio da rima labial e dificuldade súbita de fala geraram prioridade vermelha na Demanda. A negação não disparou o alerta. Validar o fluxo local após a classificação. |
| Dor torácica grave | Dor atual gera prioridade vermelha. Negação não dispara esse alerta. |
| RN com dificuldade respiratória | Tiragem e gemência no recém-nascido geraram aviso imediato em Puericultura e alerta na revisão do SOAP. A negação retirou o aviso. |
| Risco iminente de suicídio | Evento agudo precedeu escore no formulário, SOAP e documento. |
| Hipoglicemia | 45 mg/dL inseridos no campo de Hiperdia dispararam o aviso existente de hipoglicemia importante. A faixa pediátrica e o manejo devem ser verificados por protocolo. |
| Sinais vitais muito alterados | PA obstétrica e triagem exercitadas. Combinatória de extremos e faixas etárias segue aberta. |
| Testes rápidos reagentes | Testados TR1/TR2, sífilis negativa/positiva e isolamento do teste acompanhante. |
| Escala incompleta | ERSM, IVCF-20 e desenvolvimento exercitados. M-CHAT-R/F vazio ficou sem pontuação. Escore inicial 4 exigiu seguimento e o escore posterior 2 registrou rastreio positivo. |
| Exame sem unidade | Importação de laudo exige valor e unidade reconhecíveis antes de aplicar os campos selecionados. |
| Medicamento e alergia | O painel de náuseas gestacionais retirou o esquema que continha metoclopramida ao registrar alergia a esse princípio ativo. Combinações, classes e dupla checagem da prescrição ainda precisam de testes. |

Roteiros reproduzíveis em `scripts/auditar-prumo-v2.cjs`, `tests/refatoracao-browser.test.cjs`, `tests/fluxo-browser.test.cjs` e `tests/exames-browser.test.cjs`. PDFs e JSON sintéticos ficaram fora do Git, no diretório de trabalho.


## 19. Limitações

- Vercel verificada por metadados. Navegador, IA e persistência clínica exercitados em testes sintéticos ou simulados.
- A identificação interna cobre agenda, vacinação individual e resultados vinculados na candidata. Ações coletivas e integrações oficiais ainda dependem de seus identificadores atuais. Duplicidade cadastral é mais difícil de prevenir quando faltam CNS, data de nascimento ou nome da mãe.
- A cobertura de formulários, aplicação de escalas, regras clínicas, acessibilidade e documentos é parcial. Uma amostra digital legível não equivale à calibração física.

## 20. Validação clínica pendente

Homologar com Toledo o protocolo de pré-natal de 2026, critérios completos de risco, suplementações, testes, calendário, encaminhamentos e competência por cenário. Confirmar disponibilização de DNA-HPV por UBS e condutas para condições especiais. Conferir aplicação dos instrumentos e roteiro de risco infantil. Verificar tratamentos, alergias, lactação e contraindicações das regras ainda não homologadas.

## 21. Riscos remanescentes

| Risco | Impacto |
| --- | --- |
| Dados clínicos legíveis no perfil compartilhado | Alto. A revogação da sessão protege o acesso pela interface. A persistência precisa de migração segura. |
| Versões concorrentes de um protocolo | Alto. Os painéis são identificados pela fonte. A aprovação e precedência institucional ainda estão abertas. |
| Migração do cadastro sem CPF ainda em homologação | Médio. Agenda, doses e exames funcionam na candidata. Produção precisa da migração e da versão correspondente. As ações coletivas e sistemas oficiais mantêm dependências legadas. |
| Impressão com substituição de fonte ou posicionamento parcial | Médio. Arquivos digitais foram inspecionados. Impressão física, escala e quadrículas precisam de verificação. |
| Texto livre com identificador enviado à IA | Alto. A minimização cobre identificadores conhecidos. O contrato, retenção e tratamento do provedor necessitam validação. |

## 22. Versão publicada na Vercel

Deployment `dpl_BnPN1ufXmJPKJaCErzhBswzfxLiG` em produção e `READY`, branch `main`, commit `46b27621159a356aefbf6ce3e73d115d2a0b59bf`. A candidata permanece local. [PRUMO APS publicado](https://esf2.vercel.app/)

## 23. Recomendações para a próxima etapa

1. Homologar os fluxos com profissionais de UBS e o responsável municipal. Registrar vigência, fonte, aprovador e exceções por regra.
2. Projetar a recuperação de rascunhos em computador compartilhado com sincronização comprovada, retenção e testes de concorrência. Validar em homologação a migração que estende a identidade interna a agenda, vacinação e exames.
3. Conferir todos os campos dos modelos em A4 e testar a impressão física da unidade.
4. Medir cliques, tempo, campos repetidos e dificuldade com profissionais executando casos sintéticos. Completar a auditoria de formulários e priorizar os bloqueios encontrados.
5. Homologar o fluxo municipal antes de enviar produção ao SIGSS/e-SUS. Registrar papéis, formatos e ambiente de integração.

## Avaliação da candidata

Notas técnicas fundamentadas nesta auditoria. A homologação assistencial é independente.

| Dimensão | Nota | Fundamentação |
| --- | ---: | --- |
| Usabilidade | 7/10 | Quatro guias, tela móvel, 13 módulos e atendimento pelo prontuário testados. Ações e confirmações ainda variam. |
| Funcionalidade | 7/10 | Os 16 casos do roteiro rodaram. Agenda, vacinação individual e exames aceitam a identidade interna nos testes. Integração oficial e parte dos procedimentos ainda têm lacunas. |
| Segurança clínica | 6/10 | Alertas, negações e reagentes exercitados. Regras e doses precisam de homologação integral. |
| Segurança da informação | 5/10 | RLS, bloqueio, IA e perfis testados. Cache legível e restauração de backup pendentes. |
| Qualidade do SOAP | 8/10 | Caíram de 14 para zero os Planos da amostra que diziam ter pacto automaticamente. Restam revisões de textos e casos por módulo. |
| Fidelidade documental | 6/10 | 16 variantes SINAN geradas e modelos prioritários renderizados. Faltam impressão física e coordenadas exaustivas. |
| Adequação aos protocolos | 6/10 | Versões, fontes e casos selecionados conferidos. Permanecem regras concorrentes a homologar. |
| Economia de tempo | 6/10 | Menos texto e reaproveitamento cadastral. A quantidade de cliques do roteiro ficou igual e faltam medições humanas. |
| Desempenho | 7/10 | Mediana local do SOAP de 72,4 ms. Uma execução por revisão limita a inferência sobre abertura. |
| Manutenibilidade | 6/10 | Regras reutilizadas, tabelas de referência e testes. `index.html` ainda concentra vários geradores e decisões. |
| Maturidade institucional | 5/10 | Implantação rastreável e controles verificáveis. Faltam validação institucional, restauração e integração oficial. |

## Continuação em 30/11/2026

| Entrega | Verificação |
| --- | --- |
| Prontuário, agenda, chamador e vacinação por UUID | Teste de banco com duas UBS e cenário de vínculo posterior do CPF. No Chrome, o atalho do prontuário preencheu a agenda e a dose, o prontuário exibiu a dose e a consulta retomou o rascunho associado à triagem. |
| Resultados vinculados à identificação interna | Um pedido fictício foi recuperado e recebeu um resultado no Objetivo. A conferência com CPF complementar preservou o vínculo por UUID. O teste incluiu outra pessoa com o mesmo nome e nascimento. |
| Descarte de cópias clínicas confirmadas | Teste de saída removeu um atendimento e um cadastro confirmados, mantendo atendimento pendente, cadastro alterado após a leitura e rascunho. Novos registros offline continuam disponíveis para recuperação no mesmo perfil. |
| Proteção da exportação SINAN | Os 16 modelos geraram seus PDFs. O teste alterou a pessoa durante o carregamento e confirmou o cancelamento da exportação antes de criar o arquivo. |
| Implantação do DNA-HPV | No filtro Toledo do painel da Sesa, com coletas até 27/11/2026, constam 2 amostras na ESFSB Cosmos. O dado confirma coleta registrada. Disponibilidade para a rotina, estoques e fluxo de referência das UBS ainda exigem confirmação local. [Painel da Sesa Paraná](https://script.google.com/macros/s/AKfycbyS0huJm7ogZx-ND7y-6PVbq6XfkZp29NtTS6nn9XRhdH9FFAGgmRsrYzRJy-w8Nsvb/exec) |
