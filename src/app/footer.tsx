export function Footer() {
  return (
    <div className="wrap foot">
      <span>© {new Date().getFullYear()} A&amp;L</span>
      <span>
        <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="/refund">Refunds</a>
      </span>
      <span style={{ width: '100%' }}>
        The term &quot;Etsy&quot; is a trademark of Etsy, Inc. A&amp;L is not endorsed, certified or affiliated with Etsy.
      </span>
    </div>
  );
}
