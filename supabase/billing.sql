-- Run once in Supabase > SQL Editor: subscription details from Lemon Squeezy.
alter table users add column if not exists sub_id text;
alter table users add column if not exists sub_status text;
alter table users add column if not exists sub_renews timestamptz;
alter table users add column if not exists sub_portal text;
