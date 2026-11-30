# Auditoria PRUMO APS V4

30 de novembro de 2026 · Candidata de avaliação · Casos fictícios.

## 1. Resumo executivo

A candidata separa a conexão do Preview da produção, mantém alertas durante as quatro etapas SOAP, usa os kits de exames de 2026 no pré-natal, permite agendar retorno no Planejamento e conclui a fila após confirmação do salvamento. A validação clínica institucional, a homologação em banco separado e parte da expansão prevista para a agenda permanecem pendentes.

| Dimensão | Nota | Fundamentação |
| --- | ---: | --- |
| Usabilidade | 8,0 | Cabeçalho contextual, ações no atendimento e fluxos testados em desktop e celular. A avaliação de profissionais da UBS permanece pendente. |
| Agilidade assistencial | 7,0 | O retorno usa uma vaga da agenda dentro da consulta. O tempo assistencial completo e a economia de digitação ainda precisam ser medidos. |
| Qualidade da agenda | 7,4 | Dia, fila, busca, profissional, encaixe, escolha de tipo e vagas reaproveitadas. Vistas semanal e mensal, bloqueios e indicadores históricos estão pendentes. |
| Integração operacional | 7,8 | Abertura, triagem, retorno e finalização compartilham a agenda existente. Episódio transversal único permanece parcial. |
| Facilidade de aprendizado | 7,5 | Ações explícitas e contexto visível na consulta. A avaliação em primeiro uso por profissionais ainda é necessária. |
| Adequação aos protocolos | 7,5 | Kits atuais no pré-natal, referência contextual e revisão de critérios para queixa urinária. O inventário clínico completo está pendente. |
| Segurança clínica | 7,4 | Eventos graves recentes, contenção de rotinas durante alertas e confirmação pelo profissional. A interpretação textual continua heurística. |
| Segurança da informação | 7,5 | Preview sem fallback para produção e RLS testado localmente. A proteção persistente dos rascunhos exige evolução. |
| Qualidade do SOAP | 8,1 | As quatro etapas continuam, com procedência da triagem, preservação da edição manual e retorno confirmado. Falta revisão institucional de notas variadas. |
| Fidelidade documental | 7,6 | Modelos preservados e testes digitais com casos fictícios. Impressão física permanece pendente. |
| Desempenho | 6,8 | Medidas da amostra local próximas às da V3. Falta medição em estações e conexões de UBS. |
| Manutenibilidade | 7,4 | Configuração de ambiente separada e reaproveitamento de módulos. Regras legadas e lógica central no index.html coexistem. |
| Maturidade institucional | 6,3 | Isolamento por projeto implementado no código, com configuração de homologação e validação municipal ainda pendentes. |

As notas refletem a estrutura e o alcance das evidências. Elas não medem a produtividade de profissionais.

## 2. Commit inicial

Branch inicial `review/prumo-aps-v3`, commit `d05beef7d3c29a5f9b1c2c0855888a6f172e7c0d`, Git limpo. O GitHub não apresentava versão posterior nessa branch. A produção permanece vinculada ao commit `46b27621159a356aefbf6ce3e73d115d2a0b59bf`. A cópia de trabalho V4 foi criada separadamente.

## 3. Alterações encontradas

As [auditorias V2](AUDITORIA_PRUMO_APS_V2.md) e [V3](AUDITORIA_PRUMO_APS_V3.md) documentam as mudanças já integradas à candidata inicial. A V3 continha os 13 módulos SOAP, o CIAP-2 confirmado, agendamento e reagendamento, chamador, fila, escopo por UBS, cadastro por UUID, triagem com procedência e proteção da edição do SOAP.

| Área | Arquivos principais |
| --- | --- |
| Configuração e acesso | api/prumo-ambiente.js, assets/ambiente-prumo.js, assets/conexao-publica.js, index.html, painel.html e assets/painel-chamadas.js |
| Regras clínicas e exames | assets/protocolo-consulta.js, assets/consulta-guiada.js, assets/exames.js e assets/exames-regras.js |
| Agenda, SOAP e usabilidade | assets/agenda-clinica.js, assets/equipe.js, assets/soap-etapas.js, assets/usability.js e assets/prumo.css |
| Testes e evidências | package.json, tests/prumo-v4.test.cjs, tests/prumo-v4-browser.test.cjs, tests/api-browser.test.cjs, tests/exames.test.cjs, tests/equipe.cjs e docs/evidencias-prumo-v4 |

## 4. Funcionalidades preservadas

As quatro guias, identificação por CPF/CNS/UUID conforme módulo, fichas oficiais, orientações escolhidas, pedidos existentes, validação da IA, edição da evolução e administração de vagas continuam acessíveis. O retorno usa as vagas e os controles de autorização já existentes.

## 5. Problemas confirmados

- O Preview anterior apontava para o Supabase de produção.
- Verbos no passado podiam classificar convulsão, perda de líquido e dor torácica recentes como histórico.
- O cartão automático de exames podia usar a 4ª edição junto de um link para a 5ª. Em sangramento gestacional, a rotina podia permanecer visível na avaliação.
- O profissional precisava sair do Planejamento para reservar o retorno.
- O aviso de falha podia interceptar o clique seguinte na barra fixa em telas estreitas.

## 6. Melhorias de usabilidade

O cabeçalho da consulta permanece visível ao rolar, mostra identificação, idade e unidade e abre um resumo com identificador parcial, alergias registradas, condições e status do salvamento. O aviso clínico aparece nas quatro etapas. A barra existente permite salvar rascunho e acessar ações contextuais. Na agenda, Novo agendamento e Encaixe abrem o formulário atual já na etapa correspondente.

## 7. Perguntas repetidas eliminadas

Agendar retorno reaproveita paciente, UBS, modalidade e seleção de vaga. A confirmação alimenta o Planejamento do SOAP a partir do próprio registro da agenda. Permanecem pendentes o inventário campo a campo e a eliminação de duplicidades nos demais fluxos.

## 8. Formulários adaptados

O card urinário mostra perguntas de avaliação somente no contexto em que o fluxo se aplica. Atalhos abrem os procedimentos já existentes dentro da consulta quando disponíveis. As modalidades e os campos complementares anteriores foram preservados. A adaptação completa por faixa etária, objetivo da visita e condição em todos os módulos ainda não foi concluída.

## 9. Protocolos utilizados

O catálogo inicial identifica os três documentos municipais revisados, com órgão, versão, URL e estado de revisão. Os links são reaproveitados nos cards existentes. Vigência institucional, responsável pela homologação, histórico detalhado e regras estruturadas de todas as áreas continuam pendentes.

## 10. Regras clínicas atualizadas

O reconhecimento distingue evento recente, histórico, negação, terceiros, hipótese e confirmação. A convulsão recente exige revisão de consciência e gravidade e não vira automaticamente convulsão ativa. Sangramento gestacional ou perda de líquido direciona a atenção à avaliação obstétrica e suspende o atalho de rotina. Os sinais estruturados continuam disponíveis para registro profissional.

## 11. Referências e páginas

- Lei nº 7.498/1986, art. 11, inciso II, alínea c, para competência de prescrição de enfermagem. [Planalto](https://www.planalto.gov.br/ccivil_03/leis/l7498.htm)
- Avaliação e manejo da demanda espontânea de Toledo 2026. Seções 5.5, 5.9 e 5.14, pp. 30–32, 40–41 e 55–57, sobre crise convulsiva, disúria e dor torácica. [SMS Toledo](https://www.toledo.pr.gov.br/sites/default/files/paginabasica-2026-06/protocolo_avaliacao_e_manejo_da_demanda_espontanea_aps_2026.pdf)
- Assistência ao pré-natal de Toledo, 5ª edição, sinais de alarme e avaliação obstétrica, pp. 44–48 para exames, p. 57 para HTLV e p. 92 para fluxo urinário. O PDF local assinado foi consultado e tem duas páginas de diferença em relação à numeração impressa. [SMS Toledo](https://www.toledo.pr.gov.br/sites/default/files/paginabasica-2026-11/protocolo_pre_natal_final_assinado.pdf)
- Cuidado em saúde da mulher de Toledo 2026, seções de corrimento e contracepção preservadas da V3. O PDF municipal foi consultado em cópia local. [SMS Toledo](https://www.toledo.pr.gov.br/sites/default/files/paginabasica-2026-09/protocolo_municipal_de_enf_cuidado_em_saude_da_mulher_2026.pdf)

## 12. Prescrições protocoladas revisadas

Os cards sinalizam revisão profissional ou prioridade antes de sugerir rotina. Os esquemas e as confirmações específicas de Saúde da Mulher, corrimento e pré-natal continuam nos fluxos existentes. A V4 não acrescentou fármacos, doses, hipóteses de autorização ou prescrições automáticas. Um catálogo completo por competência ainda depende de homologação.

## 13. Solicitações de exames revisadas

As sugestões automáticas de rotina no pré-natal passam a utilizar os kits da 5ª edição. O seletor histórico permanece disponível em consulta deliberada e os registros antigos continuam legíveis. Os avisos obstétricos retiram a sugestão de rotina. Pedido individual, seleção de exames, revisão de duplicidades e emissão de documento usam o mecanismo existente.

## 14. Alterações na agenda

A fila apresenta pacientes presentes no fluxo assistencial. A agenda do dia preserva busca e filtro por profissional. O agendamento pode registrar tipo e abrir o módulo correspondente com um formato compatível com a coluna de descrição atual. Retornos preservam a escolha do módulo. Duração por tipo, calendário semanal e mensal e estados operacionais separados por recepção ainda exigem schema e aprovação de fluxo.

## 15. Integração com acolhimento

A triagem mantém suas medidas, origem no registro, horário e profissional conforme integração da V3. Os alertas derivados podem ser vistos sem abrir o editor de SOAP. Rastrear todos os tempos de recepção e acolhimento continua pendente.

## 16. Integração com chamador

O chamador usa a agenda e o projeto de dados selecionado pelo ambiente. Em avaliação sem conexão isolada, o painel indica indisponibilidade e não chama o Supabase de produção. Os testes usam agenda e voz fictícias.

## 17. Integração com consulta

A agenda abre o módulo de consulta associado ao tipo registrado ou oferece o seletor existente. Ao fechar uma consulta vinculada, a ação Finalizar na agenda exige confirmação do salvamento no banco e a versão atual da linha. Uma falha mantém o atendimento em aberto. O fluxo volta à agenda após êxito.

## 18. Agendamento de retornos

O profissional abre Agendar retorno no Planejamento e usa a mesma consulta, mesma UBS e mesmo paciente para escolher vaga ou enviar à lista de espera. O SOAP registra a confirmação retornada pela agenda. Sem confirmação, o texto de retorno agendado não é gerado. Intervalos automáticos por protocolo, prioridades de lista de espera e conciliação após resposta perdida ainda requerem cobertura adicional.

## 19. Atendimento com múltiplos procedimentos

Exames, prescrição, testes rápidos e atalhos disponíveis reaproveitam o contexto da consulta em que foram abertos. O SOAP recebe o retorno confirmado. Permanece pendente o identificador comum entre módulos distintos e a consolidação de procedimentos que exigem registros separados.

## 20. Alterações no banco

A V4 não introduz uma migração. Os retornos e o fechamento usam a agenda existente. O banco de homologação deverá aplicar as migrações anteriores da candidata e usar dados e contas fictícios próprios. A V4 não executou SQL de alteração em produção.

## 21. Segurança dos ambientes

O cliente de produção usa os domínios canônicos reconhecidos. O Preview exige configuração do projeto separado via `PRUMO_HOMOLOG_SUPABASE_URL` e `PRUMO_HOMOLOG_SUPABASE_ANON_KEY`, apenas para Preview. O endpoint rejeita o projeto de produção e credenciais privilegiadas. A rota responde 503 enquanto faltar configuração válida. IA e chamador usam o mesmo projeto selecionado. A investigação encontrou apenas um projeto Supabase e nenhuma branch de homologação disponíveis na conexão.

## 22. Testes realizados

Linha de base V3 executada em cópia separada. Testes Node, PostgreSQL local PGlite e Playwright com rede externa simulada ou bloqueada. Cenários adicionais para ambiente sem banco isolado, chave privilegiada, frases recentes, alerta em todas as guias, falha e sucesso no retorno e finalização com ou sem registro confirmado. Foram usados pacientes fictícios.

## 23. Resultados dos testes

A base aprovou 79 testes Node e 12 suítes de navegador. A V4 aprovou 82 testes Node e as 13 suítes de navegador. As verificações finais foram repetidas após o ajuste do atalho de retorno. Passaram a proteção do ambiente, a verificação de 12 frases clínicas, o retorno com sucesso e falha, o uso do kit atual, o alerta fora do SOAP e a conclusão vinculada ao salvamento.

## 24. Comparação antes e depois

Comparação automatizada em 16 percursos equivalentes por versão. Os formulários foram carregados por fixture. É uma medição de operações do navegador e antecede os últimos retoques da interface.

| Indicador | V3 | V4 | Diferença |
| --- | --- | --- | --- |
| Cliques para iniciar consulta | Sem medição equivalente | Sem medição equivalente | Indeterminada |
| Cliques para finalizar consulta | Sem medição equivalente | Sem medição equivalente | Indeterminada |
| Campos da fixture em 15 formulários | 90 | 90 | 0 |
| Perguntas duplicadas | Sem inventário completo | Sem inventário completo | Indeterminada |
| Tempo de agendamento | Sem medição equivalente | Sem medição equivalente | Indeterminada |
| Tempo de acolhimento simulado | Sem medição equivalente | Sem medição equivalente | Indeterminada |
| Mediana de carregamento do formulário por fixture | 79,2 ms | 83,0 ms | +3,8 ms |
| Tempo de consulta simulada completa | Sem medição equivalente | Sem medição equivalente | Indeterminada |
| Tempo de busca por conduta | Sem medição equivalente | Sem medição equivalente | Indeterminada |
| Mediana de geração local de SOAP | 74,0 ms | 71,3 ms | −2,7 ms |
| Tempo de agendamento de retorno | Sem medição equivalente | Sem medição equivalente | Indeterminada |
| DOM pronto na rodada | 6,93 s | 6,78 s | −0,15 s |
| Testes Node | 79 | 82 | +3 |
| Erros identificados | Ver problemas confirmados | Corrigidos no recorte descrito | Comparação de contagem indisponível |

As diferenças de tempo são pequenas, vieram de uma amostra local e não sustentam uma estimativa de ganho de tempo da consulta na UBS.

## 25. Evidências visuais

As capturas reproduzem [o alerta obstétrico em tela estreita](docs/evidencias-prumo-v4/alerta-obstetrico.png) e [o retorno confirmado no Planejamento](docs/evidencias-prumo-v4/retorno-no-planejamento.png), com pacientes fictícios. Também verifica ausência de rolagem horizontal global em 1366 × 768, 1366 × 900, 1920 × 1080 e 390 × 844.

## 26. Limitações

Os testes clínicos exercitam pontos definidos e não substituem avaliação de caso completo por profissional. Faltam medições de atendimentos completos, demonstração para todos os perfis profissionais e revisão de campos em cada módulo. O vínculo do retorno usa o esquema atual e ainda não representa um episódio assistencial universal.

## 27. Pendências de homologação clínica

Validar o reconhecimento dos sinais, as escolhas de encaminhamento, os protocolos aplicáveis por unidade, a documentação dos retornos e a apresentação de critérios com enfermagem e gestão de Toledo. É necessária revisão clínica antes de uma promoção.

## 28. Riscos remanescentes

- A interpretação de linguagem natural pode perder relatos compostos e referências temporais implícitas.
- Rascunhos pendentes continuam legíveis no armazenamento local do navegador. O escopo por conta e paciente protege a retomada na aplicação, mas a proteção criptográfica e a recuperação segura exigem desenho adicional.
- Recepção, acolhimento e gestão ainda precisam de permissões granulares próprias.
- O Preview da V3 permanece com a configuração anterior. As verificações de gravação desta etapa foram locais.

## 29. Recomendações futuras

Preparar primeiro o Supabase isolado com migrações e dados fictícios. Depois, validar permissões de recepção e acolhimento, proteção dos rascunhos, agenda semanal e mensal, regras de lista de espera e integração do episódio assistencial. Medir duração, cliques e perguntas repetidas em sessões fictícias conduzidas por profissionais.

## 30. Status da implantação

Branch de avaliação `review/prumo-aps-v4`. Configuração para Preview protegido sem acesso a banco de produção. O login da candidata depende de um banco de homologação separado. A produção está fora do escopo de implantação desta etapa.
