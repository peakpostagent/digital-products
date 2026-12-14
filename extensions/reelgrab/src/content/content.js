// content.js — ReelGrab ISOLATED-world content script for instagram.com.
//
// Receives media items relayed by content/interceptor.js (MAIN world) via
// window.postMessage, caches them, and injects a small shadow-DOM download
// button onto posts whose media we have. All clicks are forwarded to the
// service worker, which performs the actual chrome.downloads.download.
//
// Loaded AFTER lib/ig-endpoints.js (manifest js order), so IG_SHORTCODE_RE,
// IG_ARTICLE_SELECTOR and IG_MEDIA_CONTAINER_SELECTORS are globals here.
// Content scripts cannot use ES modules — plain script, no import/export.

(function () {
  'use strict';

  // --- User-facing strings (edit here, nowhere else) -------------------------
  var STRINGS = {
    saveTitle: 'Save with ReelGrab',
    saveAllTitle: 'Save all slides with ReelGrab',
    saved: 'Saved ✓',
    savedMany: 'Saved {n} files ✓',
    limitReached: 'Bulk limit reached — 25/day free. Upgrade for unlimited',
    notLoaded: "This media isn't loaded yet — scroll it into view or open the post",
    error: "Couldn't save that — try again"
  };

  // --- Media cache ------------------------------------------------------------
  // Two views onto the same items; capped FIFO so memory stays flat.
  var CACHE_CAP = 500;
  var byShortcode = new Map(); // shortcode -> item
  var byPk = new Map();        // pk -> item

  /** Insert an item into both maps, evicting oldest entries past the cap. */
  function cacheItem(item) {
    if (!item || !item.pk) return;
    if (item.code) {
      if (byShortcode.size >= CACHE_CAP) {
        byShortcode.delete(byShortcode.keys().next().value); // FIFO evict
      }
      byShortcode.set(item.code, item);
    }
    if (byPk.size >= CACHE_CAP) {
      byPk.delete(byPk.keys().next().value);
    }
    byPk.set(item.pk, item);
  }

  // --- Receive media from the MAIN-world interceptor --------------------------
  window.addEventListener('message', function (event) {
    try {
      if (event.source !== window) return;
      var data = event.data;
      if (!data || data.source !== 'reelgrab' || data.type !== 'media') return;
      if (!Array.isArray(data.items)) return;
      data.items.forEach(cacheItem);
      scheduleScan();
    } catch (e) { /* never break the page */ }
  });

  // --- Toast ------------------------------------------------------------------
  var toastHost = null;
  var toastTimer = null;

  /** Show a small bottom-center toast inside its own shadow root. */
  function showToast(text) {
    try {
      if (!toastHost) {
        toastHost = document.createElement('div');
        toastHost.setAttribute('data-reelgrab', 'toast');
        var root = toastHost.attachShadow({ mode: 'closed' });
        var style = document.createElement('style');
        style.textContent =
          '.rg-toast{position:fixed;left:50%;bottom:32px;transform:translateX(-50%);' +
          'background:#0f172a;color:#f1f5f9;border:1px solid #0d9488;border-radius:8px;' +
          'padding:10px 16px;font:13px/1.4 system-ui,sans-serif;z-index:2147483647;' +
          'box-shadow:0 4px 16px rgba(0,0,0,.4);max-width:80vw;opacity:0;' +
          'transition:opacity .2s ease}' +
          '.rg-toast.rg-show{opacity:1}';
        root.appendChild(style);
        var box = document.createElement('div');
        box.className = 'rg-toast';
        root.appendChild(box);
        toastHost.__rgBox = box;
        (document.body || document.documentElement).appendChild(toastHost);
      }
      var el = toastHost.__rgBox;
      el.textContent = text;
      el.classList.add('rg-show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { el.classList.remove('rg-show'); }, 2800);
    } catch (e) { /* ignore */ }
  }

  // --- Messaging to the service worker ----------------------------------------
  /** Send one item for a single (always-free) download. */
  function requestSingle(item) {
    try {
      chrome.runtime.sendMessage({ action: 'rg-download', items: [item] }, function (res) {
        if (chrome.runtime.lastError || !res) return showToast(STRINGS.error);
        showToast(res.ok ? STRINGS.saved : STRINGS.error);
      });
    } catch (e) { showToast(STRINGS.error); }
  }

  /** Send every carousel child for a bulk (metered) download. */
  function requestBulk(items) {
    try {
      chrome.runtime.sendMessage({ action: 'rg-bulk', items: items }, function (res) {
        if (chrome.runtime.lastError || !res) return showToast(STRINGS.error);
        if (res.ok) return showToast(STRINGS.savedMany.replace('{n}', res.n));
        showToast(res.reason === 'limit' ? STRINGS.limitReached : STRINGS.error);
      });
    } catch (e) { showToast(STRINGS.error); }
  }

  // --- Download button injection ----------------------------------------------
  var BTN_MARK = 'data-reelgrab-btn'; // set on the anchor container once injected

  /** SVG for the down-arrow-into-tray glyph (brand mark). */
  var GLYPH =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" ' +
    'stroke="currentColor" stroke-width="2.4" stroke-linecap="round" ' +
    'stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 3v10"></path><path d="M7.5 9.5 12 14l4.5-4.5"></path>' +
    '<path d="M4 15v4a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-4"></path></svg>';

  /**
   * Find the element to anchor buttons to inside a post root.
   * Walks IG_MEDIA_CONTAINER_SELECTORS in priority order; bare media tags
   * anchor to their parent element. Returns null when nothing matches.
   */
  function findMediaContainer(root) {
    for (var i = 0; i < IG_MEDIA_CONTAINER_SELECTORS.length; i++) {
      var el = null;
      try { el = root.querySelector(IG_MEDIA_CONTAINER_SELECTORS[i]); } catch (e) {}
      if (!el) continue;
      if (el.tagName === 'VIDEO' || el.tagName === 'IMG') el = el.parentElement;
      if (el) return el;
    }
    return null;
  }

  /**
   * Build the shadow-DOM button host for one cached item and attach it to
   * the media container (top-right corner).
   */
  function injectButtons(container, item) {
    if (!container || container.querySelector('[' + BTN_MARK + ']')) return;

    var host = document.createElement('div');
    host.setAttribute(BTN_MARK, '1');
    var root = host.attachShadow({ mode: 'closed' });

    var style = document.createElement('style');
    style.textContent =
      ':host{position:absolute;top:12px;right:12px;z-index:2147483646;' +
      'display:flex;gap:6px;align-items:center}' +
      '.rg-btn{display:flex;align-items:center;gap:4px;border:none;cursor:pointer;' +
      'background:rgba(15,23,42,.72);color:#5eead4;border-radius:8px;' +
      'padding:7px 9px;font:600 12px/1 system-ui,sans-serif;' +
      'transition:background .15s ease,color .15s ease}' +
      '.rg-btn:hover{background:#0d9488;color:#fff}';
    root.appendChild(style);

    // Primary: single download (always free).
    var btn = document.createElement('button');
    btn.className = 'rg-btn';
    btn.type = 'button';
    btn.title = STRINGS.saveTitle;
    btn.innerHTML = GLYPH;
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      requestSingle(item);
    });
    root.appendChild(btn);

    // Secondary: "Download All" for real carousels only (metered bulk).
    var kids = item.carouselChildren;
    if (Array.isArray(kids) && kids.length > 1) {
      var all = document.createElement('button');
      all.className = 'rg-btn';
      all.type = 'button';
      all.title = STRINGS.saveAllTitle;
      all.innerHTML = GLYPH + '<span>All ' + kids.length + '</span>';
      all.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        requestBulk(kids);
      });
      root.appendChild(all);
    }

    // Anchor: absolute positioning needs a positioned ancestor. Only touch
    // the host page when the container is static, and only with `relative`
    // (layout-neutral for static elements) — per the no-breakage convention.
    try {
      if (getComputedStyle(container).position === 'static') {
        container.style.position = 'relative';
      }
    } catch (e) { /* ignore */ }
    container.appendChild(host);
  }

  /** Pull a shortcode out of an element's permalink, or null. */
  function shortcodeFromLink(root) {
    var a = root.querySelector('a[href*="/p/"], a[href*="/reel/"]');
    if (!a) return null;
    var m = IG_SHORTCODE_RE.exec(a.getAttribute('href') || '');
    return m ? m[1] : null;
  }

  /** Shortcode from the current URL (post page / reel page / open modal). */
  function shortcodeFromLocation() {
    var m = IG_SHORTCODE_RE.exec(location.pathname);
    return m ? m[1] : null;
  }

  /**
   * One scan pass: for every visible post root (articles + open dialog),
   * resolve its shortcode, and inject buttons when the media is cached.
   * Posts we have no media for get nothing (graceful no-op).
   */
  function scan() {
    try {
      var roots = [];
      document.querySelectorAll(IG_ARTICLE_SELECTOR).forEach(function (el) {
        roots.push(el);
      });
      var dialog = document.querySelector('div[role="dialog"]');
      if (dialog && !dialog.querySelector(IG_ARTICLE_SELECTOR)) roots.push(dialog);

      var locCode = shortcodeFromLocation();

      roots.forEach(function (root) {
        if (root.querySelector('[' + BTN_MARK + ']')) return; // already done
        var code = shortcodeFromLink(root) || locCode;
        if (!code) return;
        var item = byShortcode.get(code);
        if (!item) return; // media not intercepted (yet) — render nothing
        var container = findMediaContainer(root);
        if (container) injectButtons(container, item);
      });
    } catch (e) { /* never break the page */ }
  }

  // --- Re-scan on DOM changes (debounced 300 ms) -------------------------------
  var scanTimer = null;
  function scheduleScan() {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(scan, 300);
  }

  var observer = new MutationObserver(scheduleScan);
  observer.observe(document.documentElement, { childList: true, subtree: true });

  scan(); // initial pass for anything already rendered
})();
