import { redirect } from 'next/navigation';
import { currentUserId } from '@/lib/session';
import { db } from '@/lib/db';
import { Footer } from '../footer';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Settings · A&L' };

type Acc = { id: string; email: string; home_store: string; last_sync: string | null; import_done: boolean; last_error: string };

export default async function Settings({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const uid = await currentUserId();
  if (!uid) redirect('/');
  const sp = await searchParams;
  const [user, accs] = await Promise.all([
    db().from('users').select('email,plan,trial_ends').eq('id', uid).maybeSingle(),
    db().from('gmail_accounts').select('id,email,home_store,last_sync,import_done,last_error').eq('user_id', uid).order('created_at'),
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
        {sp.added && <div className="okmsg">Gmail connected. Its Etsy history loads when you open the dashboard.</div>}
        {sp.removed && <div className="okmsg">Gmail disconnected and its data deleted.</div>}

        <h2>Connected Gmail accounts</h2>
        <p style={{ color: 'var(--mute)' }}>Each Etsy shop sends its emails to one Gmail. If your shops use different Gmails, connect each one.</p>
        <table className="acc"><tbody>
          {list.map((a) => (
            <tr key={a.id}>
              <td>
                <b>{a.email}</b><br />
                <small style={{ color: 'var(--mute)' }}>
                  {a.home_store ? `Shop: ${a.home_store} · ` : ''}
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

        <h2>Plan</h2>
        <p>{user.data.plan === 'trial' ? `Free trial until ${new Date(user.data.trial_ends).toDateString()}.` : `Plan: ${user.data.plan}`}</p>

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
