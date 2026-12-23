// pro.js — CSS Variables Inspector Pro: design-token export builders,
// per-site palette snapshots, and snapshot diffing. Loaded in the sidebar
// panel (<script>) and testable under Node (module.exports guard).
// Exposes the global namespace CviTokens.
//
// Data model (chrome.storage.local):
//   cviProSnapshots : { [origin]: [{ at, count, vars: {name: value} }, ...] }
//                     newest first, capped per origin and across origins
//   cviProStatus    : { paid, checkedAt }   (written by lib/extpay.js)
//
// A snapshot stores ONLY CSS custom property names and values from the
// inspected page — no URLs beyond the origin key, no page content.

var CVI_SNAPSHOTS_PER_ORIGIN = 5;  // kept snapshots per site
var CVI_MAX_ORIGINS = 30;          // sanity cap on tracked sites

var CviTokens = {
  // ---------------------------------------------------------------- helpers

  /**
   * Check if a string looks like a CSS color value (same heuristic the
   * free panel uses for swatches).
   */
  isColorValue: function (val) {
    if (!val || typeof val !== 'string') return false;
    val = val.trim();
    if (/^#([0-9a-fA-F]{3,8})$/.test(val)) return true;
    if (/^(rgb|rgba|hsl|hsla|hwb|lab|lch|oklch|oklab|color)\s*\(/.test(val)) return true;
    var named = [
      'red', 'blue', 'green', 'black', 'white', 'gray', 'grey', 'orange', 'purple',
      'yellow', 'cyan', 'magenta', 'pink', 'brown', 'transparent', 'currentcolor',
      'navy', 'teal', 'olive', 'maroon', 'aqua', 'lime', 'silver', 'fuchsia'
    ];
    return named.indexOf(val.toLowerCase()) !== -1;
  },

  /**
   * Check if a string looks like a CSS dimension (number + unit).
   */
  isDimensionValue: function (val) {
    if (!val || typeof val !== 'string') return false;
    return /^-?(\d+\.?\d*|\.\d+)(px|rem|em|%|vh|vw|vmin|vmax|ch|ex|pt|s|ms|fr|deg)$/.test(val.trim());
  },

  /**
   * Sorted variable names of a vars map.
   */
  sortedNames: function (vars) {
    return Object.keys(vars || {}).sort(function (a, b) {
      return a.localeCompare(b);
    });
  },

  // ---------------------------------------------------------------- exports

  /**
   * Build a CSS :root block from a vars map {"--name": "value"}.
   */
  buildCss: function (vars) {
    var names = CviTokens.sortedNames(vars);
    var lines = names.map(function (n) {
      return '  ' + n + ': ' + vars[n] + ';';
    });
    return ':root {\n' + lines.join('\n') + '\n}\n';
  },

  /**
   * Build SCSS variable declarations from a vars map.
   * --color-primary: #fff  →  $color-primary: #fff;
   * var() references are kept as-is (valid in SCSS output).
   */
  buildScss: function (vars) {
    var names = CviTokens.sortedNames(vars);
    var lines = names.map(function (n) {
      return '$' + n.replace(/^--/, '') + ': ' + vars[n] + ';';
    });
    return lines.join('\n') + '\n';
  },

  /**
   * Build a W3C-design-tokens-style JSON document from a vars map.
   * { "color-primary": { "$value": "#fff", "$type": "color" } }
   */
  buildJson: function (vars) {
    var names = CviTokens.sortedNames(vars);
    var out = {};
    names.forEach(function (n) {
      var token = { $value: vars[n] };
      if (CviTokens.isColorValue(vars[n])) token.$type = 'color';
      else if (CviTokens.isDimensionValue(vars[n])) token.$type = 'dimension';
      out[n.replace(/^--/, '')] = token;
    });
    return JSON.stringify(out, null, 2) + '\n';
  },

  /**
   * Build export text in the requested format.
   * @param {string} format — 'css' | 'scss' | 'json'
   */
  buildExport: function (format, vars) {
    if (format === 'scss') return CviTokens.buildScss(vars);
    if (format === 'json') return CviTokens.buildJson(vars);
    return CviTokens.buildCss(vars);
  },

  /**
   * Suggested download filename per format.
   */
  exportFilename: function (format, origin) {
    var host = 'tokens';
    try {
      host = new URL(origin).hostname.replace(/^www\./, '') || 'tokens';
    } catch (e) { /* keep default */ }
    if (format === 'scss') return '_' + host + '-tokens.scss';
    if (format === 'json') return host + '-tokens.json';
    return host + '-tokens.css';
  },

  // ---------------------------------------------------------------- diffing

  /**
   * Compare two vars maps.
   * @returns {{added: [{name, value}], removed: [{name, value}],
   *            changed: [{name, from, to}]}|null} null when nothing differs.
   */
  diffVars: function (prev, next) {
    var added = [];
    var removed = [];
    var changed = [];
    var names = {};
    Object.keys(prev || {}).forEach(function (n) { names[n] = true; });
    Object.keys(next || {}).forEach(function (n) { names[n] = true; });

    CviTokens.sortedNames(names).forEach(function (n) {
      var a = prev ? prev[n] : undefined;
      var b = next ? next[n] : undefined;
      if (a === undefined && b !== undefined) added.push({ name: n, value: b });
      else if (a !== undefined && b === undefined) removed.push({ name: n, value: a });
      else if (a !== b) changed.push({ name: n, from: a, to: b });
    });

    if (!added.length && !removed.length && !changed.length) return null;
    return { added: added, removed: removed, changed: changed };
  },

  // ---------------------------------------------------------------- storage

  getAllSnapshots: function () {
    return chrome.storage.local.get('cviProSnapshots').then(function (d) {
      return d.cviProSnapshots || {};
    });
  },

  /**
   * Latest snapshot for an origin, or null.
   */
  getLatestSnapshot: function (origin) {
    return CviTokens.getAllSnapshots().then(function (all) {
      var list = all[origin] || [];
      return list.length ? list[0] : null;
    });
  },

  /**
   * Save a snapshot for an origin (newest first, capped). Evicts the
   * least-recently-snapshotted origin when over the origins cap.
   * @returns {Promise<{prev: object|null, count: number}>} the snapshot that
   *   was latest before this save (for immediate diffing) and how many
   *   snapshots the origin now has.
   */
  saveSnapshot: function (origin, vars) {
    return CviTokens.getAllSnapshots().then(function (all) {
      var list = all[origin] || [];
      var prev = list.length ? list[0] : null;

      list.unshift({ at: Date.now(), count: Object.keys(vars).length, vars: vars });
      if (list.length > CVI_SNAPSHOTS_PER_ORIGIN) list.length = CVI_SNAPSHOTS_PER_ORIGIN;
      all[origin] = list;

      // Cap tracked origins: drop the origin whose newest snapshot is oldest.
      var origins = Object.keys(all);
      while (origins.length > CVI_MAX_ORIGINS) {
        var oldest = null;
        var oldestAt = Infinity;
        origins.forEach(function (o) {
          if (o === origin) return; // never evict the one just saved
          var at = (all[o][0] && all[o][0].at) || 0;
          if (at < oldestAt) { oldestAt = at; oldest = o; }
        });
        if (!oldest) break;
        delete all[oldest];
        origins = Object.keys(all);
      }

      return chrome.storage.local.set({ cviProSnapshots: all }).then(function () {
        return { prev: prev, count: list.length };
      });
    });
  }
};

// Reachable from extension pages and the service worker global scope.
if (typeof self !== 'undefined') {
  self.CviTokens = CviTokens;
}
// Testable under Node/Vitest.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CviTokens;
}
