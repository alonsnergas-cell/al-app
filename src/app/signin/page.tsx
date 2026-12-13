import { redirect } from 'next/navigation';
import { currentUserId } from '@/lib/session';

export const metadata = { title: 'Sign in · A&L' };

/**
 * Before Google: A&L is new and still in Google's review, so Google shows a "hasn't verified this app"
 * screen. This page tells sellers what they will see and how to get through, so nobody gets scared off.
 */
export default async function SignIn() {
  if (await currentUserId()) redirect('/app');
  return (
    <div className="L">
      <div className="L-glow a" />
      <header className="L-nav"><div className="wrap L-navin"><a className="logo" href="/">A&amp;L</a><span className="W-step">Sign in · 30 seconds</span></div></header>
      <section className="wrap L-sec" style={{ paddingTop: 56 }}>
        <div className="L-price S">
          <div className="L-k">Before you continue</div>
          <h2>3 quick screens<br /><em>from Google.</em></h2>
          <p className="W-sub">Here’s exactly what you’ll see, so nothing surprises you.</p>
          <ol className="S-steps">
            <li><b>Pick your Gmail</b><span>Choose the Gmail where your store’s sale emails arrive.</span></li>
            <li>
              <b>“Google hasn’t verified this app”</b>
              <span>This is normal: A&amp;L is new and Google’s review is still in progress. Click <u>Go to al-app-phi.vercel.app (unsafe)</u>. On some screens, click <u>Advanced</u> first, then that link.</span>
              <div className="S-mock" aria-hidden="true">
                <div className="S-warn">⚠</div>
                <div className="S-t">Google hasn’t verified this app</div>
                <div className="S-box">Continue only if you trust the developer.<br /><span className="S-link">Go to al-app-phi.vercel.app (unsafe)<i className="S-tap" /></span></div>
                <div className="S-cap">What you’ll see (simplified)</div>
              </div>
            </li>
            <li><b>Allow read-only access</b><span>Tick the box to let A&amp;L <u>read</u> your email, then click Continue. A&amp;L only uses your store’s emails and can never send or delete anything.</span></li>
          </ol>
          <div className="S-safe">🔒 Read-only · Encrypted · Disconnect any time in Settings or in your Google account</div>
          <a className="btn L-cta" href="/api/auth/google">
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.8-2.1 5.1-4.4 6.7v5.5h7.1c4.2-3.8 6.6-9.5 6.6-16.2z"/><path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.3l-7.1-5.5c-2 1.3-4.5 2.1-7.4 2.1-5.7 0-10.5-3.8-12.2-9H4.5v5.7C8.1 41.1 15.5 46 24 46z"/><path fill="#FBBC05" d="M11.8 28.3c-.4-1.3-.7-2.8-.7-4.3s.3-3 .7-4.3V14H4.5C3 17 2 20.4 2 24s1 7 2.5 10l7.3-5.7z"/><path fill="#EA4335" d="M24 10.7c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3C34.9 4.2 29.9 2 24 2 15.5 2 8.1 6.9 4.5 14l7.3 5.7c1.7-5.2 6.5-9 12.2-9z"/></svg>
            Got it, continue with Google
          </a>
        </div>
      </section>
    </div>
  );
}
