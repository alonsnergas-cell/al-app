'use client';
import { useState } from 'react';

/** Alone or with partners: with partners the dashboard shows "My share" (your % of the profit). */
export function PartnersForm({ back = '', partners = 0, share = 0, button = 'Continue' }: { back?: string; partners?: number; share?: number; button?: string }) {
  const [n, setN] = useState(partners || 0);
  const [pct, setPct] = useState(share || 50);
  const pick = (k: number) => { setN(k); if (k > 1 && !share) setPct(Math.round(100 / k)); };
  return (
    <form method="post" action="/api/account" className="W-form">
      <input type="hidden" name="action" value="partners" />
      <input type="hidden" name="back" value={back} />
      <input type="hidden" name="partners" value={n || 1} />
      <div className="W-opts">
        <button type="button" className={n === 1 ? 'on' : ''} onClick={() => pick(1)}><b>🧍 Just me</b><span>I run my store alone</span></button>
        <button type="button" className={n > 1 ? 'on' : ''} onClick={() => pick(n > 1 ? n : 2)}><b>🤝 With partners</b><span>We split the profit</span></button>
      </div>
      {n > 1 && (
        <div className="W-more">
          <label>How many people, with you?
            <span className="W-num">{[2, 3, 4, 5].map((k) => <button type="button" key={k} className={n === k ? 'on' : ''} onClick={() => pick(k)}>{k}</button>)}</span>
          </label>
          <label>Your share of the profit
            <span className="W-pct"><input type="number" name="share" min={1} max={99} value={pct} onChange={(e) => setPct(+e.target.value)} />%</span>
          </label>
          <small>The dashboard shows your profit and, next to it, <b>My share</b>: your {pct}%.</small>
        </div>
      )}
      <button className="btn L-cta" disabled={!n}>{button}</button>
    </form>
  );
}
