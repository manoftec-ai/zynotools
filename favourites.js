/* Zyno Favourite Tools — menu section + floating button.
   Guests: favourites saved on this device (localStorage).
   Signed in: synced with the account `favorites` table (guest picks merge in). */
(function () {
  'use strict';
  var SUPABASE_URL = 'https://ycaoatvojojdqvtsoakz.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_-xCXUlmUsR6gViKqLl5RtQ_tepb0tiw';
  var SESSION_KEY = 'zynotools.session.v1';
  var LOCAL_KEY = 'zyno.favourites.v1';
  var TOOLS = [
    ['image-compressor', '🖼️ Image Compressor', '/image-compressor/'],
    ['image-resizer', '📐 Image Resizer', '/image-resizer/'],
    ['image-converter', '🔄 JPG/PNG/WebP Converter', '/image-converter/'],
    ['heic-to-jpg', '📱 HEIC to JPG Converter', '/heic-to-jpg/'],
    ['image-cropper', '✂️ Image Cropper', '/image-cropper/'],
    ['passport-photo', '🛂 Passport / Visa Photo Maker', '/passport-photo/'],
    ['form-photo', '🪪 Form Photo + Signature', '/form-photo/'],
    ['screenshot-redactor', '⬛ Screenshot Redactor', '/screenshot-redactor/'],
    ['exif-remover', '📍 EXIF Remover', '/exif-remover/'],
    ['whatsapp', '💬 WhatsApp Without Saving', '/whatsapp/'],
    ['whatsapp-sticker', '😀 WhatsApp Sticker Maker', '/whatsapp-sticker/'],
    ['qr', '🔳 QR Code Generator', '/qr/'],
    ['qr-scanner', '📷 QR Scanner', '/qr-scanner/'],
    ['qr-checker', '🩺 QR Checker', '/qr-checker/'],
    ['pdf', '📄 PDF Tools', '/pdf/'],
    ['packet-checker', '🗂️ Packet Checker', '/packet-checker/'],
    ['safe-to-share', '🛡️ Safe-to-Share Sanitizer', '/safe-to-share/'],
    ['secrets-scrubber', '🧹 Secrets Scrubber', '/secrets-scrubber/'],
    ['word-counter', '🔤 Word Counter', '/word-counter/'],
    ['json-formatter', '{ } JSON Formatter', '/json-formatter/'],
    ['social-size-pack', '📐 Social Size Pack', '/social-size-pack/'],
    ['facebook-post-designer', '✍️ Facebook Post Designer', '/facebook-post-designer/'],
    ['csv-checker', '🧾 CSV Import Preflight', '/csv-checker/'],
    ['batch-watermark', '💧 Batch Watermark', '/batch-watermark/'],
    ['utm-builder', '🔗 UTM Builder + QR', '/utm-builder/'],
    ['color-extractor', '🎨 Color Extractor', '/color-extractor/'],
    ['og-preview', '🃏 OG Preview + Fixer', '/og-preview/'],
    ['har-sanitizer', '🍪 HAR Sanitizer', '/har-sanitizer/'],
    ['grid-splitter', '🧩 Grid Splitter', '/grid-splitter/'],
    ['favicon-generator', '⭐ Favicon Generator', '/favicon-generator/'],
    ['image-accessibility-checker', '♿ Image Accessibility Checker', '/image-accessibility-checker/'],
    ['diff-checker', '🔀 Diff Checker', '/diff-checker/'],
    ['screenshot-beautifier', '🖼️ Screenshot Beautifier', '/screenshot-beautifier/'],
    ['notebook', '📓 Notebook', '/notebook/'],
    ['2fa', '🛡️ 2FA Authenticator', '/2fa/'],
    ['password-generator', '🔑 Password Generator', '/password-generator/']
  ];
  var bySlug = {};
  TOOLS.forEach(function (t) { bySlug[t[0]] = t; });
  var currentSlug = (location.pathname.split('/').filter(Boolean)[0] || '');
  if (!bySlug[currentSlug]) currentSlug = '';

  function loadLocal() {
    try {
      var a = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
      return Array.isArray(a) ? a.filter(function (s) { return bySlug[s]; }) : [];
    } catch (e) { return []; }
  }
  function saveLocal() {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(Array.from(favs))); } catch (e) {}
  }
  var favs = new Set(loadLocal());
  var user = null, session = null;

  function loadSession() { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; } }
  function api(path, opts, token) {
    opts = opts || {};
    var headers = { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = 'Bearer ' + token;
    return fetch(SUPABASE_URL + path, { method: opts.method || 'GET', headers: headers, body: opts.body })
      .then(function (res) {
        return res.text().then(function (t) {
          var data = null; try { data = t ? JSON.parse(t) : null; } catch (e) {}
          if (!res.ok) throw new Error((data && (data.message || data.msg)) || ('Request failed (' + res.status + ')'));
          return data;
        });
      });
  }
  function validSession() {
    var s = loadSession();
    if (!s || !s.access_token) return Promise.resolve(null);
    if (s.expires_at && s.expires_at < Math.floor(Date.now() / 1000) + 60 && s.refresh_token) {
      return api('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.refresh_token }) })
        .then(function (d) {
          if (!d || !d.access_token) return null;
          var ns = { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: d.expires_at };
          try { localStorage.setItem(SESSION_KEY, JSON.stringify(ns)); } catch (e) {}
          return ns;
        }).catch(function () { return null; });
    }
    return Promise.resolve(s);
  }
  function syncFromAccount() {
    return validSession().then(function (s) {
      if (!s) return;
      session = s;
      return api('/auth/v1/user', {}, s.access_token).then(function (u) {
        user = u; renderAuth();
        return api('/rest/v1/favorites?select=tool_slug', {}, s.access_token);
      }).then(function (rows) {
        var account = new Set((rows || []).map(function (r) { return r.tool_slug; }).filter(function (x) { return bySlug[x]; }));
        var guestOnly = Array.from(favs).filter(function (x) { return !account.has(x); });
        favs = new Set(Array.from(account).concat(guestOnly));
        saveLocal(); render();
        // merge guest picks into the account so they follow the user
        guestOnly.forEach(function (slug) {
          api('/rest/v1/favorites', { method: 'POST', body: JSON.stringify({ user_id: user.id, tool_slug: slug }) }, session.access_token).catch(function () {});
        });
      });
    }).catch(function () { renderAuth(); /* stay with local favourites */ });
  }
  function toggle(slug) {
    var adding = !favs.has(slug);
    if (adding) favs.add(slug); else favs.delete(slug);
    saveLocal(); render();
    if (user && session) {
      var p = adding
        ? api('/rest/v1/favorites', { method: 'POST', body: JSON.stringify({ user_id: user.id, tool_slug: slug }) }, session.access_token)
        : api('/rest/v1/favorites?user_id=eq.' + user.id + '&tool_slug=eq.' + encodeURIComponent(slug), { method: 'DELETE' }, session.access_token);
      p.catch(function () {
        if (adding) favs.delete(slug); else favs.add(slug);
        saveLocal(); render();
        say('Could not sync favourite — check connection and try again.');
      });
    }
  }

  /* ---- styles ---- */
  var style = document.createElement('style');
  style.textContent =
    '.menu-account a[hidden]{display:none!important}' +
    'body:has(.site-menu:not([hidden])) .fav-float{display:none}' +
    '.fav-float{position:fixed;right:16px;bottom:16px;z-index:60;width:48px;height:48px;min-width:48px;max-width:48px;min-height:48px;max-height:48px;flex:none;padding:0;margin:0;box-sizing:border-box;border:0;border-radius:50%;background:linear-gradient(135deg,#f59e0b,#f97316);color:#fff;font-size:22px;line-height:1;cursor:pointer;box-shadow:0 10px 28px rgba(249,115,22,.45);display:flex;align-items:center;justify-content:center}' +
    '.fav-panel button{min-width:0;flex:none;box-sizing:border-box}' +
    '.menu-auth-btn{display:block;width:100%;min-width:0;flex:none;box-sizing:border-box;margin-top:10px;padding:12px;border:0;border-radius:10px;background:#0f172a;color:#fff;font:inherit;font-weight:800;text-align:center;text-decoration:none;cursor:pointer}' +
    '.menu-auth-btn:hover{background:#1e293b}' +
    '.menu-auth-btn:disabled{opacity:.6;cursor:wait}' +
    '.fav-float:hover{transform:translateY(-2px)}' +
    '.fav-float:focus-visible{outline:3px solid #2563eb;outline-offset:2px}' +
    '.fav-badge{position:absolute;top:-4px;right:-4px;min-width:22px;height:22px;padding:0 5px;border-radius:999px;background:#2563eb;color:#fff;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-sizing:border-box}' +
    '.fav-panel{position:fixed;right:16px;bottom:76px;z-index:60;width:min(320px,calc(100vw - 32px));max-height:min(70dvh,560px);overflow-y:auto;background:#fff;border:1px solid #e2e8f0;border-radius:18px;box-shadow:0 22px 55px rgba(15,23,42,.25);padding:14px;box-sizing:border-box;font-family:inherit}' +
    '.fav-panel[hidden]{display:none}' +
    '.fav-panel h2{margin:0 0 4px;font-size:17px;color:#0f172a}' +
    '.fav-panel .fav-sub{margin:0 0 10px;font-size:13px;color:#64748b;line-height:1.45}' +
    '.fav-row{display:flex;align-items:center;gap:6px}' +
    '.fav-row a{flex:1;display:block;padding:11px 12px;border-radius:11px;background:#fffbeb;border:1px solid #fde68a;color:#0f172a;text-decoration:none;font-weight:700;font-size:15px}' +
    '.fav-row a:hover{background:#fef3c7}' +
    '.fav-x{border:0;background:none;color:#94a3b8;font-size:18px;cursor:pointer;padding:8px;border-radius:9px}' +
    '.fav-x:hover{color:#dc2626;background:#fef2f2}' +
    '.fav-list{display:grid;gap:8px}' +
    '.fav-empty{font-size:14px;color:#64748b;line-height:1.5;margin:4px 0}' +
    '.fav-btn{width:100%;margin-top:10px;padding:12px;border:0;border-radius:11px;background:linear-gradient(135deg,#f59e0b,#f97316);color:#fff;font-weight:800;font-size:15px;cursor:pointer;font-family:inherit}' +
    '.fav-btn.secondary{background:#fff;color:#0f172a;border:1.5px solid #cbd5e1}' +
    '.fav-manage{margin-top:10px;display:grid;gap:2px}' +
    '.fav-manage[hidden]{display:none}' +
    '.fav-manage button{display:flex;gap:8px;align-items:center;width:100%;padding:10px;border:0;border-radius:10px;background:none;color:#0f172a;font:inherit;font-size:15px;font-weight:600;text-align:left;cursor:pointer}' +
    '.fav-manage button:hover{background:#f1f5f9}' +
    '.fav-msg{font-size:13px;color:#dc2626;margin:8px 0 0;min-height:0}' +
    '.menu-fav-empty{padding:8px 10px;font-size:14px;color:#64748b;line-height:1.45}';
  document.head.appendChild(style);

  /* ---- menu auth: Log Out at the very bottom when signed in ---- */
  var authBtn = null;
  function isSignedIn() { return !!(user || (loadSession() && loadSession().access_token)); }
  function renderAuth() {
    if (!authBtn) return;
    var signedIn = isSignedIn();
    authBtn.textContent = signedIn ? 'Log Out' : 'Sign Up / Log In';
    authBtn.setAttribute('aria-label', signedIn ? 'Log Out' : 'Sign Up / Log In');
    // the bottom button is the single auth action; hide the duplicate in My Account
    var dup = document.querySelector('.menu-account a[href="/signup/"]');
    if (dup) dup.hidden = true;
  }
  function onAuthClick() {
    if (!isSignedIn()) { location.href = '/signup/'; return; }
    authBtn.disabled = true;
    authBtn.textContent = 'Logging out…';
    var s = session || loadSession();
    var done = function () {
      try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
      user = null; session = null;
      location.replace('/signup/');
    };
    if (s && s.access_token) {
      api('/auth/v1/logout', { method: 'POST' }, s.access_token).then(done, done);
    } else done();
  }

  /* ---- menu: Favourite Tools right after Home; all submenus hidden by default ---- */
  var menuList = null;
  function buildMenu() {
    var menu = document.getElementById('site-menu');
    if (!menu) return;
    menu.querySelectorAll('.submenu').forEach(function (s) { s.hidden = true; });
    menu.querySelectorAll('.submenu-btn').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    var nav = menu.querySelector('nav') || menu;
    // auth button pinned at the bottom of the menu, below My Account
    if (!document.getElementById('menu-auth-btn')) {
      authBtn = document.createElement('button');
      authBtn.type = 'button';
      authBtn.id = 'menu-auth-btn';
      authBtn.className = 'menu-auth-btn';
      authBtn.addEventListener('click', onAuthClick);
      nav.appendChild(authBtn);
    } else authBtn = document.getElementById('menu-auth-btn');
    renderAuth();
    if (document.getElementById('menu-favourites')) { menuList = document.getElementById('menu-favourites'); return; }
    var home = nav.querySelector('a[href="/"]');
    var btn = document.createElement('button');
    btn.className = 'submenu-btn menu-group-btn';
    btn.type = 'button';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'menu-favourites');
    btn.innerHTML = '⭐ Favourite Tools <span class="chev" aria-hidden="true">▾</span>';
    var sub = document.createElement('div');
    sub.className = 'submenu';
    sub.id = 'menu-favourites';
    sub.hidden = true;
    btn.addEventListener('click', function () {
      var open = sub.hidden;
      sub.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
    });
    if (home && home.nextSibling) nav.insertBefore(sub, home.nextSibling), nav.insertBefore(btn, sub);
    else nav.appendChild(btn), nav.appendChild(sub);
    menuList = sub;
  }

  /* ---- floating button + panel ---- */
  var panel, badge, listEl, manageEl, msgEl, addBtn;
  function say(t) { if (msgEl) msgEl.textContent = t || ''; }
  function buildFloat() {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fav-float';
    btn.setAttribute('aria-label', 'Favourite Tools');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'fav-panel');
    btn.innerHTML = '⭐<span class="fav-badge" hidden></span>';
    badge = btn.querySelector('.fav-badge');

    panel = document.createElement('div');
    panel.className = 'fav-panel';
    panel.id = 'fav-panel';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Favourite Tools');
    panel.innerHTML =
      '<h2>⭐ Favourite Tools</h2>' +
      '<p class="fav-sub" id="favSub"></p>' +
      '<div class="fav-list" id="favList"></div>' +
      '<button type="button" class="fav-btn" id="favAdd" hidden></button>' +
      '<button type="button" class="fav-btn secondary" id="favManageBtn" aria-expanded="false">☆ Choose favourites</button>' +
      '<div class="fav-manage" id="favManage" hidden></div>' +
      '<p class="fav-msg" id="favMsg" role="status"></p>';
    document.body.appendChild(panel);
    document.body.appendChild(btn);
    listEl = panel.querySelector('#favList');
    manageEl = panel.querySelector('#favManage');
    msgEl = panel.querySelector('#favMsg');
    addBtn = panel.querySelector('#favAdd');
    addBtn.addEventListener('click', function () { if (currentSlug) toggle(currentSlug); });
    var mb = panel.querySelector('#favManageBtn');
    mb.addEventListener('click', function () {
      var open = manageEl.hidden;
      manageEl.hidden = !open;
      mb.setAttribute('aria-expanded', String(open));
      mb.textContent = open ? 'Hide tool list' : '☆ Choose favourites';
    });
    btn.addEventListener('click', function () {
      var open = panel.hidden;
      panel.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      if (open) say('');
    });
    document.addEventListener('click', function (e) {
      if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) {
        panel.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) {
        panel.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
        btn.focus();
      }
    });
  }

  function favTools() { return TOOLS.filter(function (t) { return favs.has(t[0]); }); }
  function render() {
    var list = favTools();
    if (badge) { badge.hidden = !list.length; badge.textContent = list.length; }
    if (menuList) {
      menuList.innerHTML = '';
      if (!list.length) {
        var d = document.createElement('div');
        d.className = 'menu-fav-empty';
        d.textContent = 'No favourites yet — tap the ⭐ button to add tools here.';
        menuList.appendChild(d);
      } else {
        list.forEach(function (t) {
          var a = document.createElement('a');
          a.href = t[2];
          a.textContent = t[1];
          if (t[2] === location.pathname) a.setAttribute('aria-current', 'page');
          menuList.appendChild(a);
        });
      }
    }
    if (listEl) {
      panel.querySelector('#favSub').textContent = user
        ? 'Saved to your account — tap a tool to open it.'
        : 'Saved on this device. Sign up free to keep them on every device.';
      listEl.innerHTML = '';
      if (!list.length) {
        var p = document.createElement('p');
        p.className = 'fav-empty';
        p.textContent = 'No favourite tools yet. Choose below and they will stay one tap away.';
        listEl.appendChild(p);
      } else {
        list.forEach(function (t) {
          var row = document.createElement('div');
          row.className = 'fav-row';
          var a = document.createElement('a');
          a.href = t[2];
          a.textContent = t[1];
          var x = document.createElement('button');
          x.type = 'button';
          x.className = 'fav-x';
          x.textContent = '×';
          x.setAttribute('aria-label', 'Remove ' + t[1] + ' from favourites');
          x.addEventListener('click', function () { toggle(t[0]); });
          row.appendChild(a); row.appendChild(x);
          listEl.appendChild(row);
        });
      }
      if (currentSlug) {
        addBtn.hidden = false;
        addBtn.textContent = favs.has(currentSlug)
          ? '★ Remove this tool from favourites'
          : '⭐ Add this tool to favourites';
      } else addBtn.hidden = true;
      manageEl.innerHTML = '';
      TOOLS.forEach(function (t) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-pressed', String(favs.has(t[0])));
        b.textContent = (favs.has(t[0]) ? '⭐ ' : '☆ ') + t[1];
        b.addEventListener('click', function () { toggle(t[0]); });
        manageEl.appendChild(b);
      });
    }
  }

  function init() {
    buildMenu();
    buildFloat();
    render();
    syncFromAccount();
    window.addEventListener('storage', function (e) {
      if (e.key === LOCAL_KEY) { favs = new Set(loadLocal()); render(); }
      if (e.key === SESSION_KEY) { if (!loadSession()) { user = null; session = null; } renderAuth(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
