import { NextResponse, type NextRequest } from 'next/server';
import { hasAccess } from '@/lib/billing';
import { saveSheet, sheetUser } from '@/lib/sheet';

/**
 * Receives the real payout and supplier cost per order from the script in the seller's profit sheet
 * (see sheet.ts). The seller is known by the token in the script, not by a cookie.
 */
export async function POST(req: NextRequest) {
  const uid = sheetUser((req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim());
  if (!uid) return NextResponse.json({ error: 'Wrong key. Copy the script again from Settings.' }, { status: 401 });
  if (!(await hasAccess(uid))) return NextResponse.json({ error: 'Your plan has ended.' }, { status: 402 });
  const raw = await req.text();
  if (raw.length > 2_000_000) return NextResponse.json({ error: 'Too big' }, { status: 413 });
  let rows: unknown;
  try { rows = JSON.parse(raw).rows; } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400 }); }
  try {
    return NextResponse.json({ orders: await saveSheet(uid, rows) });
  } catch (e) {
    console.error('sheet', e);
    return NextResponse.json({ error: 'Could not save. Check that the sheet has orders in it.' }, { status: 400 });
  }
}
