import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { currentUserId } from '@/lib/session';
import { db } from '@/lib/db';
import { storesOf } from '@/lib/data';
import { env } from '@/lib/env';
import { musicAccess } from '@/lib/music';
import { hasAccess } from '@/lib/billing';

export const dynamic = 'force-dynamic';

let page: string | null = null;

/**
 * The dashboard: the original A&L page (dashboard/index.html), with a small boot script in front of it.
 * The page talks to "google.script.run", as it did on Apps Script; the shim below sends those calls to /api/rpc.
 */
export async function GET() {
  const uid = await currentUserId();
  if (!uid) return NextResponse.redirect(`${env.appUrl}/`);
  if (!(await hasAccess(uid))) return NextResponse.redirect(`${env.appUrl}/start`);
  const [user, accs, stores, owner] = await Promise.all([
    db().from('users').select('name,email').eq('id', uid).maybeSingle(),
    db().from('gmail_accounts').select('import_done,last_error').eq('user_id', uid),
    storesOf(uid),
    musicAccess(uid),
  ]);
  if (!user.data) return NextResponse.redirect(`${env.appUrl}/`);
  if (!accs.data?.length) return NextResponse.redirect(`${env.appUrl}/settings`);

  if (!page) page = await readFile(path.join(process.cwd(), 'dashboard', 'index.html'), 'utf8');
  const first = (user.data.name || user.data.email).split(/[\s@]/)[0];
  const boot = {
    key: 'session', role: 'full', web: true, stores,
    // the site owner runs the shops with a partner ("My share" = half); other sellers see their whole profit
    partners: owner.allowed ? 2 : 1,
    name: first.replace(/[<>&"']/g, ''),
    importing: accs.data.some((a) => !a.import_done),
    reconnect: accs.data.some((a) => a.last_error === 'reconnect'),
  };
  const html = page.replace('<script>/*__AL_BOOT__*/</script>', `<script>${bootScript(boot)}</script>${extras(boot)}`);
  return new NextResponse(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

function bootScript(boot: object) {
  return `window.AL_BOOT=${JSON.stringify(boot).replace(/</g, '\\u003c')};
(function(){
function call(n,args,s,f){fetch('/api/rpc',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({fn:n,args:args})})
 .then(function(r){if(r.status==401){location.href='/';throw new Error('Signed out')}if(r.status==402){location.href='/start';throw new Error('Plan ended')}return r.json()})
 .then(function(d){if(d.error)throw new Error(d.error);s&&s(d.result)}).catch(function(e){f&&f(e)})}
function R(s,f){return new Proxy({},{get:function(t,n){
 if(n==='withSuccessHandler')return function(x){return R(x,f)};
 if(n==='withFailureHandler')return function(x){return R(s,x)};
 return function(){call(n,[].slice.call(arguments),s,f)}}})}
window.google={script:{run:R()}};
})();`;
}

/** First import screen, and a small settings button. */
function extras(boot: { importing: boolean; reconnect: boolean }) {
  const gear = `<a href="/settings" title="Settings" style="position:fixed;right:10px;bottom:10px;z-index:9999;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:rgba(11,12,44,.7);border:1px solid rgba(242,217,138,.35);color:#f2d98a;text-decoration:none;font:16px sans-serif;opacity:.6">&#9881;</a>`;
  const warn = boot.reconnect
    ? `<a href="/settings" style="position:fixed;left:50%;transform:translateX(-50%);top:8px;z-index:9999;background:#f2d98a;color:#0b0c2c;padding:8px 14px;border-radius:10px;font:600 13px sans-serif;text-decoration:none">Gmail access expired. Tap to reconnect.</a>`
    : '';
  if (!boot.importing) return gear + warn;
  return gear + warn + `<div id="alImp" style="position:fixed;inset:0;z-index:10000;background:#0b0c2c;color:#dfe3ff;display:grid;place-items:center;font:16px Sora,system-ui,sans-serif;text-align:center;padding:16px">
<div><div style="font-size:26px;color:#f2d98a;margin-bottom:10px">Reading your Etsy history…</div>
<div id="alImpN" style="opacity:.8">Looking through your Gmail for Etsy sales. This takes about a minute the first time.</div></div></div>
<script>(function(){var n=0;function go(){fetch('/api/sync',{method:'POST',credentials:'same-origin'}).then(function(r){return r.json()}).then(function(d){
document.getElementById('alImpN').textContent=(d.orders||0)+' orders found so far…';
if(d.more&&n++<40)go();else location.reload()}).catch(function(){setTimeout(go,3000)})}go()})();</script>`;
}
