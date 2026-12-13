'use client';
import Script from 'next/script';
import { useState } from 'react';

type P = { env: string; token: string; price: string; email: string; uid: string; success: string; label: string };
type PaddleJs = {
  Environment: { set: (e: string) => void };
  Initialize: (o: object) => void;
  Checkout: { open: (o: object) => void };
};

/** Opens Paddle's secure checkout on top of the page. */
export function PaddleButton(p: P) {
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState('');
  const init = () => {
    const P = (window as unknown as { Paddle: PaddleJs }).Paddle;
    if (p.env === 'sandbox') P.Environment.set('sandbox');
    P.Initialize({
      token: p.token,
      // show Paddle's own reason when checkout can't open (wrong price, payment link not set, ...)
      eventCallback: (e: { name?: string; type?: string; error?: { detail?: string; code?: string }; detail?: string; code?: string }) => {
        if (e && (e.name === 'checkout.error' || e.type === 'checkout.error')) {
          const x = e.error || e;
          setErr([x.code, x.detail].filter(Boolean).join(': ') || JSON.stringify(e).slice(0, 300));
        }
      },
    });
    setReady(true);
  };
  const open = () => {
    const P = (window as unknown as { Paddle: PaddleJs }).Paddle;
    P.Checkout.open({
      items: [{ priceId: p.price, quantity: 1 }],
      customer: { email: p.email },
      customData: { user_id: p.uid },
      settings: { displayMode: 'overlay', theme: 'dark', successUrl: p.success },
    });
  };
  return (
    <>
      <Script src="https://cdn.paddle.com/paddle/v2/paddle.js" onLoad={init} />
      <button className="btn L-cta" onClick={() => { setErr(''); open(); }} disabled={!ready}>{ready ? p.label : 'Loading…'}</button>
      {err && <div className="err" style={{ marginTop: 16, fontSize: 13 }}>Checkout problem: {err}</div>}
    </>
  );
}
