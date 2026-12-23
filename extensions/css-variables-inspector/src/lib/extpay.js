// extpay.js — ExtensionPay integration wrapper for CSS Variables Inspector Pro.
// Loaded in BOTH the service worker (via importScripts) and the sidebar panel
// (via <script> tag). Exposes a single global namespace: CviPro.
//
// Design notes (same pattern as Security Headers Pro / MCC Pro):
// - The official SDK is vendored at src/lib/extpay-sdk.js (auditable diff).
// - All billing and subscription lifecycle live on ExtensionPay/Stripe.
// - If ExtensionPay is unreachable or not yet registered, isPaidCached()
//   returns false and the extension behaves as pure free tier. The free
//   experience must never degrade because of a billing outage.
// - DevTools pages cannot use chrome.tabs, so the panel never opens the
//   payment page itself — it messages the service worker (proOpenPayment).

// The ExtensionPay extension ID — must match the extension registered on
// https://extensionpay.com (launch checklist item; until registered there,
// upgrade buttons lead to a 404 and Pro stays locked for everyone).
var CVI_EXTPAY_EXTENSION_ID = 'css-variables-inspector-pro';

// Feature flag — hide the entire Pro surface if needed (review, outage).
var CVI_PRO_ENABLED = true;

// Pricing shown in the upgrade banner. Must match the Plans configured on
// ExtensionPay. Kept here so price changes are a one-file edit.
var CVI_PRICE_MONTHLY = '$2.99/mo';
var CVI_PRICE_YEARLY = '$19/yr';

// How long a paid-status check stays fresh (6 hours, MCC pattern).
var CVI_PAID_CACHE_MS = 6 * 60 * 60 * 1000;

var CviPro = {
  /**
   * Instantiate the vendored SDK if present. Returns null when unavailable.
   */
  loadExtPaySdk: function () {
    try {
      if (typeof ExtPay === 'function') {
        return ExtPay(CVI_EXTPAY_EXTENSION_ID);
      }
    } catch (err) {
      console.warn('[CVI Pro] ExtensionPay SDK not available:', err);
    }
    return null;
  },

  /**
   * Start ExtensionPay background polling. Safe to call repeatedly.
   */
  startExtPay: function (extpay) {
    if (!extpay || typeof extpay.startBackground !== 'function') return;
    try {
      extpay.startBackground();
    } catch (err) {
      console.warn('[CVI Pro] Failed to start ExtensionPay background:', err);
    }
  },

  /**
   * Fetch paid status from ExtensionPay and cache it in storage.
   * @returns {Promise<boolean>} paid
   */
  refreshPaidStatus: function (extpay) {
    if (!CVI_PRO_ENABLED) return Promise.resolve(false);
    if (!extpay || typeof extpay.getUser !== 'function') {
      return Promise.resolve(false);
    }
    return extpay.getUser().then(function (user) {
      var paid = Boolean(user && user.paid);
      var record = { paid: paid, checkedAt: Date.now() };
      return chrome.storage.local.set({ cviProStatus: record }).then(function () {
        return paid;
      });
    }).catch(function (err) {
      console.warn('[CVI Pro] Unable to fetch ExtensionPay user:', err);
      return false;
    });
  },

  /**
   * Cached paid check: uses the stored status when fresh, otherwise refreshes.
   * @param {object|null} extpay — pass an instance when available (SW); the
   *   panel passes null to rely on the cache the SW maintains.
   * @returns {Promise<boolean>}
   */
  isPaidCached: function (extpay) {
    if (!CVI_PRO_ENABLED) return Promise.resolve(false);
    return chrome.storage.local.get('cviProStatus').then(function (data) {
      var s = data.cviProStatus;
      if (s && typeof s.paid === 'boolean' && Date.now() - (s.checkedAt || 0) < CVI_PAID_CACHE_MS) {
        return s.paid;
      }
      if (extpay) return CviPro.refreshPaidStatus(extpay);
      return Boolean(s && s.paid);
    });
  },

  /**
   * Open the hosted payment page. Only callable from the service worker
   * (DevTools pages have no chrome.tabs). Falls back to the public
   * extension page if the SDK is unavailable.
   */
  openPaymentPage: function (extpay) {
    if (extpay && typeof extpay.openPaymentPage === 'function') {
      extpay.openPaymentPage();
      return;
    }
    chrome.tabs.create({ url: 'https://extensionpay.com/extension/' + CVI_EXTPAY_EXTENSION_ID });
  }
};

// Make the namespace reachable from the service worker global scope.
if (typeof self !== 'undefined') {
  self.CviPro = CviPro;
}
