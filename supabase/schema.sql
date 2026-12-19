-- ==========================================================
-- The Wishlist — Supabase schema (single-user, no auth)
-- Run this in Supabase Dashboard -> SQL Editor -> New query
-- ==========================================================

-- 1) Items (wishlist + owned)
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  url text not null default '',
  image_url text not null default '',
  price_inr numeric(12,2) null,
  source text not null default '',
  notes text not null default '',
  status text not null default 'wishlist' check (status in ('wishlist','owned')),
  created_at timestamptz not null default now(),
  owned_at timestamptz null,
  stock_url text not null default '',
  stock_enabled boolean not null default false,
  availability text not null default 'unknown' check (availability in ('unknown','in_stock','out_of_stock','error')),
  live_price_inr numeric(12,2) null,
  availability_checked_at timestamptz null,
  availability_error text not null default '',
  last_notified_at timestamptz null
);

-- 2) Balance ledger ("adding money over time")
create table if not exists public.balance_entries (
  id uuid primary key default gen_random_uuid(),
  amount_inr numeric(12,2) not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

-- 3) Row Level Security
-- NOTE: This setup is for a single-user personal ledger with NO sign-in
-- (as requested). It allows reads/writes using the public anon key.
-- This means anyone who has your anon URL+key could read/write this data.
-- For stricter privacy, switch to sign-in and replace these policies with
--   using (auth.uid() = user_id) / with check (auth.uid() = user_id)
-- and add a `user_id uuid references auth.users default auth.uid()` column.
alter table public.items enable row level security;
alter table public.balance_entries enable row level security;

create policy "items_select_all" on public.items for select using (true);
create policy "items_insert_all" on public.items for insert with check (true);
create policy "items_update_all" on public.items for update using (true) with check (true);
create policy "items_delete_all" on public.items for delete using (true);

create policy "balance_select_all" on public.balance_entries for select using (true);
create policy "balance_insert_all" on public.balance_entries for insert with check (true);
create policy "balance_update_all" on public.balance_entries for update using (true) with check (true);
create policy "balance_delete_all" on public.balance_entries for delete using (true);

-- 4) Helpful index
create index if not exists items_status_created_idx on public.items (status, created_at desc);
create index if not exists items_stock_enabled_idx on public.items (stock_enabled, status) where stock_enabled = true;
create index if not exists balance_created_idx on public.balance_entries (created_at desc);

-- 5) Grants (needed so the anon/publishable key can read & write)
grant usage on schema public to anon, authenticated, service_role;
grant all on table public.items to anon, authenticated;
grant select, update on table public.items to service_role;
grant all on table public.balance_entries to anon, authenticated;
