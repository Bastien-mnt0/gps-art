create table public.subscriptions (
  user_id uuid primary key references auth.users on delete cascade,
  customer_id text unique not null,
  plan text not null default 'free' check (plan in ('free', 'plus')),
  status text not null default 'none',
  period_end timestamptz,
  cancel_at_end boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.subscriptions enable row level security;
create policy "lecture de son abonnement" on public.subscriptions for select using (auth.uid() = user_id);
