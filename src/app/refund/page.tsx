import { CONTACT_EMAIL } from '@/lib/owner';
import { Footer } from '../footer';

export const metadata = { title: 'Refund policy · A&L' };

export default function Refund() {
  return (
    <>
      <div className="wrap nav"><a className="logo" href="/">A&amp;L</a></div>
      <div className="doc">
        <h1>Refund policy</h1>
        <p>Last updated: December 13, 2026</p>
        <h2>Free trial</h2>
        <p>Every new account starts with 14 days free. Cancel any time before the trial ends and you are not charged.</p>
        <h2>Monthly plan</h2>
        <p>A&amp;L costs $12 a month. You can cancel any time in Settings, and you keep access until the end of the month you paid for.</p>
        <h2>Refunds</h2>
        <p>If you are not happy with A&amp;L, ask for a refund within 14 days of a payment and we will refund that payment in full. Write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> from the email you signed up with.</p>
        <h2>Who handles payments</h2>
        <p>Our order process is conducted by our online reseller Paddle.com. Paddle.com is the Merchant of Record for all our orders. Paddle provides all customer service inquiries and handles returns.</p>
      </div>
      <Footer />
    </>
  );
}
