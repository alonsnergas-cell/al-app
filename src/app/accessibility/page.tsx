import { CONTACT_EMAIL, OPERATOR } from '@/lib/owner';
import { Footer } from '../footer';

export const metadata = { title: 'Accessibility statement · A&L' };

/** Accessibility statement (Israeli Equal Rights for Persons with Disabilities regulations ask sites to publish one). */
export default function Accessibility() {
  return (
    <>
      <div className="wrap nav"><a className="logo" href="/">A&amp;L</a></div>
      <div className="doc">
        <h1>Accessibility statement</h1>
        <p>Last updated: December 14, 2026</p>
        <p>We want everyone to be able to use A&amp;L, including people with disabilities. We work to make the site follow the Israeli standard IS 5568 and the international guidelines WCAG 2.1 at level AA.</p>
        <h2>What we did</h2>
        <ul>
          <li>Text can be enlarged with pinch zoom or the browser&apos;s zoom on the public pages.</li>
          <li>The public pages (home, pricing, sign-in, terms, privacy, refunds) use real headings, links and buttons, so screen readers and the keyboard can move through them.</li>
        </ul>
        <h2>What is not fully accessible yet</h2>
        <ul>
          <li>The dashboard&apos;s globe, charts and month movie are visual. The same numbers (sales, profit, orders) also appear as text on the dashboard.</li>
          <li>Some parts of the dashboard were built for the mouse and touch and may be hard to use with the keyboard alone.</li>
          <li>On the dashboard, pinch zoom on phones is turned off because the layout is built for the phone&apos;s width. On a computer, the browser&apos;s zoom (Ctrl or Cmd and +) works.</li>
          <li>The site has not yet had a full audit by an accessibility expert. We fix problems as we find them.</li>
        </ul>
        <h2>Need help or found a problem?</h2>
        <p>Accessibility coordinator: {OPERATOR}. Write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> and tell us which page and what went wrong. We answer within 5 working days.</p>
        <h2 lang="he" dir="rtl">הצהרת נגישות</h2>
        <p lang="he" dir="rtl">אנחנו פועלים להנגיש את האתר לפי התקן הישראלי ת&quot;י 5568 ו-WCAG 2.1 ברמה AA. חלקים חזותיים בלוח הבקרה (גלובוס, גרפים, סרט החודש) עדיין אינם נגישים במלואם, והנתונים שלהם מופיעים גם כטקסט. רכז הנגישות: {OPERATOR}, <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. נשיב תוך 5 ימי עבודה.</p>
      </div>
      <Footer />
    </>
  );
}
