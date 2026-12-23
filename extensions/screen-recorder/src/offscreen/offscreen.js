// PeakRec — offscreen recording host.
// Receives a desktop-capture streamId from the service worker, records it
// with MediaRecorder, and streams every chunk straight into IndexedDB so a
// crash loses at most the last second (see lib/db.js for the recovery story).
//
// NOTE: offscreen documents may only use chrome.runtime among extension
// APIs — all other coordination goes through messages to the background.

var recorder = null;        // active MediaRecorder
var audioCtx = null;        // kept global so mixed audio isn't GC'd mid-recording
var allTracks = [];         // every track we opened, stopped on finalize
var currentId = null;
var chunkSeq = 0;
var startedAt = 0;
var bytesWritten = 0;
var pendingWrites = [];     // chunk-write promises to settle before finalizing

chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (!msg || msg.target !== 'offscreen') return false;

  if (msg.action === 'start') {
    startRecording(msg)
      .then(function () { sendResponse({ ok: true }); })
      .catch(function (err) {
        reportError(err);
        sendResponse({ ok: false, error: String(err && err.message || err) });
      });
    return true; // async response
  }
  if (msg.action === 'stop') {
    stopRecording();
    sendResponse({ ok: true });
    return false;
  }
  return false;
});

function startRecording(msg) {
  currentId = msg.recordingId;
  chunkSeq = 0;
  bytesWritten = 0;
  pendingWrites = [];

  return getDesktopStream(msg.streamId, msg.options).then(function (desktop) {
    return maybeGetMic(msg.options).then(function (mic) {
      var stream = mixStreams(desktop, mic);
      var mimeType = PeakRecFormat.pickMimeType(
        MediaRecorder.isTypeSupported.bind(MediaRecorder),
        msg.options && msg.options.format
      );
      startedAt = Date.now();

      return PeakRecDB.createRecording({
        id: currentId,
        startedAt: startedAt,
        mimeType: mimeType
      }).then(function () {
        recorder = new MediaRecorder(stream, {
          mimeType: mimeType,
          videoBitsPerSecond: 8000000
        });
        recorder.ondataavailable = onChunk;
        recorder.onstop = finalize;
        recorder.onerror = function (e) { reportError(e.error || e); };

        // User clicked Chrome's own floating "Stop sharing" bar.
        var videoTrack = desktop.getVideoTracks()[0];
        if (videoTrack) videoTrack.addEventListener('ended', stopRecording);

        recorder.start(1000); // one chunk per second -> crash-proof persistence
        chrome.runtime.sendMessage({
          target: 'background',
          action: 'recordingStarted',
          recordingId: currentId,
          startedAt: startedAt
        });
      });
    });
  });
}

// Consume the streamId chosen in the native picker.
function getDesktopStream(streamId, options) {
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
  if (options && options.systemAudio) {
    constraints.audio = {
      mandatory: {
        chromeMediaSource: 'desktop',
        chromeMediaSourceId: streamId
      }
    };
  }
  return navigator.mediaDevices.getUserMedia(constraints).then(function (stream) {
    allTracks = allTracks.concat(stream.getTracks());
    return stream;
  });
}

// Mic is best-effort: permission must already be granted to the extension
// (the popup walks the user through that). If it fails we record without it.
function maybeGetMic(options) {
  if (!options || !options.mic) return Promise.resolve(null);
  return navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
    allTracks = allTracks.concat(stream.getTracks());
    return stream;
  }).catch(function () {
    return null;
  });
}

// Combine desktop video + desktop audio + mic into one stream.
function mixStreams(desktop, mic) {
  if (!mic) return desktop;
  audioCtx = new AudioContext();
  var dest = audioCtx.createMediaStreamDestination();
  if (desktop.getAudioTracks().length > 0) {
    audioCtx.createMediaStreamSource(desktop).connect(dest);
  }
  audioCtx.createMediaStreamSource(mic).connect(dest);
  var tracks = desktop.getVideoTracks().concat(dest.stream.getAudioTracks());
  return new MediaStream(tracks);
}

function onChunk(event) {
  if (!event.data || event.data.size === 0) return;
  bytesWritten += event.data.size;
  var seq = chunkSeq++;
  var write = PeakRecDB.appendChunk(currentId, seq, event.data)
    .catch(function (err) { reportError(err); });
  pendingWrites.push(write);
}

function stopRecording() {
  if (recorder && recorder.state !== 'inactive') {
    recorder.stop(); // flushes a final chunk, then fires onstop -> finalize()
  }
}

// Recorder stopped: wait for all chunk writes, mark the recording done,
// release tracks, and tell the background we're finished.
function finalize() {
  var finishedId = currentId;
  var duration = Date.now() - startedAt;

  Promise.all(pendingWrites).then(function () {
    return PeakRecDB.updateRecording(finishedId, {
      status: 'done',
      duration: duration,
      bytes: bytesWritten,
      chunkCount: chunkSeq
    });
  }).then(function () {
    releaseTracks();
    chrome.runtime.sendMessage({
      target: 'background',
      action: 'recordingStopped',
      recordingId: finishedId
    });
  }).catch(reportError);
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
  recorder = null;
}

function reportError(err) {
  releaseTracks();
  chrome.runtime.sendMessage({
    target: 'background',
    action: 'recordingError',
    recordingId: currentId,
    error: String(err && err.message || err)
  });
}
