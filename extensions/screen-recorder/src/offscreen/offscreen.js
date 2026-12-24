// PeakRec — offscreen recording host (current-tab mode).
// Recording the active tab needs no picker, so it runs here invisibly:
// the user stays on their page, the toolbar badge shows REC, and the popup
// shows the timer and Stop. The engine is shared with the recorder tab
// (lib/record-core.js), so crash-proofing behaves identically in both modes.
//
// Started by the service worker with:
//   { target: 'offscreen', action: 'start', streamId, options: {mic, sys, format} }
// The streamId comes from chrome.tabCapture.getMediaStreamId in the popup
// (needs a user gesture there).

var session = null;
var audioCtx = null;      // global so playback + mix aren't GC'd mid-recording
var allTracks = [];

chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (!msg || msg.target !== 'offscreen') {
    // Also honor the broadcast stop that the popup sends via the background.
    if (msg && msg.target === 'recorder' && msg.action === 'stop' && session) {
      session.stop();
      sendResponse({ ok: true });
    }
    return false;
  }
  if (msg.action === 'start') {
    start(msg.streamId, msg.options || {});
    sendResponse({ ok: true });
  }
  return false;
});

function start(streamId, options) {
  getTabStream(streamId, options).then(function (stream) {
    return PeakRecCore.start(stream, {
      format: options.format || 'mp4',
      onError: onCaptureError
    }).then(function (s) {
      session = s;
      session.done.then(function (recordingId) {
        releaseTracks();
        report('recordingStopped', { recordingId: recordingId });
      });
      report('recordingStarted', {
        recordingId: session.recordingId,
        startedAt: session.startedAt
      });
    });
  }).catch(onCaptureError);
}

function getTabStream(streamId, options) {
  var constraints = {
    video: {
      mandatory: {
        chromeMediaSource: 'tab',
        chromeMediaSourceId: streamId,
        maxWidth: 3840,
        maxHeight: 2160,
        maxFrameRate: 30
      }
    }
  };
  if (options.sys) {
    constraints.audio = {
      mandatory: { chromeMediaSource: 'tab', chromeMediaSourceId: streamId }
    };
  }
  return navigator.mediaDevices.getUserMedia(constraints).then(function (tab) {
    allTracks = allTracks.concat(tab.getTracks());
    return withAudio(tab, options);
  });
}

// Tab capture silences the tab for the user while it records, so captured
// audio must be played back out. The same AudioContext also mixes in the mic
// (no prompt can appear here — the popup pre-grants mic permission, and a
// missing grant just means recording continues without the mic).
function withAudio(tab, options) {
  var hasTabAudio = tab.getAudioTracks().length > 0;
  return maybeGetMic(options).then(function (mic) {
    if (!hasTabAudio && !mic) return tab;
    audioCtx = new AudioContext();
    var dest = audioCtx.createMediaStreamDestination();
    if (hasTabAudio) {
      var tabSource = audioCtx.createMediaStreamSource(tab);
      tabSource.connect(dest);
      tabSource.connect(audioCtx.destination); // keep the tab audible to the user
    }
    if (mic) {
      audioCtx.createMediaStreamSource(mic).connect(dest); // mic is recorded, not played back
    }
    return new MediaStream(tab.getVideoTracks().concat(dest.stream.getAudioTracks()));
  });
}

function maybeGetMic(options) {
  if (!options.mic) return Promise.resolve(null);
  return navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
    allTracks = allTracks.concat(stream.getTracks());
    return stream;
  }).catch(function () { return null; });
}

function onCaptureError(err) {
  releaseTracks();
  report('recordingError', { error: String(err && err.message || err) });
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

function report(action, extra) {
  var msg = { target: 'background', action: action, from: 'offscreen' };
  Object.keys(extra || {}).forEach(function (k) { msg[k] = extra[k]; });
  chrome.runtime.sendMessage(msg).catch(function () { /* SW asleep — badge catches up */ });
}
