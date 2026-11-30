-- Adiciona identificação interna sem alterar o CPF usado pela agenda legada.
create table if not exists public.pacientes_sem_cpf (
  id uuid primary key default gen_random_uuid(),
  unidade text not null references public.unidades_saude_toledo(nome),
  nome text not null check (length(btrim(nome)) between 1 and 180),
  nascimento date,
  nome_mae text check (length(nome_mae) <= 180),
  cns text check (cns ~ '^[0-9]{15}$'),
  cpf text unique references public.pacientes(cpf),
  criado_por uuid not null default auth.uid(),
  criado_em timestamptz not null default now()
);
create unique index if not exists pacientes_sem_cpf_cns_ubs
  on public.pacientes_sem_cpf (unidade,cns) where cns is not null;
create index if not exists pacientes_sem_cpf_nome_ubs
  on public.pacientes_sem_cpf (unidade,nome,id);
alter table public.pacientes_sem_cpf enable row level security;
revoke all on public.pacientes_sem_cpf from public,anon,authenticated;
grant select on public.pacientes_sem_cpf to authenticated;
grant insert (id,unidade,nome,nascimento,nome_mae,cns), update (cpf) on public.pacientes_sem_cpf to authenticated;
create policy identidade_ler on public.pacientes_sem_cpf for select to authenticated
  using (esf_access.pode_unidade(unidade) and (select public.usuario_tem_permissao('ver_historico')) is true);
create policy identidade_inserir on public.pacientes_sem_cpf for insert to authenticated
  with check (esf_access.pode_unidade(unidade) and criado_por=(select auth.uid()) and cpf is null
    and (select public.usuario_tem_permissao('ver_historico')) is true);
create policy identidade_complementar on public.pacientes_sem_cpf for update to authenticated
  using (esf_access.pode_unidade(unidade) and cpf is null and (select public.usuario_tem_permissao('ver_historico')) is true)
  with check (esf_access.pode_unidade(unidade) and exists (
    select 1 from public.pacientes p where p.cpf=pacientes_sem_cpf.cpf and p.unidade=pacientes_sem_cpf.unidade
       and p.dados->>'identidade_interna'=pacientes_sem_cpf.id::text
  ));

create or replace function esf_access.conferir_cns_cadastro_interno()
returns trigger language plpgsql set search_path='' as $$
begin
  if new.cns is not null and exists (
    select 1 from public.pacientes p where p.unidade=new.unidade
      and regexp_replace(coalesce(p.dados->>'cns',''),'[^0-9]','','g')=new.cns
  ) then raise exception 'CNS já identificado nesta UBS' using errcode='23505'; end if;
  return new;
end;
$$;
revoke all on function esf_access.conferir_cns_cadastro_interno() from public,anon,authenticated;
create trigger pacientes_sem_cpf_conferir_cns before insert on public.pacientes_sem_cpf
  for each row execute function esf_access.conferir_cns_cadastro_interno();

create or replace function public.complementar_cpf_cadastro(p_id uuid,p_cpf text)
returns void language plpgsql set search_path='' as $$
declare
  cadastro public.pacientes_sem_cpf%rowtype;
  soma integer;
  digito integer;
  pos integer;
  etapa integer;
begin
  if p_cpf is null or p_cpf !~ '^[0-9]{11}$' or p_cpf=repeat(left(p_cpf,1),11) then
    raise exception 'CPF inválido' using errcode='22023';
  end if;
  for etapa in 1..2 loop
    soma:=0;
    for pos in 1..(8+etapa) loop
      soma:=soma+substring(p_cpf,pos,1)::int*(10+etapa-pos);
    end loop;
    digito:=(soma*10)%11;
    if (case when digito=10 then 0 else digito end)<>substring(p_cpf,9+etapa,1)::int then
      raise exception 'CPF inválido' using errcode='22023';
    end if;
  end loop;
  if exists (select 1 from public.pacientes_sem_cpf where id=p_id and cpf=p_cpf) then return; end if;
  select * into cadastro from public.pacientes_sem_cpf where id=p_id and cpf is null for update;
  if not found then raise exception 'Cadastro indisponível para vincular' using errcode='42501'; end if;
  insert into public.pacientes(cpf,unidade,dados,updated_by)
  values (p_cpf,cadastro.unidade,jsonb_strip_nulls(jsonb_build_object(
    'cpf',p_cpf,'nome',cadastro.nome,'nasc',cadastro.nascimento,'nome_mae',cadastro.nome_mae,
    'cns',cadastro.cns,'identidade_interna',cadastro.id
  )),auth.uid());
  update public.pacientes_sem_cpf set cpf=p_cpf where id=cadastro.id;
  if not found then raise exception 'Não foi possível preservar o vínculo de identificação' using errcode='42501'; end if;
end;
$$;
revoke all on function public.complementar_cpf_cadastro(uuid,text) from public,anon;
grant execute on function public.complementar_cpf_cadastro(uuid,text) to authenticated;

alter table public.atendimentos add column if not exists paciente_id uuid;
create index if not exists atendimentos_prontuario_id_ubs
  on public.atendimentos (unidade,paciente_id,data desc,id) where paciente_id is not null;
create policy prontuario_id_equipe_leitura on public.atendimentos for select to authenticated
  using ((select public.usuario_tem_permissao('ver_historico')) is true
    and esf_access.pode_unidade(unidade)
    and exists (select 1 from public.pacientes_sem_cpf p where p.id=paciente_id and p.unidade=atendimentos.unidade));
create or replace function esf_access.conferir_identidade_atendimento()
returns trigger language plpgsql set search_path='' as $$
begin
  if tg_op='UPDATE' and old.paciente_id is not null and new.paciente_id is distinct from old.paciente_id then
    raise exception 'O vínculo de identificação do atendimento é imutável' using errcode='42501';
  end if;
  if new.paciente_id is not null and not exists (
    select 1 from public.pacientes_sem_cpf p where p.id=new.paciente_id and p.unidade=new.unidade
      and (coalesce(new.paciente_cpf,'')='' or new.paciente_cpf=p.cpf)
  ) then
    if tg_op='UPDATE' and new.paciente_id is not distinct from old.paciente_id
       and new.paciente_cpf is not distinct from old.paciente_cpf and new.unidade is not distinct from old.unidade then
      return new;
    end if;
    raise exception 'Identidade incompatível com o cadastro e a UBS do atendimento' using errcode='42501';
  end if;
  return new;
end;
$$;
revoke all on function esf_access.conferir_identidade_atendimento() from public,anon,authenticated;
create trigger atendimentos_conferir_identidade
  before insert or update of paciente_id,paciente_cpf,unidade on public.atendimentos
  for each row execute function esf_access.conferir_identidade_atendimento();


-- Agenda e doses aceitam o CPF legado ou a identificação interna da mesma UBS.
alter policy identidade_ler on public.pacientes_sem_cpf using (
  esf_access.pode_unidade(unidade) and (select public.usuario_tem_permissao('ver_historico')) is true
  and (cpf is null or exists (
    select 1 from public.pacientes p where p.cpf=pacientes_sem_cpf.cpf and p.unidade=pacientes_sem_cpf.unidade
  ))
);

alter table public.agenda_ubs
  alter column cpf drop not null,
  add column paciente_id uuid references public.pacientes_sem_cpf(id),
  add constraint agenda_ubs_uma_identidade check (num_nonnulls(cpf,paciente_id)=1);
create index agenda_ubs_identidade on public.agenda_ubs(paciente_id,unidade) where paciente_id is not null;
grant insert(paciente_id) on public.agenda_ubs to authenticated;

alter policy agenda_equipe on public.agenda_ubs
 using (esf_access.pode_unidade(unidade) and (select public.usuario_tem_permissao('ver_historico')) and (
   exists (select 1 from public.pacientes p where p.cpf=agenda_ubs.cpf and p.unidade=agenda_ubs.unidade)
   or exists (select 1 from public.pacientes_sem_cpf p where p.id=agenda_ubs.paciente_id and p.unidade=agenda_ubs.unidade)
 ))
 with check (esf_access.pode_unidade(unidade) and (select public.usuario_tem_permissao('ver_historico')) and (
   exists (select 1 from public.pacientes p where p.cpf=agenda_ubs.cpf and p.unidade=agenda_ubs.unidade)
   or exists (select 1 from public.pacientes_sem_cpf p where p.id=agenda_ubs.paciente_id and p.unidade=agenda_ubs.unidade)
 ));

alter table public.acoes_ubs
  add column paciente_id uuid references public.pacientes_sem_cpf(id),
  drop constraint acoes_ubs_check2,
  add constraint acoes_ubs_identificacao_e_tipo check (
    (tipo='Atividade coletiva' and cpf is null and paciente_id is null
     and participantes is not null and participantes>0 and dose is null and proxima is null)
    or (tipo<>'Atividade coletiva' and num_nonnulls(cpf,paciente_id)=1
     and participantes is null and nullif(trim(dose),'') is not null
     and (tipo='Dose transcrita' or (nullif(trim(lote),'') is not null and nullif(trim(fabricante),'') is not null)))
  );
create index acoes_ubs_identidade on public.acoes_ubs(paciente_id,unidade,dia desc) where paciente_id is not null;
grant insert(paciente_id) on public.acoes_ubs to authenticated;

alter policy acoes_equipe on public.acoes_ubs
 using (esf_access.pode_unidade(unidade) and (select public.usuario_tem_permissao('ver_historico')) and (
   tipo='Atividade coletiva'
   or exists (select 1 from public.pacientes p where p.cpf=acoes_ubs.cpf and p.unidade=acoes_ubs.unidade)
   or exists (select 1 from public.pacientes_sem_cpf p where p.id=acoes_ubs.paciente_id and p.unidade=acoes_ubs.unidade)
 ))
 with check (dia <= (now() at time zone 'America/Sao_Paulo')::date
   and esf_access.pode_unidade(unidade) and (select public.usuario_tem_permissao('ver_historico')) and (
   tipo='Atividade coletiva'
   or exists (select 1 from public.pacientes p where p.cpf=acoes_ubs.cpf and p.unidade=acoes_ubs.unidade)
   or exists (select 1 from public.pacientes_sem_cpf p where p.id=acoes_ubs.paciente_id and p.unidade=acoes_ubs.unidade)
 ));

-- Mantém as permissões, transições e expiração do chamador, com nome também por UUID.
create or replace function prumo_painel.chamar(atendimento uuid, etapa text, destino text, pedido uuid, versao integer, responsavel text default 'eu') returns uuid
language plpgsql security definer set search_path='' as $$
declare a public.agenda_ubs; nome text; emissor text; categoria text; momento timestamptz=clock_timestamp(); ultima prumo_painel.chamadas;
begin
 if auth.uid() is null or public.usuario_tem_permissao('ver_historico') is not true then raise insufficient_privilege; end if;
 select * into a from public.agenda_ubs where id=atendimento and esf_access.pode_unidade(unidade) for update;
 if not found or (not exists(select 1 from public.pacientes p where p.unidade=a.unidade and p.cpf=a.cpf and nullif(trim(p.dados->>'nome'),'') is not null) and not exists(select 1 from public.pacientes_sem_cpf p where p.id=a.paciente_id and p.unidade=a.unidade and (p.cpf is null or exists(select 1 from public.pacientes l where l.cpf=p.cpf and l.unidade=p.unidade)))) then raise exception 'Paciente indisponível nesta unidade'; end if;
 if versao is distinct from a.versao or (etapa='Triagem' and a.estado not in ('Aguardando atendimento','Em escuta')) or
 (etapa='Atendimento' and a.estado not in ('Triagem concluída','Em atendimento')) or etapa is null or etapa not in ('Triagem','Atendimento') then
   raise exception 'Etapa da fila alterada'; end if;
 select coalesce(nullif(btrim(f.nome),''),nullif(btrim(auth.jwt()->'user_metadata'->>'nome'),'')),
        coalesce(nullif(btrim(f.cargo),''),nullif(btrim(auth.jwt()->'user_metadata'->>'cargo'),''))
 into emissor,categoria from (select auth.uid() as id) u left join public.perfis f on f.user_id=u.id;
 if responsavel='agenda' then
   nome=trim(a.profissional);
   select nullif(btrim(f.cargo),'') into categoria from public.agenda_horarios h
   join public.perfis f on f.user_id=h.profissional_id
   where h.id=a.horario_id and h.unidade=a.unidade and h.profissional=a.profissional;
 elsif responsavel='eu' then
   nome=emissor;
 else raise exception 'Responsável inválido'; end if;
 if nullif(nome,'') is null then raise exception 'Profissional sem nome cadastrado'; end if;
 if pedido is null or destino is null or length(trim(destino)) not between 1 and 60 or destino ~ '[[:cntrl:]]' then raise exception 'Confira a sala ou o consultório'; end if;
 if exists(select 1 from prumo_painel.chamadas where agenda=a.id and evento=pedido and autor=auth.uid()) then return pedido; end if;
 select * into ultima from prumo_painel.chamadas where agenda=a.id order by instante desc limit 1;
 if ultima.etapa=chamar.etapa and ultima.instante>momento-interval '4 seconds' then raise exception 'Aguarde antes de repetir a chamada'; end if;
 delete from prumo_painel.chamadas where chamadas.instante<now()-interval '30 minutes';
 insert into prumo_painel.chamadas(agenda,evento,unidade,etapa,sala,profissional,autor,instante,cargo,autor_nome)
 values(a.id,pedido,a.unidade,etapa,trim(destino),nome,auth.uid(),momento,categoria,emissor);
 return pedido;
end $$;

create or replace function prumo_painel.ler(chave uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare ubs text;
begin
 select t.unidade into ubs from prumo_painel.telas t where t.chave_hash=md5(chave::text) and t.expira>now()
   and exists(select 1 from public.unidades_saude_toledo u where u.nome=t.unidade and u.ativa);
 if not found then raise insufficient_privilege; end if;
 return (
   with recentes as (
     select c.*, a.estado, coalesce(p.dados->>'nome', i.nome) as paciente
     from prumo_painel.chamadas c
     join public.agenda_ubs a on a.id=c.agenda and a.unidade=c.unidade
     left join public.pacientes p on p.cpf=a.cpf and p.unidade=a.unidade
     left join public.pacientes_sem_cpf i on i.id=a.paciente_id and i.unidade=a.unidade
       and (i.cpf is null or exists(select 1 from public.pacientes l where l.cpf=i.cpf and l.unidade=i.unidade))
     where c.unidade=ubs and c.instante>now()-interval '30 minutes'
       and a.estado<>'Cancelado' and nullif(trim(coalesce(p.dados->>'nome',i.nome)),'') is not null
   ), atuais as (
     select distinct on (agenda) * from recentes where instante>now()-interval '2 minutes'
       and ((etapa='Triagem' and estado in ('Aguardando atendimento','Em escuta'))
         or (etapa='Atendimento' and estado in ('Triagem concluída','Em atendimento')))
     order by agenda, instante desc
   )
   select jsonb_build_object('unidade',ubs,
     'chamadas',coalesce((select jsonb_agg(jsonb_build_object(
       'id',evento,'paciente',paciente,'profissional',profissional,'cargo',cargo,'sala',sala,'etapa',etapa,'hora',instante
     ) order by instante desc) from atuais),'[]'::jsonb),
     'historico',coalesce((select jsonb_agg(jsonb_build_object(
       'paciente',paciente,'quemChamou',autor_nome,'etapa',etapa,'hora',instante
     ) order by instante desc) from (select * from recentes order by instante desc limit 6) h),'[]'::jsonb))
 );
end $$;

-- Proveniência da medida registra o profissional no momento do acolhimento.
alter table public.agenda_ubs add column triado_profissional text;
create function esf_access.agenda_autor_triagem()
returns trigger language plpgsql set search_path='' as $$
begin
  if tg_op='INSERT' then
    new.triagem=null;
    new.triado_por=null;
    new.triado_em=null;
    new.triado_profissional=null;
  elsif old.estado is distinct from new.estado and new.estado='Triagem concluída' then
    select nullif(trim(p.nome),'') into new.triado_profissional from public.perfis p where p.user_id=(select auth.uid());
  else
    new.triado_profissional=old.triado_profissional;
    new.triado_por=old.triado_por;
    new.triado_em=old.triado_em;
  end if;
  return new;
end $$;
revoke all on function esf_access.agenda_autor_triagem() from public,anon,authenticated;
create trigger agenda_autor_triagem before insert or update on public.agenda_ubs
  for each row execute function esf_access.agenda_autor_triagem();
notify pgrst,'reload schema';
