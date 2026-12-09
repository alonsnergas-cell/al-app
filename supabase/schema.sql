-- A&L: database schema. Run once in Supabase > SQL Editor.
-- Only the server (service role key) reads and writes these tables. Row Level Security is on
-- with no policies, so the public "anon" key can read nothing.

create extension if not exists pgcrypto;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null default '',
  goal numeric not null default 0,
  plan text not null default 'trial',
  trial_ends timestamptz not null default now() + interval '14 days',
  created_at timestamptz not null default now()
);

-- One row per connected Gmail account. A seller with shops on several Gmail accounts connects each one.
create table if not exists gmail_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  email text not null,
  refresh_token_enc text not null,
  home_store text not null default '',
  last_sync timestamptz,
  import_done boolean not null default false,
  last_error text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, email)
);
create index if not exists gmail_accounts_sync on gmail_accounts (last_sync nulls first);

-- Gmail messages already read, so each email is fetched once.
create table if not exists processed (
  account_id uuid not null references gmail_accounts(id) on delete cascade,
  msg_id text not null,
  primary key (account_id, msg_id)
);

create table if not exists orders (
  user_id uuid not null references users(id) on delete cascade,
  order_id text not null,
  account_id uuid references gmail_accounts(id) on delete cascade,
  t timestamptz not null,
  store text not null default 'Unknown',
  total numeric not null default 0,
  currency text not null default '$',
  tax numeric not null default 0,
  refund numeric not null default 0,
  city text not null default '',
  country text not null default '',
  lat double precision,
  lng double precision,
  items jsonb not null default '[]',
  buyer text not null default '',
  supplier_msg text not null default '',
  primary key (user_id, order_id)
);

create table if not exists shipped (
  user_id uuid not null references users(id) on delete cascade,
  order_id text not null,
  account_id uuid references gmail_accounts(id) on delete cascade,
  t timestamptz not null,
  trk text not null default '',
  primary key (user_id, order_id)
);

create table if not exists deposits (
  user_id uuid not null references users(id) on delete cascade,
  msg_id text not null,
  account_id uuid references gmail_accounts(id) on delete cascade,
  t timestamptz not null,
  amount numeric not null,
  currency text not null default '$',
  store text not null default 'Unknown',
  primary key (user_id, msg_id)
);

-- Important Etsy emails: buyer messages, cases, reviews, account warnings, payouts.
-- A buyer conversation (one Gmail thread) or a case (one order) is one item.
create table if not exists inbox (
  user_id uuid not null references users(id) on delete cascade,
  item_key text not null,
  account_id uuid references gmail_accounts(id) on delete cascade,
  t timestamptz not null,
  store text not null default '',
  level text not null default 'i',
  type text not null default '',
  title text not null default '',
  preview text not null default '',
  link text not null default '',
  mail_link text not null default '',
  closed boolean not null default false,
  done boolean not null default false,
  primary key (user_id, item_key)
);

-- Supplier cost per product, entered on the dashboard.
create table if not exists costs (
  user_id uuid not null references users(id) on delete cascade,
  k text not null,
  name text not null default '',
  us numeric,
  ov jsonb not null default '{}',
  updated timestamptz not null default now(),
  primary key (user_id, k)
);

-- City -> coordinates, shared by everyone (no personal data).
create table if not exists geocache (
  q text primary key,
  lat double precision,
  lng double precision
);

alter table users enable row level security;
alter table gmail_accounts enable row level security;
alter table processed enable row level security;
alter table orders enable row level security;
alter table shipped enable row level security;
alter table deposits enable row level security;
alter table inbox enable row level security;
alter table costs enable row level security;
alter table geocache enable row level security;
