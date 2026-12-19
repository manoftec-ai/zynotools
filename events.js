/* Zyno privacy-safe tool events (Vercel Web Analytics + Umami).
   Sends ONLY: event name (tool_success | tool_download) + tool slug.
   Never filenames, file contents/sizes, input text, emails or numbers.
   Loaded only on the 36 tool pages, before /_vercel/insights/script.js.
   The cookieless Umami tag is in each page head. */
(function () {
  'use strict';
  var TOOLS = ['image-compressor','image-resizer','image-converter','heic-to-jpg','image-cropper','passport-photo','form-photo','whatsapp','screenshot-redactor','exif-remover','qr','qr-scanner','qr-checker','pdf','packet-checker','safe-to-share','secrets-scrubber','whatsapp-sticker','2fa','password-generator','word-counter','json-formatter','facebook-post-designer','social-size-pack','csv-checker','batch-watermark','utm-builder','color-extractor','og-preview','har-sanitizer','grid-splitter','favicon-generator','image-accessibility-checker','diff-checker','screenshot-beautifier','notebook'];
  var slug = (location.pathname.split('/')[1] || '');
  if (TOOLS.indexOf(slug) === -1) return;
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  var last = {};
  function send(name) {
    var now = Date.now();
    if (last[name] && now - last[name] < 5000) return; /* throttle repeats */
    last[name] = now;
    try { window.va('event', { name: name, data: { tool: slug } }); } catch (e) {}
    try {
      if (window.umami && typeof window.umami.track === 'function') {
        window.umami.track(name, { tool: slug });
      }
    } catch (e) {}
  }
  function isDownloadAnchor(a) {
    if (!a || a.tagName !== 'A') return false;
    if (a.hasAttribute('download')) return true;
    var href = a.getAttribute('href') || '';
    return href.indexOf('blob:') === 0 || href.indexOf('data:') === 0;
  }
  /* Programmatic downloads (a.click() on a detached anchor) */
  var origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (isDownloadAnchor(this)) { send('tool_download'); send('tool_success'); }
    return origClick.apply(this, arguments);
  };
  /* User-clicked download links/buttons */
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a') : null;
    if (isDownloadAnchor(a)) { send('tool_download'); send('tool_success'); return; }
    var b = e.target && e.target.closest ? e.target.closest('button') : null;
    if (b && /download|export|save (png|jpg|jpeg|pdf|zip|image|file)/i.test(b.textContent || '')) {
      /* the actual download anchor click follows; count once via throttle */
      send('tool_download'); send('tool_success');
    }
  }, true);
  /* Success status messages (checkers/scrubbers that may not download).
     Only the fact of a match is sent — message text never leaves the page. */
  var OK = /\b(ready|done|success|complete|generated|re-verification clean|no secrets found|copied|downloaded|pass(ed)?\b.*\b(check|all)|all checks pass|valid json|scrubbed|sanitized|cleaned copy)/i;
  var seen = {};
  function scan(node) {
    if (!node || node.nodeType !== 1) return;
    var els = [];
    if (node.matches && node.matches('[role="status"],.msg,#msg,#status,.status')) els.push(node);
    if (node.querySelectorAll) els = els.concat([].slice.call(node.querySelectorAll('[role="status"],.msg,#msg,#status,.status')));
    els.forEach(function (el) {
      var t = (el.textContent || '').trim();
      if (!t || /sample/i.test(t) || !OK.test(t)) return;
      if (seen[t]) return;
      seen[t] = 1;
      send('tool_success');
    });
  }
  function start() {
    scan(document.body);
    if (window.MutationObserver && document.body) {
      new MutationObserver(function (muts) {
        muts.forEach(function (m) {
          scan(m.target && m.target.nodeType === 1 ? m.target : m.target && m.target.parentElement);
          [].forEach.call(m.addedNodes || [], scan);
        });
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
