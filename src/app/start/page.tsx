import { redirect } from 'next/navigation';
import { currentUserId } from '@/lib/session';
import { db } from '@/lib/db';
import { hasAccess, paddle } from '@/lib/billing';
import { env } from '@/lib/env';
import { PaddleButton } from './paddle-button';
import { Footer } from '../footer';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Start your free trial · A&L' };

/** The paywall: after Google sign-in, before the dashboard. */
export default async function Start({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const uid = await currentUserId();
  if (!uid) redirect('/');
  if (await hasAccess(uid)) redirect('/app');
  const sp = await searchParams;
  const u = (await db().from('users').select('email,name,sub_status').eq('id', uid).maybeSingle()).data;
  if (!u) redirect('/');
  const ended = u.sub_status && !sp.paid;
  return (
    <div className="L">
      <div className="L-glow a" />
      <header className="L-nav"><div className="wrap L-navin"><a className="logo" href="/">A&amp;L</a>
        <form method="post" action="/api/auth/logout"><button className="btn small ghost">Sign out</button></form></div></header>
      <section className="wrap L-sec" style={{ paddingTop: 70 }}>
        {sp.paid ? (
          <div className="L-price">
            <h2>Almost there…</h2>
            <p style={{ color: 'var(--mute)' }}>We’re confirming your trial with the payment company. This page opens your dashboard by itself.</p>
            <meta httpEquiv="refresh" content="4" />
          </div>
        ) : (
          <div className="L-price">
            <div className="L-k">{ended ? 'Your plan has ended' : `Welcome, ${(u.name || u.email).split(/[\s@]/)[0]}`}</div>
            <h2>{ended ? <>Come back to<br /><em>your live HQ.</em></> : <>Start your<br /><em>14 days free.</em></>}</h2>
            <div className="big">$0<small> today</small></div>
            <div className="L-trial">{ended ? '$12 a month. Cancel any time.' : 'Then $12 a month. Cancel any time before day 14 and pay nothing.'}</div>
            <ul>
              <li>Your sales history, loaded in minutes</li><li>Live globe, real profit, insights and inbox</li><li>Sale alerts on your phone and the Month movie</li><li>Desktop, iPhone and TV</li>
            </ul>
            <PaddleButton {...paddle()} email={u.email} uid={uid} success={`${env.appUrl}/start?paid=1`} label={ended ? 'Restart my plan' : 'Start free trial'} />
            <div className="note">Secure checkout by Paddle. We remind you before the trial ends.</div>
          </div>
        )}
      </section>
      <Footer />
    </div>
  );
}
