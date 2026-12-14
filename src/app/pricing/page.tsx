import { Footer } from '../footer';

export const metadata = { title: 'Pricing · A&L' };

export default function Pricing() {
  return (
    <div className="L">
      <div className="L-glow a" />
      <header className="L-nav"><div className="wrap L-navin"><a className="logo" href="/">A&amp;L</a><a className="btn small" href="/signin">Start free</a></div></header>
      <section className="wrap L-sec" style={{ paddingTop: 60 }}>
        <div className="L-price">
          <div className="L-k">Pricing</div>
          <h2>One plan. <em>Everything in it.</em></h2>
          <div className="big">$12<small> / month</small></div>
          <div className="L-trial">14 days free, then $12 USD a month, billed monthly. Cancel any time.</div>
          <ul>
            <li>Unlimited stores and Gmail accounts</li><li>Live globe, profit, insights and inbox</li><li>Sale alerts on your phone (installable app)</li><li>The Month movie, every month</li><li>Desktop, iPhone and TV mode</li><li>Shopify, eBay and Amazon when they launch</li>
          </ul>
          <a className="btn L-cta" href="/signin">Start 14-day free trial</a>
          <div className="note">A card is needed to start the trial. You are not charged if you cancel before day 14. Prices may include sales tax or VAT depending on your country. See our <a href="/refund">refund policy</a>.</div>
        </div>
      </section>
      <Footer />
    </div>
  );
}
