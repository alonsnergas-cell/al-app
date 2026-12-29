'use client';
import { useState } from 'react';

/** The script for the seller's profit sheet, behind a copy button (it holds a private key). */
export function SheetScript({ code }: { code: string }) {
  const [msg, setMsg] = useState('Copy the script');
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setMsg('Copied'); } catch { setMsg('Copy failed, try again'); }
    setTimeout(() => setMsg('Copy the script'), 2500);
  };
  return <button type="button" className="btn small" onClick={copy}>{msg}</button>;
}
