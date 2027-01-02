// VaultLink — service worker: saves from every surface (content script,
// popup, right-click), panic key, session storage access for the content
// script's reveal toggle.

// Firefox runs this file as an event page with the libs preloaded via
// background.scripts, so importScripts only exists in Chrome's worker.
if (typeof importScripts === 'function') {
  importScripts('../lib/canon.js', '../lib/db.js');
}

// Let the content script read the session-scoped reveal flag.
if (chrome.storage.session && chrome.storage.session.setAccessLevel) {
  chrome.storage.session.setAccessLevel({ accessLevel: 'TRUSTED_AND_UNTRUSTED_CONTEXTS' })
    .catch(function () { /* content falls back to messaging */ });
}

chrome.runtime.onInstalled.addListener(function () {
  chrome.contextMenus.removeAll(function () {
    chrome.contextMenus.create({
      id: 'vl-save-video', title: 'Save video to VaultLink', contexts: ['video']
    });
    chrome.contextMenus.create({
      id: 'vl-save-image', title: 'Save image to VaultLink', contexts: ['image']
    });
    chrome.contextMenus.create({
      id: 'vl-save-link', title: 'Save link to VaultLink', contexts: ['link']
    });
    chrome.contextMenus.create({
      id: 'vl-save-page', title: 'Save this page to VaultLink', contexts: ['page']
    });
  });
});

// Build a library item from partial data, dedupe on the canonical URL,
// store it. Resolves { saved: true, item } or { duplicate: true, item }.
function saveItem(data) {
  var url = (data.url || '').trim();
  if (!url) return Promise.resolve({ error: 'no-url' });
  var canonUrl = VaultCanon.canonicalize(url);
  return VaultDB.findByCanon(canonUrl).then(function (existing) {
    if (existing) return { duplicate: true, item: existing };
    var item = {
      id: crypto.randomUUID(),
      url: url,
      canonUrl: canonUrl,
      title: (data.title || '').trim().slice(0, 200) || VaultCanon.site(url),
      site: VaultCanon.site(url),
      note: '',
      folderId: null,
      tags: [],
      addedAt: Date.now(),
      thumb: data.thumb || null,
      kind: data.kind || 'link',
      mediaUrl: data.mediaUrl || null
    };
    return VaultDB.addItem(item).then(function () { return { saved: true, item: item }; });
  });
}

// Brief toolbar badge feedback on the tab where the save happened.
function flashBadge(tabId, text, color) {
  if (tabId == null) return;
  chrome.action.setBadgeBackgroundColor({ tabId: tabId, color: color });
  chrome.action.setBadgeText({ tabId: tabId, text: text });
  setTimeout(function () {
    chrome.action.setBadgeText({ tabId: tabId, text: '' });
  }, 2500);
}

chrome.contextMenus.onClicked.addListener(function (info, tab) {
  var url = info.menuItemId === 'vl-save-link' ? info.linkUrl : info.pageUrl;
  var kind = info.menuItemId === 'vl-save-video' ? 'video'
    : info.menuItemId === 'vl-save-image' ? 'image'
    : 'link';
  // For a right-clicked video/image we save the PAGE url — that is what you
  // reopen later — and keep the media src separately for offline copies.
  var media = (kind !== 'link' && /^https?:/.test(info.srcUrl || '')) ? info.srcUrl : null;
  saveItem({ url: url, title: tab && tab.title, kind: kind, mediaUrl: media }).then(function (res) {
    flashBadge(tab && tab.id, res.saved ? '✓' : '•', res.saved ? '#14b8a6' : '#64748b');
  });
});

chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (!msg || !msg.action) return;

  if (msg.action === 'vl-save') {
    saveItem(msg.item || {}).then(function (res) {
      flashBadge(sender.tab && sender.tab.id, res.saved ? '✓' : '•',
        res.saved ? '#14b8a6' : '#64748b');
      sendResponse(res);
    }).catch(function (e) { sendResponse({ error: String(e) }); });
    return true;
  }

  if (msg.action === 'vl-get-flags') {
    // Firefox content scripts can't read storage.session at all, so the
    // content script asks here for every session-scoped toggle at once.
    chrome.storage.session.get(['vlReveal', 'vlAutoScroll', 'vlCenterPlay']).then(function (r) {
      sendResponse(r || {});
    });
    return true;
  }

  if (msg.action === 'vl-get-reveal') {
    // Fallback for content scripts on Chrome versions without
    // storage.session access-level support.
    chrome.storage.session.get('vlReveal').then(function (r) {
      sendResponse({ reveal: !!r.vlReveal });
    });
    return true;
  }
});

// Panic: blank the current tab, lock the library, close library tabs.
chrome.commands.onCommand.addListener(function (command) {
  if (command !== 'panic') return;
  chrome.storage.session.remove(['vlUnlocked', 'vlReveal']);
  chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
    if (tabs[0]) chrome.tabs.update(tabs[0].id, { url: 'about:blank' });
  });
  var libraryUrl = chrome.runtime.getURL('library/library.html');
  chrome.tabs.query({}, function (all) {
    all.forEach(function (t) {
      if (t.url && t.url.indexOf(libraryUrl) === 0 && !t.active) {
        chrome.tabs.remove(t.id);
      }
    });
  });
});

// Push session-flag changes to x.com tabs. Firefox content scripts never
// receive storage.onChanged events for the session area, so the toggles in
// the popup would otherwise have no effect there until a page reload.
chrome.storage.onChanged.addListener(function (changes, area) {
  if (area !== 'session') return;
  if (!changes.vlReveal && !changes.vlAutoScroll && !changes.vlCenterPlay) return;
  chrome.storage.session.get(['vlReveal', 'vlAutoScroll', 'vlCenterPlay']).then(function (r) {
    chrome.tabs.query({ url: ['*://x.com/*', '*://twitter.com/*'] }, function (tabs) {
      (tabs || []).forEach(function (t) {
        chrome.tabs.sendMessage(t.id, {
          action: 'vl-flags-changed',
          vlReveal: !!r.vlReveal,
          vlAutoScroll: !!r.vlAutoScroll,
          vlCenterPlay: !!r.vlCenterPlay
        }, function () { void chrome.runtime.lastError; });
      });
    });
  });
});
