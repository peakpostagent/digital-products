// VaultLink content script for x.com — save buttons on videos, the
// session-scoped reveal toggle, and the viewing-quality toggles.
//
// Fail-safe rule: every DOM interaction is wrapped; if X's markup changes,
// features quietly do nothing. We never alter the page beyond our own
// prefixed elements ("vl-" classes) and clicking buttons X itself shows.

(function () {
  'use strict';

  // ---------- settings ----------
  var settings = {
    muteDefault: false,
    rememberVolume: true,
    volume: null,          // last user-set volume (0..1)
    speed: null,           // last user-set playbackRate
    loop: false,
    autoplayOff: false,
    pipButton: true,
    autoScrollSpeed: 1,   // px per frame: 1 slow, 2 medium, 4 fast
    revealSiteOptIn: true  // per-site opt-in for the reveal feature (x.com)
  };
  var revealSession = false; // storage.session flag, off by default each session

  function loadSettings() {
    try {
      chrome.storage.local.get('vlSettings', function (r) {
        if (r && r.vlSettings) Object.assign(settings, r.vlSettings);
      });
      chrome.storage.session.get(['vlReveal', 'vlAutoScroll'], function (r) {
        revealSession = !!(r && r.vlReveal);
        setAutoScroll(!!(r && r.vlAutoScroll));
      });
    } catch (e) {
      // storage.session not readable here on older Chrome — ask the SW.
      chrome.runtime.sendMessage({ action: 'vl-get-reveal' }, function (res) {
        if (res) revealSession = !!res.reveal;
      });
    }
  }

  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area === 'local' && changes.vlSettings) {
      Object.assign(settings, changes.vlSettings.newValue || {});
    }
    if (area === 'session' && changes.vlReveal) {
      revealSession = !!changes.vlReveal.newValue;
    }
    if (area === 'session' && changes.vlAutoScroll) {
      setAutoScroll(!!changes.vlAutoScroll.newValue);
    }
  });

  // ---------- auto-scroll (Pro) ----------
  // Smooth hands-free timeline scrolling. The user's own input (wheel,
  // touch, arrow keys) pauses it for a few seconds, then it resumes.
  var autoScrollOn = false;
  var autoScrollRaf = null;
  var autoScrollPauseUntil = 0;
  var autoScrollRemainder = 0;

  function autoScrollStep() {
    if (!autoScrollOn) { autoScrollRaf = null; return; }
    if (Date.now() >= autoScrollPauseUntil) {
      // speed setting is px per frame at 60fps: 1 slow, 2 medium, 4 fast
      var px = (settings.autoScrollSpeed || 1) + autoScrollRemainder;
      var whole = Math.floor(px);
      autoScrollRemainder = px - whole;
      if (whole > 0) window.scrollBy(0, whole);
    }
    autoScrollRaf = requestAnimationFrame(autoScrollStep);
  }

  function pauseAutoScroll() {
    if (autoScrollOn) autoScrollPauseUntil = Date.now() + 3000;
  }

  function setAutoScroll(on) {
    autoScrollOn = on;
    if (on && !autoScrollRaf) {
      autoScrollPauseUntil = 0;
      autoScrollRaf = requestAnimationFrame(autoScrollStep);
    }
  }

  window.addEventListener('wheel', pauseAutoScroll, { passive: true });
  window.addEventListener('touchmove', pauseAutoScroll, { passive: true });
  window.addEventListener('keydown', function (e) {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].indexOf(e.key) !== -1) {
      pauseAutoScroll();
    }
  }, { passive: true });

  // ---------- save button ----------
  var STR = {
    save: 'Save to library',
    saved: 'Saved',
    already: 'Already in library',
    saveAll: 'Save all media in this post',
    pip: 'Picture in picture'
  };

  function tweetUrlFor(el) {
    // A photo in a multi-image post has its own permalink (/status/…/photo/N)
    // so each photo saves as its own item instead of a false duplicate.
    var photoLink = el.closest && el.closest('a[href*="/photo/"]');
    if (photoLink && /^\/[^/]+\/status\/\d+\/photo\/\d+/.test(photoLink.getAttribute('href') || '')) {
      return 'https://x.com' + photoLink.getAttribute('href');
    }
    var article = el.closest('article');
    if (!article) return location.href;
    var links = article.querySelectorAll('a[href*="/status/"]');
    for (var i = 0; i < links.length; i++) {
      var m = links[i].getAttribute('href').match(/^\/[^/]+\/status\/\d+$/);
      if (m) return 'https://x.com' + links[i].getAttribute('href');
    }
    return location.href;
  }

  function tweetTitleFor(el) {
    try {
      var article = el.closest('article');
      var textEl = article && article.querySelector('[data-testid="tweetText"]');
      var text = textEl ? textEl.innerText.replace(/\s+/g, ' ').trim() : '';
      return text.slice(0, 140) || document.title;
    } catch (e) { return document.title; }
  }

  // Downscale an image URL (video poster or tweet photo) to a ~320px JPEG
  // data URL so the library renders offline without hot-linking. Falls back
  // to null on any failure.
  function captureThumb(srcUrl) {
    if (!srcUrl) return Promise.resolve(null);
    return fetch(srcUrl).then(function (res) {
      if (!res.ok) throw new Error('thumb fetch failed');
      return res.blob();
    }).then(function (blob) {
      return createImageBitmap(blob);
    }).then(function (bmp) {
      var w = Math.min(320, bmp.width);
      var h = Math.round(bmp.height * (w / bmp.width));
      var canvas = new OffscreenCanvas(w, h);
      canvas.getContext('2d').drawImage(bmp, 0, 0, w, h);
      return canvas.convertToBlob({ type: 'image/jpeg', quality: 0.8 });
    }).then(function (jpeg) {
      return new Promise(function (resolve) {
        var reader = new FileReader();
        reader.onload = function () { resolve(reader.result); };
        reader.onerror = function () { resolve(null); };
        reader.readAsDataURL(jpeg);
      });
    }).catch(function () { return null; });
  }

  function onSaveClick(el, btn, kind, thumbUrl) {
    btn.classList.add('vl-busy');
    // Direct http(s) media source makes an offline copy possible later.
    var mediaSrc = (el.currentSrc || el.src || '');
    captureThumb(thumbUrl).then(function (thumb) {
      chrome.runtime.sendMessage({
        action: 'vl-save',
        item: {
          url: tweetUrlFor(el),
          title: tweetTitleFor(el),
          thumb: thumb,
          kind: kind,
          mediaUrl: /^https?:/.test(mediaSrc) ? mediaSrc : null
        }
      }, function (res) {
        btn.classList.remove('vl-busy');
        if (res && (res.saved || res.duplicate)) {
          btn.classList.add('vl-done');
          btn.title = res.saved ? STR.saved : STR.already;
          btn.textContent = '✓';
        }
      });
    });
  }

  function addButtons(video) {
    try {
      if (video.dataset.vlDone) return;
      video.dataset.vlDone = '1';
      var host = video.parentElement;
      if (!host) return;
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';

      var wrap = document.createElement('div');
      wrap.className = 'vl-btns';

      var save = document.createElement('button');
      save.className = 'vl-btn vl-save';
      save.type = 'button';
      save.title = STR.save;
      save.textContent = '●';
      save.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        onSaveClick(video, save, 'video', video.poster || '');
      });
      wrap.appendChild(save);

      if (settings.pipButton && document.pictureInPictureEnabled) {
        var pip = document.createElement('button');
        pip.className = 'vl-btn vl-pip';
        pip.type = 'button';
        pip.title = STR.pip;
        pip.textContent = '⧉';
        pip.addEventListener('click', function (e) {
          e.preventDefault(); e.stopPropagation();
          try {
            if (document.pictureInPictureElement === video) {
              document.exitPictureInPicture();
            } else {
              video.requestPictureInPicture();
            }
          } catch (err) { /* not available for this video */ }
        });
        wrap.appendChild(pip);
      }

      host.appendChild(wrap);
    } catch (e) { /* fail silent */ }
  }

  // Save button on tweet photos. Only images inside X's tweetPhoto container
  // count, so avatars, emoji, and link-card art never get a button.
  function addImageButtons(img) {
    try {
      if (img.dataset.vlDone) return;
      img.dataset.vlDone = '1';
      var host = img.closest('[data-testid="tweetPhoto"]') || img.parentElement;
      if (!host || host.querySelector('.vl-btns')) return;
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';

      var wrap = document.createElement('div');
      wrap.className = 'vl-btns';

      var save = document.createElement('button');
      save.className = 'vl-btn vl-save';
      save.type = 'button';
      save.title = STR.save;
      save.textContent = '●';
      save.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        onSaveClick(img, save, 'image', img.currentSrc || img.src || '');
      });
      wrap.appendChild(save);
      host.appendChild(wrap);
    } catch (e) { /* fail silent */ }
  }

  // ---------- viewing toggles ----------
  function applyViewingPrefs(video) {
    try {
      if (settings.muteDefault && !video.dataset.vlMuted) {
        video.dataset.vlMuted = '1';
        video.muted = true;
      }
      if (settings.rememberVolume && settings.volume != null && !video.dataset.vlVol) {
        video.dataset.vlVol = '1';
        video.volume = settings.volume;
      }
      if (settings.speed != null) video.playbackRate = settings.speed;
      if (settings.loop) video.loop = true;
      if (settings.autoplayOff && !video.dataset.vlPaused) {
        video.dataset.vlPaused = '1';
        // Pause X's timeline autoplay once; the user's own click still plays.
        video.addEventListener('play', function stopOnce(e) {
          if (!e.isTrusted) return;
          video.removeEventListener('play', stopOnce);
          if (!video.dataset.vlUserPlayed) video.pause();
        });
        video.addEventListener('click', function () {
          video.dataset.vlUserPlayed = '1';
        }, { once: true });
      }
      if (settings.rememberVolume && !video.dataset.vlVolWatch) {
        video.dataset.vlVolWatch = '1';
        video.addEventListener('volumechange', function (e) {
          if (!e.isTrusted) return;
          settings.volume = video.volume;
          chrome.storage.local.get('vlSettings', function (r) {
            var s = (r && r.vlSettings) || {};
            s.volume = video.volume;
            chrome.storage.local.set({ vlSettings: s });
          });
        });
      }
    } catch (e) { /* fail silent */ }
  }

  // ---------- reveal (session toggle, X only) ----------
  // Only automates the click X already offers this logged-in account.
  // If X withholds media server-side there is no button and nothing happens.
  var revealClicked = new WeakSet();

  function revealTick() {
    if (!revealSession || !settings.revealSiteOptIn) return;
    try {
      var buttons = document.querySelectorAll('button');
      var clicks = 0;
      for (var i = 0; i < buttons.length && clicks < 6; i++) {
        var b = buttons[i];
        if (revealClicked.has(b)) continue;
        var label = (b.innerText || '').trim();
        if (label !== 'Show') continue;
        // Must be inside a post or media container, not site chrome.
        if (!b.closest('article, [data-testid="primaryColumn"], [aria-label]')) continue;
        revealClicked.add(b);
        b.click();
        clicks++;
      }
    } catch (e) { /* fail silent */ }
  }

  // Health check used by tests and the weekly canary: does the page still
  // look like X enough for our selectors to mean something?
  function healthCheck(root) {
    try {
      var doc = root || document;
      return {
        articles: doc.querySelectorAll('article').length,
        videos: doc.querySelectorAll('video').length,
        tweetText: doc.querySelectorAll('[data-testid="tweetText"]').length
      };
    } catch (e) { return { articles: 0, videos: 0, tweetText: 0 }; }
  }

  // ---------- observer loop ----------
  var scanQueued = false;
  // One click saves every photo and video of a multi-media post, by
  // clicking each per-item save button (so every rule above applies).
  function addSaveAll(article) {
    try {
      if (article.dataset.vlAll) return;
      var wraps = article.querySelectorAll('.vl-btns');
      if (wraps.length < 2) return;
      article.dataset.vlAll = '1';
      var btn = document.createElement('button');
      btn.className = 'vl-btn vl-save-all';
      btn.type = 'button';
      btn.title = STR.saveAll;
      btn.textContent = '●' + wraps.length;
      btn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        article.querySelectorAll('.vl-btn.vl-save').forEach(function (s) {
          if (s.textContent !== '✓') s.click();
        });
        btn.textContent = '✓';
        btn.title = STR.saved;
      });
      wraps[0].appendChild(btn);
    } catch (e) { /* fail silent */ }
  }

  function scan() {
    scanQueued = false;
    try {
      document.querySelectorAll('video').forEach(function (v) {
        addButtons(v);
        applyViewingPrefs(v);
      });
      document.querySelectorAll('[data-testid="tweetPhoto"] img').forEach(addImageButtons);
      document.querySelectorAll('article').forEach(addSaveAll);
      revealTick();
    } catch (e) { /* fail silent */ }
  }

  function queueScan() {
    if (scanQueued) return;
    scanQueued = true;
    setTimeout(scan, 300);
  }

  loadSettings();
  queueScan();
  new MutationObserver(queueScan).observe(document.documentElement, {
    childList: true, subtree: true
  });

  // ---------- styles ----------
  var style = document.createElement('style');
  style.textContent = [
    '.vl-btns{position:absolute;top:8px;right:8px;z-index:20;display:flex;gap:6px;',
    'opacity:0;transition:opacity .15s}',
    '*:hover>.vl-btns,.vl-btns:hover{opacity:1}',
    '.vl-btn{width:30px;height:30px;border-radius:50%;border:none;cursor:pointer;',
    'background:rgba(13,15,20,.82);color:#14b8a6;font-size:13px;line-height:30px;',
    'text-align:center;padding:0}',
    '.vl-btn:hover{background:rgba(13,15,20,.95)}',
    '.vl-btn.vl-busy{color:#64748b}',
    '.vl-btn.vl-done{color:#22c55e}'
  ].join('');
  (document.head || document.documentElement).appendChild(style);

  // Expose the health check for the canary/test harness only.
  window.__vaultlinkHealth = healthCheck;
})();
