-- Admin exclui uma conta cadastrada errada (arquiteto ou fornecedor) com tudo que depende dela.
-- Devolve os caminhos dos arquivos no Storage para a aplicação apagar em seguida.
create or replace function public.admin_delete_user(target uuid)
returns jsonb
language plpgsql security definer set search_path = public, auth
as $$
declare
  v_role profile_role;
  v_avatar text;
  v_files jsonb;
begin
  if not public.is_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  if target = auth.uid() then
    raise exception 'Você não pode excluir a própria conta.';
  end if;

  select role, avatar_url into v_role, v_avatar from public.profiles where id = target;
  if not found then
    raise exception 'Usuário não encontrado.';
  end if;
  if v_role = 'admin' then
    raise exception 'Contas de administrador não podem ser excluídas por aqui.';
  end if;

  v_files := jsonb_build_object(
    'avatars', coalesce(
      (select jsonb_agg(substring(v_avatar from '/avatars/(.*)$')) where v_avatar like '%/avatars/%'), '[]'::jsonb),
    'portfolio', coalesce(
      (select jsonb_agg(path) from public.portfolio_items pi, unnest(pi.photo_paths) path where pi.profile_id = target), '[]'::jsonb),
    'orcamento-anexos', coalesce(
      (select jsonb_agg(a.storage_path)
         from public.business_request_attachments a
         join public.business_requests b on b.id = a.business_request_id
        where b.architect_id = target or b.supplier_id = target), '[]'::jsonb)
  );

  delete from public.ratings where architect_id = target or supplier_id = target;
  delete from public.business_requests where architect_id = target or supplier_id = target;
  update public.profiles set referred_by = null where referred_by = target;
  update public.profiles set approved_by = null where approved_by = target;
  delete from public.referral_links where created_by = target;
  update public.categories set created_by = null where created_by = target;
  delete from public.profiles where id = target;
  delete from auth.users where id = target;

  return v_files;
end;
$$;

revoke all on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_delete_user(uuid) to authenticated;
