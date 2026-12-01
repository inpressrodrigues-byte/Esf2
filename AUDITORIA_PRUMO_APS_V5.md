# Auditoria PRUMO APS V5

**1º de dezembro de 2026 · entrega inicial para revisão**

## Linha de base

O worktree V5 partiu do commit `169c2ddc45573577661a97cb796a84a691e79c19`. No início, a branch principal e a implantação de produção na Vercel correspondiam a esse commit. A revisão consultou as auditorias V2, V3 e V4, o código e os testes do repositório e os metadados técnicos do Supabase. A V4 passou em 82 testes Node e 13 suítes de Chrome, repetidos com dados fictícios.

## Entregas desta revisão

1. A agenda e vacinação identificam incompatibilidade com a relação de identificação interna. Quando a estrutura legada está disponível, a consulta por CPF continua operante, a vista informa a limitação e a gravação por UUID fica bloqueada. A finalização por CPF funciona com a geração anterior da tabela.
2. Cadastro interno e vínculo por CPF exibem mensagem de esquema indisponível quando a tabela ou função correspondente está ausente. A sincronização de atendimentos restringe a tentativa sem `municipio` ao erro de ausência dessa coluna.
3. A gravação e retomada de rascunhos pela interface exigem conta e escopo clínico. O mecanismo antigo sem escopo e um disparo automático duplicado foram desativados. O conteúdo anteriormente armazenado foi preservado. A persistência local do fluxo atual requer proteção adicional.
4. A agenda ganhou semana, mês e lista diária. O profissional se mantém selecionado ao alternar vistas. A busca por paciente fica na agenda/lista, com o texto reaproveitado na volta. Semana e mês recebem só campos operacionais e o clique no dia abre a agenda diária.
5. Retorno e finalização consultam a situação no banco quando a confirmação de gravação falha. O SOAP e o status são atualizados após verificar o registro correspondente. A prova local simula a perda da resposta após a gravação no mesmo fluxo.

## Testes e medições

Na V5, passaram 86 testes Node e as 13 suítes de Chrome. Quatro casos novos cobrem incompatibilidade e isolamento das alternativas. A suíte de navegador cobre calendário, bloqueio seguro e conciliação. Os testes funcionais usam dados fictícios. O checklist registra o estado da validação de cada item.

| Medição | V4 | V5 | Evidência |
|---|---:|---:|---|
| Testes Node aprovados | 82 | 86 | Comando `test` do repositório. |
| Suítes de navegador aprovadas | 13 | 13 | Comando `test:browser` do repositório, com regressões adicionadas à última suíte. |
| Cenários com dados preparados | 16 por amostra | 16 por amostra | Roteiro `scripts/auditar-prumo-v2.cjs`; inclui 15 gerações e um formulário SINAN parcial. |
| DOM pronto, amostra local | 10.276,7 ms | 8.375,1 ms | Mesma execução, com rede externa bloqueada. |
| Carregamento de formulário preparado, mediana | 98,2 ms | 92,0 ms | Roteiro idêntico em cada revisão. |
| Geração SOAP preparada, mediana | 87,9 ms | 84,4 ms | Roteiro idêntico em cada revisão; exclui o caso SINAN. |
| Cliques, digitação redundante e duração de consulta | Sem medição de atendimento completo | Sem rodada equivalente | Requer 50 atendimentos completos e avaliação humana. |
| Regras clínicas e documentos | Cobertura parcial documentada na V4 | Recortes da matriz de entrada e regressões herdadas | Validação institucional e matriz completa pendentes. |

Os tempos com dados preparados descrevem uma amostra de máquina. A variação entre rodadas de V4 foi considerável e não comprova ganho operacional na UBS.

## Avaliação executiva

| Dimensão | V4 | V5 | Evidência | Pendência |
|---|---:|---|---|---|
| Usabilidade | 8,0 | Sem nova nota | Visões compactas e navegação calendário → dia. | Inventário e teste com profissionais. |
| Agilidade assistencial | 7,0 | Sem nova nota | Reaproveitamento do filtro e confirmação de retorno. | Comparar cliques e tempo em consultas completas. |
| Agenda | 7,4 | Sem nova nota | Dia, fila, lista, semana e mês; conciliação local. | Equipes, bloqueios, estados, lista de espera e concorrência real. |
| Integração operacional | 7,8 | Sem nova nota | Conciliação de retorno e conclusão na agenda. | Identificador universal e integração entre setores. |
| Facilidade de aprendizado | 7,5 | Sem nova nota | Roteiro de homologação. | Primeiro uso observado nas UBS. |
| Adequação aos protocolos | 7,5 | Sem nova nota | Inventário inicial de fontes e regras existentes. | Revisão completa, competência e vigência formal. |
| Segurança clínica | 7,4 | Sem nova nota | Regressões de sinais de alerta e revisão de regras existentes. | Simulações completas e validação da equipe. |
| Segurança da informação | 7,5 | Sem nova nota | Auditoria de catálogo, escopo de rascunho e minimização no calendário. | Rascunhos protegidos, matriz do banco e restauração isolada. |
| Qualidade do SOAP | 8,1 | Sem nova nota | Retorno no SOAP após confirmação da agenda. | Revisão de registros completos e variantes. |
| Fidelidade documental | 7,6 | Sem nova nota | Evidências automatizadas dos modelos existentes. | Inspeção visual completa e impressão física. |
| Desempenho | 6,8 | Sem nova nota | Amostra local reproduzível. | Carga operacional e estações de UBS. |
| Manutenibilidade | 7,4 | Sem nova nota | Diagnóstico estrutural isolado e testes versionados. | Consolidação progressiva de módulos existentes. |
| Maturidade institucional | 6,3 | Sem nova nota | Guia de homologação e preservação da V4 em produção. | Ambiente remoto independente e validação institucional. |

## Implantação e reversão

A candidata usa a branch `review/prumo-aps-v5`. A validação funcional desta entrega foi local e o Preview depende de um projeto separado para autenticar. Esta etapa não requer nova migração. Para reversão do código de Preview, selecione uma implantação anterior da branch ou reverta o commit correspondente nela. O domínio principal continua na V4. A conciliação das versões de migração registradas no projeto e no Git continua pendente.

## Relatórios

- [Checklist de consolidação](CHECKLIST_CONSOLIDACAO_V5.md)
- [Relatório de segurança](RELATORIO_SEGURANCA_V5.md)
- [Matriz protocolar](MATRIZ_PROTOCOLAR_PRUMO_APS.md)
- [Matriz de campos](MATRIZ_CAMPOS_USABILIDADE_V5.md)
- [Testes clínicos](TESTES_CLINICOS_V5.md)
- [Validação documental](VALIDACAO_DOCUMENTAL_V5.md)
- [Guia de homologação da UBS](GUIA_HOMOLOGACAO_UBS.md)
