-- add vault files and family letters

-- Keep the attachment under the same visibility policies and transaction as its metadata.
alter table public.family_documents
  add column file_base64 text,
  add column has_attachment boolean generated always as (file_base64 is not null) stored,
  add constraint vault_attachment_format check (
    file_base64 is null or (
      file_size_bytes between 1 and 2097152
      and octet_length(file_base64) <= 2796204
      and octet_length(decode(file_base64, 'base64')) = file_size_bytes
      and case mime_type
        when 'application/pdf' then file_base64 like 'JVBERi0%'
        when 'image/jpeg' then file_base64 like '/9j/%'
        when 'image/png' then file_base64 like 'iVBORw0KGgo%'
        else false
      end
    )
  );

-- The family can see envelopes, but the Data API cannot return a sealed body.
create table public.family_capsules (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  created_by text not null default auth.uid() references auth."user"(id) on delete restrict,
  title text not null check (char_length(trim(title)) between 1 and 140),
  recipient text not null check (char_length(trim(recipient)) between 1 and 100),
  unlock_date date not null,
  created_at timestamptz not null default now()
);
create index family_capsules_schedule on public.family_capsules(family_id, unlock_date);
create index family_capsules_author on public.family_capsules(created_by);
alter table public.family_capsules enable row level security;
grant select, insert on public.family_capsules to authenticated;
create policy capsule_envelopes on public.family_capsules for select to authenticated
  using (private.is_active_member(family_id));
create policy capsule_seal on public.family_capsules for insert to authenticated
  with check (private.is_family_writer(family_id) and created_by = (select auth.uid())
    and unlock_date >= (now() at time zone 'UTC')::date);

create table public.family_capsule_letters (
  capsule_id uuid primary key references public.family_capsules(id) on delete cascade,
  message text not null check (char_length(trim(message)) between 1 and 5000)
);
alter table public.family_capsule_letters enable row level security;
grant select, insert on public.family_capsule_letters to authenticated;
create policy letter_read on public.family_capsule_letters for select to authenticated
  using (exists (
    select 1 from public.family_capsules c where c.id = capsule_id
      and c.unlock_date <= (now() at time zone 'UTC')::date
  ));
create policy letter_write on public.family_capsule_letters for insert to authenticated
  with check (exists (
    select 1 from public.family_capsules c where c.id = capsule_id
      and c.created_by = (select auth.uid()) and private.is_family_writer(c.family_id)
  ));

create function public.seal_family_capsule(
  p_family_id uuid, p_title text, p_recipient text, p_unlock_date date, p_message text
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  envelope uuid;
begin
  insert into public.family_capsules(family_id, title, recipient, unlock_date)
    values (p_family_id, p_title, p_recipient, p_unlock_date)
    returning id into envelope;
  insert into public.family_capsule_letters(capsule_id, message)
    values (envelope, p_message);
  return envelope;
end;
$$;
revoke execute on function public.seal_family_capsule(uuid,text,text,date,text) from public, anon;
grant execute on function public.seal_family_capsule(uuid,text,text,date,text) to authenticated;
