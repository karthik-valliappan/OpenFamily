-- private S3 vault objects

-- Legacy references and inline attachments keep both columns null.
alter table public.family_documents
  add column s3_id uuid unique,
  add column s3_state text,
  add constraint vault_s3_metadata check (
    (s3_state is null and s3_id is null) or
    (s3_state is not null and s3_state in ('pending','ready','deleting')
      and s3_id is not null and file_base64 is null
      and file_size_bytes between 1 and 20971520
      and mime_type in ('application/pdf','image/jpeg','image/png'))
  );

-- Never derive object access from a caller-supplied id, filename or storage_key.
create function private.bind_vault_object() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.s3_state is not null then
      new.s3_state := 'pending';
      new.s3_id := gen_random_uuid();
    end if;
  elsif new.s3_id is distinct from old.s3_id or
        (old.s3_id is not null and (
          new.family_id <> old.family_id or new.created_by <> old.created_by
          or new.id <> old.id or new.mime_type <> old.mime_type
          or new.file_size_bytes <> old.file_size_bytes
          or (old.s3_state <> new.s3_state and new.s3_state <> 'deleting'
              and not (old.s3_state = 'pending' and new.s3_state = 'ready'))
        )) then
    raise exception 'Invalid vault object transition';
  end if;
  return new;
end;
$$;
create trigger bind_vault_object before insert or update on public.family_documents
for each row execute function private.bind_vault_object();

create policy pending_vault_owner on public.family_documents as restrictive for select to authenticated
  using (s3_state is distinct from 'pending' or created_by = (select auth.uid()));
create policy remove_vault_after_cleanup on public.family_documents as restrictive for delete to authenticated
  using (s3_state is null or s3_state = 'deleting');
