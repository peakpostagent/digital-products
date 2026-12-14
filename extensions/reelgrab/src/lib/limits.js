// limits.js — ReelGrab daily bulk-download metering + lifetime stats.
//
// Loaded in the service worker via importScripts() AND in the popup via a
// plain <script> tag. Exposes one global namespace: RgLimits.
//
// Model (the freemium strategy, from the competitive brief):
// - Single-click downloads are FREE and UNLIMITED forever — never metered.
// - Only "Download All" (bulk) counts against the free daily quota.
// - Pro ($12/yr) lifts the bulk quota entirely.
//
// Storage keys (chrome.storage.local):
//   rgBulkCount: { date: 'YYYY-MM-DD', files: N }  — today's bulk file count
//   rgStats:     { singles: N, bulkFiles: N }      — lifetime totals

var RgLimits = {
  // Free bulk-downloaded files per calendar day. More generous than every
  // paid competitor's free tier (IMDownloader gives 10).
  FREE_BULK_PER_DAY: 25,

  /** Local date as 'YYYY-MM-DD' — rollover follows the user's clock. */
  localDateStr: function () {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  },

  /**
   * Today's bulk usage, resetting automatically on date rollover.
   * @returns {Promise<{date:string, files:number, remaining:number}>}
   */
  getToday: function () {
    var today = RgLimits.localDateStr();
    return chrome.storage.local.get('rgBulkCount').then(function (data) {
      var rec = data.rgBulkCount;
      var files = (rec && rec.date === today && typeof rec.files === 'number')
        ? rec.files : 0;
      return {
        date: today,
        files: files,
        remaining: Math.max(0, RgLimits.FREE_BULK_PER_DAY - files)
      };
    });
  },

  /**
   * May a bulk download of n files proceed?
   * @param {number} n — files the bulk request wants to save
   * @param {boolean} isPaid — Pro users are never limited
   * @returns {Promise<{ok:boolean, remaining:number|null}>} remaining is null
   *   for Pro (unlimited).
   */
  canBulk: function (n, isPaid) {
    if (isPaid) return Promise.resolve({ ok: true, remaining: null });
    return RgLimits.getToday().then(function (today) {
      return { ok: n <= today.remaining, remaining: today.remaining };
    });
  },

  /** Record n bulk-downloaded files against today + lifetime stats. */
  recordBulk: function (n) {
    var today = RgLimits.localDateStr();
    return chrome.storage.local.get(['rgBulkCount', 'rgStats']).then(function (data) {
      var rec = data.rgBulkCount;
      var files = (rec && rec.date === today && typeof rec.files === 'number')
        ? rec.files : 0; // date changed -> counter resets
      var stats = data.rgStats || { singles: 0, bulkFiles: 0 };
      stats.bulkFiles = (stats.bulkFiles || 0) + n;
      return chrome.storage.local.set({
        rgBulkCount: { date: today, files: files + n },
        rgStats: stats
      });
    });
  },

  /** Record one single-click download (lifetime stats only — never metered). */
  recordSingle: function () {
    return chrome.storage.local.get('rgStats').then(function (data) {
      var stats = data.rgStats || { singles: 0, bulkFiles: 0 };
      stats.singles = (stats.singles || 0) + 1;
      return chrome.storage.local.set({ rgStats: stats });
    });
  },

  /** Lifetime totals. @returns {Promise<{singles:number, bulkFiles:number}>} */
  getStats: function () {
    return chrome.storage.local.get('rgStats').then(function (data) {
      var stats = data.rgStats || {};
      return {
        singles: stats.singles || 0,
        bulkFiles: stats.bulkFiles || 0
      };
    });
  }
};

// Reachable from the service worker global scope (and window in the popup).
if (typeof self !== 'undefined') {
  self.RgLimits = RgLimits;
}
