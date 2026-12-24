// PeakRec popup — start/stop controls and option toggles.
// "Record this tab" starts instantly: the popup grabs a tabCapture streamId
// (user gesture required, so it must happen HERE) and hands it to the
// offscreen document via the background — no new page opens.
// "Record screen or window…" opens the recorder tab, because the native
// picker has to anchor to a visible page.

// ----- user-facing strings -----
var STR = {
  errStopFailed: 'Could not stop the recording. Use the Stop button in the recording tab.',
  errTabCapture: "This page can't be recorded (Chrome blocks its own pages and the Web Store). Try \u201cRecord screen or window\u201d.",
  errStartFailed: 'Could not start recording: ',
  mp4Unavailable: 'MP4 — needs a newer Chrome',
  micNeedsGrant: 'Allow the microphone in the tab that just opened, then press record again.'
};
// --------------------------------

var idleView = document.getElementById('idle-view');
var recordingView = document.getElementById('recording-view');
var startTabBtn = document.getElementById('start-tab-btn');
var startScreenBtn = document.getElementById('start-screen-btn');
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
  startTabBtn.addEventListener('click', onStartTab);
  startScreenBtn.addEventListener('click', onStartScreen);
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

// Record the tab the user is on, with no page change at all.
function onStartTab() {
  startTabBtn.disabled = true;
  ensureMicGrant().then(function (micOk) {
    if (!micOk) {
      startTabBtn.disabled = false;
      showError(STR.micNeedsGrant);
      return;
    }
    chrome.tabs.query({ active: true, currentWindow: true }).then(function (tabs) {
      if (!tabs[0]) throw new Error('no active tab');
      chrome.tabCapture.getMediaStreamId({ targetTabId: tabs[0].id }, function (streamId) {
        if (chrome.runtime.lastError || !streamId) {
          startTabBtn.disabled = false;
          showError(STR.errTabCapture);
          return;
        }
        chrome.runtime.sendMessage({
          target: 'background',
          action: 'startTabCapture',
          streamId: streamId,
          options: {
            mic: optMic.checked,
            sys: optSystemAudio.checked,
            format: optFormat.value
          }
        }).then(function (resp) {
          if (resp && resp.ok) {
            window.close(); // badge turns REC; the user never leaves their page
          } else {
            startTabBtn.disabled = false;
            showError(STR.errStartFailed + ((resp && resp.error) || 'unknown'));
          }
        });
      });
    }).catch(function (err) {
      startTabBtn.disabled = false;
      showError(STR.errStartFailed + String(err && err.message || err));
    });
  });
}

// The offscreen document can't show a mic prompt, so the grant has to exist
// before a tab recording starts. If it doesn't, open the one-time grant page.
function ensureMicGrant() {
  if (!optMic.checked) return Promise.resolve(true);
  return navigator.permissions.query({ name: 'microphone' }).then(function (status) {
    if (status.state === 'granted') return true;
    chrome.tabs.create({ url: chrome.runtime.getURL('permission/permission.html') });
    return false;
  }).catch(function () { return true; }); // can't query -> let the recording try
}

// Screen/window needs the native picker, which must anchor to a visible page.
function onStartScreen() {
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
      window.close(); // the library opens with the finished file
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
