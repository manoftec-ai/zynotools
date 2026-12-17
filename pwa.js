/* ZYNO PWA install prompt — per-tool, lightweight, not irritating.
   Tool pages carry their own manifest (start_url = that tool), so installing
   from a tool page puts that tool's icon on the home screen; homepage installs ZYNO.

   Why not rely on beforeinstallprompt alone: Chrome fires it only when its
   own engagement/installability heuristics pass, and often not again on the
   next tool page — so the banner appeared on one tool and nowhere else.
   Instead we show our own small banner on the home page and every tool page:
   if Chrome gives us the native prompt, "Add" triggers it; otherwise "Add"
   shows the manual browser-menu steps for that exact tool.

   Frequency rules (anti-irritation):
   - Cancelling (✕, or declining the native prompt) silences ONLY that tool
     (or the home page) for 7 days. Other tools still show their banner.
   - At most 3 banner shows per day across the whole site.
   - 3 cancellations in one day pauses all banners for 3 days.
   - Ignoring it auto-hides after 20s and does not silence that tool.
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
  var key = 'zyno.pwa.dismiss.' + pageId;
  var DAY = 24 * 3600 * 1000;
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  if (lsGet('zyno.pwa.installed.' + pageId)) return;
  var dismissedAt = +lsGet(key) || 0;
  if (Date.now() - dismissedAt < 7 * DAY) return; /* this tool only */

  /* Global daily cap state: {d:'YYYY-M-D', shows:n, cancels:n, pauseUntil:ts} */
  function today() { var t = new Date(); return t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate(); }
  function cap() {
    var c = null;
    try { c = JSON.parse(lsGet('zyno.pwa.cap') || 'null'); } catch (e) {}
    if (!c || c.d !== today()) c = { d: today(), shows: 0, cancels: 0, pauseUntil: (c && c.pauseUntil) || 0 };
    return c;
  }
  function saveCap(c) { lsSet('zyno.pwa.cap', JSON.stringify(c)); }
  var c0 = cap();
  if (c0.pauseUntil && Date.now() < c0.pauseUntil) return;
  if (c0.shows >= 3) return;

  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  var isSafari = isIOS && /safari/i.test(navigator.userAgent) && !/crios|fxios|edgios/i.test(navigator.userAgent);
  var touchLike = isIOS || /android/i.test(navigator.userAgent) ||
    (window.matchMedia && matchMedia('(pointer: coarse)').matches) ||
    ('ontouchstart' in window && Math.min(screen.width, screen.height) <= 820);

  var deferred = null, shown = false, timer = null, hideTimer = null;

  function removeBox() { var el = document.getElementById('zynoPwa'); if (el) el.remove(); }
  function dismiss() {
    /* Silence THIS tool/home only for 7 days; other tools unaffected. */
    lsSet(key, String(Date.now()));
    var c = cap(); c.cancels += 1;
    if (c.cancels >= 3) c.pauseUntil = Date.now() + 3 * DAY; /* stop nagging */
    saveCap(c);
    removeBox();
  }
  function show() {
    if (shown || document.getElementById('zynoPwa')) return;
    var c = cap();
    if ((c.pauseUntil && Date.now() < c.pauseUntil) || c.shows >= 3) return;
    shown = true;
    c.shows += 1; saveCap(c);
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
    /* Ignored = auto-hide, no per-tool silence (daily show cap still applies). */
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
    if (timer || shown) return;
    timer = setTimeout(function () { timer = null; show(); }, ms);
  }
  addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    schedule(1200); /* native prompt ready — Add will trigger it directly */
  });
  addEventListener('appinstalled', function () {
    lsSet('zyno.pwa.installed.' + pageId, '1');
    removeBox();
  });
  /* Every tool page gets its own chance, even when Chrome stays silent. */
  if (touchLike) schedule(3000);
})();
