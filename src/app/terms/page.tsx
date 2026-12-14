import { CONTACT_EMAIL, OPERATOR } from '@/lib/owner';
import { Footer } from '../footer';

export const metadata = { title: 'Terms · A&L' };

export default function Terms() {
  return (
    <>
      <div className="wrap nav"><a className="logo" href="/">A&amp;L</a></div>
      <div className="doc">
        <h1>Terms of Service</h1>
        <p>Last updated: December 14, 2026</p>
        <p>A&amp;L is operated by {OPERATOR}, a sole proprietor in Israel (&quot;we&quot;). Contact: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
        <h2>The service</h2>
        <p>A&amp;L shows a live dashboard of your Etsy shops, built from the notification emails Etsy sends to your Gmail. A&amp;L is an independent product and is not made, endorsed or certified by Etsy, Inc.</p>
        <h2>Numbers are estimates</h2>
        <p>Fees, payouts and profit are calculated from Etsy&apos;s emails and your own cost entries. They can differ from your Etsy statements. Use Etsy&apos;s own records for taxes and accounting.</p>
        <h2>Subscription</h2>
        <p>A&amp;L costs $12 a month after a 14-day free trial. A card is needed to start the trial, and you are not charged if you cancel before it ends. You can cancel any time; access continues until the end of the paid month. See our <a href="/refund">refund policy</a>.</p>
        <p>Our order process is conducted by our online reseller Paddle.com. Paddle.com is the Merchant of Record for all our orders. Paddle provides all customer service inquiries and handles returns.</p>
        <h2>Your account</h2>
        <p>You are responsible for the Google accounts you connect. You may only connect accounts you own or are allowed to use. You can delete your account and data at any time in Settings.</p>
        <h2>Availability</h2>
        <p>We work to keep A&amp;L running, but it is provided &quot;as is&quot;, without guarantees. If Etsy or Google change their emails or rules, some features may stop working until we update them.</p>
        <h2>Changes</h2>
        <p>We may update these terms. We will tell you about important changes by email or on the site.</p>
      </div>
      <Footer />
    </>
  );
}
