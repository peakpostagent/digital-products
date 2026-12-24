// PeakRec — background service worker.
// The recording itself happens in a dedicated extension tab
// (recorder/recorder.js) because chrome.desktopCapture needs a visible page
// to anchor its picker. This worker only tracks state, keeps the toolbar
// badge honest, and relays the popup's Stop to the recorder tab.

// Rebuilt from storage.session when the worker is restarted mid-recording.
var recState = { recording: false, startedAt: null, recordingId: null, tabId: null };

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

  if (msg.action === 'getState') {
    sendResponse({ ok: true, state: recState });
    return false;
  }
  if (msg.action === 'stop') {
    // Relay to the recorder tab; it stops, finalizes, and reports back.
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
      tabId: sender.tab ? sender.tab.id : null
    };
    saveState();
    sendResponse({ ok: true });
    return false;
  }
  if (msg.action === 'recordingStopped' || msg.action === 'recordingError') {
    recState = { recording: false, startedAt: null, recordingId: null, tabId: null };
    saveState();
    sendResponse({ ok: true });
    return false;
  }
  return false;
});

// Recorder tab closed mid-recording (crash path): clear the stale state.
// The chunks already written stay in IndexedDB; the library recovers them.
chrome.tabs.onRemoved.addListener(function (tabId) {
  if (recState.recording && recState.tabId === tabId) {
    recState = { recording: false, startedAt: null, recordingId: null, tabId: null };
    saveState();
  }
});
