/* ZYNO PWA install prompt — per-tool, lightweight, not irritating.
   Tool pages carry their own manifest (start_url = that tool), so installing
   from a tool page puts that tool's icon on the home screen; homepage installs ZYNO.

   Why not rely on beforeinstallprompt alone: Chrome fires it only when its
   own engagement/installability heuristics pass, and often not again on the
   next tool page — so the banner appeared on one tool and nowhere else.
   Instead we show our own small banner on the home page and every tool page:
   if Chrome gives us the native prompt, "Add" triggers it; otherwise "Add"
   shows the manual browser-menu steps for that exact tool.

   Frequency rules (session-scoped, per page — NO site-wide show cap: a cap
   was why browsing to a new tool showed nothing after the first pages):
   - Every distinct tool page (and home) gets its own arrival banner once
     per session, whether or not earlier pages showed theirs and whether
     or not the visitor cancelled on a different page.
   - Cancelling (✕ "Not now", or declining the native prompt) silences
     ONLY that page: rest of this session AND a 7-day cooldown stored in
     localStorage (sessionStorage alone did not survive in-app browsers,
     so the banner kept reappearing after "Not now").
   - A return visit after the cooldown is eligible again.
   - Using a tool re-offers once per tool per session ONLY if the visitor
     has not cancelled that page (explicit "Not now" is never overridden
     in the same session/cooldown — that repeat was the irritation).
   - At most 3 arrival banners per session across pages.
   - Ignoring it auto-hides after 15s; that page is not re-offered on
     arrival again this session, but the next tool still shows.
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
    'qr-scanner': 'QR Scanner', 'qr-checker': 'QR Checker', 'pdf': 'PDF Tools', 'packet-checker': 'Packet Checker', 'safe-to-share': 'Safe-to-Share', 'secrets-scrubber': 'Secrets Scrubber', 'word-counter': 'Word Counter',
    'image-compressor': 'Image Compressor', 'password-generator': 'Password Generator',
    'json-formatter': 'JSON Formatter', 'form-photo': 'Form Photo',
    'whatsapp-sticker': 'WhatsApp Sticker', 'exif-remover': 'EXIF Remover',
    'screenshot-redactor': 'Screenshot Redactor', 'facebook-post-designer': 'Fancy Text',
    'notebook': 'Notebook', 'image-resizer': 'Image Resizer',
    'image-converter': 'Image Converter', 'heic-to-jpg': 'HEIC to JPG', 'image-cropper': 'Image Cropper',
    'passport-photo': 'Passport Photo', 'social-size-pack': 'Social Size Pack', 'csv-checker': 'CSV Checker', 'batch-watermark': 'Batch Watermark', 'utm-builder': 'UTM Builder', 'color-extractor': 'Color Extractor', 'og-preview': 'OG Preview', 'har-sanitizer': 'HAR Sanitizer', 'grid-splitter': 'Grid Splitter', 'favicon-generator': 'Favicon Generator', 'image-accessibility-checker': 'Accessibility Checker', 'diff-checker': 'Diff Checker', 'screenshot-beautifier': 'Screenshot Beautifier'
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
     previous cancel never blocks the prompt on a later visit. Key is v2 so
     state saved by the old capped logic can never block a page again.
     {shown:{page:1}, cancelled:{page:1}, useShown:{page:1}} */
  function sess() {
    var c = null;
    try { c = JSON.parse(sessionStorage.getItem('zyno.pwa.session.v2') || 'null'); } catch (e) {}
    if (!c || typeof c !== 'object') c = {};
    c.shown = c.shown || {}; c.cancelled = c.cancelled || {}; c.useShown = c.useShown || {}; c.arrivalCount = c.arrivalCount || 0;
    return c;
  }
  function saveSess(c) { try { sessionStorage.setItem('zyno.pwa.session.v2', JSON.stringify(c)); } catch (e) {} }

  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  var isSafari = isIOS && /safari/i.test(navigator.userAgent) && !/crios|fxios|edgios/i.test(navigator.userAgent);
  var touchLike = isIOS || /android/i.test(navigator.userAgent) ||
    (window.matchMedia && matchMedia('(pointer: coarse)').matches) ||
    ('ontouchstart' in window && Math.min(screen.width, screen.height) <= 820);

  var deferred = null, timer = null, hideTimer = null;

  function removeBox() { var el = document.getElementById('zynoPwa'); if (el) el.remove(); }
  var COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
  function cancelledRecently() {
    var t = parseInt(lsGet('zyno.pwa.cancelled.' + pageId) || '0', 10);
    return t > 0 && (Date.now() - t) < COOLDOWN_MS;
  }
  function dismiss() {
    /* Silence THIS tool/home: this session + 7-day localStorage cooldown.
       Other tools keep their own chance; this page is not re-offered on
       scroll, navigation back, or tool use during the cooldown. */
    var c = sess(); c.cancelled[pageId] = 1; saveSess(c);
    lsSet('zyno.pwa.cancelled.' + pageId, String(Date.now()));
    removeBox();
  }
  function show(reason) {
    if (document.getElementById('zynoPwa')) return;
    var c = sess();
    if (c.cancelled[pageId] || cancelledRecently()) return; /* "Not now" wins */
    if (reason === 'use') {
      if (c.useShown[pageId]) return; /* one after-use offer per tool per session */
      c.useShown[pageId] = 1;
    } else {
      /* Arrival: once per distinct page per session, max 3 per session. */
      if (c.shown[pageId] || c.arrivalCount >= 3) return;
      c.arrivalCount++;
    }
    c.shown[pageId] = 1; saveSess(c);
    var css = document.createElement('style');
    css.textContent = '#zynoPwa{position:fixed;left:12px;right:12px;bottom:78px;z-index:9998;max-width:430px;margin:0 auto;background:#fff;border:1px solid #dbe4f0;border-radius:16px;box-shadow:0 14px 40px rgba(15,23,42,.22);padding:13px 14px;display:flex;gap:11px;align-items:center;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#0f172a;animation:zpUp .35s ease}' +
      '@keyframes zpUp{from{transform:translateY(14px);opacity:0}to{transform:none;opacity:1}}' +
      '#zynoPwa .zm{flex:0 0 42px;width:42px;height:42px;border-radius:11px;display:grid;place-items:center;color:#fff;font-weight:900;font-size:20px;background:linear-gradient(135deg,#2563eb,#7c3aed 55%,#16a34a)}' +
      '#zynoPwa b{font-size:14.5px;display:block;line-height:1.25}#zynoPwa span{font-size:12.5px;color:#64748b;line-height:1.35;display:block;margin-top:2px}' +
      '#zynoPwa .zb{flex:1 1 auto;min-width:0}#zynoPwa .zb b,#zynoPwa .zb span{word-break:normal;overflow-wrap:normal;white-space:normal}' +
      '#zynoPwa button{font:inherit;cursor:pointer;border-radius:99px;flex:0 0 auto;min-width:0;width:auto;margin:0;display:inline-block}' +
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
    /* Ignored = auto-hide after 15s; next distinct tool still shows. */
    hideTimer = setTimeout(removeBox, 15000);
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
  /* After tool use: offer once per tool, unless cancelled (see above).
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
  if (touchLike) schedule(2000);
})();
