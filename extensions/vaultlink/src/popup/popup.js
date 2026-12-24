// VaultLink popup — one primary action, the session reveal toggle, lock
// status. Nothing else above the fold.

var saveBtn = document.getElementById('save-btn');
var saveResult = document.getElementById('save-result');
var revealToggle = document.getElementById('reveal-toggle');
var revealConfirm = document.getElementById('reveal-confirm');
var lockState = document.getElementById('lock-state');

// ---- lock status ----
chrome.storage.local.get('vlPin', function (r) {
  if (!r.vlPin) { lockState.textContent = ''; return; }
  chrome.storage.session.get('vlUnlocked', function (s) {
    lockState.textContent = s.vlUnlocked ? '🔓' : '🔒';
    lockState.title = s.vlUnlocked ? 'Library unlocked' : 'Library locked';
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
  return {
    url: location.href,
    title: document.title,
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
