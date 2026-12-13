/* A&L app helper: installs the service worker, keeps sale alerts in sync,
   and shows one small, dismissible hint on the dashboard ("Get the app" / "Turn on sale alerts"). */
(function () {
  var nav = navigator, W = window;
  var ua = nav.userAgent || '';
  var ios = /iphone|ipad|ipod/i.test(ua) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
  var android = /android/i.test(ua);
  var standalone = (W.matchMedia && W.matchMedia('(display-mode: standalone)').matches) || nav.standalone === true;
  var pushOk = 'serviceWorker' in nav && 'PushManager' in W && 'Notification' in W;
  var deferred = null, reg = null;
  var LS = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };

  if (standalone) document.documentElement.classList.add('al-standalone');

  W.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    document.dispatchEvent(new Event('al-installable'));
  });
  W.addEventListener('appinstalled', function () { deferred = null; LS('al_pwa_installed', '1'); });

  function b64(s) {
    var p = '='.repeat((4 - (s.length % 4)) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/'));
    var a = new Uint8Array(r.length);
    for (var i = 0; i < r.length; i++) a[i] = r.charCodeAt(i);
    return a;
  }
  function post(body) {
    return fetch('/api/push', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error || 'Failed'); return d; }); });
  }
  function ready() { return reg ? Promise.resolve(reg) : nav.serviceWorker.ready.then(function (r) { reg = r; return r; }); }
  function sameKey(sub, key) {
    try {
      var a = new Uint8Array(sub.options.applicationServerKey), b = b64(key);
      if (a.length !== b.length) return false;
      for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
      return true;
    } catch (e) { return true; }
  }

  var api = W.alPWA = {
    ios: ios, android: android, standalone: standalone, pushSupported: pushOk,
    canPrompt: function () { return !!deferred; },
    prompt: function () {
      if (!deferred) return Promise.resolve(false);
      var d = deferred; deferred = null;
      d.prompt();
      return d.userChoice.then(function (c) { return c && c.outcome === 'accepted'; });
    },
    /** 'unsupported' | 'needs-install' (iPhone in Safari) | 'denied' | 'on' | 'off' */
    pushState: function () {
      if (!pushOk) return Promise.resolve(ios && !standalone ? 'needs-install' : 'unsupported');
      if (Notification.permission === 'denied') return Promise.resolve('denied');
      return ready().then(function (r) { return r.pushManager.getSubscription(); }).then(function (s) { return s && Notification.permission === 'granted' ? 'on' : 'off'; });
    },
    /** Must be called from a tap (iPhone asks for permission only then). */
    enablePush: function () {
      if (!pushOk) return Promise.reject(new Error(ios ? 'Add A&L to your Home Screen first, then open it from there.' : 'This browser cannot show alerts.'));
      return Notification.requestPermission().then(function (p) {
        if (p !== 'granted') throw new Error('Alerts were not allowed. You can allow them in your phone settings.');
        return Promise.all([ready(), fetch('/api/push').then(function (r) { return r.json(); })]);
      }).then(function (x) {
        var r = x[0], key = x[1].publicKey;
        return r.pushManager.getSubscription().then(function (old) {
          if (old && !sameKey(old, key)) return old.unsubscribe().then(function () { return null; });
          return old;
        }).then(function (s) { return s || r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) }); });
      }).then(function (sub) { return post({ action: 'subscribe', sub: sub.toJSON() }); });
    },
    disablePush: function () {
      return ready().then(function (r) { return r.pushManager.getSubscription(); }).then(function (s) {
        if (!s) return;
        var ep = s.endpoint;
        return s.unsubscribe().then(function () { return post({ action: 'unsubscribe', endpoint: ep }); });
      });
    },
    testPush: function () { return post({ action: 'test' }); },
  };

  if (!('serviceWorker' in nav)) return;
  function start() {
    nav.serviceWorker.register('/sw.js', { scope: '/' }).then(function (r) {
      reg = r;
      // Keep this device's alert subscription saved on the server (and renewed if the server key changed).
      if (pushOk && Notification.permission === 'granted' && location.pathname === '/app') {
        api.enablePush().catch(function () {});
      }
    }).catch(function () {});
    if (location.pathname === '/app') setTimeout(hint, 15000);
  }
  if (document.readyState === 'complete') start(); else W.addEventListener('load', start);

  // ===== One small hint on the dashboard, phones only =====
  function hint() {
    var he = W.AL_LANG === 'he';
    var mobile = ios || android || (W.matchMedia && W.matchMedia('(pointer:coarse)').matches);
    var T = he
      ? { app: 'התקינו את A&L כאפליקציה', alerts: 'הפעילו התראות על מכירות', on: 'ההתראות פועלות ✓' }
      : { app: 'Get the A&L app', alerts: 'Turn on sale alerts', on: 'Sale alerts are on ✓' };
    if (!standalone) {
      if (!mobile || LS('al_hint_app') || LS('al_pwa_installed')) return;
      show(T.app, 'al_hint_app', function () { location.href = '/install'; });
      return;
    }
    if (!pushOk || LS('al_hint_push')) return;
    api.pushState().then(function (s) {
      if (s !== 'off') return;
      show(T.alerts, 'al_hint_push', function (el) {
        api.enablePush().then(function () { el.firstChild.textContent = T.on; setTimeout(function () { el.remove(); }, 2500); LS('al_hint_push', '1'); })
          .catch(function (e) { el.firstChild.textContent = e.message; setTimeout(function () { el.remove(); }, 5000); });
      });
    });
  }
  function show(text, key, go) {
    if (document.getElementById('alHint')) return;
    var el = document.createElement('div');
    el.id = 'alHint';
    el.setAttribute('style', 'position:fixed;left:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));z-index:9998;display:flex;align-items:center;gap:2px;max-width:calc(100% - 70px);background:rgba(11,12,44,.86);border:1px solid rgba(242,217,138,.45);border-radius:999px;box-shadow:0 8px 30px rgba(0,0,0,.45);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);font:600 13px Sora,system-ui,sans-serif;color:#f2d98a;opacity:0;transform:translateY(8px);transition:opacity .4s,transform .4s');
    var b = document.createElement('button');
    b.textContent = text;
    b.setAttribute('style', 'all:unset;cursor:pointer;padding:9px 4px 9px 14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis');
    b.onclick = function () { go(el); };
    var x = document.createElement('button');
    x.setAttribute('aria-label', 'Close');
    x.textContent = '×';
    x.setAttribute('style', 'all:unset;cursor:pointer;padding:6px 12px 6px 8px;font-size:18px;color:#a3a8d6');
    x.onclick = function () { LS(key, '1'); el.remove(); };
    el.appendChild(b); el.appendChild(x);
    document.body.appendChild(el);
    requestAnimationFrame(function () { el.style.opacity = '1'; el.style.transform = 'none'; });
  }
})();
