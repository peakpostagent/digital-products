// PeakRec popup — start/stop controls and option toggles.

// ----- user-facing strings -----
var STR = {
  errCancelled: '', // picker cancelled — not an error worth showing
  errAlready: 'A recording is already running.',
  errStartFailed: 'Could not start recording: ',
  errStopFailed: 'Could not stop the recording. Try the Stop sharing bar on screen.',
  mp4Unavailable: 'MP4 — needs a newer Chrome'
};
// --------------------------------

var idleView = document.getElementById('idle-view');
var recordingView = document.getElementById('recording-view');
var startBtn = document.getElementById('start-btn');
var stopBtn = document.getElementById('stop-btn');
var optMic = document.getElementById('opt-mic');
var optSystemAudio = document.getElementById('opt-system-audio');
var optFormat = document.getElementById('opt-format');
var micHint = document.getElementById('mic-hint');
var recTimer = document.getElementById('rec-timer');
var errorBox = document.getElementById('error-box');
var recordingsLink = document.getElementById('recordings-link');

var timerHandle = null;

init();

function init() {
  // MP4 needs Chrome ~126+ (mid-2024). On older Chrome, lock the select to WebM.
  var mp4Ok = PeakRecFormat.mp4Supported(MediaRecorder.isTypeSupported.bind(MediaRecorder));
  if (!mp4Ok) {
    var mp4Option = optFormat.querySelector('option[value="mp4"]');
    mp4Option.disabled = true;
    mp4Option.textContent = STR.mp4Unavailable;
  }

  // Restore saved preferences. MP4 is the default where supported —
  // it was the incumbent's most-requested missing feature.
  chrome.storage.local.get({ micEnabled: false, systemAudioEnabled: true, format: 'mp4' }).then(function (prefs) {
    optMic.checked = prefs.micEnabled;
    optSystemAudio.checked = prefs.systemAudioEnabled;
    optFormat.value = (prefs.format === 'mp4' && !mp4Ok) ? 'webm' : prefs.format;
    refreshMicHint();
  });

  // Reflect current recording state.
  chrome.runtime.sendMessage({ target: 'background', action: 'getState' }).then(function (resp) {
    if (resp && resp.ok && resp.state.recording) {
      showRecording(resp.state.startedAt);
    }
  });

  optMic.addEventListener('change', onMicToggle);
  optSystemAudio.addEventListener('change', savePrefs);
  optFormat.addEventListener('change', savePrefs);
  startBtn.addEventListener('click', onStart);
  stopBtn.addEventListener('click', onStop);
  recordingsLink.addEventListener('click', function (e) {
    e.preventDefault();
    chrome.tabs.create({ url: chrome.runtime.getURL('recordings/recordings.html') });
  });
}

function savePrefs() {
  chrome.storage.local.set({
    micEnabled: optMic.checked,
    systemAudioEnabled: optSystemAudio.checked,
    format: optFormat.value
  });
}

// Mic needs a one-time permission grant to the extension origin. The prompt
// can't anchor to an offscreen document, so we open a tiny page for it.
function onMicToggle() {
  savePrefs();
  refreshMicHint();
  if (!optMic.checked) return;
  navigator.permissions.query({ name: 'microphone' }).then(function (status) {
    if (status.state !== 'granted') {
      chrome.tabs.create({ url: chrome.runtime.getURL('permission/permission.html') });
    }
  }).catch(function () { /* permissions API unavailable — offscreen will degrade gracefully */ });
}

function refreshMicHint() {
  if (!optMic.checked) { micHint.hidden = true; return; }
  navigator.permissions.query({ name: 'microphone' }).then(function (status) {
    micHint.hidden = (status.state === 'granted');
  }).catch(function () { micHint.hidden = true; });
}

function onStart() {
  hideError();
  startBtn.disabled = true;
  chrome.runtime.sendMessage({
    target: 'background',
    action: 'start',
    options: { mic: optMic.checked, systemAudio: optSystemAudio.checked, format: optFormat.value }
  }).then(function (resp) {
    startBtn.disabled = false;
    if (resp && resp.ok) {
      showRecording(Date.now());
      return;
    }
    var code = resp && resp.error;
    if (code === 'cancelled') return; // user closed the picker — nothing to report
    if (code === 'already-recording') { showError(STR.errAlready); return; }
    showError(STR.errStartFailed + (code || 'unknown'));
  });
}

function onStop() {
  stopBtn.disabled = true;
  chrome.runtime.sendMessage({ target: 'background', action: 'stop' }).then(function (resp) {
    stopBtn.disabled = false;
    if (resp && resp.ok) {
      window.close(); // the library page opens with the finished file
    } else {
      showError(STR.errStopFailed);
    }
  });
}

function showRecording(startedAt) {
  idleView.hidden = true;
  recordingView.hidden = false;
  function tick() {
    recTimer.textContent = PeakRecFormat.formatDuration(Date.now() - startedAt);
  }
  tick();
  timerHandle = setInterval(tick, 1000);
}

function showError(text) {
  if (!text) return;
  errorBox.textContent = text;
  errorBox.hidden = false;
}

function hideError() {
  errorBox.hidden = true;
}
