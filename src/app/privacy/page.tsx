import { CONTACT_EMAIL, OPERATOR } from '@/lib/owner';
import { Footer } from '../footer';

export const metadata = { title: 'Privacy · A&L' };

export default function Privacy() {
  return (
    <>
      <div className="wrap nav"><a className="logo" href="/">A&amp;L</a></div>
      <div className="doc">
        <h1>Privacy Policy</h1>
        <p>Last updated: December 30, 2026</p>
        <p>A&amp;L is a dashboard for Etsy sellers. This page explains what we read, what we keep, and how to delete it.</p>

        <h2>What we access</h2>
        <p>When you sign in with Google you give A&amp;L read-only access to your Gmail (scope <code>gmail.readonly</code>), plus your name and email address. We search only for emails sent by Etsy (from etsy.com): sale notifications, shipping notifications, refunds, deposits, buyer messages, cases, reviews and account notices. We do not read, keep or use any other email.</p>

        <h2>What we keep</h2>
        <ul>
          <li>From sale emails: order number, date, shop name, order total, tax, products (title, quantity, price, photo link), buyer name, city and country, and the shipping address text used for your supplier message.</li>
          <li>From other Etsy emails: their type, date, subject, a short preview, and the Etsy link to answer them.</li>
          <li>What you enter on the dashboard: supplier costs per product and your sales goal.</li>
          <li>If you connect your profit sheet: order number, Etsy payout and supplier cost of each order. The sheet&apos;s other columns are not sent to us.</li>
          <li>A Google refresh token, encrypted, so your dashboard can update while you are away.</li>
        </ul>
        <p>We never keep the full text of your emails, and we never send, change or delete email.</p>

        <h2>How we use it</h2>
        <p>Only to show your own dashboard and send you the alerts you turn on. We do not sell your data, share it with advertisers, or use it to train AI or machine-learning models. Your data is visible only to you.</p>

        <h2>Google API Services</h2>
        <p>A&amp;L&apos;s use and transfer of information received from Google APIs adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including the Limited Use requirements.</p>

        <h2>Where it is stored</h2>
        <p>Data is stored with our hosting and database providers (Vercel and Supabase) in encrypted connections. Gmail tokens are encrypted at rest.</p>

        <h2>Deleting your data</h2>
        <p>In Settings you can disconnect any Gmail account (we delete everything read from it and revoke our access) or delete your whole A&amp;L account (we delete all your data). You can also remove A&amp;L&apos;s access at any time from your Google Account, under Security, Third-party apps.</p>

        <h2>Contact</h2>
        <p>A&amp;L is operated by {OPERATOR}, a sole proprietor in Israel. Questions about privacy or your data: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
      </div>
      <Footer />
    </>
  );
}
