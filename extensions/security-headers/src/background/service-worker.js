/**
 * Security Headers — Background service worker.
 *
 * Handles:
 *  - Updating the extension badge with the letter grade
 *  - Fetching headers from arbitrary URLs (batch scan / compare) via the
 *    extension's own fetch, which has host_permissions: <all_urls>
 *  - Pro: ExtensionPay subscription state, the scheduled watchlist re-scan
 *    (chrome.alarms), and change notifications (lib/extpay.js + lib/pro.js)
 */

// Pro libs — vendored ExtensionPay SDK, billing wrapper, watchlist engine,
// and the header analyzer shared with the popup.
// importScripts exists only in Chrome's service-worker context; the Firefox
// build runs this file as an event page and preloads these libs through
// background.scripts in its manifest.
if (typeof importScripts === 'function') {
  importScripts(
    '../lib/extpay-sdk.js',
    '../lib/extpay.js',
    '../lib/headers.js',
    '../lib/pro.js'
  );
}

var extpay = null;
if (self.ShPro) {
  extpay = self.ShPro.loadExtPaySdk();
  self.ShPro.startExtPay(extpay);
}

// Schedule the periodic re-scan on install/update and on browser startup.
chrome.runtime.onInstalled.addListener(function () {
  if (self.ShWatch) self.ShWatch.scheduleAlarm();
});
chrome.runtime.onStartup.addListener(function () {
  if (self.ShWatch) self.ShWatch.scheduleAlarm();
});

// Periodic watchlist re-scan — Pro users only; silently idle otherwise.
chrome.alarms.onAlarm.addListener(function (alarm) {
  if (alarm.name !== 'sh-pro-rescan' || !self.ShWatch || !self.ShPro) return;
  self.ShPro.isPaidCached(extpay).then(function (paid) {
    if (!paid) return;
    return self.ShWatch.getSettings().then(function (s) {
      return self.ShWatch.rescanAll(fetchHeadersForUrl, s.notify);
    });
  }).catch(function (err) {
    console.warn('[SH Pro] scheduled rescan failed:', err);
  });
});

/**
 * Update the extension badge with the grade letter and color.
 * @param {number} tabId
 * @param {string} grade
 */
function updateBadge(tabId, grade) {
  var colorMap = {
    'A+': '#40a02b',
    'A':  '#40a02b',
    'B':  '#df8e1d',
    'C':  '#fe640b',
    'D':  '#d20f39',
    'F':  '#d20f39'
  };

  var bgColor = colorMap[grade] || '#6c7086';

  chrome.action.setBadgeText({ text: grade, tabId: tabId });
  chrome.action.setBadgeBackgroundColor({ color: bgColor, tabId: tabId });
}

/**
 * Fetch headers for an arbitrary URL directly from the extension context.
 * Uses a HEAD request, falls back to GET if HEAD fails (some servers reject HEAD).
 * @param {string} url
 * @returns {Promise<Object>} { url, headers, error }
 */
async function fetchHeadersForUrl(url) {
  var attempts = [{ method: 'HEAD' }, { method: 'GET' }];

  for (var i = 0; i < attempts.length; i++) {
    try {
      var response = await fetch(url, {
        method: attempts[i].method,
        credentials: 'omit',
        redirect: 'follow',
        cache: 'no-store'
      });

      var headers = {};
      response.headers.forEach(function (value, key) {
        headers[key] = value;
      });

      return { url: response.url || url, headers: headers, status: response.status, error: null };
    } catch (err) {
      if (i === attempts.length - 1) {
        return { url: url, headers: {}, error: err && err.message ? err.message : 'Fetch failed' };
      }
    }
  }

  return { url: url, headers: {}, error: 'Fetch failed' };
}

/**
 * Listen for messages from the popup.
 */
chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
  if (message.action === 'updateBadge') {
    updateBadge(message.tabId, message.grade);
    sendResponse({ ok: true });
    return false;
  }

  if (message.action === 'fetchHeaders') {
    fetchHeadersForUrl(message.url).then(sendResponse);
    return true; // keep message channel open for async response
  }

  // ---- Pro messages (popup → service worker) ----

  if (message.action === 'proGetStatus') {
    self.ShPro.isPaidCached(extpay).then(function (paid) {
      sendResponse({ paid: paid });
    });
    return true;
  }

  if (message.action === 'proOpenPayment') {
    self.ShPro.openPaymentPage(extpay);
    sendResponse({ ok: true });
    return false;
  }

  if (message.action === 'proRescanNow') {
    self.ShPro.isPaidCached(extpay).then(function (paid) {
      if (!paid) return { ok: false, error: 'Pro required' };
      return self.ShWatch.getSettings().then(function (s) {
        return self.ShWatch.rescanAll(fetchHeadersForUrl, s.notify).then(function (changes) {
          return { ok: true, changes: changes };
        });
      });
    }).then(sendResponse);
    return true;
  }

  if (message.action === 'proReschedule') {
    self.ShWatch.scheduleAlarm().then(function () {
      sendResponse({ ok: true });
    });
    return true;
  }
});
