-- Schema for AI Finance Starter
create extension if not exists pgcrypto;

create table companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz default now()
);

create table accounts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete cascade,
  name text not null,
  type text not null,
  currency text not null default 'USD',
  balance numeric default 0,
  created_at timestamptz default now()
);

create table categories (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete cascade,
  name text not null,
  kind text not null,
  created_at timestamptz default now()
);

create table transactions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete cascade,
  account_id uuid references accounts(id) on delete set null,
  category_id uuid references categories(id),
  amount numeric not null,
  currency text not null default 'USD',
  occurred_at timestamptz not null,
  description text,
  receipt_url text,
  created_by uuid,
  created_at timestamptz default now()
);

create view transactions_by_month as
select company_id,
       to_char(date_trunc('month', occurred_at),'YYYY-MM') as month,
       sum(amount) as total
from transactions
group by company_id, date_trunc('month', occurred_at);

create table forecasts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete cascade,
  name text not null,
  parameters jsonb,
  result jsonb,
  generated_by uuid,
  generated_at timestamptz default now()
);

create table user_profiles (
  id uuid references auth.users on delete cascade,
  company_id uuid references companies(id),
  role text not null,
  created_at timestamptz default now(),
  primary key (id)
);

create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid,
  user_id uuid,
  action text not null,
  meta jsonb,
  created_at timestamptz default now()
);

-- Enable RLS and example policies
alter table transactions enable row level security;

create policy "company_row_access" on transactions
  for all
  using (
    exists (
      select 1 from user_profiles up
      where up.id = auth.uid() and up.company_id = transactions.company_id
    )
  );

create policy "finance_write" on transactions
  for insert, update, delete
  using (
    exists (
      select 1 from user_profiles up
      where up.id = auth.uid() and up.company_id = transactions.company_id and up.role in ('admin','finance')
    )
  )
  with check (
    exists (
      select 1 from user_profiles up
      where up.id = auth.uid() and up.company_id = transactions.company_id and up.role in ('admin','finance')
    )
  );
