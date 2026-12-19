/* Zyno advanced tool search: instant narrowing, synonyms/intent, typo-tolerant.
   Injects a compact search box into the header (every page, where the old
   tagline badge was) and live-filters homepage tool cards.
   No network, no storage. */
(function () {
  'use strict';
  var TOOLS = [
    { name: 'Image Compressor', url: '/image-compressor/', cats: ['image', 'office', 'student', 'file', 'social'], icon: '🖼️', desc: 'Compress image to exact KB size, no upload.',
      aka: 'photo picture image compress resize reduce shrink smaller kb size jpg jpeg png webp file size exact kb 20kb 50kb 100kb 200kb passport upload rejected too large optimize optimise' },
    { name: 'Image Resizer', url: '/image-resizer/', cats: ['image', 'social', 'marketing', 'office'], icon: '📐', desc: 'Resize image to exact pixels or percent, batch.',
      aka: 'resize image photo picture dimension dimensions pixel pixels width height percent scale enlarge shrink bigger smaller 1920 1080 800x600 thumbnail batch' },
    { name: 'JPG/PNG/WebP Converter', url: '/image-converter/', cats: ['image', 'file', 'office'], icon: '🔄', desc: 'Convert JPG, PNG and WebP, batch, no upload.',
      aka: 'convert converter jpg to png png to jpg webp to jpg jpg to webp png to webp webp to png jpeg format change image photo' },
    { name: 'HEIC to JPG Converter', url: '/heic-to-jpg/', cats: ['image', 'file', 'everyday', 'student'], icon: '📱', desc: 'Convert iPhone HEIC photos to JPG, no upload.',
      aka: 'heic heif iphone photo to jpg jpeg png convert converter apple ios form rejected wont open upload portal' },
    { name: 'Image Cropper', url: '/image-cropper/', cats: ['image', 'social', 'marketing'], icon: '✂️', desc: 'Crop photo with drag box and ratio presets.',
      aka: 'crop cropper trim cut image photo square 1:1 16:9 9:16 4:3 aspect ratio frame profile picture banner' },
    { name: 'Passport / Visa Photo Maker', url: '/passport-photo/', cats: ['student', 'image', 'everyday', 'office'], icon: '🛂', desc: 'Passport & visa photo size presets + print sheet.',
      aka: 'passport photo visa photo id photo 2x2 35x45 45x55 print sheet country size maker studio' },
    { name: 'Form Photo + Signature', url: '/form-photo/', cats: ['student', 'office', 'image', 'file'], icon: '🪪', desc: 'Exact px and KB photo & signature for forms.',
      aka: 'passport photo signature sign form exam job application id photo 413x531 600x600 dimension pixel resize crop white background whiten signature size rejected' },
    { name: 'WhatsApp Without Saving', url: '/whatsapp/', cats: ['business', 'everyday', 'social', 'marketing'], icon: '💬', desc: 'Message on WhatsApp without saving the number.',
      aka: 'whatsapp wa message chat number without save saving contact link wa.me copy link send direct open chat unknown number' },
    { name: 'Screenshot Redactor', url: '/screenshot-redactor/', cats: ['privacy', 'image', 'office', 'social'], icon: '⬛', desc: 'Hide OTP, number, email in screenshots.',
      aka: 'screenshot hide blur black pixelate redact censor mask otp code password bank balance email phone number privacy cover secret' },
    { name: 'EXIF Remover', url: '/exif-remover/', cats: ['privacy', 'image', 'social'], icon: '📍', desc: 'Remove GPS location and photo metadata.',
      aka: 'exif metadata gps location remove strip photo privacy camera model date taken geotag clean' },
    { name: 'QR Code Generator', url: '/qr/', cats: ['business', 'marketing', 'everyday', 'developer'], icon: '🔳', desc: 'Create static QR codes that never expire.',
      aka: 'qr code generate make create wifi whatsapp vcard link barcode print tent card static' },
    { name: 'QR Scanner', url: '/qr-scanner/', cats: ['everyday', 'business', 'privacy'], icon: '📷', desc: 'Scan QR from image or camera, on device.',
      aka: 'qr scan scanner read decode barcode camera image upload' },
    { name: 'QR Checker', url: '/qr-checker/', cats: ['business', 'marketing', 'privacy', 'office'], icon: '🩺', desc: 'Will my printed QR expire? Static vs dynamic check + replacement sticker.',
      aka: 'qr checker expire expired stopped working dynamic static diagnoser check printed menu sticker replacement trial subscription print health quiet zone contrast blur blurry logo scan fail fails size distance inverted sharpness' },
    { name: 'PDF Tools', url: '/pdf/', cats: ['file', 'office', 'student', 'business'], icon: '📄', desc: 'Merge, split, organize pages, scan readability check, compress to exact KB.',
      aka: 'pdf merge join combine split compress exact kb reduce size optimize optimise pages extract images jpg png document organize organiser reorder rearrange rotate delete pages remove page duplicate page blank page insert page page numbers scan readability blank page blurry scan dark scan check scan quality' },
    { name: 'Packet Checker', url: '/packet-checker/', cats: ['office', 'student', 'business', 'file'], icon: '🗂️', desc: 'Check every application file before upload — per-slot rules + total limit.',
      aka: 'application packet portal upload rejected file checker documents check before upload visa university scholarship job benefits insurance photo signature pdf total size limit invalid file' },
    { name: 'Safe-to-Share Sanitizer', url: '/safe-to-share/', cats: ['privacy', 'file', 'office'], icon: '🛡️', desc: 'Check hidden PDF/photo data before sharing — metadata, attachments, GPS, masked patterns.',
      aka: 'safe to share sanitize sanitizer document privacy metadata pdf author attachments annotations actions gps check before sending share clean hidden data' },
    { name: 'Secrets Scrubber', url: '/secrets-scrubber/', cats: ['privacy', 'developer', 'office'], icon: '🧹', desc: 'Redact API keys, tokens and passwords in logs/configs before sharing — masked findings.',
      aka: 'secret secrets scrubber redact api key token password log logs cleaner clean env config har json leak leaked credential bearer jwt private key otp share safely' },
    { name: 'WhatsApp Sticker Maker', url: '/whatsapp-sticker/', cats: ['social', 'business', 'image', 'everyday'], icon: '😀', desc: '512×512 WhatsApp stickers, no watermark.',
      aka: 'whatsapp sticker make create pack webp 512 caption meme' },
    { name: '2FA Authenticator', url: '/2fa/', cats: ['privacy', 'developer', 'everyday'], icon: '🔐', desc: 'Live 2FA / TOTP codes from your secret key.',
      aka: '2fa totp authenticator two factor otp code secret key google authenticator login verification' },
    { name: 'Password Generator', url: '/password-generator/', cats: ['privacy', 'developer', 'everyday'], icon: '🔑', desc: 'Strong passwords & passphrases on your device.',
      aka: 'password generate strong random passphrase secure create' },
    { name: 'Word Counter', url: '/word-counter/', cats: ['office', 'student', 'marketing', 'developer'], icon: '🔤', desc: 'Words, characters, sentences, reading time.',
      aka: 'word count counter character letter sentence paragraph reading speaking time essay length' },
    { name: 'JSON Formatter', url: '/json-formatter/', cats: ['developer', 'office'], icon: '🧩', desc: 'Format, validate and minify JSON, no upload.',
      aka: 'json format formatter beautify validate minify pretty print parse developer' },
    { name: 'Facebook Post Designer', url: '/facebook-post-designer/', cats: ['social', 'marketing', 'business'], icon: '✍️', desc: 'Fancy English text styles for Facebook.',
      aka: 'facebook post fancy text font style bold italic script copy paste designer caption' },
    { name: 'Social Size Pack', url: '/social-size-pack/', cats: ['social', 'marketing', 'image', 'business'], icon: '📐', desc: 'One image to YouTube, Instagram, TikTok, Facebook sizes in one ZIP.',
      aka: 'social media sizes size pack resize for instagram youtube thumbnail size banner facebook cover tiktok x linkedin pinterest dimensions focal crop safe area' },
    { name: 'CSV Import Preflight', url: '/csv-checker/', cats: ['office', 'business', 'developer', 'marketing'], icon: '🧾', desc: 'Check CSV before Shopify, Mailchimp or HubSpot import — duplicates, invalid, missing.',
      aka: 'csv checker check import csv validator validate shopify csv mailchimp import hubspot quickbooks google contacts duplicate email spreadsheet excel semicolon delimiter formula injection clean cleaner' },
    { name: 'Batch Watermark', url: '/batch-watermark/', cats: ['image', 'social', 'business', 'marketing'], icon: '💧', desc: 'Add text or logo watermark to many photos at once, tile mode, presets, ZIP.',
      aka: 'batch watermark watermarks add logo to photos photo text overlay copyright protect product photos seller catalogue catalog multiple images stamp branding' },
    { name: 'UTM Builder + QR', url: '/utm-builder/', cats: ['marketing', 'business', 'developer', 'social'], icon: '🔗', desc: 'Campaign URL builder with naming rules, bulk CSV and static QR for print.',
      aka: 'utm builder campaign url builder qr utm tracking link google analytics source medium campaign bulk csv naming' },
    { name: 'Color Extractor', url: '/color-extractor/', cats: ['image', 'social', 'marketing', 'developer'], icon: '🎨', desc: 'Dominant palette, pixel picker HEX RGB HSL, CSS Tailwind gradient export.',
      aka: 'color picker from image colour picker hex color extractor palette generator dominant colors brand colors css variables tailwind gradient contrast wcag color blindness pixel eyedropper' },
    { name: 'OG Preview + Fixer', url: '/og-preview/', cats: ['marketing', 'developer', 'business', 'social'], icon: '🃏', desc: 'Preview Facebook, X, LinkedIn, WhatsApp and Google share cards, fix meta tags.',
      aka: 'og preview open graph checker meta tags preview og image checker twitter card facebook link preview linkedin whatsapp preview meta tag generator seo snippet' },
    { name: 'HAR Sanitizer', url: '/har-sanitizer/', cats: ['developer', 'privacy', 'office'], icon: '🍪', desc: 'Remove cookies, Authorization headers and tokens from a HAR file before sharing.',
      aka: 'har sanitizer clean har file har file cleaner remove cookies har redact har network recording sanitize devtools support ticket' },
    { name: 'Grid Splitter', url: '/grid-splitter/', cats: ['image', 'social', 'marketing'], icon: '🧩', desc: 'Split one image into Instagram 3x3 grid, carousel slices or panorama, posting-order ZIP.',
      aka: 'grid maker instagram grid grid splitter split image carousel splitter carousel slices panorama split 3x3 nine grid profile grid seamless swipe tiles' },
    { name: 'Favicon Generator', url: '/favicon-generator/', cats: ['developer', 'marketing', 'business', 'image'], icon: '⭐', desc: 'Favicon.ico, Apple touch, PWA 192/512 and maskable icon pack with HTML snippet.',
      aka: 'favicon generator favicon maker ico generator pwa icon apple touch icon maskable icon site webmanifest app icon website icon logo to favicon' },
    { name: 'Image Accessibility Checker', url: '/image-accessibility-checker/', cats: ['image', 'marketing', 'developer', 'social'], icon: '♿', desc: 'Alt-text lint, WCAG contrast check and colour-vision simulation for images.',
      aka: 'image accessibility alt text checker alt checker accessibility checker wcag contrast checker colour blindness simulator color blindness alt tag decorative image screen reader' },
    { name: 'Diff Checker', url: '/diff-checker/', cats: ['office', 'student', 'developer', 'business'], icon: '🔀', desc: 'Compare documents, PDFs or text: line/word diff plus changed money, dates and numbers.',
      aka: 'diff checker compare documents text difference document diff compare pdf compare text files what changed contract comparison redline' },
    { name: 'Screenshot Beautifier', url: '/screenshot-beautifier/', cats: ['social', 'image', 'marketing'], icon: '🖼️', desc: 'Beautify screenshots at exact X, LinkedIn, Instagram and OG sizes with frame and shadow.',
      aka: 'screenshot beautifier mockup screenshot mockup browser frame phone frame gradient background screenshot for twitter linkedin instagram og image share card product screenshot launch image' },
    { name: 'Notebook', url: '/notebook/', cats: ['office', 'student', 'everyday'], icon: '📓', desc: 'Temp notes with autosave and history.',
      aka: 'note notebook temp temporary text write save memo draft scratchpad' }
  ];

  var CATEGORIES = {
    office: 'Office & Productivity Tools', student: 'Student & Education Tools',
    business: 'Business & Small Business Tools', developer: 'Developer & Webmaster Tools',
    image: 'Image, Video & Media Tools', privacy: 'Privacy & Security Tools',
    social: 'Social Media & Creator Tools', file: 'File & Document Tools',
    marketing: 'Marketing & SEO Tools', everyday: 'Everyday Utility Tools'
  };
  /* Distinctive category words only for search, so generic words like
     "image" or "file" keep their exact pre-category search behaviour. */
  var CATEGORY_SEARCH_WORDS = {
    office: 'office productivity', student: 'student education',
    business: 'business small business', developer: 'developer webmaster',
    image: 'video media', privacy: 'privacy security',
    social: 'creator', file: 'document',
    marketing: 'marketing seo', everyday: 'everyday utility'
  };
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function lev(a, b) { /* edit distance, capped */
    if (Math.abs(a.length - b.length) > 2) return 3;
    var d = [], i, j;
    for (i = 0; i <= b.length; i++) d[i] = i;
    for (i = 1; i <= a.length; i++) {
      var prev = d[0]; d[0] = i;
      for (j = 1; j <= b.length; j++) {
        var t = d[j];
        d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = t;
      }
    }
    return d[b.length];
  }
  function tokenScore(q, words) {
    var best = 0;
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (w === q) return 100;
      if (w.indexOf(q) === 0) best = Math.max(best, q.length === 1 ? 55 : 70 + Math.min(20, q.length * 4));
      else if (q.length >= 3 && w.indexOf(q) > 0) best = Math.max(best, 55);
      else if (q.length >= 4 && lev(q, w) === 1) best = Math.max(best, 48);
      else if (q.length >= 6 && lev(q, w) === 2) best = Math.max(best, 46);
    }
    return best;
  }
  /* Returns {results:[{tool,score}], confident:boolean} */
  function search(query) {
    var q = norm(query);
    if (!q) return { results: [], confident: false };
    var qt = q.split(' ').filter(Boolean);
    var out = [];
    TOOLS.forEach(function (tool) {
      var nameN = norm(tool.name), descN = norm(tool.desc), akaN = norm(tool.aka);
      var catN = norm((tool.cats || []).map(function (c) { return CATEGORY_SEARCH_WORDS[c] || c; }).join(' '));
      var nameW = nameN.split(' '), allW = (nameN + ' ' + descN + ' ' + akaN + ' ' + catN).split(' ');
      var score = 0;
      if (nameN === q) score += 500;
      else if (nameN.indexOf(q) === 0) score += 260;
      else if (q.length >= 3 && nameN.indexOf(q) >= 0) score += 200;
      if (q.length >= 4 && akaN.indexOf(q) >= 0) score += 150;      /* intent phrase */
      if (q.length >= 4 && descN.indexOf(q) >= 0) score += 90;
      var matched = 0;
      qt.forEach(function (t) {
        var s = Math.max(tokenScore(t, nameW) * 1.6, tokenScore(t, allW));
        if (s > 0) matched++;
        score += s;
      });
      if (qt.length > 1) {
        if (matched === qt.length) score += 120;                    /* all words hit: narrows hard */
        else score -= (qt.length - matched) * 90;                   /* missing words push it down/out */
      }
      if (score > 0) out.push({ tool: tool, score: Math.round(score), matched: matched });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    /* Keep only results reasonably close to the best, so typing narrows. */
    if (out.length) {
      var top = out[0].score;
      out = out.filter(function (r) { return r.score >= (q.length <= 2 ? 45 : Math.max(45, top * 0.38)); });
    }
    /* "Not found" only when confident: a real query (>=3 chars) with no decent hit. */
    var confident = q.replace(/ /g, '').length >= 3 && (!out.length || out[0].score < 70);
    if (confident) out = out.filter(function (r) { return r.score >= 45; }).slice(0, 3);
    return { results: out.slice(0, 6), confident: confident };
  }

  if (typeof module !== 'undefined' && module.exports) { module.exports = { search: search, TOOLS: TOOLS, CATEGORIES: CATEGORIES }; }
  if (typeof document === 'undefined') return;

  var CSS = [
    '.zy-search{position:relative;margin:2px 0 8px}',
    '.zy-search input{width:100%;box-sizing:border-box;padding:12px 38px 12px 38px;border:1.5px solid #cbd5e1;border-radius:12px;background:#fff;font:inherit;font-size:16px;color:#0f172a;outline:none}',
    '.zy-search input:focus{border-color:#2563eb;box-shadow:0 0 0 3px rgba(37,99,235,.18)}',
    '.zy-search .zy-ic{position:absolute;left:12px;top:50%;transform:translateY(-50%);font-size:16px;pointer-events:none}',
    '.zy-search .zy-x{position:absolute;right:6px;top:50%;transform:translateY(-50%);width:32px;height:32px;border:0;border-radius:8px;background:none;font-size:16px;color:#64748b;cursor:pointer;display:none}',
    '.zy-results{position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:80;background:#fff;border:1px solid #e2e8f0;border-radius:14px;box-shadow:0 18px 45px rgba(15,23,42,.20);overflow:hidden;max-height:min(420px,70dvh);overflow-y:auto;text-align:left}',
    '.zy-results[hidden]{display:none}',
    '.zy-results a{display:flex;gap:11px;align-items:center;padding:11px 13px;text-decoration:none;color:#0f172a}',
    '.zy-results a .zy-tic{font-size:22px;flex:none;width:34px;text-align:center}',
    '.zy-results a b{display:block;font-size:15px}.zy-results a small{display:block;color:#64748b;font-size:13px;line-height:1.35}',
    '.zy-results a[aria-selected="true"],.zy-results a:hover{background:#eff6ff}',
    '.zy-none{padding:14px;color:#475569;font-size:14px;line-height:1.5}.zy-none b{color:#0f172a}',
    '.zy-count{font-size:13px;color:#64748b;text-align:center;margin:10px 0 0}',
    /* Header search: logo left, search centre (flexes), hamburger right */
    '.top{gap:10px}.top .logo{flex:none}.top .brand{flex:none}.top .brand-name{display:inline!important;white-space:nowrap;letter-spacing:.06em}',
    '.zy-header-search{flex:0 1 min(320px,56vw);min-width:0;margin:0 18px}',
    '.zy-header-search input{padding:9px 34px 9px 36px;border-radius:99px;background:rgba(255,255,255,.92)}',
    '.zy-header-search .zy-ic{left:13px;font-size:15px}',
    '.zy-header-search .zy-x{right:4px;width:30px;height:30px}',
    /* Results drop full-width under the sticky header, readable on phones */
    '.zy-header-search .zy-results{position:fixed;top:72px;left:12px;right:12px;width:auto;max-width:480px;margin:0 auto}',
    '@media(max-width:480px){.zy-results a{padding:13px}.top{gap:4px;padding:10px}.zy-header-search{margin:0 12px}.top .logo{gap:6px;font-size:17px}.top .mark{width:28px;height:28px}.zy-header-search input{padding:8px 28px 8px 32px}.zy-header-search .zy-ic{left:10px}.zy-header-search .zy-results{top:68px}}',
    '@media(max-width:360px){.top{gap:5px;padding:9px 8px}.top .logo{font-size:16px;gap:5px}.top .mark{width:26px;height:26px;border-radius:8px}.top .menu-btn{width:40px;height:40px}.zy-header-search input{padding:8px 26px 8px 30px}}'
  ].join('\n');

  function buildBox(placeholder, idSuffix) {
    var wrap = document.createElement('div');
    wrap.className = 'zy-search';
    wrap.innerHTML = '<span class="zy-ic" aria-hidden="true">🔍</span>' +
      '<input type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" ' +
      'role="combobox" aria-expanded="false" aria-controls="zy-list-' + idSuffix + '" aria-autocomplete="list" ' +
      'aria-label="Search tools" placeholder="' + placeholder + '">' +
      '<button type="button" class="zy-x" aria-label="Clear search">✕</button>' +
      '<div class="zy-results" id="zy-list-' + idSuffix + '" role="listbox" aria-label="Tool suggestions" hidden></div>';
    return wrap;
  }

  function wire(wrap, onQuery) {
    var input = wrap.querySelector('input'), list = wrap.querySelector('.zy-results'),
        clear = wrap.querySelector('.zy-x'), sel = -1, items = [];
    function close() { list.hidden = true; input.setAttribute('aria-expanded', 'false'); sel = -1; }
    function render() {
      var q = input.value;
      clear.style.display = q ? 'block' : 'none';
      if (onQuery) onQuery(q);
      if (!q.trim()) { close(); return; }
      var r = search(q);
      items = r.results;
      list.innerHTML = '';
      if (!items.length || r.confident) {
        var d = document.createElement('div'); d.className = 'zy-none';
        if (r.confident) {
          d.innerHTML = '<b>No tool found</b> for “<span></span>”.<br>We don’t have that tool yet — ' +
            '<a href="/contact/" style="color:#2563eb;font-weight:700">tell us</a> and we may build it.' +
            (items.length ? '<br><br>Closest we have:' : '');
          d.querySelector('span').textContent = q.trim();
        } else {
          d.textContent = 'Keep typing…';
        }
        list.appendChild(d);
      }
      items.forEach(function (r2, i) {
        var a = document.createElement('a');
        a.href = r2.tool.url; a.setAttribute('role', 'option');
        a.id = list.id + '-' + i; a.setAttribute('aria-selected', 'false');
        a.innerHTML = '<span class="zy-tic" aria-hidden="true"></span><span><b></b><small></small></span>';
        a.querySelector('.zy-tic').textContent = r2.tool.icon;
        a.querySelector('b').textContent = r2.tool.name;
        a.querySelector('small').textContent = r2.tool.desc;
        list.appendChild(a);
      });
      sel = items.length ? 0 : -1;
      paint();
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    }
    function paint() {
      var links = list.querySelectorAll('a[role="option"]');
      links.forEach(function (a, i) { a.setAttribute('aria-selected', String(i === sel)); });
      if (sel >= 0 && links[sel]) {
        input.setAttribute('aria-activedescendant', links[sel].id);
        if (links[sel].scrollIntoView) links[sel].scrollIntoView({ block: 'nearest' });
      } else input.removeAttribute('aria-activedescendant');
    }
    input.addEventListener('input', render);
    input.addEventListener('focus', function () { if (input.value.trim()) render(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (list.hidden) { render(); return; }
        if (!items.length) return;
        sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        paint();
      } else if (e.key === 'Enter') {
        if (!list.hidden && sel >= 0 && items[sel]) { e.preventDefault(); location.href = items[sel].tool.url; }
      } else if (e.key === 'Escape') {
        if (!list.hidden) { e.stopPropagation(); close(); }
        else if (input.value) { input.value = ''; render(); }
      }
    });
    clear.addEventListener('click', function () { input.value = ''; render(); input.focus(); });
    document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) close(); });
    return input;
  }

  function init() {
    var style = document.createElement('style'); style.textContent = CSS;
    document.head.appendChild(style);

    /* Header search — centre of the sticky header on every page */
    var header = document.querySelector('header.top');
    if (!header) return;
    var box = buildBox('Search tools here…', 'header');
    box.classList.add('zy-header-search');
    var actions = header.querySelector('.top-actions');
    if (actions) header.insertBefore(box, actions); else header.appendChild(box);

    /* Homepage: header search + category hash (menu/About) filter the tool cards.
       Both filters combine; neither changes any tool URL. */
    var grid = document.getElementById('tools');
    if (grid && location.pathname === '/') {
      var count = document.createElement('p');
      count.className = 'zy-count'; count.setAttribute('aria-live', 'polite');
      grid.parentNode.insertBefore(count, grid);
      var cards = Array.prototype.slice.call(grid.querySelectorAll('a.tool'));
      var chips = Array.prototype.slice.call(document.querySelectorAll('.cat-chip'));
      var activeCat = 'all', lastQuery = '';
      /* Homepage curation: 12 curated tools by default, rest behind
         More tools. Category hash / search reveals matching hidden cards. */
      var expanded = false;
      var moreBtn = document.getElementById('moreToolsBtn');
      function paintMoreBtn(filtering) {
        if (!moreBtn) return;
        moreBtn.style.display = filtering ? 'none' : '';
        moreBtn.setAttribute('aria-expanded', String(expanded));
        moreBtn.textContent = expanded ? 'Show fewer tools' : 'More tools — show all ' + cards.length + ' tools';
      }
      if (moreBtn) moreBtn.addEventListener('click', function () {
        expanded = !expanded; applyFilter();
      });
      function catFromHash() {
        var m = /#category=([a-z]+)/.exec(location.hash || '');
        return (m && CATEGORIES[m[1]]) ? m[1] : 'all';
      }
      function applyFilter() {
        var q = lastQuery, urls = null, r = null;
        if (q.trim()) {
          r = search(q); urls = {};
          r.results.forEach(function (x) { urls[x.tool.url] = true; });
        }
        var filtering0 = activeCat !== 'all' || !!q.trim();
        grid.classList.toggle('curated-collapsed', !expanded && !filtering0);
        var shown = 0;
        cards.forEach(function (c) {
          var inCat = activeCat === 'all' ||
            (' ' + (c.getAttribute('data-categories') || '') + ' ').indexOf(' ' + activeCat + ' ') >= 0;
          var match = inCat && (!urls || !!urls[c.getAttribute('href')]);
          var on = match && (filtering0 || expanded || c.getAttribute('data-curated') === '1');
          c.style.display = on ? '' : 'none';
          if (on) shown++;
        });
        paintMoreBtn(filtering0);
        chips.forEach(function (ch) {
          ch.setAttribute('aria-pressed', String(ch.getAttribute('data-cat') === activeCat));
        });
        var soon = grid.querySelector('.soon');
        if (soon) soon.style.display = (activeCat === 'all' && !q.trim()) ? '' : 'none';
        var label = activeCat === 'all' ? 'All tools' : CATEGORIES[activeCat];
        /* Clean homepage by default: no count line until a category
           hash (menu/About link) or a search is active. */
        var filtering = activeCat !== 'all' || !!q.trim();
        count.style.display = filtering ? '' : 'none';
        count.textContent = !filtering ? '' : (r && r.confident)
          ? 'No matching tool below — see suggestions above.'
          : shown + (shown === 1 ? ' tool' : ' tools') + ' · ' + label +
            (q.trim() ? ' matching your search' : '');
        return shown;
      }
      chips.forEach(function (ch) {
        ch.addEventListener('click', function () {
          activeCat = ch.getAttribute('data-cat') || 'all';
          var hash = activeCat === 'all' ? '#tools' : '#category=' + activeCat;
          if (history.replaceState) history.replaceState(null, '', hash);
          else location.hash = hash;
          applyFilter();
        });
      });
      window.addEventListener('hashchange', function () {
        var next = catFromHash();
        if (next !== activeCat) { activeCat = next; applyFilter(); }
      });
      activeCat = catFromHash();
      applyFilter();
      wire(box, function (q) { lastQuery = q; applyFilter(); });
    } else {
      wire(box);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
