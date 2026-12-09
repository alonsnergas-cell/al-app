import { Footer } from '../footer';

export const metadata = { title: 'Terms · A&L' };

export default function Terms() {
  return (
    <>
      <div className="wrap nav"><a className="logo" href="/">A&amp;L</a></div>
      <div className="doc">
        <h1>Terms of Service</h1>
        <p>Last updated: December 9, 2026</p>
        <h2>The service</h2>
        <p>A&amp;L shows a live dashboard of your Etsy shops, built from the notification emails Etsy sends to your Gmail. A&amp;L is an independent product and is not made, endorsed or certified by Etsy, Inc.</p>
        <h2>Numbers are estimates</h2>
        <p>Fees, payouts and profit are calculated from Etsy&apos;s emails and your own cost entries. They can differ from your Etsy statements. Use Etsy&apos;s own records for taxes and accounting.</p>
        <h2>Subscription</h2>
        <p>After a free trial, A&amp;L is a monthly subscription. You can cancel any time; access continues until the end of the paid month. Payments are handled by our payment provider.</p>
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
