-- Phase 2: household finances (expenses, budgets, savings goals, recurring bills)
-- Phase 3: insurance portfolio and payment history
-- All family-scoped tables enforce RLS with role checks and record visibility.

create schema if not exists private;

-- Helper: active family administrator or adult member (viewers are read-only)
create function private.is_family_writer(p_family_id uuid)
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
      and role in ('family_admin', 'adult_member')
      and status = 'active'
  )
$$;

-- Helper: active member can view a record if shared, owned, or explicitly selected
create function private.can_view_family_record(
  p_family_id uuid,
  p_created_by text,
  p_visibility text,
  p_visible_to_user_ids text[]
)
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
  ) and (
    p_visibility = 'SHARED'
    or p_created_by = (select auth.uid())
    or (
      p_visibility = 'SELECTED_MEMBERS'
      and (select auth.uid()) = any(coalesce(p_visible_to_user_ids, '{}'::text[]))
    )
  )
$$;

revoke execute on function private.is_family_writer(uuid) from public, anon;
revoke execute on function private.can_view_family_record(uuid, text, text, text[]) from public, anon;
grant execute on function private.is_family_writer(uuid) to authenticated;
grant execute on function private.can_view_family_record(uuid, text, text, text[]) to authenticated;

-- ============================================================
-- Phase 2: Expenses
-- ============================================================
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  created_by text not null default auth.uid() references auth."user"(id) on delete restrict,
  title text not null check (char_length(trim(title)) between 1 and 160),
  amount numeric(12, 2) not null check (amount > 0),
  category text not null default 'General' check (char_length(trim(category)) between 1 and 60),
  paid_by text not null default auth.uid() references auth."user"(id) on delete restrict,
  spent_on date not null default current_date,
  notes text,
  visibility text not null default 'SHARED'
    check (visibility in ('PRIVATE', 'SHARED', 'SELECTED_MEMBERS')),
  visible_to_user_ids text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (visibility <> 'SELECTED_MEMBERS' or cardinality(visible_to_user_ids) > 0)
);

create index expenses_family_spent_idx on public.expenses (family_id, spent_on desc);
create index expenses_family_category_idx on public.expenses (family_id, category);
create index expenses_created_by_idx on public.expenses (created_by);

alter table public.expenses enable row level security;

create policy "expenses_select_visible" on public.expenses
  for select to authenticated
  using (private.can_view_family_record(family_id, created_by, visibility, visible_to_user_ids));

create policy "expenses_insert_writer" on public.expenses
  for insert to authenticated
  with check (
    private.is_family_writer(family_id)
    and created_by = (select auth.uid())
  );

create policy "expenses_update_writer" on public.expenses
  for update to authenticated
  using (private.is_family_writer(family_id))
  with check (private.is_family_writer(family_id));

create policy "expenses_delete_writer" on public.expenses
  for delete to authenticated
  using (private.is_family_writer(family_id));

grant select, insert, update, delete on public.expenses to authenticated;

-- ============================================================
-- Phase 2: Monthly budgets
-- ============================================================
create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  created_by text not null default auth.uid() references auth."user"(id) on delete restrict,
  category text not null check (char_length(trim(category)) between 1 and 60),
  month date not null check (month = date_trunc('month', month)::date),
  monthly_limit numeric(12, 2) not null check (monthly_limit > 0),
  visibility text not null default 'SHARED'
    check (visibility in ('PRIVATE', 'SHARED', 'SELECTED_MEMBERS')),
  visible_to_user_ids text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (family_id, category, month),
  check (visibility <> 'SELECTED_MEMBERS' or cardinality(visible_to_user_ids) > 0)
);

create index budgets_family_month_idx on public.budgets (family_id, month desc);
create index budgets_created_by_idx on public.budgets (created_by);

alter table public.budgets enable row level security;

create policy "budgets_select_visible" on public.budgets
  for select to authenticated
  using (private.can_view_family_record(family_id, created_by, visibility, visible_to_user_ids));

create policy "budgets_insert_writer" on public.budgets
  for insert to authenticated
  with check (
    private.is_family_writer(family_id)
    and created_by = (select auth.uid())
  );

create policy "budgets_update_writer" on public.budgets
  for update to authenticated
  using (private.is_family_writer(family_id))
  with check (private.is_family_writer(family_id));

create policy "budgets_delete_writer" on public.budgets
  for delete to authenticated
  using (private.is_family_writer(family_id));

grant select, insert, update, delete on public.budgets to authenticated;

-- ============================================================
-- Phase 2: Savings goals
-- ============================================================
create table public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  created_by text not null default auth.uid() references auth."user"(id) on delete restrict,
  name text not null check (char_length(trim(name)) between 1 and 120),
  target_amount numeric(12, 2) not null check (target_amount > 0),
  current_amount numeric(12, 2) not null default 0 check (current_amount >= 0),
  target_date date,
  notes text,
  visibility text not null default 'SHARED'
    check (visibility in ('PRIVATE', 'SHARED', 'SELECTED_MEMBERS')),
  visible_to_user_ids text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (visibility <> 'SELECTED_MEMBERS' or cardinality(visible_to_user_ids) > 0)
);

create index savings_goals_family_idx on public.savings_goals (family_id, target_date);
create index savings_goals_created_by_idx on public.savings_goals (created_by);

alter table public.savings_goals enable row level security;

create policy "savings_goals_select_visible" on public.savings_goals
  for select to authenticated
  using (private.can_view_family_record(family_id, created_by, visibility, visible_to_user_ids));

create policy "savings_goals_insert_writer" on public.savings_goals
  for insert to authenticated
  with check (
    private.is_family_writer(family_id)
    and created_by = (select auth.uid())
  );

create policy "savings_goals_update_writer" on public.savings_goals
  for update to authenticated
  using (private.is_family_writer(family_id))
  with check (private.is_family_writer(family_id));

create policy "savings_goals_delete_writer" on public.savings_goals
  for delete to authenticated
  using (private.is_family_writer(family_id));

grant select, insert, update, delete on public.savings_goals to authenticated;

-- ============================================================
-- Phase 2: Recurring bills
-- ============================================================
create table public.recurring_bills (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  created_by text not null default auth.uid() references auth."user"(id) on delete restrict,
  name text not null check (char_length(trim(name)) between 1 and 120),
  amount numeric(12, 2) not null check (amount > 0),
  category text not null default 'Bills' check (char_length(trim(category)) between 1 and 60),
  frequency text not null default 'monthly'
    check (frequency in ('weekly', 'monthly', 'quarterly', 'yearly')),
  next_due_date date not null,
  auto_pay boolean not null default false,
  notes text,
  visibility text not null default 'SHARED'
    check (visibility in ('PRIVATE', 'SHARED', 'SELECTED_MEMBERS')),
  visible_to_user_ids text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (visibility <> 'SELECTED_MEMBERS' or cardinality(visible_to_user_ids) > 0)
);

create index recurring_bills_family_due_idx on public.recurring_bills (family_id, next_due_date);
create index recurring_bills_created_by_idx on public.recurring_bills (created_by);

alter table public.recurring_bills enable row level security;

create policy "recurring_bills_select_visible" on public.recurring_bills
  for select to authenticated
  using (private.can_view_family_record(family_id, created_by, visibility, visible_to_user_ids));

create policy "recurring_bills_insert_writer" on public.recurring_bills
  for insert to authenticated
  with check (
    private.is_family_writer(family_id)
    and created_by = (select auth.uid())
  );

create policy "recurring_bills_update_writer" on public.recurring_bills
  for update to authenticated
  using (private.is_family_writer(family_id))
  with check (private.is_family_writer(family_id));

create policy "recurring_bills_delete_writer" on public.recurring_bills
  for delete to authenticated
  using (private.is_family_writer(family_id));

grant select, insert, update, delete on public.recurring_bills to authenticated;

-- ============================================================
-- Phase 3: Insurance policies
-- ============================================================
create table public.insurance_policies (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  created_by text not null default auth.uid() references auth."user"(id) on delete restrict,
  insurer text not null check (char_length(trim(insurer)) between 1 and 120),
  policy_name text not null check (char_length(trim(policy_name)) between 1 and 120),
  policy_type text not null check (policy_type in (
    'term_life',
    'life_savings',
    'health',
    'family_floater',
    'vehicle',
    'home',
    'other'
  )),
  policy_number text,
  policyholder text not null check (char_length(trim(policyholder)) between 1 and 120),
  covered_members text[] not null default '{}',
  nominee text,
  sum_insured numeric(14, 2) check (sum_insured is null or sum_insured >= 0),
  premium_amount numeric(12, 2) not null check (premium_amount >= 0),
  premium_frequency text not null default 'yearly'
    check (premium_frequency in ('monthly', 'quarterly', 'half_yearly', 'yearly', 'single')),
  start_date date,
  renewal_date date,
  expiry_date date,
  maturity_date date,
  status text not null default 'active'
    check (status in ('active', 'lapsed', 'expired', 'cancelled')),
  notes text,
  visibility text not null default 'PRIVATE'
    check (visibility in ('PRIVATE', 'SHARED', 'SELECTED_MEMBERS')),
  visible_to_user_ids text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (visibility <> 'SELECTED_MEMBERS' or cardinality(visible_to_user_ids) > 0)
);

create index insurance_policies_family_renewal_idx on public.insurance_policies (family_id, renewal_date);
create index insurance_policies_family_type_idx on public.insurance_policies (family_id, policy_type);
create index insurance_policies_created_by_idx on public.insurance_policies (created_by);

alter table public.insurance_policies enable row level security;

create policy "insurance_policies_select_visible" on public.insurance_policies
  for select to authenticated
  using (private.can_view_family_record(family_id, created_by, visibility, visible_to_user_ids));

create policy "insurance_policies_insert_writer" on public.insurance_policies
  for insert to authenticated
  with check (
    private.is_family_writer(family_id)
    and created_by = (select auth.uid())
  );

create policy "insurance_policies_update_writer" on public.insurance_policies
  for update to authenticated
  using (private.is_family_writer(family_id))
  with check (private.is_family_writer(family_id));

create policy "insurance_policies_delete_writer" on public.insurance_policies
  for delete to authenticated
  using (private.is_family_writer(family_id));

grant select, insert, update, delete on public.insurance_policies to authenticated;

-- ============================================================
-- Phase 3: Insurance payments (visibility follows the policy)
-- ============================================================
create table public.insurance_payments (
  id uuid primary key default gen_random_uuid(),
  policy_id uuid not null references public.insurance_policies(id) on delete cascade,
  family_id uuid not null references public.families(id) on delete cascade,
  created_by text not null default auth.uid() references auth."user"(id) on delete restrict,
  amount numeric(12, 2) not null check (amount > 0),
  paid_on date not null default current_date,
  method text,
  notes text,
  created_at timestamptz not null default now()
);

create index insurance_payments_policy_idx on public.insurance_payments (policy_id, paid_on desc);
create index insurance_payments_family_idx on public.insurance_payments (family_id, paid_on desc);
create index insurance_payments_created_by_idx on public.insurance_payments (created_by);

alter table public.insurance_payments enable row level security;

create policy "insurance_payments_select_visible_policy" on public.insurance_payments
  for select to authenticated
  using (
    exists (
      select 1
      from public.insurance_policies p
      where p.id = insurance_payments.policy_id
        and p.family_id = insurance_payments.family_id
    )
  );

create policy "insurance_payments_insert_writer" on public.insurance_payments
  for insert to authenticated
  with check (
    private.is_family_writer(family_id)
    and created_by = (select auth.uid())
    and exists (
      select 1
      from public.insurance_policies p
      where p.id = insurance_payments.policy_id
        and p.family_id = insurance_payments.family_id
    )
  );

create policy "insurance_payments_update_writer" on public.insurance_payments
  for update to authenticated
  using (
    private.is_family_writer(family_id)
    and exists (
      select 1
      from public.insurance_policies p
      where p.id = insurance_payments.policy_id
        and p.family_id = insurance_payments.family_id
    )
  )
  with check (
    private.is_family_writer(family_id)
    and exists (
      select 1
      from public.insurance_policies p
      where p.id = insurance_payments.policy_id
        and p.family_id = insurance_payments.family_id
    )
  );

create policy "insurance_payments_delete_writer" on public.insurance_payments
  for delete to authenticated
  using (
    private.is_family_writer(family_id)
    and exists (
      select 1
      from public.insurance_policies p
      where p.id = insurance_payments.policy_id
        and p.family_id = insurance_payments.family_id
    )
  );

grant select, insert, update, delete on public.insurance_payments to authenticated;
