// pro.js — Security Headers Pro: watchlist storage, header diffing, and the
// scheduled re-scan pipeline. Loaded in the service worker (importScripts)
// and the popup (<script>). Exposes the global namespace ShWatch.
//
// Data model (chrome.storage.local):
//   shProWatchlist : [{ url, addedAt, lastScan: {grade, percentage, headers, scannedAt} | null }]
//   shProChanges   : [{ url, at, prevGrade, newGrade, added[], removed[], changed[] }]  (newest first, capped)
//   shProSettings  : { intervalMin, notify }
//
// "headers" in a scan snapshot holds ONLY the security headers this extension
// tracks (HEADER_DEFINITIONS names), lowercased — nothing else is retained.

var SH_WATCH_MAX_SITES = 20;      // sanity cap on watchlist size
var SH_CHANGES_MAX = 50;          // kept change-log entries
var SH_DEFAULT_INTERVAL_MIN = 360; // 6 hours between scheduled re-scans
var SH_ALARM_NAME = 'sh-pro-rescan';

var ShWatch = {
  // ---------------------------------------------------------------- storage

  getWatchlist: function () {
    return chrome.storage.local.get('shProWatchlist').then(function (d) {
      return d.shProWatchlist || [];
    });
  },

  saveWatchlist: function (list) {
    return chrome.storage.local.set({ shProWatchlist: list });
  },

  getSettings: function () {
    return chrome.storage.local.get('shProSettings').then(function (d) {
      var s = d.shProSettings || {};
      return {
        intervalMin: s.intervalMin || SH_DEFAULT_INTERVAL_MIN,
        notify: s.notify !== false
      };
    });
  },

  saveSettings: function (settings) {
    return chrome.storage.local.set({ shProSettings: settings });
  },

  getChanges: function () {
    return chrome.storage.local.get('shProChanges').then(function (d) {
      return d.shProChanges || [];
    });
  },

  /**
   * Add a URL to the watchlist (normalized to origin). Resolves to the
   * updated list, or rejects with a reason string.
   */
  addSite: function (rawUrl) {
    var origin;
    try {
      origin = new URL(rawUrl).origin;
    } catch (e) {
      return Promise.reject('Invalid URL');
    }
    if (origin.indexOf('http') !== 0) return Promise.reject('Only http(s) sites can be watched');

    return ShWatch.getWatchlist().then(function (list) {
      if (list.some(function (w) { return w.url === origin; })) {
        return Promise.reject('Already watching this site');
      }
      if (list.length >= SH_WATCH_MAX_SITES) {
        return Promise.reject('Watchlist is full (' + SH_WATCH_MAX_SITES + ' sites)');
      }
      list.push({ url: origin, addedAt: Date.now(), lastScan: null });
      return ShWatch.saveWatchlist(list).then(function () { return list; });
    });
  },

  removeSite: function (origin) {
    return ShWatch.getWatchlist().then(function (list) {
      var next = list.filter(function (w) { return w.url !== origin; });
      return ShWatch.saveWatchlist(next).then(function () { return next; });
    });
  },

  // ---------------------------------------------------------------- diffing

  /**
   * Reduce a raw header map to just the tracked security headers (lowercase).
   * Requires lib/headers.js (HEADER_DEFINITIONS) to be loaded first.
   */
  trackedSubset: function (headersMap) {
    var subset = {};
    var lowered = {};
    Object.keys(headersMap || {}).forEach(function (k) {
      lowered[k.toLowerCase()] = headersMap[k];
    });
    HEADER_DEFINITIONS.forEach(function (def) {
      var name = def.name.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(lowered, name)) {
        subset[name] = lowered[name];
      }
    });
    return subset;
  },

  /**
   * Compare two tracked-subset snapshots.
   * @returns {{added: string[], removed: string[], changed: string[]}|null}
   *   null when nothing differs.
   */
  diffSnapshots: function (prev, next) {
    var added = [];
    var removed = [];
    var changed = [];
    var names = {};
    Object.keys(prev || {}).forEach(function (n) { names[n] = true; });
    Object.keys(next || {}).forEach(function (n) { names[n] = true; });

    Object.keys(names).forEach(function (n) {
      var a = prev ? prev[n] : undefined;
      var b = next ? next[n] : undefined;
      if (a === undefined && b !== undefined) added.push(n);
      else if (a !== undefined && b === undefined) removed.push(n);
      else if (a !== b) changed.push(n);
    });

    if (!added.length && !removed.length && !changed.length) return null;
    return { added: added, removed: removed, changed: changed };
  },

  // ---------------------------------------------------------------- rescan

  /**
   * Re-scan every watched site, update snapshots, record and notify changes.
   * Runs in the service worker. Requires lib/headers.js globals and a
   * fetchHeadersForUrl(url) function in scope (service-worker.js provides it).
   * @param {Function} fetchFn — (url) => Promise<{headers, error}>
   * @param {boolean} notify — show chrome.notifications on changes
   * @returns {Promise<number>} number of sites where changes were detected
   */
  rescanAll: function (fetchFn, notify) {
    var changesFound = 0;

    return ShWatch.getWatchlist().then(function (list) {
      if (!list.length) return 0;

      // Sequential on purpose: gentle on the network, and the SW stays alive
      // for the duration of the awaited promise chain.
      var chain = Promise.resolve();
      list.forEach(function (entry) {
        chain = chain.then(function () {
          return fetchFn(entry.url).then(function (resp) {
            if (resp.error) return; // transient failure — keep old snapshot

            var subset = ShWatch.trackedSubset(resp.headers);
            var results = analyzeHeaders(resp.headers);
            var gradeInfo = calculateGrade(results);
            var prev = entry.lastScan;

            var diff = prev ? ShWatch.diffSnapshots(prev.headers, subset) : null;
            var gradeChanged = prev && prev.grade !== gradeInfo.grade;

            entry.lastScan = {
              grade: gradeInfo.grade,
              percentage: gradeInfo.percentage,
              headers: subset,
              scannedAt: Date.now()
            };

            if (prev && (diff || gradeChanged)) {
              changesFound++;
              return ShWatch.recordChange(entry.url, prev.grade, gradeInfo.grade, diff, notify);
            }
          });
        });
      });

      return chain.then(function () {
        return ShWatch.saveWatchlist(list).then(function () { return changesFound; });
      });
    });
  },

  /**
   * Append a change-log entry (capped) and optionally notify the user.
   */
  recordChange: function (url, prevGrade, newGrade, diff, notify) {
    var entry = {
      url: url,
      at: Date.now(),
      prevGrade: prevGrade,
      newGrade: newGrade,
      added: diff ? diff.added : [],
      removed: diff ? diff.removed : [],
      changed: diff ? diff.changed : []
    };

    return ShWatch.getChanges().then(function (log) {
      log.unshift(entry);
      if (log.length > SH_CHANGES_MAX) log.length = SH_CHANGES_MAX;
      return chrome.storage.local.set({ shProChanges: log });
    }).then(function () {
      if (!notify || typeof chrome.notifications === 'undefined') return;
      var parts = [];
      if (prevGrade !== newGrade) parts.push('Grade ' + prevGrade + ' → ' + newGrade);
      if (entry.removed.length) parts.push('removed: ' + entry.removed.join(', '));
      if (entry.added.length) parts.push('added: ' + entry.added.join(', '));
      if (entry.changed.length) parts.push('changed: ' + entry.changed.join(', '));
      try {
        chrome.notifications.create('sh-change-' + Date.now(), {
          type: 'basic',
          iconUrl: chrome.runtime.getURL('icons/icon128.png'),
          title: 'Security headers changed on ' + new URL(url).hostname,
          message: parts.join(' · ').slice(0, 300) || 'Header set changed'
        });
      } catch (e) {
        console.warn('[SH Pro] notification failed:', e);
      }
    });
  },

  /**
   * (Re)schedule the periodic re-scan alarm to the configured interval.
   */
  scheduleAlarm: function () {
    return ShWatch.getSettings().then(function (s) {
      return chrome.alarms.clear(SH_ALARM_NAME).then(function () {
        chrome.alarms.create(SH_ALARM_NAME, {
          periodInMinutes: s.intervalMin,
          delayInMinutes: Math.min(s.intervalMin, 5)
        });
      });
    });
  },

  // ---------------------------------------------------------------- export

  /**
   * Build a standalone HTML report of the whole watchlist (Pro export).
   * @returns {Promise<string>} HTML document string
   */
  buildHtmlReport: function () {
    return Promise.all([ShWatch.getWatchlist(), ShWatch.getChanges()]).then(function (res) {
      var list = res[0];
      var changes = res[1];
      var now = new Date();

      function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
          return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
        });
      }

      var rows = list.map(function (w) {
        var scan = w.lastScan;
        var headerList = scan ? Object.keys(scan.headers).map(function (n) {
          return '<code>' + esc(n) + '</code>';
        }).join(', ') : '—';
        return '<tr><td><a href="' + esc(w.url) + '">' + esc(w.url) + '</a></td>' +
          '<td class="g g-' + (scan ? esc(scan.grade).replace('+', 'p') : 'na') + '">' + (scan ? esc(scan.grade) : '—') + '</td>' +
          '<td>' + (scan ? esc(scan.percentage) + '%' : '—') + '</td>' +
          '<td>' + headerList + '</td>' +
          '<td>' + (scan ? new Date(scan.scannedAt).toLocaleString() : 'not scanned yet') + '</td></tr>';
      }).join('');

      var changeRows = changes.slice(0, 20).map(function (c) {
        var what = [];
        if (c.prevGrade !== c.newGrade) what.push('grade ' + esc(c.prevGrade) + ' → ' + esc(c.newGrade));
        if (c.removed.length) what.push('removed ' + esc(c.removed.join(', ')));
        if (c.added.length) what.push('added ' + esc(c.added.join(', ')));
        if (c.changed.length) what.push('changed ' + esc(c.changed.join(', ')));
        return '<tr><td>' + new Date(c.at).toLocaleString() + '</td><td>' + esc(c.url) + '</td><td>' + what.join(' · ') + '</td></tr>';
      }).join('');

      return '<!DOCTYPE html><html><head><meta charset="utf-8">' +
        '<title>Security Headers Report — ' + now.toLocaleDateString() + '</title>' +
        '<style>body{font:14px/1.5 system-ui,sans-serif;color:#1e1e2e;max-width:900px;margin:40px auto;padding:0 16px}' +
        'h1{font-size:22px}table{border-collapse:collapse;width:100%;margin:12px 0 28px}' +
        'th,td{border:1px solid #d5d8e0;padding:8px 10px;text-align:left;font-size:13px;vertical-align:top}' +
        'th{background:#f1f3f8}code{background:#f1f3f8;padding:1px 4px;border-radius:3px;font-size:12px}' +
        '.g{font-weight:700;text-align:center}.g-Ap,.g-A{color:#40a02b}.g-B{color:#df8e1d}.g-C{color:#fe640b}.g-D,.g-F{color:#d20f39}' +
        'footer{color:#8b90a0;font-size:12px;margin-top:24px}</style></head><body>' +
        '<h1>Security Headers — Watchlist Report</h1>' +
        '<p>Generated ' + now.toLocaleString() + ' · ' + list.length + ' site(s) watched</p>' +
        '<table><thead><tr><th>Site</th><th>Grade</th><th>Score</th><th>Security headers present</th><th>Last scanned</th></tr></thead>' +
        '<tbody>' + (rows || '<tr><td colspan="5">No watched sites yet.</td></tr>') + '</tbody></table>' +
        '<h1>Recent changes</h1>' +
        '<table><thead><tr><th>When</th><th>Site</th><th>What changed</th></tr></thead>' +
        '<tbody>' + (changeRows || '<tr><td colspan="3">No changes recorded.</td></tr>') + '</tbody></table>' +
        '<footer>Generated by the Security Headers Chrome extension (Pro).</footer>' +
        '</body></html>';
    });
  }
};

if (typeof self !== 'undefined') {
  self.ShWatch = ShWatch;
}
