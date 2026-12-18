import { CONTACT_EMAIL, OPERATOR } from '@/lib/owner';
import { Footer } from '../footer';

export const metadata = { title: 'Terms · A&L' };

export default function Terms() {
  return (
    <>
      <div className="wrap nav"><a className="logo" href="/">A&amp;L</a></div>
      <div className="doc">
        <h1>Terms of Service</h1>
        <p>Last updated: December 18, 2026</p>
        <p>A&amp;L is operated by {OPERATOR}, a sole proprietor in Israel (&quot;we&quot;). Contact: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. By creating an account or using A&amp;L you agree to these terms and to our <a href="/privacy">privacy policy</a>.</p>

        <h2>The service</h2>
        <p>A&amp;L shows a live dashboard of your Etsy shops, built from the notification emails Etsy sends to your Gmail. A&amp;L is an independent product and is not made, endorsed or certified by Etsy, Inc., Google or any other platform we mention. Platforms marked &quot;Soon&quot; are plans, not promises.</p>

        <h2>Who can use it</h2>
        <p>You must be at least 18 and use A&amp;L for your business. You may only connect Google accounts you own or are allowed to use, and you are responsible for what happens in your account.</p>

        <h2>Numbers are estimates, not advice</h2>
        <p>Fees, payouts, profit, insights and AI suggestions are calculated or generated from Etsy&apos;s emails, your own entries and estimates (for example a default supplier cost when you entered none). They can be wrong, late or incomplete, and can differ from your Etsy statements. They are not financial, tax, legal or accounting advice. Use Etsy&apos;s own records for taxes and accounting, and check AI-written listing text before you publish it: you are responsible for what you post on Etsy, including trademarks and claims.</p>

        <h2>Subscription</h2>
        <p>A&amp;L costs $12 a month after a 14-day free trial. A card is needed to start the trial, and you are not charged if you cancel before it ends. After that, the plan renews every month until you cancel. You can cancel any time; access continues until the end of the paid month. See our <a href="/refund">refund policy</a>. We will tell you at least 30 days before any price change, and you can cancel before it applies.</p>
        <p>Our order process is conducted by our online reseller Paddle.com. Paddle.com is the Merchant of Record for all our orders. Paddle provides all customer service inquiries and handles returns.</p>

        <h2>Fair use</h2>
        <p>Don&apos;t misuse A&amp;L: no trying to access other people&apos;s data, break or overload the service, copy or resell it, or use it for anything unlawful. We may suspend or close an account that does, or that doesn&apos;t pay, and we will tell you why when we can.</p>

        <h2>Your data and content</h2>
        <p>Your data stays yours. You give us permission to process it only to run A&amp;L for you, as described in the <a href="/privacy">privacy policy</a>. You are responsible for your buyers&apos; personal details toward them; we handle those details only on your behalf. You can delete your account and data at any time in Settings.</p>

        <h2>Our content</h2>
        <p>The A&amp;L software, design, logo and original music belong to us. Your subscription gives you a personal, non-transferable right to use them while your account is active.</p>

        <h2>Availability</h2>
        <p>We work to keep A&amp;L running, but it is provided &quot;as is&quot; and &quot;as available&quot;, without guarantees that it will always work, be error-free, or catch every email. If Etsy or Google change their emails or rules, some features may stop working until we update them. Phone alerts depend on your device and may arrive late or not at all.</p>

        <h2>Limits of our responsibility</h2>
        <p>To the fullest extent the law allows: we are not responsible for indirect or consequential losses, such as lost profit, lost sales, business decisions made from the dashboard, or problems with Etsy, Google, Paddle or your suppliers; and our total responsibility for any claim about A&amp;L is limited to what you paid us in the 12 months before the claim. Nothing in these terms limits rights that the law says cannot be limited, including your rights as a consumer where they apply.</p>

        <h2>Ending</h2>
        <p>You can stop using A&amp;L and delete your account at any time. If we ever shut A&amp;L down, we will tell you at least 30 days before, stop charging you, and refund any time you paid for and didn&apos;t get.</p>

        <h2>Law and disputes</h2>
        <p>These terms are governed by the laws of the State of Israel, and the competent courts in Israel have exclusive jurisdiction, unless the law of your country gives you the right to go to court where you live. Please write to us first; most problems are solved by email.</p>

        <h2>Changes</h2>
        <p>We may update these terms. We will tell you about important changes by email or on the site before they apply. If you keep using A&amp;L after that, the new terms apply.</p>
      </div>
      <Footer />
    </>
  );
}
