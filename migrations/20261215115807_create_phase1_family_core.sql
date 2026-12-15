-- Phase 1: OpenFamily core identity, family membership, roles, and secure invitations

create schema if not exists private;

-- 1. User profiles
create table public.user_profiles (
  id text primary key default auth.uid() references auth."user"(id) on delete cascade,
  display_name text not null,
  email text not null,
  avatar_url text,
  bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_profiles enable row level security;
grant select, insert, update on public.user_profiles to authenticated;

-- 2. Families
create table public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 100),
  tagline text not null default '',
  created_by text not null default auth.uid() references auth."user"(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index families_created_by_idx on public.families (created_by);
alter table public.families enable row level security;
grant select, insert, update, delete on public.families to authenticated;

-- 3. Family members
create table public.family_members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  user_id text not null references auth."user"(id) on delete cascade,
  role text not null check (role in ('family_admin', 'adult_member', 'viewer')),
  status text not null default 'active' check (status in ('active', 'removed')),
  joined_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (family_id, user_id)
);

create index family_members_user_idx on public.family_members (user_id, status);
create index family_members_family_idx on public.family_members (family_id, status);
alter table public.family_members enable row level security;
grant select, update, delete on public.family_members to authenticated;

-- 4. Family invitations (tokens stored as SHA-256 hashes, never plaintext)
create table public.family_invitations (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  invited_email text not null,
  role text not null check (role in ('family_admin', 'adult_member', 'viewer')),
  token_hash text not null unique,
  invited_by text not null default auth.uid() references auth."user"(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked', 'expired')),
  expires_at timestamptz not null,
  accepted_by text references auth."user"(id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create index family_invitations_family_idx on public.family_invitations (family_id, status);
create index family_invitations_email_idx on public.family_invitations (lower(invited_email), status);
alter table public.family_invitations enable row level security;
grant select, update on public.family_invitations to authenticated;

-- Private security-definer helpers (avoid RLS recursion and keep helpers off /rest/rpc)
create function private.my_family_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select family_id
  from public.family_members
  where user_id = (select auth.uid())
    and status = 'active'
$$;

create function private.is_family_admin(p_family_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.family_members
    where family_id = p_family_id
      and user_id = (select auth.uid())
      and role = 'family_admin'
      and status = 'active'
  )
$$;

create function private.current_user_email()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select email
  from auth."user"
  where id = (select auth.uid())
$$;

grant usage on schema private to authenticated;
grant execute on function private.my_family_ids() to authenticated;
grant execute on function private.is_family_admin(uuid) to authenticated;
grant execute on function private.current_user_email() to authenticated;

-- RLS Policies: user_profiles
create policy "profiles_select_self_or_family" on public.user_profiles
  for select to authenticated
  using (
    id = (select auth.uid())
    or exists (
      select 1
      from public.family_members fm
      where fm.user_id = public.user_profiles.id
        and fm.status = 'active'
        and fm.family_id in (select private.my_family_ids())
    )
  );

create policy "profiles_insert_own" on public.user_profiles
  for insert to authenticated
  with check (id = (select auth.uid()));

create policy "profiles_update_own" on public.user_profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- RLS Policies: families
create policy "families_select_member" on public.families
  for select to authenticated
  using (id in (select private.my_family_ids()));

create policy "families_insert_own" on public.families
  for insert to authenticated
  with check (created_by = (select auth.uid()));

create policy "families_update_admin" on public.families
  for update to authenticated
  using (private.is_family_admin(id))
  with check (private.is_family_admin(id));

create policy "families_delete_admin" on public.families
  for delete to authenticated
  using (private.is_family_admin(id));

-- RLS Policies: family_members (no direct insert; memberships are created via RPCs)
create policy "members_select_family" on public.family_members
  for select to authenticated
  using (family_id in (select private.my_family_ids()));

create policy "members_update_admin" on public.family_members
  for update to authenticated
  using (private.is_family_admin(family_id))
  with check (private.is_family_admin(family_id));

create policy "members_delete_admin" on public.family_members
  for delete to authenticated
  using (private.is_family_admin(family_id));

-- RLS Policies: family_invitations (admin-only select and revoke; creation/acceptance via RPCs)
create policy "invitations_select_admin" on public.family_invitations
  for select to authenticated
  using (private.is_family_admin(family_id));

create policy "invitations_update_admin" on public.family_invitations
  for update to authenticated
  using (private.is_family_admin(family_id))
  with check (private.is_family_admin(family_id));

-- RPC: Create family and assign caller as family_admin atomically
create function public.create_family_with_admin(
  p_name text,
  p_tagline text default ''
)
returns public.families
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := (select auth.uid());
  v_family public.families;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_name is null or char_length(trim(p_name)) = 0 then
    raise exception 'Family name is required';
  end if;

  insert into public.families (name, tagline, created_by)
  values (trim(p_name), coalesce(trim(p_tagline), ''), v_uid)
  returning * into v_family;

  insert into public.family_members (family_id, user_id, role, status)
  values (v_family.id, v_uid, 'family_admin', 'active');

  return v_family;
end;
$$;

-- RPC: Issue a single-use, time-limited, email-bound invitation (returns plaintext token once)
create function public.create_family_invitation(
  p_family_id uuid,
  p_invited_email text,
  p_role text default 'adult_member',
  p_expires_hours int default 72
)
returns table (
  invitation_id uuid,
  invited_email text,
  role text,
  expires_at timestamptz,
  token text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := (select auth.uid());
  v_email text := lower(trim(coalesce(p_invited_email, '')));
  v_token text;
  v_hash text;
  v_exp timestamptz;
  v_inv_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if not private.is_family_admin(p_family_id) then
    raise exception 'Only family administrators can issue invitations';
  end if;

  if v_email = '' or position('@' in v_email) = 0 then
    raise exception 'Valid email address is required';
  end if;

  if p_role not in ('family_admin', 'adult_member', 'viewer') then
    raise exception 'Invalid role';
  end if;

  if p_expires_hours < 1 or p_expires_hours > 720 then
    raise exception 'Expiration must be between 1 and 720 hours';
  end if;

  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  v_hash := encode(sha256(convert_to(v_token, 'UTF8')), 'hex');
  v_exp := now() + make_interval(hours => p_expires_hours);

  insert into public.family_invitations (
    family_id,
    invited_email,
    role,
    token_hash,
    invited_by,
    status,
    expires_at
  )
  values (
    p_family_id,
    v_email,
    p_role,
    v_hash,
    v_uid,
    'pending',
    v_exp
  )
  returning id into v_inv_id;

  return query select v_inv_id, v_email, p_role, v_exp, v_token;
end;
$$;

-- RPC: Accept an invitation token (verifies hash, pending status, expiry, and email match)
create function public.accept_family_invitation(p_token text)
returns table (
  family_id uuid,
  role text
)
language plpgsql
security definer
set search_path = ''
as $$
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
  from public.family_invitations
  where token_hash = v_hash
  for update;

  if not found then
    raise exception 'Invitation not found';
  end if;

  if v_inv.status <> 'pending' then
    raise exception 'Invitation is no longer active';
  end if;

  if v_inv.expires_at <= now() then
    update public.family_invitations
    set status = 'expired'
    where id = v_inv.id;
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

  update public.family_invitations
  set status = 'accepted',
      accepted_by = v_uid,
      accepted_at = now()
  where id = v_inv.id;

  return query select v_inv.family_id, v_inv.role;
end;
$$;

revoke execute on function public.create_family_with_admin(text, text) from public, anon;
revoke execute on function public.create_family_invitation(uuid, text, text, int) from public, anon;
revoke execute on function public.accept_family_invitation(text) from public, anon;

grant execute on function public.create_family_with_admin(text, text) to authenticated;
grant execute on function public.create_family_invitation(uuid, text, text, int) to authenticated;
grant execute on function public.accept_family_invitation(text) to authenticated;
