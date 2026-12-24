// PeakRec — screen/window recording host tab.
// chrome.desktopCapture needs a visible page to anchor its picker (it returns
// null instantly from a service worker), so THIS mode gets a dedicated tab:
// picker, capture and recording all live here. Current-tab recording has no
// picker, so it runs invisibly in the offscreen document instead.
// The recording engine itself is shared: lib/record-core.js.
//
// Opened by the popup as: recorder.html?mic=1&sys=1&format=mp4
// Test hook: &e2efake=1 skips the native picker and records the fake camera
// (used with --use-fake-device-for-media-stream in automated tests only).

// ----- user-facing strings -----
var STR = {
  picking: 'Choose what to share in the picker\u2026',
  cancelled: 'Picker closed \u2014 nothing was recorded. You can close this tab.',
  recording: 'Recording\u2026',
  captureFailed: 'Could not capture the screen: ',
  saving: 'Saving\u2026'
};
// --------------------------------

var params = new URLSearchParams(location.search);
var options = {
  mic: params.get('mic') === '1',
  systemAudio: params.get('sys') === '1',
  format: params.get('format') || 'mp4',
  e2efake: params.get('e2efake') === '1'
};

var statusEl = document.getElementById('status');
var liveEl = document.getElementById('live');
var timerEl = document.getElementById('rec-timer');
var stopBtn = document.getElementById('stop-btn');
var hintEl = document.getElementById('hint');

var session = null;
var audioCtx = null;       // global so mixed audio isn't GC'd mid-recording
var allTracks = [];
var timerHandle = null;

chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (msg && msg.target === 'recorder' && msg.action === 'stop') {
    stopRecording();
    sendResponse({ ok: true });
  }
  return false;
});

start();

function start() {
  getCaptureStream().then(function (stream) {
    if (!stream) {
      statusEl.textContent = STR.cancelled;
      return;
    }
    allTracks = allTracks.concat(stream.getTracks());
    return PeakRecCore.start(stream, { format: options.format, onError: onCaptureError })
      .then(function (s) {
        session = s;
        session.done.then(function (recordingId) {
          releaseTracks();
          reportToBackground('recordingStopped', { recordingId: recordingId });
          // Hand this tab over to the library, focused on the new file.
          location.href = '../recordings/recordings.html?rec=' + encodeURIComponent(recordingId);
        });
        showRecordingUi();
        reportToBackground('recordingStarted', {
          recordingId: session.recordingId,
          startedAt: session.startedAt
        });
      });
  }).catch(onCaptureError);
}

function onCaptureError(err) {
  statusEl.textContent = STR.captureFailed + String(err && err.message || err);
  reportToBackground('recordingError', { error: String(err && err.message || err) });
}

// Resolve a MediaStream to record, or null if the user cancelled the picker.
function getCaptureStream() {
  if (options.e2efake) {
    // Test hook: fake camera instead of the native desktop picker.
    return navigator.mediaDevices.getUserMedia({ video: true, audio: options.mic });
  }
  return pickDesktop().then(function (streamId) {
    if (!streamId) return null;
    return getDesktopStream(streamId).then(function (desktop) {
      return maybeGetMic().then(function (mic) {
        return mixStreams(desktop, mic);
      });
    });
  });
}

// Native picker, anchored to this visible tab.
function pickDesktop() {
  return new Promise(function (resolve) {
    chrome.desktopCapture.chooseDesktopMedia(
      options.systemAudio ? ['screen', 'window', 'tab', 'audio'] : ['screen', 'window', 'tab'],
      function (streamId) { resolve(streamId || null); }
    );
  });
}

function getDesktopStream(streamId) {
  var constraints = {
    video: {
      mandatory: {
        chromeMediaSource: 'desktop',
        chromeMediaSourceId: streamId,
        maxWidth: 3840,
        maxHeight: 2160,
        maxFrameRate: 30
      }
    }
  };
  if (options.systemAudio) {
    constraints.audio = {
      mandatory: { chromeMediaSource: 'desktop', chromeMediaSourceId: streamId }
    };
  }
  return navigator.mediaDevices.getUserMedia(constraints).then(function (stream) {
    allTracks = allTracks.concat(stream.getTracks());
    return stream;
  });
}

// Mic is best-effort; its permission prompt anchors to this tab (asked once).
function maybeGetMic() {
  if (!options.mic) return Promise.resolve(null);
  return navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
    allTracks = allTracks.concat(stream.getTracks());
    return stream;
  }).catch(function () { return null; });
}

function mixStreams(desktop, mic) {
  if (!mic) return desktop;
  audioCtx = new AudioContext();
  var dest = audioCtx.createMediaStreamDestination();
  if (desktop.getAudioTracks().length > 0) {
    audioCtx.createMediaStreamSource(desktop).connect(dest);
  }
  audioCtx.createMediaStreamSource(mic).connect(dest);
  return new MediaStream(desktop.getVideoTracks().concat(dest.stream.getAudioTracks()));
}

function stopRecording() {
  if (session) {
    statusEl.textContent = STR.saving;
    session.stop();
  }
}

function releaseTracks() {
  allTracks.forEach(function (t) {
    try { t.stop(); } catch (e) { /* already stopped */ }
  });
  allTracks = [];
  if (audioCtx) {
    try { audioCtx.close(); } catch (e) { /* already closed */ }
    audioCtx = null;
  }
}

function showRecordingUi() {
  statusEl.textContent = STR.recording;
  liveEl.hidden = false;
  stopBtn.hidden = false;
  hintEl.hidden = false;
  stopBtn.addEventListener('click', stopRecording);
  timerHandle = setInterval(function () {
    timerEl.textContent = PeakRecFormat.formatDuration(Date.now() - session.startedAt);
  }, 1000);
}

function reportToBackground(action, extra) {
  var msg = { target: 'background', action: action };
  Object.keys(extra || {}).forEach(function (k) { msg[k] = extra[k]; });
  chrome.runtime.sendMessage(msg).catch(function () { /* SW asleep — badge catches up */ });
}
