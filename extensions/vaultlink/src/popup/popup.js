// VaultLink popup — one primary action, the session reveal toggle, lock
// status. Nothing else above the fold.

var saveBtn = document.getElementById('save-btn');
var saveResult = document.getElementById('save-result');
var revealToggle = document.getElementById('reveal-toggle');
var revealConfirm = document.getElementById('reveal-confirm');
var lockState = document.getElementById('lock-state');

// ---- lock status: a live toggle, not just an icon ----
function refreshLockState() {
  chrome.storage.local.get('vlPin', function (r) {
    if (!r.vlPin) { lockState.hidden = true; return; }
    lockState.hidden = false;
    chrome.storage.session.get('vlUnlocked', function (s) {
      var unlocked = !!(s && s.vlUnlocked);
      lockState.textContent = unlocked ? '🔓' : '🔒';
      lockState.title = unlocked
        ? 'Unlocked — click to lock the library now'
        : 'Locked — click to open the library and unlock';
    });
  });
}
refreshLockState();

lockState.addEventListener('click', function () {
  chrome.storage.session.get('vlUnlocked', function (s) {
    if (s && s.vlUnlocked) {
      // Instant lock from anywhere.
      chrome.storage.session.remove('vlUnlocked', function () { refreshLockState(); });
    } else {
      // Unlocking needs the PIN — that lives on the library's lock screen.
      chrome.tabs.create({ url: chrome.runtime.getURL('library/library.html') });
    }
  });
});

// ---- reveal toggle ----
chrome.storage.session.get('vlReveal', function (r) {
  revealToggle.checked = !!r.vlReveal;
});

revealToggle.addEventListener('change', function () {
  if (!revealToggle.checked) {
    chrome.storage.session.remove('vlReveal');
    revealConfirm.hidden = true;
    return;
  }
  // One-time (per activation) confirmation before it turns on.
  revealToggle.checked = false;
  revealConfirm.hidden = false;
});

document.getElementById('reveal-yes').addEventListener('click', function () {
  chrome.storage.session.set({ vlReveal: true }, function () {
    revealToggle.checked = true;
    revealConfirm.hidden = true;
  });
});

document.getElementById('reveal-no').addEventListener('click', function () {
  revealConfirm.hidden = true;
});

// ---- auto-scroll toggle (session-scoped, like reveal) ----
var scrollToggle = document.getElementById('scroll-toggle');
chrome.storage.session.get('vlAutoScroll', function (r) {
  scrollToggle.checked = !!(r && r.vlAutoScroll);
});
scrollToggle.addEventListener('change', function () {
  if (scrollToggle.checked) {
    chrome.storage.session.set({ vlAutoScroll: true });
  } else {
    chrome.storage.session.remove('vlAutoScroll');
  }
});

// ---- center autoplay toggle (session-scoped) ----
var centerToggle = document.getElementById('centerplay-toggle');
chrome.storage.session.get('vlCenterPlay', function (r) {
  centerToggle.checked = !!(r && r.vlCenterPlay);
});
centerToggle.addEventListener('change', function () {
  if (centerToggle.checked) {
    chrome.storage.session.set({ vlCenterPlay: true });
  } else {
    chrome.storage.session.remove('vlCenterPlay');
  }
});

// ---- save this video (works on any site via activeTab) ----
async function collectPageInfo() {
  // Video sites scatter many <video> elements around one page (hover
  // previews are videos too). Score them and capture from the best one:
  // the big player that actually has data, ideally the one playing.

  // Reddit (and other web-component sites) put the <video> inside open
  // shadow roots, where document.querySelectorAll never looks.
  function allVideos() {
    var out = [];
    function walk(root) {
      root.querySelectorAll('video').forEach(function (v) { out.push(v); });
      root.querySelectorAll('*').forEach(function (el) {
        if (el.shadowRoot) walk(el.shadowRoot);
      });
    }
    walk(document);
    return out;
  }

  // Step out of shadow roots too while walking up from a video.
  function climb(node) {
    if (!node) return null;
    if (node.parentElement) return node.parentElement;
    var root = node.getRootNode && node.getRootNode();
    return (root && root.host) || null;
  }

  function grab(video) {
    try {
      if (!video || video.readyState < 2 || !video.videoWidth) return null;
      var w = Math.min(320, video.videoWidth);
      var h = Math.round(video.videoHeight * (w / video.videoWidth));
      var c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(video, 0, 0, w, h);
      return c.toDataURL('image/jpeg', 0.8);
    } catch (e) { return null; } // tainted canvas or detached element
  }

  // The first seconds are intro/logo cards. If the playhead is still near
  // the start and we know the length, peek ~25% in for the shot, then put
  // the playhead back exactly where it was.
  function captureSmart(video) {
    var shot0 = grab(video);
    // Ready but uncapturable = tainted canvas (cross-origin src, e.g.
    // Reddit's CDN). Seeking can't fix that — skip straight to the poster.
    if (!shot0 && video.readyState >= 2 && video.videoWidth) {
      return Promise.resolve(null);
    }
    var t0 = video.currentTime;
    var d = video.duration;
    if (t0 >= 5 || !isFinite(d) || d <= 20) return Promise.resolve(shot0);
    var target = Math.min(Math.max(d * 0.25, 10), d - 1);
    return new Promise(function (resolve) {
      var done = false;
      function finish() {
        if (done) return;
        done = true;
        var shot = grab(video) || shot0;
        try { video.currentTime = t0; } catch (e) { /* ignore */ }
        resolve(shot);
      }
      var to = setTimeout(finish, 4000); // slow network: give up, keep shot0
      video.addEventListener('seeked', function h() {
        video.removeEventListener('seeked', h);
        clearTimeout(to);
        // One frame delay so the decoder has painted the new position.
        requestAnimationFrame(function () { setTimeout(finish, 50); });
      });
      try { video.currentTime = target; } catch (e) { finish(); }
    });
  }

  var vids = allVideos();
  vids.sort(function (a, b) {
    function score(v) {
      var s = (v.videoWidth || 0) * (v.videoHeight || 0);
      if (v.readyState >= 2) s += 1e7;
      if (!v.paused || v.currentTime > 0) s += 5e7; // the one being watched
      return s;
    }
    return score(b) - score(a);
  });

  var frame = null;
  for (var i = 0; i < Math.min(vids.length, 3) && !frame; i++) {
    if (!vids[i].videoWidth || vids[i].readyState < 2) continue;
    frame = await captureSmart(vids[i]);
  }

  var og = document.querySelector('meta[property="og:image"]');
  var posterUrl = (vids[0] && vids[0].poster) || (og && og.content) || null;

  // Feed pages (TikTok For You, Reddit front page, endless scrollers) keep
  // one generic URL for every video — useless to reopen and a false
  // "duplicate" on every save. Walk up from the chosen video (crossing
  // shadow roots: TikTok needs ~9 hops, Reddit crosses its player's root)
  // to find the post's own permalink.
  var pageUrl = location.href;
  var pageTitle = document.title;

  // Accept only links that point at one specific post — never a section
  // or browse page (Pornhub's nav "/video" link made saves open the
  // site's main page).
  function postLike(href) {
    return /\/video\/\d{5,}/.test(href) ||
      /\/comments\/[a-z0-9]{4,}/i.test(href) ||
      /\/status\/\d{8,}/.test(href) ||
      /\/shorts\/[\w-]{5,}/.test(href) ||
      /\/photo\/\d/.test(href) ||
      /\/p\/[\w-]{5,}/.test(href) ||
      /\/reels?\/[\w-]{5,}/.test(href);
  }

  // Instagram's nearest anchor is often a comment permalink
  // (/p/POST/c/123/ or /reel/POST/c/123/) — trim it back to the post.
  function trimToPost(href) {
    return href.replace(/(\/(?:p|reel|reels)\/[\w-]{5,})\/c\/.*$/, '$1/');
  }

  // Only hunt for a permalink on a real multi-post feed. A page with a
  // single player (every ordinary watch page) already has the right URL.
  if (vids.length > 1 && !/\/(video|photo|status|watch|shorts|reel|comments|p)s?[/?]/.test(location.pathname + '/')) {
    var node = vids[0];
    var tkId = null;
    var tkUser = null;
    for (var up = 0; node && up < 20; up++) {
      // Reddit posts carry their link and title as attributes.
      if (node.getAttribute) {
        var pl = node.getAttribute('permalink');
        if (pl) {
          try { pageUrl = new URL(pl, location.origin).href; } catch (e) { /* keep */ }
          pageTitle = node.getAttribute('post-title') || pageTitle;
          break;
        }
      }
      // TikTok wrappers carry the 19-digit video id in their element id.
      if (!tkId && node.id) {
        var idm = String(node.id).match(/(\d{15,})/);
        if (idm) tkId = idm[1];
      }
      // Stop at any container that holds other posts' videos too: an anchor
      // found there would be some OTHER video's permalink (a save that
      // reopens as a random video).
      if (node.querySelectorAll && node.querySelectorAll('video').length > 1) break;
      if (node.querySelector) {
        if (!tkUser) {
          var ua = node.querySelector('a[href*="/@"]');
          var um = ua && (ua.getAttribute('href') || '').match(/@[A-Za-z0-9_.-]+/);
          if (um) tkUser = um[0];
        }
        var as = node.querySelectorAll(
          'a[href*="/video/"], a[href*="/photo/"], a[href*="/shorts/"], a[href*="/reel"], a[href*="/comments/"], a[href*="/p/"]');
        var hit = null;
        for (var k = 0; k < as.length && !hit; k++) {
          if (postLike(as[k].href)) hit = trimToPost(as[k].href);
        }
        if (hit) { pageUrl = hit; break; }
      }
      node = climb(node);
    }
    // No anchor inside the post itself (TikTok FYP): build the permalink
    // from the wrapper's video id + the post's author link.
    if (pageUrl === location.href && tkId && tkUser &&
        location.hostname.indexOf('tiktok.com') !== -1) {
      pageUrl = 'https://www.tiktok.com/' + tkUser + '/video/' + tkId;
    }
  }

  // A direct http(s) media URL makes offline copies possible later. A
  // blob: source usually means chunked streaming — but TikTok and
  // Instagram keep a direct MP4 address in JSON embedded in the page
  // (the same data dedicated downloaders read).
  var mediaSrc = (vids[0] && vids[0].currentSrc) || '';
  if (!/^https?:/.test(mediaSrc)) {
    mediaSrc = '';
    try {
      if (location.hostname.indexOf('tiktok.com') !== -1) {
        var tkData = document.getElementById('__UNIVERSAL_DATA_FOR_REHYDRATION__');
        if (tkData) {
          var scope = JSON.parse(tkData.textContent)['__DEFAULT_SCOPE__'] || {};
          var detail = scope['webapp.video-detail'];
          var play = detail && detail.itemInfo && detail.itemInfo.itemStruct &&
            detail.itemInfo.itemStruct.video && detail.itemInfo.itemStruct.video.playAddr;
          if (play) mediaSrc = play;
        }
      } else if (location.hostname.indexOf('instagram.com') !== -1 &&
                 /\/(p|reel|reels)\//.test(location.pathname)) {
        // Single-post pages embed video_versions in a JSON script blob.
        var scripts = document.querySelectorAll('script[type="application/json"]');
        for (var si = 0; si < scripts.length && !mediaSrc; si++) {
          var mm = scripts[si].textContent.match(/"video_versions":\s*\[\s*\{[^}]*?"url":\s*"([^"]+)"/);
          if (mm) mediaSrc = mm[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/');
        }
      }
    } catch (e) { mediaSrc = ''; }
  }
  var info = {
    url: pageUrl,
    title: pageTitle,
    frame: frame,
    poster: posterUrl,
    mediaUrl: /^https?:/.test(mediaSrc) ? mediaSrc : null
  };
  if (frame || !posterUrl) return info;

  // No frame but there is a poster URL: fetch it HERE, in the page's own
  // context — the site's CDN usually allows its own pages but blocks the
  // extension popup. Returning a promise is fine for executeScript.
  return fetch(posterUrl).then(function (r) {
    if (!r.ok) throw 0;
    return r.blob();
  }).then(function (blob) {
    return new Promise(function (resolve) {
      var fr = new FileReader();
      fr.onload = function () { info.frame = fr.result; resolve(info); };
      fr.onerror = function () { resolve(info); };
      fr.readAsDataURL(blob);
    });
  }).catch(function () { return info; });
}

saveBtn.addEventListener('click', function () {
  saveResult.hidden = true;
  chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
    var tab = tabs[0];
    if (!tab || !tab.id) return;
    // allFrames: players are often inside an iframe. Prefer the frame that
    // produced a real thumbnail; keep the TOP page's url/title either way.
    chrome.scripting.executeScript(
      { target: { tabId: tab.id, allFrames: true }, func: collectPageInfo },
      function (results) {
        var all = (results || []).map(function (r) { return r && r.result; })
          .filter(Boolean);
        var top = all[0] || { url: tab.url, title: tab.title, poster: null };
        var best = all.find(function (r) { return r.frame; }) ||
          all.find(function (r) { return r.poster; }) || top;
        var withMedia = all.find(function (r) { return r.mediaUrl; });
        finishSave({
          url: top.url || tab.url,
          title: top.title || tab.title,
          frame: best.frame || null,
          poster: best.poster || null,
          mediaUrl: (withMedia && withMedia.mediaUrl) || null
        });
      }
    );
  });
});

function finishSave(info) {
  var finish = function (thumb) {
    chrome.runtime.sendMessage({
      action: 'vl-save',
      item: { url: info.url, title: info.title, thumb: thumb, mediaUrl: info.mediaUrl || null }
    }, function (res) {
      saveResult.hidden = false;
      if (res && res.saved) {
        saveResult.textContent = 'Saved to your library.';
        saveResult.classList.remove('err');
      } else if (res && res.duplicate) {
        saveResult.textContent = 'Already in your library.';
        saveResult.classList.remove('err');
      } else {
        saveResult.textContent = 'Could not save this page.';
        saveResult.classList.add('err');
      }
    });
  };

  // A frame captured on the page is already a data URL — use it directly.
  if (info.frame) { finish(info.frame); return; }
  if (!info.poster) { finish(null); return; }
  // Downscale the poster in the popup context (extension page: no CORS
  // issue for permissive hosts; any failure just means no thumbnail).
  fetch(info.poster)
    .then(function (r) { if (!r.ok) throw 0; return r.blob(); })
    .then(createImageBitmap)
    .then(function (bmp) {
      var w = Math.min(320, bmp.width);
      var h = Math.round(bmp.height * (w / bmp.width));
      var c = new OffscreenCanvas(w, h);
      c.getContext('2d').drawImage(bmp, 0, 0, w, h);
      return c.convertToBlob({ type: 'image/jpeg', quality: 0.8 });
    })
    .then(function (jpeg) {
      var fr = new FileReader();
      fr.onload = function () { finish(fr.result); };
      fr.onerror = function () { finish(null); };
      fr.readAsDataURL(jpeg);
    })
    .catch(function () { finish(null); });
}

// ---- library link ----
document.getElementById('open-library').addEventListener('click', function (e) {
  e.preventDefault();
  chrome.tabs.create({ url: chrome.runtime.getURL('library/library.html') });
});
