alter table public.items
  add column if not exists stock_url text not null default '',
  add column if not exists stock_enabled boolean not null default false,
  add column if not exists availability text not null default 'unknown' check (availability in ('unknown','in_stock','out_of_stock','error')),
  add column if not exists live_price_inr numeric(12,2) null,
  add column if not exists availability_checked_at timestamptz null,
  add column if not exists availability_error text not null default '',
  add column if not exists last_notified_at timestamptz null;

create index if not exists items_stock_enabled_idx on public.items (stock_enabled, status) where stock_enabled = true;
