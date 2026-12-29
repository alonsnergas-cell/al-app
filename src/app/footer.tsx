import { CONTACT_EMAIL, OPERATOR } from '@/lib/owner';

export function Footer() {
  return (
    <div className="wrap foot">
      <span>© {new Date().getFullYear()} A&amp;L · operated by {OPERATOR}</span>
      <span>
        <a href="/pricing">Pricing</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="/refund">Refunds</a> · <a href="/accessibility">Accessibility</a> · <a href={`mailto:${CONTACT_EMAIL}`}>Contact: {CONTACT_EMAIL}</a>
      </span>
      <span style={{ width: '100%' }}>
        The term &quot;Etsy&quot; is a trademark of Etsy, Inc. A&amp;L is not endorsed, certified or affiliated with Etsy. Shopify, eBay, Amazon, Google and Gmail are trademarks of their owners; A&amp;L is not affiliated with them. Profit figures are estimates, not financial or tax advice.
      </span>
    </div>
  );
}
