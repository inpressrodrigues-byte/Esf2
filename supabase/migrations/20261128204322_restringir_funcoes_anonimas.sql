-- Restringe auxiliares legados. O painel de chamada continua com sua autorização própria.
do $migration$
declare
  assinatura text;
  rotina regprocedure;
  politica record;
begin
  foreach assinatura in array array[
    'public.can_view_atendimento_site(uuid,uuid,text)',
    'public.criar_perfil_usuario()',
    'public.handle_new_user()',
    'public.is_active_user(uuid)',
    'public.is_admin(uuid)',
    'public.is_enfermeiro(uuid)',
    'public.is_gerente_municipio(uuid)',
    'public.is_gerente_unidade(uuid)',
    'public.is_gestor(uuid)',
    'public.rls_auto_enable()',
    'public.usuario_tem_permissao(text)'
  ] loop
    rotina := to_regprocedure(assinatura);
    if rotina is not null then
      if not (select prosecdef from pg_proc where oid = rotina) then
        raise exception 'A assinatura % não corresponde à rotina privilegiada revisada', assinatura;
      end if;
      execute format('grant execute on function %s to authenticated, service_role', rotina);
      execute format('revoke execute on function %s from public, anon', rotina);
    end if;
  end loop;

  for politica in
    select tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and roles = array['public']::name[]
      and (tablename, policyname) in (
        ('configuracoes_sistema', 'admin atualiza configuracoes'),
        ('configuracoes_sistema', 'admin insere configuracoes'),
        ('perfis', 'admin atualiza permissoes'),
        ('perfis', 'usuario le proprio perfil')
      )
  loop
    execute format('alter policy %I on public.%I to authenticated', politica.policyname, politica.tablename);
  end loop;
end
$migration$;

notify pgrst, 'reload schema';
