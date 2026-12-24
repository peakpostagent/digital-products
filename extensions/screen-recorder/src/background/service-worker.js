// PeakRec — background service worker.
// Recording happens in one of two hosts, both using lib/record-core.js:
//   - current-tab mode: the offscreen document (invisible; no picker needed)
//   - screen/window mode: a dedicated recorder tab (the picker must anchor
//     to a visible page — chrome.desktopCapture returns null from a worker)
// This worker tracks state, keeps the toolbar badge honest, relays Stop,
// and manages the offscreen document's lifecycle.

// Rebuilt from storage.session when the worker is restarted mid-recording.
// mode: 'tab' (offscreen) or 'screen' (recorder tab).
var recState = { recording: false, startedAt: null, recordingId: null, tabId: null, mode: null };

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

function clearState() {
  recState = { recording: false, startedAt: null, recordingId: null, tabId: null, mode: null };
  return saveState();
}

function updateBadge() {
  if (recState.recording) {
    chrome.action.setBadgeText({ text: 'REC' });
    chrome.action.setBadgeBackgroundColor({ color: '#dc2626' });
  } else {
    chrome.action.setBadgeText({ text: '' });
  }
}

// The offscreen document exists only while a tab recording runs.
function ensureOffscreen() {
  return chrome.offscreen.hasDocument().then(function (has) {
    if (has) return;
    return chrome.offscreen.createDocument({
      url: 'offscreen/offscreen.html',
      reasons: ['USER_MEDIA'],
      justification: 'Records the current tab to a local file without opening a new page.'
    });
  });
}

function closeOffscreen() {
  return chrome.offscreen.hasDocument().then(function (has) {
    if (has) return chrome.offscreen.closeDocument();
  }).catch(function () { /* already gone */ });
}

chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (!msg || msg.target !== 'background') return false;

  if (msg.action === 'getState') {
    sendResponse({ ok: true, state: recState });
    return false;
  }

  // Popup got a tabCapture streamId (user gesture): start the offscreen host.
  if (msg.action === 'startTabCapture') {
    ensureOffscreen().then(function () {
      return chrome.runtime.sendMessage({
        target: 'offscreen',
        action: 'start',
        streamId: msg.streamId,
        options: msg.options
      });
    }).then(function () {
      sendResponse({ ok: true });
    }).catch(function (err) {
      sendResponse({ ok: false, error: String(err && err.message || err) });
    });
    return true; // async response
  }

  if (msg.action === 'stop') {
    // Both hosts listen for this; whichever is recording stops and finalizes.
    chrome.runtime.sendMessage({ target: 'recorder', action: 'stop' })
      .then(function () { sendResponse({ ok: true }); })
      .catch(function () { sendResponse({ ok: false, error: 'recorder-missing' }); });
    return true; // async response
  }

  if (msg.action === 'recordingStarted') {
    recState = {
      recording: true,
      startedAt: msg.startedAt,
      recordingId: msg.recordingId,
      tabId: sender.tab ? sender.tab.id : null,
      mode: msg.from === 'offscreen' ? 'tab' : 'screen'
    };
    saveState();
    sendResponse({ ok: true });
    return false;
  }

  if (msg.action === 'recordingStopped' || msg.action === 'recordingError') {
    var wasTabMode = msg.from === 'offscreen';
    var recordingId = msg.recordingId;
    clearState();
    if (wasTabMode) {
      // The offscreen host has no page to show the result in: close it and
      // open the library on the new file (screen mode's recorder tab
      // navigates itself instead).
      closeOffscreen().then(function () {
        if (msg.action === 'recordingStopped' && recordingId) {
          chrome.tabs.create({
            url: chrome.runtime.getURL('recordings/recordings.html') +
                 '?rec=' + encodeURIComponent(recordingId)
          });
        }
      });
    }
    sendResponse({ ok: true });
    return false;
  }

  return false;
});

// Recorder tab closed mid-recording (crash path): clear the stale state.
// The chunks already written stay in IndexedDB; the library recovers them.
chrome.tabs.onRemoved.addListener(function (tabId) {
  if (recState.recording && recState.tabId === tabId) {
    clearState();
  }
});
