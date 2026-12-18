'use client';
import { useEffect, useState } from 'react';

type PWA = {
  ios: boolean; android: boolean; standalone: boolean; pushSupported: boolean;
  canPrompt(): boolean; prompt(): Promise<boolean>;
  pushState(): Promise<'unsupported' | 'needs-install' | 'denied' | 'on' | 'off'>;
  enablePush(): Promise<unknown>; disablePush(): Promise<unknown>; testPush(): Promise<{ ok: boolean; sent: number }>;
};
declare global { interface Window { alPWA?: PWA } }

type Dev = 'ios' | 'android' | 'desktop';
type Lang = 'en' | 'he';

const T = {
  en: {
    title: 'Get A&L on your phone',
    sub: 'Install A&L like an app: its own icon on your Home Screen, full screen with no browser bars, and an alert on your phone for every new sale, buyer message, case and payout.',
    inApp: 'You are using the A&L app. Nice.',
    tabs: { ios: 'iPhone / iPad', android: 'Android', desktop: 'Computer' } as Record<Dev, string>,
    ios: [
      <>Open <b>this page in Safari</b> (Chrome on iPhone works too: use its Share button).</>,
      <>Tap the <b>Share</b> button <Share />. On iOS 26, tap <b>⋯</b> at the bottom first, then <b>Share</b>.</>,
      <>Scroll down and tap <b>Add to Home Screen</b>.</>,
      <>Leave <b>Open as Web App</b> switched on, then tap <b>Add</b>.</>,
      <>Open <b>A&amp;L</b> from your Home Screen and sign in with Google once.</>,
    ],
    androidBtn: 'Install A&L',
    android: [
      <>Open this page in <b>Chrome</b>.</>,
      <>Tap <b>Install A&amp;L</b> above, or the menu <b>⋮</b> then <b>Install app</b> (or <b>Add to Home screen</b>).</>,
      <>Tap <b>Install</b>. A&amp;L appears with your other apps.</>,
    ],
    desktop: [
      <><b>Chrome or Edge:</b> click the install icon at the right end of the address bar, or the menu <b>⋮</b> then <b>Cast, save and share</b> then <b>Install page as app</b>.</>,
      <><b>Safari on Mac:</b> menu <b>File</b> then <b>Add to Dock</b>.</>,
      <>A&amp;L opens in its own window. Great on a TV or a second screen.</>,
    ],
    alertsH: 'Alerts',
    alertsP: 'Get a notification on this device the moment a sale, a buyer message, a case or money from Etsy comes in.',
    on: 'Turn on alerts', off: 'Turn off', test: 'Send a test alert', busy: 'One moment…',
    st: {
      on: 'Alerts are on for this device.',
      off: 'Alerts are off on this device.',
      denied: 'Alerts are blocked. Allow notifications for A&L in your phone or browser settings, then come back.',
      'needs-install': 'On iPhone, alerts work only in the installed app (iOS 16.4 or newer). Add A&L to your Home Screen first, then open this page from the app.',
      unsupported: 'This browser cannot show alerts. Try Chrome, Edge, Firefox or Safari.',
    } as Record<string, string>,
    sent: 'Sent. It should arrive in a few seconds.',
    notSent: 'Nothing was sent. Turn alerts on first.',
    signIn: 'Sign in to your dashboard first, then come back to this page.',
    tip: 'Each alert arrives a few minutes after the sale, even when the app is closed.',
  },
  he: {
    title: 'A&L בטלפון שלכם',
    sub: 'מתקינים את A&L כמו אפליקציה: אייקון משלה במסך הבית, מסך מלא בלי שורת הדפדפן, והתראה בטלפון על כל מכירה חדשה, הודעה מלקוח, קייס וכסף שנכנס.',
    inApp: 'אתם באפליקציית A&L. מעולה.',
    tabs: { ios: 'אייפון / אייפד', android: 'אנדרואיד', desktop: 'מחשב' } as Record<Dev, string>,
    ios: [
      <>פותחים את <b>הדף הזה בספארי</b> (גם כרום באייפון עובד, דרך כפתור השיתוף שלו).</>,
      <>לוחצים על כפתור <b>השיתוף</b> <Share />. ב־iOS 26 לוחצים קודם על <b>⋯</b> למטה, ואז <b>שיתוף</b>.</>,
      <>גוללים למטה ולוחצים <b>הוסף למסך הבית</b>.</>,
      <>משאירים את <b>פתח כאפליקציית רשת</b> דלוק, ולוחצים <b>הוסף</b>.</>,
      <>פותחים את <b>A&amp;L</b> ממסך הבית ומתחברים עם גוגל פעם אחת.</>,
    ],
    androidBtn: 'התקנת A&L',
    android: [
      <>פותחים את הדף הזה ב<b>כרום</b>.</>,
      <>לוחצים <b>התקנת A&amp;L</b> למעלה, או בתפריט <b>⋮</b> על <b>התקנת אפליקציה</b> (או <b>הוספה למסך הבית</b>).</>,
      <>לוחצים <b>התקנה</b>. A&amp;L מופיעה עם שאר האפליקציות.</>,
    ],
    desktop: [
      <><b>כרום או אדג׳:</b> לוחצים על אייקון ההתקנה בקצה שורת הכתובת, או בתפריט <b>⋮</b> על <b>העברה, שמירה ושיתוף</b> ואז <b>התקנת הדף כאפליקציה</b>.</>,
      <><b>ספארי במק:</b> תפריט <b>קובץ</b> ואז <b>הוסף ל־Dock</b>.</>,
      <>A&amp;L נפתחת בחלון משלה. מושלם לטלוויזיה או למסך שני.</>,
    ],
    alertsH: 'התראות',
    alertsP: 'מקבלים התראה במכשיר הזה ברגע שנכנסת מכירה, הודעה מלקוח, קייס או כסף מ־Etsy.',
    on: 'הפעלת התראות', off: 'כיבוי', test: 'שליחת התראת בדיקה', busy: 'רגע…',
    st: {
      on: 'ההתראות פועלות במכשיר הזה.',
      off: 'ההתראות כבויות במכשיר הזה.',
      denied: 'ההתראות חסומות. אפשרו התראות ל־A&L בהגדרות הטלפון או הדפדפן, וחזרו לכאן.',
      'needs-install': 'באייפון התראות עובדות רק באפליקציה המותקנת (iOS 16.4 ומעלה). הוסיפו קודם את A&L למסך הבית ופתחו את הדף הזה מתוך האפליקציה.',
      unsupported: 'הדפדפן הזה לא יכול להציג התראות. נסו כרום, אדג׳, פיירפוקס או ספארי.',
    } as Record<string, string>,
    sent: 'נשלח. ההתראה תגיע תוך כמה שניות.',
    notSent: 'לא נשלח כלום. הפעילו קודם את ההתראות.',
    signIn: 'התחברו קודם ללוח הבקרה, ואז חזרו לדף הזה.',
    tip: 'כל התראה מגיעה כמה דקות אחרי המכירה, גם כשהאפליקציה סגורה.',
  },
};

function Share() {
  return (
    <svg width="16" height="18" viewBox="0 0 16 20" style={{ verticalAlign: '-3px', margin: '0 2px' }} aria-label="Share">
      <path d="M8 1v12M4 5l4-4 4 4" fill="none" stroke="#f2d98a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 8H2.5v10.5h11V8H11" fill="none" stroke="#f2d98a" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

export function InstallGuide() {
  const [lang, setLang] = useState<Lang>('en');
  const [dev, setDev] = useState<Dev>('ios');
  const [inApp, setInApp] = useState(false);
  const [canPrompt, setCanPrompt] = useState(false);
  const [state, setState] = useState<string>('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const t = T[lang];

  useEffect(() => {
    let saved = null;
    try { saved = localStorage.getItem('al_lang'); } catch { /* private mode */ }
    if (saved === 'he' || (!saved && /^he|^iw/i.test(navigator.language))) setLang('he');
    const ua = navigator.userAgent;
    const ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    setDev(ios ? 'ios' : /android/i.test(ua) ? 'android' : 'desktop');
    let tries = 0;
    const wait = setInterval(() => {
      const p = window.alPWA;
      if (!p && tries++ < 40) return;
      clearInterval(wait);
      if (!p) { setState('unsupported'); return; }
      setInApp(p.standalone);
      setCanPrompt(p.canPrompt());
      p.pushState().then(setState).catch(() => setState('unsupported'));
    }, 100);
    const onInst = () => setCanPrompt(!!window.alPWA?.canPrompt());
    document.addEventListener('al-installable', onInst);
    return () => { clearInterval(wait); document.removeEventListener('al-installable', onInst); };
  }, []);

  const run = (f: () => Promise<unknown>, after?: string) => {
    const p = window.alPWA;
    if (!p) return;
    setBusy(true); setMsg('');
    f().then(() => { if (after) setMsg(after); return p.pushState().then(setState); })
      .catch((e: Error) => setMsg(/sign in/i.test(e.message) ? t.signIn : e.message))
      .finally(() => setBusy(false));
  };

  const steps = dev === 'ios' ? t.ios : dev === 'android' ? t.android : t.desktop;
  return (
    <div className="doc inst" dir={lang === 'he' ? 'rtl' : 'ltr'} style={{ paddingTop: 0 }}>
      <div className="inst-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192-c.png" alt="A&L app icon" width={84} height={84} />
        <div>
          <h1>{t.title}</h1>
          <p>{inApp ? t.inApp : t.sub}</p>
        </div>
      </div>
      <p className="inst-lang">
        <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>English</button>
        <button className={lang === 'he' ? 'on' : ''} onClick={() => setLang('he')}>עברית</button>
      </p>

      {!inApp && (
        <>
          <div className="inst-tabs" role="tablist">
            {(['ios', 'android', 'desktop'] as Dev[]).map((d) => (
              <button key={d} role="tab" aria-selected={dev === d} className={dev === d ? 'on' : ''} onClick={() => setDev(d)}>{t.tabs[d]}</button>
            ))}
          </div>
          {canPrompt && dev !== 'ios' && (
            <p><button className="btn" onClick={() => window.alPWA?.prompt().then((ok) => ok && setCanPrompt(false))}>{t.androidBtn}</button></p>
          )}
          <ol className="steps inst-steps">
            {steps.map((s, i) => <li key={i}><span>{s}</span></li>)}
          </ol>
        </>
      )}

      <h2>{t.alertsH}</h2>
      <p style={{ color: 'var(--mute)' }}>{t.alertsP}</p>
      {state && <p className="inst-state">{t.st[state] || ''}</p>}
      <p style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {state === 'off' && <button className="btn" disabled={busy} onClick={() => run(() => window.alPWA!.enablePush())}>{busy ? t.busy : t.on}</button>}
        {state === 'on' && (
          <>
            <button className="btn" disabled={busy} onClick={() => run(() => window.alPWA!.testPush().then((r) => { if (!r.ok) throw new Error(t.notSent); }), t.sent)}>{busy ? t.busy : t.test}</button>
            <button className="btn ghost" disabled={busy} onClick={() => run(() => window.alPWA!.disablePush())}>{t.off}</button>
          </>
        )}
      </p>
      {msg && <div className="okmsg">{msg}</div>}
      <p className="note">{t.tip}</p>
    </div>
  );
}
