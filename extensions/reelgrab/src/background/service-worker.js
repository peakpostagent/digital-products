// service-worker.js — ReelGrab background (MV3, non-module).
//
// Receives download requests from the content script and the popup, enforces
// the freemium rules (singles always free; bulk metered at 25 files/day for
// free users), and performs the actual chrome.downloads.download calls.
//
// Uses importScripts (classic worker, no modules) per repo conventions.

importScripts(
  '../lib/extpay-sdk.js', // vendored ExtensionPay SDK (verbatim copy)
  '../lib/extpay.js',     // RgPro namespace
  '../lib/limits.js'      // RgLimits namespace
);

// --- User-facing strings (none shown directly by the SW; filenames only) -----
var SW_STRINGS = {
  downloadFolder: 'ReelGrab',   // subfolder inside the user's Downloads
  fallbackUsername: 'instagram' // used when a post carries no username
};

// --- ExtensionPay bootstrap ---------------------------------------------------
// Must run at every SW startup (MV3 workers are ephemeral). If ExtensionPay
// is unreachable, everything below degrades gracefully to the free tier.
var extpay = RgPro.loadExtPaySdk();
RgPro.startExtPay(extpay);

// --- Filename helpers ---------------------------------------------------------

/** Keep filenames readable + safe: letters, digits, dot, dash, underscore. */
function sanitizeName(value, fallback) {
  var cleaned = String(value || '').replace(/[^A-Za-z0-9._-]/g, '');
  return cleaned || fallback;
}

/**
 * Build "ReelGrab/{username}_{code}{_n}.{mp4|jpg}".
 * @param {object} item — cached media item from the interceptor
 * @param {number|null} index — 1-based position for bulk files, null for singles
 */
function buildFilename(item, index) {
  var username = sanitizeName(item.username, SW_STRINGS.fallbackUsername);
  var code = sanitizeName(item.code || item.pk, 'media');
  var suffix = index ? '_' + index : '';
  var ext = item.isVideo ? 'mp4' : 'jpg';
  return SW_STRINGS.downloadFolder + '/' + username + '_' + code + suffix + '.' + ext;
}

/**
 * Download one item. Resolves true on success, false on any failure.
 * Never rejects — bulk loops keep going past individual failures.
 */
function downloadItem(item, index) {
  return new Promise(function (resolve) {
    var url = item.isVideo ? item.videoUrl : (item.imageUrl || item.videoUrl);
    if (!url) return resolve(false);
    try {
      chrome.downloads.download(
        { url: url, filename: buildFilename(item, index) },
        function (downloadId) {
          if (chrome.runtime.lastError || downloadId === undefined) {
            console.warn('[ReelGrab] download failed:',
              chrome.runtime.lastError && chrome.runtime.lastError.message);
            return resolve(false);
          }
          resolve(true);
        }
      );
    } catch (err) {
      console.warn('[ReelGrab] download threw:', err);
      resolve(false);
    }
  });
}

/** Promise-based sleep for the bulk stagger. */
function wait(ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

// --- Request handlers ---------------------------------------------------------

/** Single download: always free, always unlimited. */
function handleSingle(items) {
  var item = Array.isArray(items) && items[0];
  if (!item) return Promise.resolve({ ok: false, reason: 'bad-request' });
  return downloadItem(item, null).then(function (ok) {
    if (!ok) return { ok: false, reason: 'download-error' };
    return RgLimits.recordSingle().then(function () {
      return { ok: true };
    });
  });
}

/** Bulk download: metered for free users, staggered 200 ms per file. */
function handleBulk(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return Promise.resolve({ ok: false, reason: 'bad-request' });
  }
  return RgPro.isPaidCached(extpay).then(function (paid) {
    return RgLimits.canBulk(items.length, paid).then(function (check) {
      if (!check.ok) {
        return { ok: false, reason: 'limit', remaining: check.remaining };
      }
      // Sequential with a 200 ms stagger so we neither hammer the CDN nor
      // trip Chrome's multiple-download throttling.
      var saved = 0;
      var chain = Promise.resolve();
      items.forEach(function (item, i) {
        chain = chain.then(function () {
          return downloadItem(item, i + 1).then(function (ok) {
            if (ok) saved++;
            return wait(200);
          });
        });
      });
      return chain.then(function () {
        if (saved === 0) return { ok: false, reason: 'download-error' };
        return RgLimits.recordBulk(saved).then(function () {
          return { ok: true, n: saved };
        });
      });
    });
  });
}

/** Status snapshot for the popup. */
function handleGetStatus() {
  return RgPro.isPaidCached(extpay).then(function (paid) {
    return Promise.all([RgLimits.getToday(), RgLimits.getStats()])
      .then(function (results) {
        return {
          paid: paid,
          today: { files: results[0].files, remaining: results[0].remaining },
          stats: results[1]
        };
      });
  });
}

// --- Message router -----------------------------------------------------------
chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (!msg || typeof msg.action !== 'string') return false;

  if (msg.action === 'rg-download') {
    handleSingle(msg.items).then(sendResponse);
    return true; // async response
  }
  if (msg.action === 'rg-bulk') {
    handleBulk(msg.items).then(sendResponse);
    return true;
  }
  if (msg.action === 'rg-get-status') {
    handleGetStatus().then(sendResponse);
    return true;
  }
  if (msg.action === 'rg-open-payment') {
    RgPro.openPaymentPage(extpay);
    sendResponse({ ok: true });
    return false;
  }
  return false;
});
