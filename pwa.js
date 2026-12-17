/* ZYNO PWA install prompt — lightweight, dismiss remembered 14 days.
   Tool pages carry their own manifest (start_url = that tool), so installing
   from a tool page puts that tool's icon on the home screen; homepage installs ZYNO. */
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
  var label = slug ? TOOLS[slug] : 'ZYNO';
  var key = 'zyno.pwa.dismiss.' + (slug || 'site');
  try {
    var dismissed = +localStorage.getItem(key) || 0;
    if (Date.now() - dismissed < 14 * 24 * 3600 * 1000) return;
    if (localStorage.getItem('zyno.pwa.installed.' + (slug || 'site'))) return;
  } catch (e) {}
  var deferred = null, shown = false;
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  var isSafari = isIOS && /safari/i.test(navigator.userAgent) && !/crios|fxios|edgios/i.test(navigator.userAgent);

  function dismiss() {
    try { localStorage.setItem(key, String(Date.now())); } catch (e) {}
    var el = document.getElementById('zynoPwa'); if (el) el.remove();
  }
  function show(mode) {
    if (shown || document.getElementById('zynoPwa')) return; shown = true;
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
    var sub = mode === 'ios'
      ? 'Tap Share, then “Add to Home Screen” — open it in one tap.'
      : 'One tap from your home screen. Free, no sign-up.';
    box.innerHTML = '<div class="zm">Z</div><div class="zb"><b>Add ' + label + ' to home screen</b><span>' + sub + '</span></div>' +
      (mode === 'ios' ? '' : '<button class="za" type="button">Add</button>') +
      '<button class="zx" type="button" aria-label="Not now">✕</button>';
    document.body.appendChild(box);
    box.querySelector('.zx').addEventListener('click', dismiss);
    var add = box.querySelector('.za');
    if (add) add.addEventListener('click', function () {
      if (!deferred) { dismiss(); return; }
      deferred.prompt();
      deferred.userChoice.then(function (r) {
        if (r && r.outcome === 'accepted') {
          try { localStorage.setItem('zyno.pwa.installed.' + (slug || 'site'), '1'); } catch (e) {}
          var el = document.getElementById('zynoPwa'); if (el) el.remove();
        } else dismiss();
        deferred = null;
      }).catch(dismiss);
    });
  }
  addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    setTimeout(function () { show('prompt'); }, 2500);
  });
  addEventListener('appinstalled', function () {
    try { localStorage.setItem('zyno.pwa.installed.' + (slug || 'site'), '1'); } catch (e) {}
    var el = document.getElementById('zynoPwa'); if (el) el.remove();
  });
  if (isSafari) setTimeout(function () { show('ios'); }, 3500);
})();
