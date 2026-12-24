// PeakRec popup — start/stop controls and option toggles.
// Start opens the recorder tab (recorder/recorder.js), which hosts the
// native picker and the MediaRecorder; the popup itself then closes.

// ----- user-facing strings -----
var STR = {
  errStopFailed: 'Could not stop the recording. Use the Stop button in the recording tab.',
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
    micHint.hidden = !optMic.checked;
  });

  // Reflect current recording state.
  chrome.runtime.sendMessage({ target: 'background', action: 'getState' }).then(function (resp) {
    if (resp && resp.ok && resp.state.recording) {
      showRecording(resp.state.startedAt);
    }
  });

  optMic.addEventListener('change', function () {
    micHint.hidden = !optMic.checked;
    savePrefs();
  });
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

// Open the recorder tab with the chosen options; it takes over from here.
function onStart() {
  var q = new URLSearchParams({
    mic: optMic.checked ? '1' : '0',
    sys: optSystemAudio.checked ? '1' : '0',
    format: optFormat.value
  });
  chrome.tabs.create({
    url: chrome.runtime.getURL('recorder/recorder.html') + '?' + q.toString()
  }).then(function () {
    window.close();
  });
}

function onStop() {
  stopBtn.disabled = true;
  chrome.runtime.sendMessage({ target: 'background', action: 'stop' }).then(function (resp) {
    stopBtn.disabled = false;
    if (resp && resp.ok) {
      window.close(); // the recorder tab turns into the library with the file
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
