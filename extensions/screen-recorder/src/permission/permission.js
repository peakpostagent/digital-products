// PeakRec — one-time microphone permission grant.
// Once granted here, the offscreen recording host can open the mic silently.

// ----- user-facing strings -----
var STR = {
  granted: 'Microphone enabled. You can close this tab and start recording.',
  denied: 'Microphone was blocked. Click the mic icon in the address bar to allow it, then reload this page.'
};
// --------------------------------

var statusEl = document.getElementById('status');

navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
  // We only needed the grant — release the mic immediately.
  stream.getTracks().forEach(function (t) { t.stop(); });
  statusEl.textContent = STR.granted;
  statusEl.className = 'ok';
  setTimeout(function () { window.close(); }, 1800);
}).catch(function () {
  statusEl.textContent = STR.denied;
  statusEl.className = 'err';
});
