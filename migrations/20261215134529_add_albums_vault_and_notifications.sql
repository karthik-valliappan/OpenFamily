-- Our Journey Albums + SELECTED_MEMBERS visibility, Our Vault (family_documents), and Family Notifications

-- 1. Our Journey Albums
create table public.family_albums (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  created_by text not null default auth.uid() references auth."user"(id) on delete restrict,
  title text not null check (char_length(trim(title)) between 1 and 120),
  description text not null default '',
  cover_date date,
  visibility text not null default 'SHARED' check (visibility in ('SHARED', 'PRIVATE', 'SELECTED_MEMBERS')),
  visible_to_user_ids text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index family_albums_family_idx on public.family_albums (family_id, created_at desc);
alter table public.family_albums enable row level security;
grant select, insert, update, delete on public.family_albums to authenticated;

create policy "albums_select" on public.family_albums for select to authenticated
  using (private.can_view_family_record(family_id, created_by, visibility, visible_to_user_ids));
create policy "albums_insert" on public.family_albums for insert to authenticated
  with check (private.is_family_writer(family_id) and created_by = (select auth.uid()));
create policy "albums_update" on public.family_albums for update to authenticated
  using (private.is_family_writer(family_id) and (created_by = (select auth.uid()) or private.is_family_admin(family_id)) and private.can_view_family_record(family_id, created_by, visibility, visible_to_user_ids))
  with check (private.is_family_writer(family_id) and (created_by = (select auth.uid()) or private.is_family_admin(family_id)));
create policy "albums_delete" on public.family_albums for delete to authenticated
  using (private.is_family_writer(family_id) and (created_by = (select auth.uid()) or private.is_family_admin(family_id)) and private.can_view_family_record(family_id, created_by, visibility, visible_to_user_ids));

-- 2. Extend family_memories with optional album_id and SELECTED_MEMBERS visibility
alter table public.family_memories
  add column album_id uuid references public.family_albums(id) on delete set null,
  add column visible_to_user_ids text[] not null default '{}';

alter table public.family_memories drop constraint if exists family_memories_visibility_check;
alter table public.family_memories add constraint family_memories_visibility_check
  check (visibility in ('SHARED', 'PRIVATE', 'SELECTED_MEMBERS'));

drop policy if exists "memories_select" on public.family_memories;
create policy "memories_select" on public.family_memories for select to authenticated
  using (private.can_view_family_record(family_id, created_by, visibility, visible_to_user_ids));

-- 3. Our Vault: family_documents
create table public.family_documents (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  created_by text not null default auth.uid() references auth."user"(id) on delete restrict,
  title text not null check (char_length(trim(title)) between 1 and 140),
  category text not null default 'Other' check (category in ('Identity', 'Insurance', 'Financial', 'Medical', 'Home', 'Memory Photo', 'Other')),
  doc_date date,
  file_name text not null default '',
  mime_type text not null default '',
  file_size_bytes bigint not null default 0 check (file_size_bytes >= 0),
  storage_key text not null default '',
  notes text not null default '',
  visibility text not null default 'PRIVATE' check (visibility in ('SHARED', 'PRIVATE', 'SELECTED_MEMBERS')),
  visible_to_user_ids text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index family_documents_family_idx on public.family_documents (family_id, created_at desc);
alter table public.family_documents enable row level security;
grant select, insert, update, delete on public.family_documents to authenticated;

create policy "documents_select" on public.family_documents for select to authenticated
  using (private.can_view_family_record(family_id, created_by, visibility, visible_to_user_ids));
create policy "documents_insert" on public.family_documents for insert to authenticated
  with check (private.is_family_writer(family_id) and created_by = (select auth.uid()));
create policy "documents_update" on public.family_documents for update to authenticated
  using (private.is_family_writer(family_id) and (created_by = (select auth.uid()) or private.is_family_admin(family_id)) and private.can_view_family_record(family_id, created_by, visibility, visible_to_user_ids))
  with check (private.is_family_writer(family_id) and (created_by = (select auth.uid()) or private.is_family_admin(family_id)));
create policy "documents_delete" on public.family_documents for delete to authenticated
  using (private.is_family_writer(family_id) and (created_by = (select auth.uid()) or private.is_family_admin(family_id)) and private.can_view_family_record(family_id, created_by, visibility, visible_to_user_ids));

-- 4. Family Notifications
create table public.family_notifications (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  recipient_user_id text not null references auth."user"(id) on delete cascade,
  created_by text not null default auth.uid() references auth."user"(id) on delete restrict,
  title text not null check (char_length(trim(title)) between 1 and 140),
  body text not null default '',
  category text not null default 'Update' check (category in ('Update', 'Renewal', 'Milestone', 'Event', 'Invite')),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index family_notifications_recipient_idx on public.family_notifications (recipient_user_id, is_read, created_at desc);
alter table public.family_notifications enable row level security;
grant select, insert, update, delete on public.family_notifications to authenticated;

create policy "notifications_select_recipient" on public.family_notifications for select to authenticated
  using (recipient_user_id = (select auth.uid()) and private.is_active_member(family_id));
create policy "notifications_insert_writer" on public.family_notifications for insert to authenticated
  with check (private.is_family_writer(family_id) and created_by = (select auth.uid()));
create policy "notifications_update_recipient" on public.family_notifications for update to authenticated
  using (recipient_user_id = (select auth.uid()))
  with check (recipient_user_id = (select auth.uid()));
create policy "notifications_delete_recipient" on public.family_notifications for delete to authenticated
  using (recipient_user_id = (select auth.uid()));
