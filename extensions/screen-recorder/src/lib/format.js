// PeakRec — pure formatting / selection helpers.
// No Chrome APIs here so these functions can be unit-tested in Node.

/* eslint-disable no-unused-vars */

// Recording mime types we try, best first. VP9 gives the smallest files;
// VP8 is the universal fallback. MP4 export is a post-processing step
// (see docs/mp4-plan), not a recording format.
var PEAKREC_MIME_CANDIDATES = [
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm'
];

var PeakRecFormat = {
  MIME_CANDIDATES: PEAKREC_MIME_CANDIDATES,

  // Pick the first mime type the browser can record.
  // `isSupported` is MediaRecorder.isTypeSupported (injected for testability).
  pickMimeType: function (isSupported) {
    for (var i = 0; i < PEAKREC_MIME_CANDIDATES.length; i++) {
      var candidate = PEAKREC_MIME_CANDIDATES[i];
      try {
        if (isSupported(candidate)) return candidate;
      } catch (e) { /* treat errors as unsupported */ }
    }
    return 'video/webm';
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
