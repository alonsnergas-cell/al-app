-- Run once in Supabase > SQL Editor: subscription details from Paddle.
alter table users add column if not exists sub_id text;
alter table users add column if not exists sub_status text;
alter table users add column if not exists sub_renews timestamptz;
alter table users add column if not exists sub_portal text;   -- Paddle "cancel subscription" link
alter table users add column if not exists sub_card text;     -- Paddle "update payment method" link
