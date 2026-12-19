-- set currency when creating a family

-- Historical amounts are in USD. Changing a family's unit would relabel every
-- saved amount without converting it, so the choice is made only at creation.
alter table public.families add column currency text not null default 'USD'
  check (currency in ('USD', 'INR', 'EUR', 'GBP'));
revoke update on public.families from authenticated;
grant update (name, tagline, updated_at, currency) on public.families to authenticated;

-- created_at defaults to now(), which is constant throughout the transaction.
-- Only the family creation transaction can initialize a non-USD unit.
create function private.keep_family_currency() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.currency is distinct from old.currency and old.created_at <> transaction_timestamp() then
    raise exception 'Family currency is fixed at creation';
  end if;
  return new;
end;
$$;
create trigger keep_family_currency before update of currency on public.families
for each row execute function private.keep_family_currency();

create function public.create_family_in_currency(p_name text, p_tagline text, p_currency text)
returns public.families
language plpgsql security invoker
set search_path = ''
as $$
declare
  created public.families;
begin
  if p_currency is null or p_currency not in ('USD', 'INR', 'EUR', 'GBP') then
    raise exception 'Unsupported family currency';
  end if;
  created := public.create_family_with_admin(p_name, p_tagline);
  update public.families set currency = p_currency where id = created.id
    returning * into strict created;
  return created;
end;
$$;
revoke execute on function public.create_family_in_currency(text,text,text) from public, anon;
grant execute on function public.create_family_in_currency(text,text,text) to authenticated;
