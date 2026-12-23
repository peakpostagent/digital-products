// PeakRec — pure formatting / selection helpers.
// No Chrome APIs here so these functions can be unit-tested in Node.

/* eslint-disable no-unused-vars */

// Recording mime types we try, best first, per output format.
// MP4 (H.264 + AAC) records natively in Chrome since mid-2024 (~126) — no
// transcoding step, and the file plays everywhere. Older Chromes fall back
// to WebM automatically. VP9 gives the smallest WebM files; VP8 is the
// universal WebM fallback.
var PEAKREC_MIME_CANDIDATES = {
  mp4: [
    'video/mp4;codecs="avc1.64001f,mp4a.40.2"',
    'video/mp4;codecs="avc1.42E01E,mp4a.40.2"',
    'video/mp4'
  ],
  webm: [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm'
  ]
};

var PeakRecFormat = {
  MIME_CANDIDATES: PEAKREC_MIME_CANDIDATES,

  // Pick the first mime type the browser can record, honoring the user's
  // preferred format ('mp4' or 'webm'; anything else means webm). An mp4
  // preference still falls through to webm candidates when unsupported.
  // `isSupported` is MediaRecorder.isTypeSupported (injected for testability).
  pickMimeType: function (isSupported, preferredFormat) {
    var order = (preferredFormat === 'mp4')
      ? PEAKREC_MIME_CANDIDATES.mp4.concat(PEAKREC_MIME_CANDIDATES.webm)
      : PEAKREC_MIME_CANDIDATES.webm;
    for (var i = 0; i < order.length; i++) {
      try {
        if (isSupported(order[i])) return order[i];
      } catch (e) { /* treat errors as unsupported */ }
    }
    return 'video/webm';
  },

  // True when this browser can record MP4 at all (drives the popup UI).
  mp4Supported: function (isSupported) {
    for (var i = 0; i < PEAKREC_MIME_CANDIDATES.mp4.length; i++) {
      try {
        if (isSupported(PEAKREC_MIME_CANDIDATES.mp4[i])) return true;
      } catch (e) { /* treat errors as unsupported */ }
    }
    return false;
  },

  // "screen-recording-2026-12-23_14-05-33.webm"
  buildFilename: function (date, ext) {
    function pad(n) { return String(n).padStart(2, '0'); }
    var stamp = date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
      '_' + pad(date.getHours()) + '-' + pad(date.getMinutes()) + '-' + pad(date.getSeconds());
    return 'screen-recording-' + stamp + '.' + (ext || 'webm');
  },

  // 65000 ms -> "1:05"; 3723000 ms -> "1:02:03"
  formatDuration: function (ms) {
    if (!ms || ms < 0) ms = 0;
    var totalSec = Math.floor(ms / 1000);
    var h = Math.floor(totalSec / 3600);
    var m = Math.floor((totalSec % 3600) / 60);
    var s = totalSec % 60;
    function pad(n) { return String(n).padStart(2, '0'); }
    if (h > 0) return h + ':' + pad(m) + ':' + pad(s);
    return m + ':' + pad(s);
  },

  // 12910000 -> "12.3 MB"
  formatBytes: function (n) {
    if (!n || n < 0) n = 0;
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    if (n < 1024 * 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB';
    return (n / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
  },

  // File extension for a recording mime type.
  extForMime: function (mimeType) {
    if (mimeType && mimeType.indexOf('mp4') !== -1) return 'mp4';
    return 'webm';
  }
};

// Browser pages: global. Node (Vitest): module export.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PeakRecFormat;
} else {
  self.PeakRecFormat = PeakRecFormat;
}
