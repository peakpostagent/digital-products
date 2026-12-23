/**
 * service-worker.js
 * Background service worker for the CSS Variables Inspector extension.
 *
 * Handles:
 *  - ExtensionPay subscription state for the Pro tier (lib/extpay.js)
 *  - Pro messages from the DevTools sidebar panel, which cannot use
 *    chrome.tabs itself (proGetStatus / proOpenPayment)
 */

// Pro libs — vendored ExtensionPay SDK + billing wrapper.
importScripts(
  '../lib/extpay-sdk.js',
  '../lib/extpay.js'
);

var extpay = null;
if (self.CviPro) {
  extpay = self.CviPro.loadExtPaySdk();
  self.CviPro.startExtPay(extpay);
}

chrome.runtime.onInstalled.addListener(function (_details) {
  // Reserved for migration logic if needed later.
});

// ---- Pro messages (sidebar panel → service worker) ----

chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
  if (message.action === 'proGetStatus') {
    self.CviPro.isPaidCached(extpay).then(function (paid) {
      sendResponse({ paid: paid });
    });
    return true; // keep message channel open for async response
  }

  if (message.action === 'proOpenPayment') {
    self.CviPro.openPaymentPage(extpay);
    sendResponse({ ok: true });
    return false;
  }

  return false;
});
