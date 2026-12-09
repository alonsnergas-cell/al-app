-- Runs the Gmail sync every 5 minutes, from inside Supabase (Vercel's free plan only allows a daily timer).
-- Run once in Supabase > SQL Editor, after the site is online.
-- Replace YOUR-SITE (e.g. al-app.vercel.app) and YOUR-CRON-SECRET (same value as CRON_SECRET on Vercel).

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'al-sync',
  '*/5 * * * *',
  $$ select net.http_get(
       url := 'https://YOUR-SITE/api/cron',
       headers := jsonb_build_object('Authorization', 'Bearer YOUR-CRON-SECRET'),
       timeout_milliseconds := 60000
     ); $$
);

-- To stop it: select cron.unschedule('al-sync');
