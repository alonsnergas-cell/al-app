import { redirect } from 'next/navigation';
import { currentUserId } from '@/lib/session';
import { db } from '@/lib/db';
import { PartnersForm } from './partners-form';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Welcome · A&L' };

/** First visit after sign-in: one question before the dashboard. */
export default async function Welcome() {
  const uid = await currentUserId();
  if (!uid) redirect('/');
  const u = (await db().from('users').select('*').eq('id', uid).maybeSingle()).data;
  if (!u) redirect('/');
  const name = String(u.name || u.email).split(/[\s@]/)[0];
  return (
    <div className="L">
      <div className="L-glow a" />
      <header className="L-nav"><div className="wrap L-navin"><a className="logo" href="/">A&amp;L</a><span className="W-step">1 quick question</span></div></header>
      <section className="wrap L-sec" style={{ paddingTop: 70 }}>
        <div className="L-price W">
          <div className="L-k">Welcome, {name}</div>
          <h2>Do you run your store<br /><em>alone or with partners?</em></h2>
          <p className="W-sub">So your dashboard shows the right numbers. You can change it any time in Settings.</p>
          <PartnersForm />
        </div>
      </section>
    </div>
  );
}
