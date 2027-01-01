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

// ---- save this video (works on any site via activeTab) ----
function collectPageInfo() {
  var og = document.querySelector('meta[property="og:image"]');
  var video = document.querySelector('video');
  // Best thumbnail: grab the frame that is on screen right now, in the
  // page's own context (no cross-origin fetch involved). Falls back to the
  // poster/og:image URL if the canvas is tainted or the video isn't ready.
  var frame = null;
  if (video && video.readyState >= 2 && video.videoWidth) {
    try {
      var w = Math.min(320, video.videoWidth);
      var h = Math.round(video.videoHeight * (w / video.videoWidth));
      var c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(video, 0, 0, w, h);
      frame = c.toDataURL('image/jpeg', 0.8);
    } catch (e) { frame = null; }
  }
  return {
    url: location.href,
    title: document.title,
    frame: frame,
    poster: (video && video.poster) || (og && og.content) || null
  };
}

saveBtn.addEventListener('click', function () {
  saveResult.hidden = true;
  chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
    var tab = tabs[0];
    if (!tab || !tab.id) return;
    chrome.scripting.executeScript(
      { target: { tabId: tab.id }, func: collectPageInfo },
      function (results) {
        var info = (results && results[0] && results[0].result) ||
          { url: tab.url, title: tab.title, poster: null };
        finishSave(info);
      }
    );
  });
});

function finishSave(info) {
  var finish = function (thumb) {
    chrome.runtime.sendMessage({
      action: 'vl-save',
      item: { url: info.url, title: info.title, thumb: thumb }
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
