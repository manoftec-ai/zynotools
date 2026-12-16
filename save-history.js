/* Zyno Save / History — shared by all tools.
   Saves form settings/text to the signed-in user's account (tool_presets).
   NEVER captures password/file/secret/token fields. */
(function () {
  'use strict';
  var SUPABASE_URL = 'https://ycaoatvojojdqvtsoakz.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_-xCXUlmUsR6gViKqLl5RtQ_tepb0tiw';
  var SESSION_KEY = 'zynotools.session.v1';
  var slug = (location.pathname.split('/').filter(Boolean)[0] || 'home');
  var SENSITIVE = /password|passwd|secret|token|otp|vault|wpass|api[-_]?key|private/i;

  function loadSession() { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; } }
  function saveSession(d) {
    if (!d || !d.access_token) return null;
    var s = { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: d.expires_at || (Math.floor(Date.now() / 1000) + (d.expires_in || 3600)) };
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch (e) {}
    return s;
  }
  function api(path, opts, token) {
    opts = opts || {};
    var headers = { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = 'Bearer ' + token;
    return fetch(SUPABASE_URL + path, { method: opts.method || 'GET', headers: headers, body: opts.body })
      .then(function (res) {
        return res.text().then(function (t) {
          var data = null; try { data = t ? JSON.parse(t) : null; } catch (e) {}
          if (!res.ok) throw new Error((data && (data.message || data.msg || data.error_description)) || ('Request failed (' + res.status + ')'));
          return data;
        });
      });
  }
  function validSession() {
    var s = loadSession();
    if (!s || !s.access_token) return Promise.resolve(null);
    if (s.expires_at && s.expires_at < Math.floor(Date.now() / 1000) + 60 && s.refresh_token) {
      return api('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.refresh_token }) })
        .then(saveSession).catch(function () { return null; });
    }
    return Promise.resolve(s);
  }
  function currentUser(s) { return api('/auth/v1/user', {}, s.access_token); }

  /* ---- field capture / restore (secrets hard-excluded) ---- */
  function capturable(el) {
    if (!el.id) return false;
    var type = (el.getAttribute('type') || el.tagName).toLowerCase();
    if (type === 'password' || type === 'file' || type === 'hidden' || type === 'submit' || type === 'button') return false;
    var ident = el.id + ' ' + (el.name || '') + ' ' + (el.getAttribute('autocomplete') || '');
    if (SENSITIVE.test(ident)) return false;
    if (/^save(Name|User|Url|Vault)/.test(el.id)) return false; // password-vault form metadata
    if (el.closest('#zynoSaveBar')) return false;
    return true;
  }
  function captureFields(root) {
    var fields = {};
    root.querySelectorAll('input,textarea,select').forEach(function (el) {
      if (!capturable(el)) return;
      var type = (el.getAttribute('type') || '').toLowerCase();
      if (type === 'checkbox' || type === 'radio') fields[el.id] = !!el.checked;
      else fields[el.id] = String(el.value == null ? '' : el.value).slice(0, 20000);
    });
    return fields;
  }
  function restoreFields(fields) {
    var n = 0;
    Object.keys(fields || {}).forEach(function (id) {
      var el = document.getElementById(id);
      if (!el || !capturable(el)) return;
      var type = (el.getAttribute('type') || '').toLowerCase();
      if (type === 'checkbox' || type === 'radio') el.checked = !!fields[id];
      else el.value = fields[id];
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      n++;
    });
    return n;
  }
  function previewText(fields) {
    var vals = Object.keys(fields).map(function (k) { return fields[k]; })
      .filter(function (v) { return typeof v === 'string' && v.trim().length > 2; });
    return vals.length ? vals[0].trim().slice(0, 80) : '';
  }

  /* ---- UI ---- */
  function init() {
    var card = document.getElementById('mainBox') || document.querySelector('main .card');
    if (!card || document.getElementById('zynoSaveBar')) return;
    var bar = document.createElement('div');
    bar.id = 'zynoSaveBar';
    bar.style.cssText = 'margin-top:18px;border-top:1px dashed #cbd5e1;padding-top:14px';
    bar.innerHTML =
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
      '<button type="button" id="zynoSaveBtn" style="flex:1;min-width:130px;padding:12px;border:0;border-radius:11px;background:linear-gradient(135deg,#2563eb,#7c3aed);color:#fff;font-weight:800;font-size:15px;cursor:pointer;font-family:inherit">💾 Save</button>' +
      '<button type="button" id="zynoHistBtn" style="flex:1;min-width:130px;padding:12px;border:1.5px solid #cbd5e1;border-radius:11px;background:#fff;color:#0f172a;font-weight:800;font-size:15px;cursor:pointer;font-family:inherit">🕘 History</button></div>' +
      '<p id="zynoSaveMsg" style="font-size:13px;color:#64748b;margin:9px 0 0;line-height:1.5"></p>' +
      '<div id="zynoHistPanel" hidden style="margin-top:10px"></div>';
    card.appendChild(bar);
    var msg = bar.querySelector('#zynoSaveMsg');
    var panel = bar.querySelector('#zynoHistPanel');
    function say(text, ok) { msg.textContent = text; msg.style.color = ok ? '#15803d' : '#64748b'; }
    function needLogin() {
      msg.innerHTML = 'Sign up free to save this and see your history on any device. <a href="/signup/" style="color:#2563eb;font-weight:800">Sign up →</a>';
    }

    bar.querySelector('#zynoSaveBtn').onclick = function () {
      validSession().then(function (s) {
        if (!s) { needLogin(); return; }
        say('Saving…');
        return currentUser(s).then(function (user) {
          var fields = captureFields(card);
          var now = new Date();
          var name = (previewText(fields) || document.title.split('—')[0].trim()) +
            ' · ' + now.toLocaleDateString() + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          return api('/rest/v1/tool_presets', {
            method: 'POST',
            body: JSON.stringify({ user_id: user.id, tool_slug: slug, name: name.slice(0, 160), data: { fields: fields, url: location.pathname, title: document.title } })
          }, s.access_token);
        }).then(function () { say('✓ Saved to your account history.', true); });
      }).catch(function (e) { say('Could not save: ' + e.message); });
    };

    bar.querySelector('#zynoHistBtn').onclick = function () {
      if (!panel.hidden) { panel.hidden = true; return; }
      validSession().then(function (s) {
        if (!s) { needLogin(); return; }
        panel.hidden = false;
        panel.innerHTML = '<p style="font-size:14px;color:#64748b">Loading history…</p>';
        return api('/rest/v1/tool_presets?tool_slug=eq.' + encodeURIComponent(slug) +
          '&select=id,name,data,created_at&order=created_at.desc&limit=50', {}, s.access_token)
          .then(function (rows) { renderHistory(rows || [], s); });
      }).catch(function (e) { say('Could not load history: ' + e.message); });
    };

    function renderHistory(rows, s) {
      panel.innerHTML = '';
      if (!rows.length) {
        panel.innerHTML = '<p style="font-size:14px;color:#64748b">No saved history for this tool yet — tap 💾 Save.</p>';
        return;
      }
      rows.forEach(function (r) {
        var row = document.createElement('div');
        row.style.cssText = 'display:flex;gap:8px;align-items:center;padding:10px 0;border-bottom:1px solid #e2e8f0';
        var label = document.createElement('div');
        label.style.cssText = 'flex:1;font-size:14px;color:#334155;word-break:break-word';
        label.textContent = r.name;
        var restore = document.createElement('button');
        restore.type = 'button'; restore.textContent = 'Restore';
        restore.style.cssText = 'padding:8px 12px;border:0;border-radius:9px;background:#16a34a;color:#fff;font-weight:750;cursor:pointer;font-family:inherit';
        restore.onclick = function () {
          var n = restoreFields(r.data && r.data.fields);
          say(n ? '✓ Restored ' + n + ' field(s) from history.' : 'Nothing restorable in that entry.', !!n);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        };
        var del = document.createElement('button');
        del.type = 'button'; del.textContent = '🗑';
        del.setAttribute('aria-label', 'Delete history entry');
        del.style.cssText = 'padding:8px 10px;border:1.5px solid #fecaca;border-radius:9px;background:#fff;cursor:pointer;font-family:inherit';
        del.onclick = function () {
          if (!confirm('Delete this history entry?')) return;
          api('/rest/v1/tool_presets?id=eq.' + encodeURIComponent(r.id), { method: 'DELETE' }, s.access_token)
            .then(function () { row.remove(); say('Deleted.', true); })
            .catch(function (e) { say('Delete failed: ' + e.message); });
        };
        row.append(label, restore, del);
        panel.appendChild(row);
      });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
