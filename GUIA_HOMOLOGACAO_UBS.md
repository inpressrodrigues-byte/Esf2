# Roteiro de homologação do PRUMO APS

## Preparação técnica

1. Disponibilize um projeto ou uma branch Supabase exclusiva para homologação. Use esquema e contas fictícias. Confira que API, Auth, Functions e Storage pertencem ao projeto separado.
2. Compare as migrações por nome e estrutura. Confirme as dependências e as políticas antes de habilitar o Preview. Use uma base sem dados assistenciais. O histórico de produção e os nomes dos arquivos no Git ainda precisam de conciliação.
3. Configure `PRUMO_HOMOLOG_SUPABASE_URL` e `PRUMO_HOMOLOG_SUPABASE_ANON_KEY` somente no ambiente Preview da Vercel, com chave pública do projeto isolado. Reimplante o Preview e confirme a origem da API com uma sessão fictícia.
4. Se o Preview apresentar indisponibilidade de login, registre o estado do ambiente. O bloqueio de autenticação é o resultado esperado enquanto o banco independente estiver ausente.

## Roteiro de agenda e enfermagem

1. Crie dois pacientes fictícios, um com CPF de teste e outro com identificação interna. Agende, reagende, confirme presença, registre medidas e faça a chamada para acolhimento.
2. Abra a consulta pela agenda. Confira a identificação, a autoria das medidas no Objetivo e a separação de uma nova aferição. Compare dia, lista, semana e mês com a mesma unidade e profissional. Confira a visão mensal em tela pequena.
3. Use as quatro guias. Confira alertas, fonte, página, critérios e informações faltantes antes de aplicar uma orientação protocolada. Na ausência de informação, espere indicação de revisão.
4. Registre orientações realmente oferecidas, emita documento fictício, marque retorno pelo Planejamento e finalize. Confirme que retorno e finalização correspondem à agenda e que uma falha de sincronização mantém o atendimento disponível para conciliação.
5. Teste desktop a 1366 × 768, 1366 × 900, 1920 × 1080 e uma tela de 390 px. Registre tempo de operação, cliques, perguntas repetidas e pontos de interrupção.

## Roteiro de autorização e impressão

1. Compare perfis fictícios de recepção, acolhimento, técnico, enfermeiro e gestão em duas UBS. Teste leitura, inserção, alteração, remoção e RPCs com acesso esperado permitido e negado.
2. Teste logout, expiração, troca de UBS, troca de paciente, concorrência entre abas e recuperação de edição pendente. Separe resultados de armazenamento local, sincronização e dados remotos.
3. Imprima os modelos prioritários em papel A4 com escala de 100%, incluindo uma Ficha Rosa de calibração. Registre impressora, ajuste de escala, deslocamento e resultado em todas as páginas geradas.
4. Submeta as regras e fontes da matriz à enfermagem e à gestão de Toledo. Registre responsável, data, decisão e área de aplicação no retorno da validação.

## Implantação e reversão

Use a branch `review/prumo-aps-v5` para avaliação. Uma regressão no Preview pode ser revertida para a implantação anterior da mesma branch. Qualquer promoção futura deve ser deliberada e validada. Neste checkpoint não há migração nova para aplicar ou reverter. A referência de produção anterior à V5 é o commit `169c2dd`.
