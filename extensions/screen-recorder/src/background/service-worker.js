// PeakRec — background service worker.
// Owns the desktop-capture picker and the offscreen recording document.
// The offscreen document (offscreen/offscreen.js) hosts the actual
// MediaRecorder so recording survives the popup closing and the service
// worker being suspended.

var OFFSCREEN_URL = 'offscreen/offscreen.html';

// Rebuilt from storage.session when the worker is restarted mid-recording.
var recState = { recording: false, startedAt: null, recordingId: null };

restoreState();

function restoreState() {
  chrome.storage.session.get('recState').then(function (saved) {
    if (saved && saved.recState) {
      recState = saved.recState;
      updateBadge();
    }
  });
}

function saveState() {
  updateBadge();
  return chrome.storage.session.set({ recState: recState });
}

function updateBadge() {
  if (recState.recording) {
    chrome.action.setBadgeText({ text: 'REC' });
    chrome.action.setBadgeBackgroundColor({ color: '#dc2626' });
  } else {
    chrome.action.setBadgeText({ text: '' });
  }
}

chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (!msg || msg.target !== 'background') return false;

  if (msg.action === 'start') {
    startRecording(msg.options || {}).then(sendResponse);
    return true; // async response
  }
  if (msg.action === 'stop') {
    stopRecording().then(sendResponse);
    return true;
  }
  if (msg.action === 'getState') {
    sendResponse({ ok: true, state: recState });
    return false;
  }
  // Events reported by the offscreen document:
  if (msg.action === 'recordingStarted') {
    recState = { recording: true, startedAt: msg.startedAt, recordingId: msg.recordingId };
    saveState();
    sendResponse({ ok: true });
    return false;
  }
  if (msg.action === 'recordingStopped' || msg.action === 'recordingError') {
    onRecordingEnded(msg);
    sendResponse({ ok: true });
    return false;
  }
  return false;
});

// Show Chrome's native picker (screen / window / tab). Resolves with a
// streamId the offscreen document can consume, or null if cancelled.
function chooseDesktopMedia(withSystemAudio) {
  return new Promise(function (resolve) {
    var sources = ['screen', 'window', 'tab'];
    if (withSystemAudio) sources.push('audio');
    chrome.desktopCapture.chooseDesktopMedia(sources, function (streamId) {
      resolve(streamId || null);
    });
  });
}

function ensureOffscreen() {
  return chrome.offscreen.hasDocument().then(function (has) {
    if (has) return;
    return chrome.offscreen.createDocument({
      url: OFFSCREEN_URL,
      reasons: ['USER_MEDIA', 'DISPLAY_MEDIA'],
      justification: 'Hosts the MediaRecorder so screen recording keeps running after the popup closes.'
    });
  });
}

function startRecording(options) {
  if (recState.recording) {
    return Promise.resolve({ ok: false, error: 'already-recording' });
  }
  return chooseDesktopMedia(options.systemAudio).then(function (streamId) {
    if (!streamId) return { ok: false, error: 'cancelled' };
    return ensureOffscreen().then(function () {
      var recordingId = 'rec-' + Date.now();
      return chrome.runtime.sendMessage({
        target: 'offscreen',
        action: 'start',
        streamId: streamId,
        recordingId: recordingId,
        options: options
      }).then(function (resp) {
        if (resp && resp.ok) return { ok: true, recordingId: recordingId };
        return { ok: false, error: (resp && resp.error) || 'offscreen-start-failed' };
      });
    });
  });
}

function stopRecording() {
  if (!recState.recording) {
    return Promise.resolve({ ok: false, error: 'not-recording' });
  }
  return chrome.runtime.sendMessage({ target: 'offscreen', action: 'stop' })
    .then(function (resp) { return { ok: !!(resp && resp.ok) }; })
    .catch(function () {
      // Offscreen doc is gone (shouldn't happen) — clear state so the UI recovers.
      recState = { recording: false, startedAt: null, recordingId: null };
      saveState();
      return { ok: false, error: 'offscreen-missing' };
    });
}

// Recording finished (or failed): open the library so the user gets their file,
// then tear down the offscreen document to free memory.
function onRecordingEnded(msg) {
  var finishedId = recState.recordingId || msg.recordingId;
  recState = { recording: false, startedAt: null, recordingId: null };
  saveState();
  if (msg.action === 'recordingStopped' && finishedId) {
    chrome.tabs.create({
      url: chrome.runtime.getURL('recordings/recordings.html?rec=' + encodeURIComponent(finishedId))
    });
  }
  // Give the offscreen doc a moment to finish IndexedDB writes, then close it.
  setTimeout(function () {
    chrome.offscreen.hasDocument().then(function (has) {
      if (has) chrome.offscreen.closeDocument();
    });
  }, 2000);
}
