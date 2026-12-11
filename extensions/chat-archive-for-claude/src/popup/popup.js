/**
 * Popup script for Chat Archive & Search for Claude.
 *
 * Shows archive stats, opens the archive page, and can trigger "Archive
 * current chat" by messaging the content script in the active claude.ai tab.
 */

import { timeAgo, formatNumber } from '../lib/text-utils.js';

// ---------------------------------------------------------------------------
// User-facing strings
// ---------------------------------------------------------------------------
const STRINGS = {
  archiving: 'Archiving…',
  archived: 'Chat saved to your archive.',
  updated: 'Archive updated for this chat.',
  notClaudeTab: 'Open a claude.ai conversation first, then try again.',
  noContentScript: 'Reload the claude.ai tab once, then try again.',
  genericError: 'Could not archive this chat.',
};

const META_KEY = 'archiveMeta';

// Element references.
const statCount = document.getElementById('stat-count');
const statLast = document.getElementById('stat-last');
const btnOpenArchive = document.getElementById('btn-open-archive');
const btnArchiveCurrent = document.getElementById('btn-archive-current');
const statusEl = document.getElementById('status');

// ---------------------------------------------------------------------------
// Stats
// ---------------------------------------------------------------------------

/** Paint the two stat tiles from a stats object. */
function renderStats(stats) {
  statCount.textContent = formatNumber(stats && stats.totalChats);
  statLast.textContent = stats && stats.lastArchivedAt
    ? timeAgo(stats.lastArchivedAt)
    : 'never';
}

/**
 * Load stats: instant paint from the chrome.storage.local mirror, then a
 * fresh read from the background (IndexedDB is the source of truth).
 */
async function refreshStats() {
  try {
    const stored = await chrome.storage.local.get(META_KEY);
    if (stored && stored[META_KEY]) renderStats(stored[META_KEY]);
  } catch (err) {
    // Non-fatal; the background read below still runs.
  }

  try {
    const response = await chrome.runtime.sendMessage({ type: 'get-stats' });
    if (response && response.ok) renderStats(response.stats);
  } catch (err) {
    // Background unavailable — leave whatever is painted.
  }
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

/** Show a status line under the buttons. */
function setStatus(text, kind) {
  statusEl.textContent = text || '';
  statusEl.className = 'status' + (kind ? ' ' + kind : '');
}

/** Open the archive page in a new tab. */
async function openArchive() {
  await chrome.tabs.create({ url: chrome.runtime.getURL('archive/archive.html') });
  window.close();
}

/** Ask the content script in the active claude.ai tab to capture the chat. */
async function archiveCurrentChat() {
  btnArchiveCurrent.disabled = true;
  setStatus(STRINGS.archiving);

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url || !tab.url.startsWith('https://claude.ai/')) {
      setStatus(STRINGS.notClaudeTab, 'error');
      return;
    }

    let response;
    try {
      response = await chrome.tabs.sendMessage(tab.id, { type: 'capture-request' });
    } catch (err) {
      // No listener — the tab predates the install or the script was unloaded.
      setStatus(STRINGS.noContentScript, 'error');
      return;
    }

    if (response && response.ok) {
      setStatus(response.updated ? STRINGS.updated : STRINGS.archived, 'ok');
      await refreshStats();
    } else {
      setStatus((response && response.error) || STRINGS.genericError, 'error');
    }
  } finally {
    btnArchiveCurrent.disabled = false;
  }
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

btnOpenArchive.addEventListener('click', openArchive);
btnArchiveCurrent.addEventListener('click', archiveCurrentChat);
refreshStats();
