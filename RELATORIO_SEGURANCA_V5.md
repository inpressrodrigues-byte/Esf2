# Segurança e infraestrutura da V5

## Produção observada

A Vercel apontava o domínio principal para `169c2ddc45573577661a97cb796a84a691e79c19`, o mesmo commit da branch `main` no GitHub. A auditoria inicial usou catálogos técnicos do Supabase. As verificações funcionais usaram casos fictícios fora de produção.

| Componente | Observação |
|---|---|
| Identidade interna | `pacientes_sem_cpf` em produção com RLS e três políticas para o papel autenticado. Registro no histórico Supabase `20261201000641`; SQL correspondente no Git `202611290001_identificacao_sem_cpf.sql`. |
| Agenda, triagem e vacinas | Relações por CPF e UUID, autoria da triagem, histórico, versionamento da agenda e índice de reserva ativa observados. As tabelas analisadas têm RLS. |
| Atendimentos | Chave de repetição `user_id,id_local`, campo `paciente_id` e política de prontuário com identidade interna presentes. A coluna `municipio` da tentativa compatível do cliente não está no catálogo atual. |
| Acesso público | Nenhuma tabela pública sem RLS e nenhum bucket registrado. Nenhuma função `SECURITY DEFINER` no schema `public` executável por `anon`. A leitura do chamador é uma exceção intencional dependente de chave do painel. |
| Advisors | Avisos sobre funções privilegiadas acessíveis por usuários autenticados e proteção de senha vazada. O aviso de função exige revisão caso a caso. |
| Histórico de migrações | Parte dos nomes e carimbos aplicados difere do Git. A compatibilidade foi conferida pela estrutura efetiva. A linha de base declarativa ainda precisa ser conciliada para reprodução em banco novo. |
| Homologação | Um projeto Supabase visível e nenhuma branch separada. A tentativa de criar um segundo projeto no plano gratuito foi recusada pelo conector com `INVALID_ARGUMENT`. O Preview mantém o fluxo de autenticação fechado enquanto a conexão isolada estiver ausente. |

## Proteções introduzidas no candidato

- Identificação interna ausente pode ser isolada durante a leitura da agenda e da vacinação. A compatibilidade é reavaliada ao atualizar a lista. O usuário recebe um motivo específico para o bloqueio da gravação por UUID.
- O fallback de sincronização sem a coluna `municipio` exige erro explícito de coluna. Erros de rede ou de autorização ficam pendentes como antes.
- O fallback antigo de rascunho sem conta foi eliminado e o disparo automático duplicado foi removido. O usuário precisa de escopo clínico válido para gravar ou retomar rascunhos pelo fluxo atual. As chaves antigas foram preservadas para eventual recuperação autorizada.
- Semana e mês solicitam somente campos de data, estado e profissional. A saída exibe contagens e faixas de vagas.

## Matriz de perfis em revisão

| Perfil | Escopo previsto | Cobertura atual |
|---|---|---|
| Recepção | Identificação mínima, agenda e presença na UBS. | A separação de prontuário exige política própria. |
| Acolhimento | Fila, motivo, medidas, prioridade avaliada e passagem de caso na UBS. | A agenda usa hoje a mesma permissão ampla de histórico. |
| Técnico de enfermagem | Procedimentos e registros autorizados conforme função. | Granularidade por procedimento pendente. |
| Enfermeiro | Consulta, prontuário e ações autorizadas na UBS. | Isolamento de dados por UBS testado com fixtures. |
| Outros profissionais autorizados | Acesso às operações aprovadas para a categoria e unidade. | Matriz de atribuições pendente. |
| Gestão de UBS | Administração da unidade e acesso proporcional às tarefas. | Perfis e escopo existentes. Revisão de mínimo privilégio pendente. |
| Gestão municipal e administração | Ações de gestão autorizadas e rastreáveis. | Controle por perfil existente; confirmar segregação administrativa e clínica com gestão. |

## Persistência local e recuperação

O navegador ainda usa armazenamento local para rascunhos vinculados à conta, filas de sincronização, cópias de atendimentos, cadastro e outros estados clínicos. O escopo de aplicação diminui o risco de troca de contexto, enquanto os dados gravados em texto continuam legíveis para quem acessa o perfil do navegador. Dados pendentes precisam de migração que preserve a recuperação. A estratégia deve combinar armazenamento autenticado e revisão concorrente no servidor, retenção definida com a gestão e, onde necessário, armazenamento offline com chave fora da área dos dados.

A sessão offline usa armazenamento da aba. O painel guarda a chave de leitura na aba. Preferências de navegação e voz são locais. A checagem do repositório não encontrou gravação de prontuários em IndexedDB nem CacheStorage. Arquivos gerados, downloads e retenção do navegador ainda requerem validação nas estações da UBS.

## Validação pendente

Faltam casos negativos para cada perfil, auditoria completa de escopo entre municípios, revisão de sessões e logs, concorrência entre abas, retenção do catálogo local e restauração de backup em ambiente autorizado. Este recorte não introduz migração e nenhuma alteração da V5 foi aplicada ao Supabase de produção.
