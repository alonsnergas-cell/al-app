# A&L

Live dashboard for Etsy sellers. A seller signs in with Google, allows read-only Gmail access,
and A&L reads the emails Etsy sends (sales, shipping, refunds, deposits, buyer messages, cases,
reviews) into a live dashboard with a 3D globe, real profit and an inbox.

No Etsy API: everything comes from Etsy's notification emails, the same way the original
A&L Google Apps Script dashboard worked.

## How it is built

| Part | What | Where |
| --- | --- | --- |
| Site | Next.js 15 (App Router) | `src/app` |
| Sign-in + Gmail | Google OAuth, `gmail.readonly`, refresh token encrypted (AES-GCM) | `src/lib/google.ts`, `src/app/api/auth` |
| Database | Supabase Postgres, server-only service key, RLS on with no policies | `supabase/schema.sql`, `src/lib/db.ts` |
| Email reading | Etsy email parsers ported from the Apps Script (Code_v47) | `src/lib/parse.ts`, `src/lib/sync.ts` |
| Dashboard | The original single-file A&L page; its `google.script.run` calls go to `/api/rpc` | `dashboard/index.html`, `src/app/app/route.ts` |
| Installable app | Manifest, service worker (offline screen, cached build files), web push sale alerts, `/install` guide | `src/app/manifest.ts`, `public/sw.js`, `public/pwa.js`, `src/lib/push.ts` |
| Background sync | Supabase pg_cron calls `/api/cron` every 5 minutes | `supabase/cron.sql` |

## Run tests

    npm install
    npm test

## Setup

See [SETUP.md](SETUP.md).
