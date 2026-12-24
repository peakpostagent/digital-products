// PeakRec — one-time microphone grant page.
// The offscreen document (current-tab recording) can't show a permission
// prompt, so the grant is collected here once; after that, tab recordings
// mix the mic in silently. Screen/window mode never needs this page — its
// prompt anchors to the recorder tab.

// ----- user-facing strings -----
var STR = {
  granted: 'Microphone allowed \u2014 closing\u2026',
  denied: 'Microphone was blocked. To use it in recordings, allow it for this extension in Chrome\u2019s site settings, or record without the mic.'
};
// --------------------------------

var statusEl = document.getElementById('status');
var hintEl = document.getElementById('hint');

navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
  stream.getTracks().forEach(function (t) { t.stop(); }); // grant is all we needed
  statusEl.textContent = STR.granted;
  hintEl.hidden = false;
  setTimeout(function () { window.close(); }, 1200);
}).catch(function () {
  statusEl.textContent = STR.denied;
});
