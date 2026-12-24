// PeakRec — recording host tab.
// chrome.desktopCapture needs a visible page to anchor its picker (it returns
// null instantly from a service worker), so this tab is where the picker,
// the capture and the MediaRecorder all live. Every chunk is written to
// IndexedDB the moment it arrives — a crash or closed tab loses at most the
// last second, and the library page recovers the rest (lib/db.js).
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

var recorder = null;
var audioCtx = null;       // global so mixed audio isn't GC'd mid-recording
var allTracks = [];
var recordingId = 'rec-' + Date.now();
var chunkSeq = 0;
var startedAt = 0;
var bytesWritten = 0;
var pendingWrites = [];
var timerHandle = null;
var flushHandle = null;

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
    return beginRecording(stream);
  }).catch(function (err) {
    statusEl.textContent = STR.captureFailed + String(err && err.message || err);
    reportToBackground('recordingError', { error: String(err && err.message || err) });
  });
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

function beginRecording(stream) {
  allTracks = allTracks.concat(stream.getTracks());
  var mimeType = PeakRecFormat.pickMimeType(
    MediaRecorder.isTypeSupported.bind(MediaRecorder),
    options.format
  );
  startedAt = Date.now();

  return PeakRecDB.createRecording({
    id: recordingId,
    startedAt: startedAt,
    mimeType: mimeType
  }).then(function () {
    recorder = new MediaRecorder(stream, {
      mimeType: mimeType,
      videoBitsPerSecond: 8000000,
      // MP4 fragments can only cut at keyframes; ask for one every second so
      // crash recovery stays ~1 s even in MP4 (ignored where unsupported).
      videoKeyFrameIntervalDuration: 1000
    });
    recorder.ondataavailable = onChunk;
    recorder.onstop = finalize;
    recorder.onerror = function (e) {
      statusEl.textContent = STR.captureFailed + String(e.error || e);
      reportToBackground('recordingError', { error: String(e.error || e) });
    };

    var videoTrack = stream.getVideoTracks()[0];
    if (videoTrack) videoTrack.addEventListener('ended', stopRecording); // Chrome's "Stop sharing" bar

    recorder.start(1000); // 1 chunk/second -> crash-proof persistence
    // Edge's MP4 muxer ignores the timeslice and buffers several seconds per
    // fragment; requestData() forces a flush so a crash still loses ≤ ~1 s.
    flushHandle = setInterval(function () {
      if (recorder && recorder.state === 'recording') recorder.requestData();
    }, 1000);
    showRecordingUi();
    reportToBackground('recordingStarted', { recordingId: recordingId, startedAt: startedAt });
  });
}

function onChunk(event) {
  if (!event.data || event.data.size === 0) return;
  bytesWritten += event.data.size;
  var seq = chunkSeq++;
  pendingWrites.push(PeakRecDB.appendChunk(recordingId, seq, event.data).catch(function () {}));
}

function stopRecording() {
  if (recorder && recorder.state !== 'inactive') {
    statusEl.textContent = STR.saving;
    recorder.stop(); // flushes the final chunk, then finalize() runs
  }
}

function finalize() {
  var duration = Date.now() - startedAt;
  Promise.all(pendingWrites).then(function () {
    return PeakRecDB.updateRecording(recordingId, {
      status: 'done',
      duration: duration,
      bytes: bytesWritten,
      chunkCount: chunkSeq
    });
  }).then(function () {
    releaseTracks();
    reportToBackground('recordingStopped', { recordingId: recordingId });
    // Hand this tab over to the library, focused on the new file.
    location.href = '../recordings/recordings.html?rec=' + encodeURIComponent(recordingId);
  });
}

function releaseTracks() {
  if (flushHandle) { clearInterval(flushHandle); flushHandle = null; }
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
    timerEl.textContent = PeakRecFormat.formatDuration(Date.now() - startedAt);
  }, 1000);
}

function reportToBackground(action, extra) {
  var msg = { target: 'background', action: action };
  Object.keys(extra || {}).forEach(function (k) { msg[k] = extra[k]; });
  chrome.runtime.sendMessage(msg).catch(function () { /* SW asleep — badge catches up */ });
}
