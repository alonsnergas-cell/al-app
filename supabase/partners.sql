-- Run once in Supabase > SQL Editor: does the seller work alone or with partners, and their share.
alter table users add column if not exists partners int;
alter table users add column if not exists share_pct int;
