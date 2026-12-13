# Putting A&L online

Four free accounts, then one setting each. Order matters: each step gives a value the next one needs.

## 1. Supabase (database)
1. supabase.com > Start your project > sign in with GitHub.
2. New project: name `al`, a strong database password (save it), region close to most sellers (e.g. East US).
3. SQL Editor > New query > paste all of `supabase/schema.sql` > Run.
4. Project Settings > API: copy **Project URL** (`SUPABASE_URL`) and the **service_role** secret (`SUPABASE_SERVICE_ROLE_KEY`).

## 2. Vercel (hosting)
1. vercel.com > sign up with GitHub > Add New Project > import `al-app`.
2. Before Deploy, open Environment Variables and add everything from `.env.example`.
   `APP_URL` = the address Vercel gives (e.g. `https://al-app.vercel.app`); Google values come in step 3, so deploy, then come back.
3. SESSION_SECRET, ENCRYPTION_KEY, CRON_SECRET: three different long random strings.
   Never change ENCRYPTION_KEY after sellers connect (their Gmail tokens are encrypted with it).

## 3. Google Cloud (sign-in + Gmail)
1. console.cloud.google.com > new project `A&L`.
2. APIs & Services > Library > **Gmail API** > Enable.
3. OAuth consent screen: External; app name A&L; support email; app domain = the Vercel address;
   privacy policy `/privacy`, terms `/terms`. Scopes: `openid`, `email`, `profile`, `.../auth/gmail.readonly`.
4. Publishing status: **In production** (Testing mode makes Google drop access after 7 days).
   Until Google verifies the app, sellers see "Google hasn't verified this app" > Advanced > Continue,
   and at most 100 people can connect. Verification for Gmail needs a yearly security assessment (CASA).
5. Credentials > Create OAuth client > Web application. Authorized redirect URI:
   `https://YOUR-SITE/api/auth/callback`. Copy Client ID and Secret into Vercel, then Redeploy.

## 4. Background sync
After the site is online: Supabase > SQL Editor > paste `supabase/cron.sql` with your site and CRON_SECRET filled in > Run.

## 5. App and sale alerts (PWA)
Supabase > SQL Editor: paste all of `supabase/push.sql` > Run. Nothing to add in Vercel: the push keys are made from SESSION_SECRET.
Sellers install the app from `/install` (also linked in Settings and shown as a small hint on phones).

## Later
- Payments: Paddle (see src/lib/billing.ts for the 4 settings, and run supabase/billing.sql), Telegram alerts per seller, partner view-only link.
- Own domain: Vercel > Settings > Domains; then update APP_URL and the Google redirect URI.
