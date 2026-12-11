import { redirect } from 'next/navigation';
import { currentUserId } from '@/lib/session';
import { Footer } from './footer';

const ERRORS: Record<string, string> = {
  gmail: 'To show your sales, A&L needs permission to read your Gmail. Please try again and leave the Gmail box ticked.',
  cancelled: 'Sign-in was cancelled.',
  expired: 'The sign-in took too long. Please try again.',
  refresh: 'Google did not give long-term access. Please try again.',
  email: 'Could not read your Google account email.',
};

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  if (await currentUserId()) redirect('/app');
  const sp = await searchParams;
  const err = sp.error ? (ERRORS[sp.error] || 'Something went wrong. Please try again.') + (sp.why ? ` (${sp.why.slice(0, 160)})` : '') : '';
  return (
    <>
      <div className="wrap nav">
        <a className="logo" href="/">A&amp;L</a>
        <a className="btn small ghost" href="/api/auth/google">Sign in</a>
      </div>
      <div className="wrap hero">
        {err && <div className="err">{err}</div>}
        {sp.deleted && <div className="okmsg" style={{ maxWidth: 620, margin: '0 auto 20px' }}>Your account and all its data were deleted.</div>}
        <h1>Your shops never sleep.<br /><em>Now you can watch them live.</em></h1>
        <p>Every Etsy sale, payout, refund and buyer message from all your shops, on one live screen: a 3D globe of where you sell, real profit after fees and supplier cost, and Telegram alerts.</p>
        <a className="btn" href="/api/auth/google">
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.8-2.1 5.1-4.4 6.7v5.5h7.1c4.2-3.8 6.6-9.5 6.6-16.2z"/><path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.3l-7.1-5.5c-2 1.3-4.5 2.1-7.4 2.1-5.7 0-10.5-3.8-12.2-9H4.5v5.7C8.1 41.1 15.5 46 24 46z"/><path fill="#FBBC05" d="M11.8 28.3c-.4-1.3-.7-2.8-.7-4.3s.3-3 .7-4.3V14H4.5C3 17 2 20.4 2 24s1 7 2.5 10l7.3-5.7z"/><path fill="#EA4335" d="M24 10.7c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3C34.9 4.2 29.9 2 24 2 15.5 2 8.1 6.9 4.5 14l7.3 5.7c1.7-5.2 6.5-9 12.2-9z"/></svg>
          Sign in with Google
        </a>
        <div className="note">Use the Gmail where Etsy sends your sale emails. Read-only: A&amp;L never sends or deletes email.</div>
      </div>

      <div className="wrap grid">
        <div className="card"><h3>Live globe</h3><p>Each sale lands on a 3D globe the moment Etsy emails you. Made for a desk, a phone or a TV on the wall.</p></div>
        <div className="card"><h3>Real profit</h3><p>Etsy fees, refunds and your supplier cost per product, so you see what you actually keep.</p></div>
        <div className="card"><h3>All shops, one screen</h3><p>Connect every Gmail your shops use and compare them side by side.</p></div>
        <div className="card"><h3>Buyer messages &amp; cases</h3><p>Messages, cases, reviews and Etsy warnings in one inbox, with a link to answer on Etsy.</p></div>
      </div>

      <div className="wrap">
        <h2 style={{ textAlign: 'center' }}>Set up in about a minute</h2>
        <ol className="steps">
          <li>Sign in with the Google account that gets your Etsy emails.</li>
          <li>Allow A&amp;L to read your email (read-only). Only Etsy emails are used.</li>
          <li>Your sales history loads, and from then on everything updates by itself.</li>
        </ol>
      </div>

      <div className="wrap price">
        <div className="big">$12<small> / month</small></div>
        <p className="note">14 days free. Cancel any time.</p>
      </div>
      <Footer />
    </>
  );
}
