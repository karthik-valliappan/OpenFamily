-- Fix PL/pgSQL output parameter vs column ambiguity in accept_family_invitation

create or replace function public.accept_family_invitation(p_token text)
returns table (
  family_id uuid,
  role text
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid text := (select auth.uid());
  v_user_email text := lower(trim(coalesce(private.current_user_email(), '')));
  v_hash text;
  v_inv public.family_invitations;
begin
  if v_uid is null or v_user_email = '' then
    raise exception 'Authentication required';
  end if;

  if p_token is null or char_length(trim(p_token)) < 16 then
    raise exception 'Invalid invitation token';
  end if;

  v_hash := encode(sha256(convert_to(trim(p_token), 'UTF8')), 'hex');

  select *
  into v_inv
  from public.family_invitations fi
  where fi.token_hash = v_hash
  for update;

  if not found then
    raise exception 'Invitation not found';
  end if;

  if v_inv.status <> 'pending' then
    raise exception 'Invitation is no longer active';
  end if;

  if v_inv.expires_at <= now() then
    update public.family_invitations fi
    set status = 'expired'
    where fi.id = v_inv.id;
    raise exception 'Invitation has expired';
  end if;

  if lower(trim(v_inv.invited_email)) <> v_user_email then
    raise exception 'This invitation is bound to a different email address';
  end if;

  insert into public.family_members (family_id, user_id, role, status)
  values (v_inv.family_id, v_uid, v_inv.role, 'active')
  on conflict (family_id, user_id)
  do update set
    role = excluded.role,
    status = 'active',
    updated_at = now();

  update public.family_invitations fi
  set status = 'accepted',
      accepted_by = v_uid,
      accepted_at = now()
  where fi.id = v_inv.id;

  return query select v_inv.family_id, v_inv.role;
end;
$$;

revoke execute on function public.accept_family_invitation(text) from public, anon;
grant execute on function public.accept_family_invitation(text) to authenticated;
