-- limit storytelling requests for family writers

-- One immutable slot per attempt, shared across all families of the writer.
-- No family content, prompts or generated text are recorded here.
create table public.storytelling_usage (
  user_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  usage_day date not null default (now() at time zone 'UTC')::date,
  slot smallint not null check (slot between 1 and 10),
  primary key (user_id, usage_day, slot)
);
alter table public.storytelling_usage enable row level security;
grant select, insert on public.storytelling_usage to authenticated;
create policy usage_read_own on public.storytelling_usage for select to authenticated
  using (user_id = (select auth.uid()));
create policy usage_insert_own on public.storytelling_usage for insert to authenticated
  with check (user_id = (select auth.uid()) and usage_day = (now() at time zone 'UTC')::date);

create function public.reserve_storytelling_request(p_family_id uuid) returns text
language plpgsql security invoker set search_path = '' as $$
begin
  if not private.is_family_writer(p_family_id) then
    return 'denied';
  end if;
  -- The unique key arbitrates simultaneous requests on different servers.
  for i in 1..10 loop
    insert into public.storytelling_usage(slot) values (i) on conflict do nothing;
    if found then
      return 'allowed';
    end if;
  end loop;
  return 'limit';
end;
$$;
revoke execute on function public.reserve_storytelling_request(uuid) from public, anon;
grant execute on function public.reserve_storytelling_request(uuid) to authenticated;
