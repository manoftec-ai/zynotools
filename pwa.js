/* ZYNO PWA install prompt — per-tool, lightweight, not irritating.
   Tool pages carry their own manifest (start_url = that tool), so installing
   from a tool page puts that tool's icon on the home screen; homepage installs ZYNO.

   Why not rely on beforeinstallprompt alone: Chrome fires it only when its
   own engagement/installability heuristics pass, and often not again on the
   next tool page — so the banner appeared on one tool and nowhere else.
   Instead we show our own small banner on the home page and every tool page:
   if Chrome gives us the native prompt, "Add" triggers it; otherwise "Add"
   shows the manual browser-menu steps for that exact tool.

   Frequency rules (anti-irritation, session-scoped):
   - Cancelling (✕, or declining the native prompt) silences ONLY that tool
     for the rest of this session. Other tools can still show their banner.
   - A return visit (new session) is eligible again, even if cancelled before.
   - Using a tool (main action button / file picked) re-offers the prompt
     once per session, even if it was cancelled earlier in that session.
   - Hard cap: at most 2 banner shows per session across the whole site.
   - Ignoring it auto-hides after 20s.
   - Never on guide/about/privacy/account/signup pages, never when installed
     or already running standalone, mobile/touch devices only (desktop only
     if Chrome itself offers the native prompt). */
(function () {
  'use strict';
  if ('serviceWorker' in navigator) {
    var reg = function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); };
    if (document.readyState === 'complete') setTimeout(reg, 800);
    else addEventListener('load', function () { setTimeout(reg, 800); });
  }
  var standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (standalone) return;
  var TOOLS = {
    '2fa': '2FA Authenticator', 'whatsapp': 'WhatsApp Link', 'qr': 'QR Generator',
    'qr-scanner': 'QR Scanner', 'pdf': 'PDF Tools', 'word-counter': 'Word Counter',
    'image-compressor': 'Image Compressor', 'password-generator': 'Password Generator',
    'json-formatter': 'JSON Formatter', 'form-photo': 'Form Photo',
    'whatsapp-sticker': 'WhatsApp Sticker', 'exif-remover': 'EXIF Remover',
    'screenshot-redactor': 'Screenshot Redactor', 'facebook-post-designer': 'Fancy Text',
    'notebook': 'Notebook'
  };
  var seg = location.pathname.split('/').filter(Boolean);
  var slug = (seg.length === 1 && TOOLS[seg[0]]) ? seg[0] : null;
  var isHome = seg.length === 0;
  if (!slug && !isHome) return; /* home + tool pages only */
  var label = slug ? TOOLS[slug] : 'ZYNO';
  var pageId = slug || 'site';
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  if (lsGet('zyno.pwa.installed.' + pageId)) return;
  /* Session state only: a return visit (new tab/session) starts fresh, so a
     previous cancel never blocks the prompt on a later visit.
     {shows:n, shown:{page:1}, cancelled:{page:1}, useShown:0|1} */
  function sess() {
    var c = null;
    try { c = JSON.parse(sessionStorage.getItem('zyno.pwa.session') || 'null'); } catch (e) {}
    if (!c || typeof c.shows !== 'number') c = { shows: 0, shown: {}, cancelled: {}, useShown: 0 };
    c.shown = c.shown || {}; c.cancelled = c.cancelled || {};
    return c;
  }
  function saveSess(c) { try { sessionStorage.setItem('zyno.pwa.session', JSON.stringify(c)); } catch (e) {} }
  var SESSION_CAP = 2;

  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  var isSafari = isIOS && /safari/i.test(navigator.userAgent) && !/crios|fxios|edgios/i.test(navigator.userAgent);
  var touchLike = isIOS || /android/i.test(navigator.userAgent) ||
    (window.matchMedia && matchMedia('(pointer: coarse)').matches) ||
    ('ontouchstart' in window && Math.min(screen.width, screen.height) <= 820);

  var deferred = null, shown = false, timer = null, hideTimer = null;

  function removeBox() { var el = document.getElementById('zynoPwa'); if (el) el.remove(); }
  function dismiss() {
    /* Silence THIS tool/home for this session only; a return visit or using
       the tool can offer it again (within the session cap). */
    var c = sess(); c.cancelled[pageId] = 1; saveSess(c);
    removeBox();
  }
  function show(reason) {
    if (document.getElementById('zynoPwa')) return;
    var c = sess();
    if (c.shows >= SESSION_CAP) return;
    if (reason === 'use') {
      if (c.useShown) return; /* one after-use offer per session */
      c.useShown = 1;
    } else {
      /* Arrival offer: once per page per session, not if cancelled here. */
      if (c.shown[pageId] || c.cancelled[pageId]) return;
    }
    shown = true;
    c.shows += 1; c.shown[pageId] = 1; saveSess(c);
    var css = document.createElement('style');
    css.textContent = '#zynoPwa{position:fixed;left:12px;right:12px;bottom:78px;z-index:9998;max-width:430px;margin:0 auto;background:#fff;border:1px solid #dbe4f0;border-radius:16px;box-shadow:0 14px 40px rgba(15,23,42,.22);padding:13px 14px;display:flex;gap:11px;align-items:center;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#0f172a;animation:zpUp .35s ease}' +
      '@keyframes zpUp{from{transform:translateY(14px);opacity:0}to{transform:none;opacity:1}}' +
      '#zynoPwa .zm{flex:0 0 42px;width:42px;height:42px;border-radius:11px;display:grid;place-items:center;color:#fff;font-weight:900;font-size:20px;background:linear-gradient(135deg,#2563eb,#7c3aed 55%,#16a34a)}' +
      '#zynoPwa b{font-size:14.5px;display:block;line-height:1.25}#zynoPwa span{font-size:12.5px;color:#64748b;line-height:1.35;display:block;margin-top:2px}' +
      '#zynoPwa .zb{flex:1;min-width:0}#zynoPwa button{font:inherit;cursor:pointer;border-radius:99px}' +
      '#zynoPwa .za{background:linear-gradient(135deg,#2563eb,#16a34a);color:#fff;border:0;font-weight:750;font-size:13.5px;padding:9px 14px;white-space:nowrap}' +
      '#zynoPwa .zx{background:none;border:0;color:#94a3b8;font-size:17px;padding:4px 2px;line-height:1;align-self:flex-start}';
    document.head.appendChild(css);
    var box = document.createElement('div');
    box.id = 'zynoPwa'; box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Add ' + label + ' to home screen');
    var sub = isSafari
      ? 'Tap Share, then “Add to Home Screen” — open it in one tap.'
      : 'One tap from your home screen. Free, no sign-up.';
    box.innerHTML = '<div class="zm">Z</div><div class="zb"><b>Add ' + label + ' to home screen</b><span>' + sub + '</span></div>' +
      (isSafari ? '' : '<button class="za" type="button">Add</button>') +
      '<button class="zx" type="button" aria-label="Not now">✕</button>';
    document.body.appendChild(box);
    /* Ignored = auto-hide after 20s (session cap still applies). */
    hideTimer = setTimeout(removeBox, 20000);
    box.querySelector('.zx').addEventListener('click', function () { clearTimeout(hideTimer); dismiss(); });
    var add = box.querySelector('.za');
    if (add) add.addEventListener('click', function () {
      clearTimeout(hideTimer);
      if (deferred) {
        deferred.prompt();
        deferred.userChoice.then(function (r) {
          if (r && r.outcome === 'accepted') {
            lsSet('zyno.pwa.installed.' + pageId, '1');
            removeBox();
          } else dismiss();
          deferred = null;
        }).catch(dismiss);
      } else {
        /* Chrome did not offer the native prompt on this tool — manual steps
           still add THIS tool (its own manifest/title are on this page). */
        var span = box.querySelector('span');
        span.textContent = 'Tap your browser menu (⋮), then “Add to Home screen” or “Install app”.';
        add.textContent = 'Got it';
        add.onclick = dismiss;
      }
    });
  }
  function schedule(ms) {
    if (timer) return;
    timer = setTimeout(function () { timer = null; show('arrival'); }, ms);
  }
  addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    schedule(1200); /* native prompt ready — Add will trigger it directly */
  });
  /* After tool use: offer again even if cancelled before, once per session.
     A main-area action button or a picked file counts as using the tool. */
  if (slug && touchLike) {
    var useTimer = null;
    var onUse = function () {
      if (useTimer || document.getElementById('zynoPwa')) return;
      useTimer = setTimeout(function () { useTimer = null; show('use'); }, 1800);
    };
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('button,a[download]') : null;
      if (!t || !t.closest('main')) return;
      if (t.closest('#zynoPwa,header,nav,footer')) return;
      var card = t.closest('[class*="signup"],[id*="signup"]');
      if (card) return;
      onUse();
    }, true);
    document.addEventListener('change', function (e) {
      if (e.target && e.target.type === 'file' && e.target.files && e.target.files.length) onUse();
    }, true);
  }
  addEventListener('appinstalled', function () {
    lsSet('zyno.pwa.installed.' + pageId, '1');
    removeBox();
  });
  /* Every tool page gets its own chance, even when Chrome stays silent. */
  if (touchLike) schedule(3000);
})();
