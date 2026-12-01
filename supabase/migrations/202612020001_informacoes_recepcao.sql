create table public.agenda_ubs_informacoes (
  agenda_id uuid primary key references public.agenda_ubs(id),
  texto text not null check (char_length(btrim(texto)) between 1 and 500),
  versao integer not null default 1,
  atualizado_por uuid not null default auth.uid(),
  atualizado_em timestamptz not null default now()
);

alter table public.agenda_ubs_informacoes enable row level security;
revoke all on public.agenda_ubs_informacoes from public, anon, authenticated;
grant select, insert(agenda_id,texto), update(texto)
  on public.agenda_ubs_informacoes to authenticated;

create policy informacoes_agenda_ler on public.agenda_ubs_informacoes for select to authenticated
  using (exists (select 1 from public.agenda_ubs a where a.id=agenda_id));

create policy informacoes_agenda_criar on public.agenda_ubs_informacoes for insert to authenticated
  with check (
    exists (select 1 from public.agenda_ubs a where a.id=agenda_id
      and a.estado not in ('Concluído','Cancelado','Faltou'))
  );

create policy informacoes_agenda_editar on public.agenda_ubs_informacoes for update to authenticated
  using (
    exists (select 1 from public.agenda_ubs a where a.id=agenda_id
      and a.estado not in ('Concluído','Cancelado','Faltou'))
  )
  with check (
    exists (select 1 from public.agenda_ubs a where a.id=agenda_id
      and a.estado not in ('Concluído','Cancelado','Faltou'))
  );

create function esf_access.informacoes_agenda_revisao() returns trigger
  language plpgsql set search_path='' as $$
begin
  new.versao=old.versao+1;
  new.atualizado_por=auth.uid();
  new.atualizado_em=now();
  return new;
end
$$;
revoke all on function esf_access.informacoes_agenda_revisao() from public,anon,authenticated;

create trigger informacoes_agenda_revisao before update on public.agenda_ubs_informacoes
  for each row execute function esf_access.informacoes_agenda_revisao();

notify pgrst,'reload schema';
