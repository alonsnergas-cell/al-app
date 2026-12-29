import { redirect } from 'next/navigation';
import { currentUserId } from '@/lib/session';
import { db } from '@/lib/db';
import { getSheet, sheetScript } from '@/lib/sheet';
import { Footer } from '../footer';
import { PartnersForm } from '../welcome/partners-form';
import { SheetScript } from './sheet-script';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Settings · A&L' };

type Acc = { id: string; email: string; home_store: string; last_sync: string | null; import_done: boolean; last_error: string };

export default async function Settings({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const uid = await currentUserId();
  if (!uid) redirect('/');
  const sp = await searchParams;
  const [user, accs, sheet] = await Promise.all([
    db().from('users').select('*').eq('id', uid).maybeSingle(),
    db().from('gmail_accounts').select('id,email,home_store,last_sync,import_done,last_error').eq('user_id', uid).order('created_at'),
    getSheet(uid),
  ]);
  if (!user.data) redirect('/');
  const list = (accs.data || []) as Acc[];
  return (
    <>
      <div className="wrap nav">
        <a className="logo" href="/app">A&amp;L</a>
        <span style={{ display: 'flex', gap: 10 }}>
          {list.length > 0 && <a className="btn small" href="/app">Open dashboard</a>}
          <form method="post" action="/api/auth/logout"><button className="btn small ghost">Sign out</button></form>
        </span>
      </div>
      <div className="doc" style={{ paddingTop: 0 }}>
        <h1>Settings</h1>
        <p style={{ color: 'var(--mute)', marginTop: -8 }}>Signed in as <b style={{ color: 'var(--ink)' }}>{user.data.email}</b>. Sign in with any of the Gmails below, on any device, to open this same dashboard.</p>
        {sp.added && <div className="okmsg">Gmail connected. Its Etsy history loads when you open the dashboard.</div>}
        {sp.removed && <div className="okmsg">Gmail disconnected and its data deleted.</div>}
        {sp.named && <div className="okmsg">Shop name saved. With two or more shops, the dashboard shows the shop picker and Store against store.</div>}

        <h2>Connected Gmail accounts</h2>
        <p style={{ color: 'var(--mute)' }}>Each shop sends its emails to one Gmail. If your shops use different Gmails, connect each one. The shop name fills in by itself with the first sale; for a shop with no sales yet, type it here.</p>
        <table className="acc"><tbody>
          {list.map((a) => (
            <tr key={a.id}>
              <td>
                <b>{a.email}</b><br />
                <form method="post" action="/api/account" style={{ display: 'flex', gap: 6, alignItems: 'center', margin: '6px 0' }}>
                  <input type="hidden" name="action" value="store" />
                  <input type="hidden" name="id" value={a.id} />
                  <small style={{ color: 'var(--mute)' }}>Shop name</small>
                  <input type="text" name="name" defaultValue={a.home_store || ''} placeholder="e.g. My Lamp Shop" style={{ padding: '6px 10px', width: 170 }} />
                  <button className="btn small ghost" style={{ padding: '6px 10px' }}>Save</button>
                </form>
                <small style={{ color: 'var(--mute)' }}>
                  {a.last_error === 'reconnect' ? 'Access expired: connect it again' : a.last_sync ? `Last checked ${new Date(a.last_sync).toUTCString().slice(5, 22)} UTC` : 'Waiting for first import'}
                </small>
              </td>
              <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                {a.last_error === 'reconnect' && <a className="btn small" href="/api/auth/google?mode=add" style={{ marginRight: 8 }}>Reconnect</a>}
                <form method="post" action="/api/account" style={{ display: 'inline' }}>
                  <input type="hidden" name="action" value="disconnect" />
                  <input type="hidden" name="id" value={a.id} />
                  <button className="btn small ghost">Disconnect</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody></table>
        <p><a className="btn small" href="/api/auth/google?mode=add">+ Connect another Gmail</a></p>

        <h2>Profit sheet</h2>
        {sp.sheet === '0' && <div className="okmsg">Numbers from the sheet deleted. To stop the script, also remove it in the sheet.</div>}
        <p style={{ color: 'var(--mute)' }}>Without real supplier costs, profit is an estimate. If you keep a Google Sheet with the columns <b>Order No</b>, <b>Etsy Payout</b> and <b>Total Price</b> (supplier cost), connect it and the dashboard shows the same profit as your sheet. Only order numbers and these two amounts are sent, and the sheet can stay private.</p>
        <p>{sheet.at ? <>Connected: {Object.keys(sheet.rows).length} orders, last change {new Date(sheet.at).toUTCString().slice(5, 22)} UTC.</> : 'Not connected yet.'}</p>
        <ol style={{ color: 'var(--mute)' }}>
          <li>In the sheet, open Extensions &gt; Apps Script and add a new script file.</li>
          <li>Copy the script below, paste it there and save. It holds a private key, so don&apos;t share it.</li>
          <li>Choose <b>alSetup</b> at the top, press Run and approve Google&apos;s question.</li>
        </ol>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <SheetScript code={sheetScript(uid)} />
          {sheet.at > 0 && <form method="post" action="/api/account"><input type="hidden" name="action" value="sheet" /><button className="btn small ghost">Delete the sheet&apos;s numbers</button></form>}
        </div>

        <h2>App and alerts</h2>
        <p style={{ color: 'var(--mute)' }}>Put A&amp;L on your Home Screen like an app and get a notification for every new sale, buyer message, case and payout.</p>
        <p><a className="btn small" href="/install">Install the app and turn on alerts</a></p>

        <h2>Alone or with partners</h2>
        {sp.saved && <div className="okmsg">Saved.</div>}
        <div style={{ maxWidth: 460 }}><PartnersForm back="settings" partners={user.data.partners || 0} share={user.data.share_pct || 0} button="Save" /></div>

        <h2>Plan</h2>
        <p>{planText(user.data)}</p>
        {(user.data.sub_card || user.data.sub_portal) && <p style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {user.data.sub_card && <a className="btn small ghost" href={user.data.sub_card}>Update card</a>}
          {user.data.sub_portal && <a className="btn small ghost" href={user.data.sub_portal}>Cancel subscription</a>}
        </p>}

        <h2>Delete account</h2>
        <p style={{ color: 'var(--mute)' }}>Deletes everything A&amp;L stored for you and removes its access to your Gmail. This cannot be undone. Type DELETE to confirm.</p>
        <form method="post" action="/api/account" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input type="hidden" name="action" value="delete" />
          <input type="text" name="confirm" placeholder="DELETE" autoComplete="off" />
          <button className="btn small ghost" style={{ borderColor: 'rgba(255,120,120,.5)', color: '#ffb4b4' }}>Delete my account</button>
        </form>
      </div>
      <Footer />
    </>
  );
}

const STATUS: Record<string, string> = {
  trialing: 'Free trial', active: 'Active', past_due: 'Payment failed, please update your card', canceled: 'Cancelled', paused: 'Paused',
};
function planText(u: { sub_status?: string | null; sub_renews?: string | null }) {
  if (!u.sub_status) return '$12 a month after a 14-day free trial.';
  const d = u.sub_renews ? new Date(u.sub_renews).toDateString() : '';
  const when = u.sub_status === 'trialing' ? ` until ${d}` : u.sub_status === 'active' ? `, renews ${d}` : '';
  return `${STATUS[u.sub_status] || u.sub_status}${d ? when : ''}.`;
}
