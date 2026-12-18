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
  const [user, accs, stores, owner] = await Promise.all([
    db().from('users').select('*').eq('id', uid).maybeSingle(),
    db().from('gmail_accounts').select('import_done,last_error').eq('user_id', uid),
    storesOf(uid),
    musicAccess(uid),
  ]);
  if (!user.data) return NextResponse.redirect(`${env.appUrl}/`);
  // first visit: alone or with partners? (only once the partners column exists, see supabase/partners.sql)
  if ('partners' in user.data && user.data.partners == null) return NextResponse.redirect(`${env.appUrl}/welcome`);
  if (!(await hasAccess(uid))) return NextResponse.redirect(`${env.appUrl}/start`);
  if (!accs.data?.length) return NextResponse.redirect(`${env.appUrl}/settings`);

  if (!page) page = await readFile(path.join(process.cwd(), 'dashboard', 'index.html'), 'utf8');
  const first = (user.data.name || user.data.email).split(/[\s@]/)[0];
  const boot = {
    key: 'session', role: 'full', web: true, stores,
    // alone: no "My share"; with partners: "My share" = their % of the profit
    partners: user.data.partners ?? (owner.allowed ? 2 : 1),
    share: (user.data.share_pct ?? (owner.allowed ? 50 : 100)) / 100,
    name: first.replace(/[<>&"']/g, ''),
    importing: accs.data.some((a) => !a.import_done),
    reconnect: accs.data.some((a) => a.last_error === 'reconnect'),
  };
  const html = page
    .replace(/<meta name="viewport"[^>]*>/, VIEWPORT)
    .replace('</head>', `${PWA_HEAD}</head>`)
    .replace('<script>/*__AL_BOOT__*/</script>', `<script>${bootScript(boot)}</script>${extras(boot)}`);
  return new NextResponse(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

/**
 * Phones: nothing may stick out sideways (the intro's big globe did), or the phone zooms the page out and back, which looks like everything moving.
 * Installable app (PWA): manifest, home-screen icon, full-screen mode on iPhone, service worker.
 * In the installed app a thin navy strip sits under the iPhone status bar so the clock stays readable
 * while the page scrolls. Nothing changes in a normal browser tab.
 */
const VIEWPORT = '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">';

const PWA_HEAD = `<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/icons/favicon-32-c.png" sizes="32x32">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon-c.png">
<meta name="theme-color" content="#0b0c2c">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="A&amp;L">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<style>html,body{overflow-x:hidden}@supports (overflow:clip){html,body{overflow-x:clip}}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%;touch-action:pan-x pan-y}
html.al-standalone body::before{content:"";position:fixed;left:0;right:0;top:0;height:env(safe-area-inset-top,0px);background:#0b0c2c;z-index:9997;pointer-events:none}
html.al-standalone,html.al-standalone body{overscroll-behavior-y:none}
.cards:has(#kShareC[style*="none"]){grid-template-columns:repeat(2,minmax(0,1fr))}
body.itr #alGear{display:none}
/* phones and tablets: the dashboard column is the screen's width; long lines (goal, Pace legend) were pushing it wider */
@media (max-width:1000px){.hq{grid-template-columns:minmax(0,1fr)}.hq>*{min-width:0;max-width:100%}#gC{white-space:normal}}
/* the closed Inbox drawer waited just off the right edge; on iPhone that made the page wider than the screen */
#inb:not(.on){transform:none!important;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .25s,visibility 0s .25s}
#inb.on{opacity:1;visibility:visible;animation:alInbIn .45s cubic-bezier(.2,.8,.2,1)}
@keyframes alInbIn{from{transform:translateX(105%)}to{transform:none}}
#itr .skp{bottom:calc(max(16px,3vh) + env(safe-area-inset-bottom,0px))}
@media (max-width:700px){
 #itr .t1{top:calc(9vh + env(safe-area-inset-top,0px))}
 /* intro numbers on phones: one tidy glass strip, equal columns, under the globe */
 html #itr .st{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:0;left:16px;right:16px;padding:14px 4px;
  bottom:calc(9vh + env(safe-area-inset-bottom,0px));border-radius:18px;background:linear-gradient(180deg,rgba(20,26,80,.55),rgba(8,10,34,.55));
  border:1px solid rgba(242,217,138,.22);box-shadow:0 18px 50px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.06);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
 html #itr .st div{flex:none;text-align:center;padding:0 6px;min-width:0}
 html #itr .st div+div{border-left:1px solid rgba(255,255,255,.12)}
 html #itr .st small{font-size:10px;letter-spacing:.14em;text-transform:uppercase;margin-bottom:7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 html #itr .st b{display:block;font-size:clamp(17px,5.6vw,23px);font-weight:500;overflow:hidden;text-overflow:ellipsis}
 html #itr .st div:first-child b{color:#f2d98a}
 #itr .t2{bottom:calc(14vh + env(safe-area-inset-bottom,0px))}
 header .nav{max-width:100%;overflow-x:auto;scrollbar-width:none}
 header .nav::-webkit-scrollbar{display:none}
}
@media (max-width:360px){html #itr .st small{font-size:9px;letter-spacing:.05em}}
@media (max-width:380px){header .nav button{padding-left:.55em;padding-right:.55em;font-size:12px}}</style>
<script>
// No pinch or double-tap zoom: the dashboard is built for the phone's width, and zooming broke the layout.
document.addEventListener('gesturestart',function(e){e.preventDefault()});
document.addEventListener('touchmove',function(e){if(e.touches&&e.touches.length>1)e.preventDefault()},{passive:false});
// Settings menu: keep it inside the screen on phones (it opened half off the left edge).
document.addEventListener('click',function(e){if(!e.target.closest||!e.target.closest('#setB'))return;setTimeout(function(){
 var p=document.getElementById('setP');if(!p)return;p.style.transform='';var r=p.getBoundingClientRect();if(!r.width)return;
 var dx=r.left<8?8-r.left:(r.right>innerWidth-8?innerWidth-8-r.right:0);if(dx)p.style.transform='translateX('+Math.round(dx)+'px)'},30)},true);
// Tapping a message, case or payout alert opens /app#inbox: skip the intro and open the Inbox panel.
(function(){var n=0;function go(){if(location.hash!=='#inbox')return;var b=document.getElementById('inbB'),i=document.getElementById('inb');
 if(!b||!i){if(n++<40)setTimeout(go,250);return}var s=document.querySelector('#itr .skp');if(s)s.click();
 if(!i.classList.contains('on'))b.click();history.replaceState(null,'',location.pathname+location.search)}
 document.addEventListener('DOMContentLoaded',function(){setTimeout(go,300)});addEventListener('hashchange',function(){n=0;go()})})();
</script>
<script src="/pwa.js" defer></script>`;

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

/** First import screen, the settings link and the Gmail warning. */
function extras(boot: { importing: boolean; reconnect: boolean }) {
  // "Account & Gmail" goes into the dashboard's own settings menu (a second floating gear sat on top of the content on phones).
  const gear = `<script>document.addEventListener('DOMContentLoaded',function(){var p=document.getElementById('setP');
if(p){var b=document.createElement('button');b.textContent='Account & Gmail';b.onclick=function(){location.href='/settings'};p.insertBefore(b,p.firstChild);return}
var a=document.createElement('a');a.id='alGear';a.href='/settings';a.title='Settings';a.innerHTML='&#9881;';
a.setAttribute('style','position:fixed;right:calc(10px + env(safe-area-inset-right,0px));bottom:calc(10px + env(safe-area-inset-bottom,0px));z-index:9999;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:rgba(11,12,44,.7);border:1px solid rgba(242,217,138,.35);color:#f2d98a;text-decoration:none;font:16px sans-serif;opacity:.6');
document.body.appendChild(a)});</script>`;
  const warn = boot.reconnect
    ? `<a href="/settings" style="position:fixed;left:50%;transform:translateX(-50%);top:calc(8px + env(safe-area-inset-top,0px));z-index:9999;background:#f2d98a;color:#0b0c2c;padding:8px 14px;border-radius:10px;font:600 13px sans-serif;text-decoration:none">Gmail access expired. Tap to reconnect.</a>`
    : '';
  if (!boot.importing) return gear + warn;
  return gear + warn + `<div id="alImp" style="position:fixed;inset:0;z-index:10000;background:#0b0c2c;color:#dfe3ff;display:grid;place-items:center;font:16px Sora,system-ui,sans-serif;text-align:center;padding:calc(16px + env(safe-area-inset-top,0px)) 16px calc(16px + env(safe-area-inset-bottom,0px))">
<div><div style="font-size:26px;color:#f2d98a;margin-bottom:10px">Reading your Etsy history…</div>
<div id="alImpN" style="opacity:.8">Looking through your Gmail for Etsy sales. This takes about a minute the first time.</div></div></div>
<script>(function(){var n=0;function go(){fetch('/api/sync',{method:'POST',credentials:'same-origin'}).then(function(r){return r.json()}).then(function(d){
document.getElementById('alImpN').textContent=(d.orders||0)+' orders found so far…';
if(d.more&&n++<40)go();else location.reload()}).catch(function(){setTimeout(go,3000)})}go()})();</script>`;
}
