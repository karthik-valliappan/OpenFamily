-- Core OpenFamily modules (Phases 4, 5, 6 without AI):
-- Our Journey (family_memories), Our Calendar (family_events), Home Tasks (family_tasks), Our Space (family_notes)

create or replace function private.is_active_member(p_family_id uuid)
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
      and status = 'active'
  )
$$;

grant execute on function private.is_active_member(uuid) to authenticated;

-- 1. Our Journey: family_memories
create table public.family_memories (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  created_by text not null default auth.uid() references auth."user"(id) on delete restrict,
  title text not null check (char_length(trim(title)) between 1 and 140),
  category text not null default 'Milestone' check (category in ('Milestone', 'Family Story', 'Adventure', 'Celebration', 'Tradition')),
  event_date date not null,
  location text not null default '',
  story text not null check (char_length(trim(story)) >= 1),
  visibility text not null default 'SHARED' check (visibility in ('SHARED', 'PRIVATE')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index family_memories_family_date_idx on public.family_memories (family_id, event_date desc);
alter table public.family_memories enable row level security;
grant select, insert, update, delete on public.family_memories to authenticated;

create policy "memories_select" on public.family_memories for select to authenticated
  using (private.is_active_member(family_id) and (visibility = 'SHARED' or created_by = (select auth.uid())));
create policy "memories_insert" on public.family_memories for insert to authenticated
  with check (private.is_family_writer(family_id) and created_by = (select auth.uid()));
create policy "memories_update" on public.family_memories for update to authenticated
  using (private.is_family_writer(family_id) and (created_by = (select auth.uid()) or private.is_family_admin(family_id)) and (visibility = 'SHARED' or created_by = (select auth.uid())))
  with check (private.is_family_writer(family_id) and (created_by = (select auth.uid()) or private.is_family_admin(family_id)));
create policy "memories_delete" on public.family_memories for delete to authenticated
  using (private.is_family_writer(family_id) and (created_by = (select auth.uid()) or private.is_family_admin(family_id)) and (visibility = 'SHARED' or created_by = (select auth.uid())));

-- 2. Our Calendar: family_events
create table public.family_events (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  created_by text not null default auth.uid() references auth."user"(id) on delete restrict,
  title text not null check (char_length(trim(title)) between 1 and 140),
  category text not null default 'Family Event' check (category in ('Birthday', 'Anniversary', 'Appointment', 'Holiday', 'Family Event')),
  event_date date not null,
  event_time text not null default '',
  location text not null default '',
  notes text not null default '',
  visibility text not null default 'SHARED' check (visibility in ('SHARED', 'PRIVATE')),
  created_at timestamptz not null default now()
);

create index family_events_family_date_idx on public.family_events (family_id, event_date);
alter table public.family_events enable row level security;
grant select, insert, update, delete on public.family_events to authenticated;

create policy "events_select" on public.family_events for select to authenticated
  using (private.is_active_member(family_id) and (visibility = 'SHARED' or created_by = (select auth.uid())));
create policy "events_insert" on public.family_events for insert to authenticated
  with check (private.is_family_writer(family_id) and created_by = (select auth.uid()));
create policy "events_update" on public.family_events for update to authenticated
  using (private.is_family_writer(family_id) and (created_by = (select auth.uid()) or private.is_family_admin(family_id)) and (visibility = 'SHARED' or created_by = (select auth.uid())))
  with check (private.is_family_writer(family_id) and (created_by = (select auth.uid()) or private.is_family_admin(family_id)));
create policy "events_delete" on public.family_events for delete to authenticated
  using (private.is_family_writer(family_id) and (created_by = (select auth.uid()) or private.is_family_admin(family_id)) and (visibility = 'SHARED' or created_by = (select auth.uid())));

-- 3. Home Tasks & Grocery Lists: family_tasks
create table public.family_tasks (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  created_by text not null default auth.uid() references auth."user"(id) on delete restrict,
  title text not null check (char_length(trim(title)) between 1 and 160),
  list_type text not null default 'task' check (list_type in ('task', 'grocery')),
  assignee_name text not null default '',
  due_date date,
  is_completed boolean not null default false,
  created_at timestamptz not null default now()
);

create index family_tasks_family_status_idx on public.family_tasks (family_id, is_completed, created_at desc);
alter table public.family_tasks enable row level security;
grant select, insert, update, delete on public.family_tasks to authenticated;

create policy "tasks_select" on public.family_tasks for select to authenticated
  using (private.is_active_member(family_id));
create policy "tasks_insert" on public.family_tasks for insert to authenticated
  with check (private.is_family_writer(family_id) and created_by = (select auth.uid()));
create policy "tasks_update" on public.family_tasks for update to authenticated
  using (private.is_family_writer(family_id))
  with check (private.is_family_writer(family_id));
create policy "tasks_delete" on public.family_tasks for delete to authenticated
  using (private.is_family_writer(family_id) and (created_by = (select auth.uid()) or private.is_family_admin(family_id)));

-- 4. Our Space: family_notes
create table public.family_notes (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  created_by text not null default auth.uid() references auth."user"(id) on delete restrict,
  title text not null check (char_length(trim(title)) between 1 and 140),
  body text not null check (char_length(trim(body)) >= 1),
  visibility text not null default 'SHARED' check (visibility in ('SHARED', 'PRIVATE')),
  created_at timestamptz not null default now()
);

create index family_notes_family_created_idx on public.family_notes (family_id, created_at desc);
alter table public.family_notes enable row level security;
grant select, insert, update, delete on public.family_notes to authenticated;

create policy "notes_select" on public.family_notes for select to authenticated
  using (private.is_active_member(family_id) and (visibility = 'SHARED' or created_by = (select auth.uid())));
create policy "notes_insert" on public.family_notes for insert to authenticated
  with check (private.is_family_writer(family_id) and created_by = (select auth.uid()));
create policy "notes_update" on public.family_notes for update to authenticated
  using (private.is_family_writer(family_id) and (created_by = (select auth.uid()) or private.is_family_admin(family_id)) and (visibility = 'SHARED' or created_by = (select auth.uid())))
  with check (private.is_family_writer(family_id) and (created_by = (select auth.uid()) or private.is_family_admin(family_id)));
create policy "notes_delete" on public.family_notes for delete to authenticated
  using (private.is_family_writer(family_id) and (created_by = (select auth.uid()) or private.is_family_admin(family_id)) and (visibility = 'SHARED' or created_by = (select auth.uid())));
