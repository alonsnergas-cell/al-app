import { CONTACT_EMAIL, OPERATOR } from '@/lib/owner';
import { Footer } from '../footer';

export const metadata = { title: 'Privacy · A&L' };

export default function Privacy() {
  return (
    <>
      <div className="wrap nav"><a className="logo" href="/">A&amp;L</a></div>
      <div className="doc">
        <h1>Privacy Policy</h1>
        <p>Last updated: December 18, 2026</p>
        <p>A&amp;L is a dashboard for Etsy sellers, operated by {OPERATOR}, a sole proprietor in Israel (&quot;we&quot;), who is responsible for your data. This page explains what we read, what we keep, why, who helps us run the service, and how to delete it.</p>

        <h2>What we access</h2>
        <p>When you sign in with Google you give A&amp;L read-only access to your Gmail (scope <code>gmail.readonly</code>), plus your name and email address. We search only for emails sent by Etsy (from etsy.com): sale notifications, shipping notifications, refunds, deposits, buyer messages, cases, reviews and account notices. We do not read, keep or use any other email.</p>

        <h2>What we keep</h2>
        <ul>
          <li>From sale emails: order number, date, shop name, order total, tax, products (title, quantity, price, photo link), buyer name, city and country, and the shipping address text used for your supplier message.</li>
          <li>From other Etsy emails: their type, date, subject, a short preview, and the Etsy link to answer them.</li>
          <li>What you enter or upload: supplier costs per product, sales goal and dreams, partner share, shop names, and the listings file you choose to upload from Etsy.</li>
          <li>A Google refresh token, encrypted, so your dashboard can update while you are away.</li>
          <li>If you turn on phone alerts: your device&apos;s push address (a technical link from your browser, not your phone number).</li>
          <li>If you subscribe: your plan status and Paddle customer and subscription IDs. We never see or keep your card details.</li>
        </ul>
        <p>We never keep the full text of your emails, and we never send, change or delete email.</p>

        <h2>How we use it, and why we are allowed to</h2>
        <p>Only to show your own dashboard, send the alerts you turn on, run your subscription, keep the service secure, and answer you when you write to us. We use your data because it is needed to provide the service you asked for (performance of a contract), and for security and fraud prevention (our legitimate interest). We do not sell your data, share it with advertisers, show ads, or use it to train AI or machine-learning models. Your data is visible only to you.</p>

        <h2>Your buyers&apos; details</h2>
        <p>Sale emails contain your buyers&apos; names and addresses. You are responsible for that data toward your buyers (as the seller), and we handle it only on your behalf, only to show it to you. We do not contact your buyers or use their details for anything else.</p>

        <h2>Google API Services</h2>
        <p>A&amp;L&apos;s use and transfer of information received from Google APIs adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including the Limited Use requirements. Data read from Gmail is used only to provide the dashboard features you see, is not transferred to others except as needed to run the service, as required by law, or with your consent, is never used for advertising, and is not read by any person unless you ask us to (for example for support), it is needed for security, or the law requires it.</p>

        <h2>AI listing rewrite (optional)</h2>
        <p>If you use &quot;Rewrite with AI&quot; on the Profit page, the title, tags, description start and price of that one listing (from the listings file you uploaded, not from your Gmail) are sent to Google Gemini using your own Gemini API key. Google handles that request under its own terms for your key; on Google&apos;s free tier, Google may use it to improve its products. Your key is stored encrypted. Don&apos;t use this feature if you don&apos;t want that.</p>

        <h2>Who helps us run A&amp;L</h2>
        <ul>
          <li>Vercel (hosting) and Supabase (database), which store and serve your data for us.</li>
          <li>Google (sign-in and Gmail access, and Gemini only if you use the AI rewrite).</li>
          <li>Paddle.com, our reseller and Merchant of Record, which takes payments and handles billing, tax and refunds. Paddle collects your billing details under <a href="https://www.paddle.com/legal/privacy">its own privacy policy</a>.</li>
          <li>Apple, Google or Mozilla push services deliver phone alerts to your device, if you turn them on.</li>
        </ul>
        <p>These providers may store data outside your country, including in the United States and the European Union. Where the law requires it, these transfers rely on the providers&apos; standard contractual clauses or similar safeguards.</p>

        <h2>Cookies</h2>
        <p>We use only cookies that are needed for the site to work: a sign-in cookie that keeps you logged in, and a short-lived one that protects the Google sign-in step. The dashboard also saves a few settings in your browser (for example the last numbers, so it opens fast). We use no advertising or analytics cookies, and our fonts are served from our own site. When you open checkout, Paddle may set its own cookies to process the payment safely.</p>

        <h2>How long we keep it</h2>
        <p>We keep your data while your account is open. When you disconnect a Gmail account or delete your A&amp;L account, we delete the related data right away; copies in our providers&apos; backups are removed within 30 days. Paddle keeps billing records as tax law requires.</p>

        <h2>Your rights</h2>
        <p>You can see, correct, download or delete your data, object to or restrict how we use it, and withdraw consent at any time. Most of this you can do yourself in the dashboard and in Settings; for anything else, write to us and we will answer within 30 days. If you think we got something wrong, you may also complain to your data protection authority (in Israel, the Privacy Protection Authority; in the EU or UK, your local authority). California residents: we do not sell or share your personal information as those words are defined in the CCPA.</p>

        <h2>Deleting your data</h2>
        <p>In Settings you can disconnect any Gmail account (we delete everything read from it and revoke our access) or delete your whole A&amp;L account (we delete all your data). You can also remove A&amp;L&apos;s access at any time from your Google Account, under Security, Third-party apps.</p>

        <h2>Security</h2>
        <p>Data travels only over encrypted connections, Gmail tokens are encrypted at rest, and only you can see your dashboard. No system is perfectly secure; if a breach affects your data, we will tell you and the authorities as the law requires.</p>

        <h2>Children</h2>
        <p>A&amp;L is for sellers aged 18 or over. We do not knowingly collect data from children.</p>

        <h2>Changes</h2>
        <p>If we change this policy in an important way, we will tell you on the site or by email before the change applies.</p>

        <h2>Contact</h2>
        <p>Questions about privacy or your data: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
      </div>
      <Footer />
    </>
  );
}
