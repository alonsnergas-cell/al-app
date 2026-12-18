import { redirect } from 'next/navigation';
import { currentUserId } from '@/lib/session';
import { Footer } from './footer';
import { TourVideo } from './tour-video';

const ERRORS: Record<string, string> = {
  gmail: 'To show your sales, A&L needs permission to read your Gmail. Please try again and leave the Gmail box ticked.',
  cancelled: 'Sign-in was cancelled.',
  expired: 'The sign-in took too long. Please try again.',
  refresh: 'Google did not give long-term access. Please try again.',
  email: 'Could not read your Google account email.',
};

const G = (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.8-2.1 5.1-4.4 6.7v5.5h7.1c4.2-3.8 6.6-9.5 6.6-16.2z"/><path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.3l-7.1-5.5c-2 1.3-4.5 2.1-7.4 2.1-5.7 0-10.5-3.8-12.2-9H4.5v5.7C8.1 41.1 15.5 46 24 46z"/><path fill="#FBBC05" d="M11.8 28.3c-.4-1.3-.7-2.8-.7-4.3s.3-3 .7-4.3V14H4.5C3 17 2 20.4 2 24s1 7 2.5 10l7.3-5.7z"/><path fill="#EA4335" d="M24 10.7c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3C34.9 4.2 29.9 2 24 2 15.5 2 8.1 6.9 4.5 14l7.3 5.7c1.7-5.2 6.5-9 12.2-9z"/></svg>
);

function Cta({ label = 'Start 14-day free trial' }: { label?: string }) {
  return <a className="btn L-cta" href="/signin">{G}{label}</a>;
}

const FAQ: [string, string][] = [
  ['Which platforms does it work with?', 'Etsy works today: sales, payouts, refunds, shipping, buyer messages, cases and reviews. We plan to add Shopify, eBay and Amazon, but we can’t promise a date. If they arrive, they are included in your plan at no extra cost.'],
  ['I only have one store. Is it for me?', 'Yes. With one store the dashboard is built around that store: no empty comparisons, no clutter. Add more stores later and it grows with you.'],
  ['I do dropshipping. Will the profit be right?', 'Set your supplier cost per product once (per country if it differs). Every sale then shows what you really keep after platform fees, refunds and your supplier.'],
  ['Is my email safe?', 'A&L only reads. It never sends, changes or deletes email, and it only uses emails from your selling platforms. Your Google access is stored encrypted, and you can disconnect or delete everything in one click.'],
  ['Why does Google show a warning when I sign in?', 'A&L is new and has not finished Google’s app verification yet. Click “Advanced” and continue. The access is read-only, and you can remove it any time from your Google account.'],
  ['Do I need a card for the free trial?', 'Yes. You won’t be charged for 14 days, and you can cancel in one click before then. After the trial it’s $12 a month.'],
];

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  if (await currentUserId()) redirect('/app');
  const sp = await searchParams;
  const err = sp.error ? (ERRORS[sp.error] || 'Something went wrong. Please try again.') + (sp.why ? ` (${sp.why.slice(0, 160)})` : '') : '';
  return (
    <div className="L">
      <div className="L-glow a" /><div className="L-glow b" />
      <header className="L-nav">
        <div className="wrap L-navin">
          <a className="logo" href="/">A&amp;L</a>
          <nav><a href="#features">Features</a><a href="#movie">Month movie</a><a href="/pricing">Pricing</a><a href="#faq">FAQ</a></nav>
          <span className="L-navr"><a className="L-in" href="/signin">Sign in</a><a className="btn small" href="/signin">Start free</a></span>
        </div>
      </header>

      <section className="wrap L-hero">
        {err && <div className="err">{err}</div>}
        {sp.deleted && <div className="okmsg" style={{ maxWidth: 620, margin: '0 auto 20px' }}>Your account and all its data were deleted.</div>}
        <div className="L-pill"><i />Live sales HQ for online sellers</div>
        <h1>Your store never sleeps.<br /><em>Now you can watch it live.</em></h1>
        <p>Every sale lands on a 3D globe the moment it happens. Real profit after fees and supplier cost, buyer messages in one inbox, sale alerts on your phone, and a movie of your month.</p>
        <div className="L-ctas"><Cta /><a className="btn ghost" href="#movie">▶ Watch the 60s tour</a></div>
        <div className="L-trust">14 days free · Set up in about a minute · Cancel any time</div>
        <div className="L-plat">
          <span className="on">Etsy <b>Live</b></span><span>Shopify <b>Soon</b></span><span>eBay <b>Soon</b></span><span>Amazon <b>Soon</b></span><span className="on">Dropshipping <b>Live</b></span>
        </div>
      </section>

      <section className="wrap L-shot">
        <div className="L-browser"><div className="L-bar"><i /><i /><i /><span>al-app · live</span></div><img src="/landing/live.webp" alt="A&L dashboard with live sales on a 3D globe" /></div>
        <img className="L-phone" src="/landing/phone.webp" alt="A&L on iPhone" />
        <div className="L-toast t1"><b>A&amp;L</b><span>New sale · Paris</span><em>+$39.20 profit</em></div>
        <div className="L-toast t2"><b>A&amp;L</b><span>New country unlocked</span><em>🇸🇪 Sweden</em></div>
      </section>

      <section className="wrap L-stats">
        <div><b>~1 min</b><span>to connect. Just sign in with Google.</span></div>
        <div><b>0</b><span>spreadsheets. Fees and costs are worked out for you.</span></div>
        <div><b>3 screens</b><span>Desk, iPhone and a TV on the wall.</span></div>
      </section>

      <section id="features" className="wrap L-sec">
        <div className="L-k">Everything in one place</div>
        <h2>Stop digging through emails.<br /><em>See your business.</em></h2>
        <div className="L-bento">
          <div className="L-b big"><div className="tx"><h3>Real profit, not revenue</h3><p>Platform fees, refunds and your supplier cost per product, taken off every sale. This is what you actually keep.</p></div><img src="/landing/perf.webp" alt="" /></div>
          <div className="L-b"><div className="tx"><h3>Where is the money coming from?</h3><p>Best countries, best days and the hours your buyers shop, worked out for you.</p></div><img src="/landing/ins.webp" alt="" /></div>
          <div className="L-b"><div className="tx"><h3>Problems, before they hurt</h3><p>Buyer messages, cases, bad reviews and late packages wait for you in one inbox.</p></div><img src="/landing/inb.webp" alt="" /></div>
          <div className="L-b tg"><div className="tx"><h3>Alerts on your phone</h3><p>Install A&amp;L as an app and get a notification for every new sale, buyer message, case and payout, right on your lock screen.</p></div>
            <div className="L-tg"><div><b>A&amp;L</b> · now<span>New sale · $39.20<br />Lantern Studio · Paris, FR</span></div><div><b>A&amp;L</b> · 2m ago<span>New sale · $86.00<br />Clay &amp; Kiln · Austin, US</span></div></div>
          </div>
          <div className="L-b"><div className="tx"><h3>Goals and dreams</h3><p>Set a monthly goal and the dream it pays for. Watch the bar fill up with every sale.</p></div>
            <div className="L-goal"><div><span>December goal</span><b>72%</b></div><i><u /></i><small>$4,320 of $6,000 · next dream: Thailand ✈️</small></div></div>
          <div className="L-b"><div className="tx"><h3>Desk, iPhone and TV</h3><p>Open it on your laptop, check it in bed, or put it on a TV in your office with TV mode.</p></div></div>
          <div className="L-b wide"><div className="tx"><h3>One store or twenty</h3><p>Just starting? With one store the dashboard is all about that store. Add more later and compare them head to head.</p></div></div>
        </div>
      </section>

      <section id="movie" className="L-movie">
        <div className="wrap L-mvin">
          <div className="L-mvtx">
            <div className="L-k red">The Month movie</div>
            <h2>Every month gets<br /><em>its own movie.</em></h2>
            <p>On the 1st, your month premieres: the globe, every new country, your best day, your bestseller and the farthest package you sent, cut like a trailer. Share it. Frame it. Beat it next month.</p>
            <Cta label="Get my Month movie" />
          </div>
          <TourVideo />
        </div>
        <div className="L-strip"><div className="L-run">
          {[0, 1, 2, 3, 4, 0, 1, 2, 3, 4].map((i, k) => <img key={k} src={`/landing/movie${i}.webp`} alt="" />)}
        </div></div>
      </section>

      <section className="wrap L-sec">
        <div className="L-k">Set up in about a minute</div>
        <h2>No API keys. <em>No spreadsheets.</em></h2>
        <div className="L-steps">
          <div><b>1</b><h3>Sign in with Google</h3><p>Use the Gmail where your store emails arrive.</p></div>
          <div><b>2</b><h3>Allow read-only access</h3><p>A&amp;L reads your selling emails. It never sends or deletes anything.</p></div>
          <div><b>3</b><h3>Watch it fill up</h3><p>Your sales history loads, and from then on everything updates by itself.</p></div>
        </div>
      </section>

      <section id="pricing" className="wrap L-sec">
        <div className="L-price">
          <div className="L-k">Pricing</div>
          <h2>One plan. <em>Everything in it.</em></h2>
          <div className="big">$12<small> / month</small></div>
          <div className="L-trial">14 days free, then $12 a month. Cancel any time.</div>
          <ul>
            <li>Unlimited stores and Gmail accounts</li><li>Live globe, profit, insights and inbox</li><li>Sale alerts on your phone (installable app)</li><li>The Month movie, every month</li><li>Desktop, iPhone and TV mode</li><li>Shopify, eBay and Amazon when they launch</li>
          </ul>
          <Cta />
        </div>
      </section>

      <section id="faq" className="wrap L-sec L-faq">
        <h2>Questions</h2>
        {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </section>

      <section className="wrap L-final">
        <h2>Your next sale is on its way.<br /><em>Be there when it lands.</em></h2>
        <Cta />
      </section>
      <Footer />
    </div>
  );
}
