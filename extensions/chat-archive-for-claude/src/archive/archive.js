/**
 * Archive page for Chat Archive & Search for Claude.
 *
 * Reads all chats from the background service worker (which owns IndexedDB),
 * keeps them in memory, and provides: list, full-text search with highlighted
 * snippets, a chat viewer, per-chat Markdown export, export-all JSON, and
 * delete. Everything is rendered with plain DOM APIs — no frameworks, no
 * innerHTML with user data.
 */

import {
  formatDateTime,
  formatNumber,
  roleLabel,
  slugify,
  chatToMarkdown,
} from '../lib/text-utils.js';

// ---------------------------------------------------------------------------
// User-facing strings
// ---------------------------------------------------------------------------
const STRINGS = {
  statsLine: (chats, words) =>
    `${formatNumber(chats)} ${chats === 1 ? 'chat' : 'chats'} · ${formatNumber(words)} words archived`,
  emptyArchive:
    'No chats archived yet. Open a conversation on claude.ai and click "Archive chat".',
  noResults: (query) => `No matches for "${query}".`,
  matchBadge: (n) => `${formatNumber(n)} ${n === 1 ? 'match' : 'matches'}`,
  cardMeta: (date, messages, words) =>
    `${date} · ${formatNumber(messages)} messages · ${formatNumber(words)} words`,
  viewerMeta: (date, messages, words, url) =>
    `Archived ${date} · ${formatNumber(messages)} messages · ${formatNumber(words)} words · ${url}`,
  confirmDelete: (title) => `Delete "${title}" from your archive? This cannot be undone.`,
  loadError: 'Could not load the archive. Try reopening this page.',
};

// How many highlighted snippets to show per search result.
const MAX_SNIPPETS = 3;
// Characters of context kept around a match inside a snippet.
const SNIPPET_BEFORE = 60;
const SNIPPET_AFTER = 100;
// Search-as-you-type debounce.
const SEARCH_DEBOUNCE_MS = 150;

// ---------------------------------------------------------------------------
// State + element references
// ---------------------------------------------------------------------------

const state = {
  chats: [], // full records, newest first
  query: '',
  currentId: null, // chat open in the viewer, or null
};

const statsLine = document.getElementById('stats-line');
const searchInput = document.getElementById('search-input');
const viewList = document.getElementById('view-list');
const viewChat = document.getElementById('view-chat');
const listEmpty = document.getElementById('list-empty');
const chatList = document.getElementById('chat-list');
const viewerTitle = document.getElementById('viewer-title');
const viewerMeta = document.getElementById('viewer-meta');
const viewerMessages = document.getElementById('viewer-messages');
const btnBack = document.getElementById('btn-back');
const btnExportMd = document.getElementById('btn-export-md');
const btnDelete = document.getElementById('btn-delete');
const btnExportAll = document.getElementById('btn-export-all');

// ---------------------------------------------------------------------------
// Background messaging
// ---------------------------------------------------------------------------

/** Send a message to the background and return its response. */
function send(message) {
  return chrome.runtime.sendMessage(message);
}

/** Load every chat from the background into memory. */
async function loadChats() {
  const response = await send({ type: 'get-all-chats' });
  if (!response || !response.ok) throw new Error((response && response.error) || 'load failed');
  state.chats = response.chats || [];
}

// ---------------------------------------------------------------------------
// Search helpers
// ---------------------------------------------------------------------------

/** Count case-insensitive, non-overlapping occurrences of needle. */
function countOccurrences(haystack, needle) {
  if (!haystack || !needle) return 0;
  const h = String(haystack).toLowerCase();
  let count = 0;
  let index = 0;
  while ((index = h.indexOf(needle, index)) !== -1) {
    count += 1;
    index += needle.length;
  }
  return count;
}

/**
 * Score every chat against a (lowercased) query. Returns
 * [{ chat, matchCount, snippets }] sorted by match count, newest first on ties.
 */
function searchChats(query) {
  const results = [];
  for (const chat of state.chats) {
    let matchCount = countOccurrences(chat.title, query);
    const snippets = [];

    for (const message of chat.messages || []) {
      const inMessage = countOccurrences(message.text, query);
      matchCount += inMessage;
      if (inMessage > 0 && snippets.length < MAX_SNIPPETS) {
        snippets.push({ role: message.role, text: makeSnippet(message.text, query) });
      }
    }

    if (matchCount > 0) results.push({ chat, matchCount, snippets });
  }

  results.sort(
    (a, b) => b.matchCount - a.matchCount || (b.chat.updatedAt || 0) - (a.chat.updatedAt || 0)
  );
  return results;
}

/** Cut a short context window around the first match of query in text. */
function makeSnippet(text, query) {
  const index = text.toLowerCase().indexOf(query);
  if (index === -1) return text.slice(0, SNIPPET_BEFORE + SNIPPET_AFTER);
  const start = Math.max(0, index - SNIPPET_BEFORE);
  const end = Math.min(text.length, index + query.length + SNIPPET_AFTER);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < text.length ? '…' : '';
  return prefix + text.slice(start, end).replace(/\s+/g, ' ').trim() + suffix;
}

/**
 * Build a DocumentFragment of `text` with every case-insensitive occurrence
 * of `query` wrapped in <mark>. Pure DOM — no HTML injection possible.
 */
function highlightFragment(text, query) {
  const fragment = document.createDocumentFragment();
  if (!query) {
    fragment.append(text);
    return fragment;
  }
  const lower = text.toLowerCase();
  let position = 0;
  let index;
  while ((index = lower.indexOf(query, position)) !== -1) {
    fragment.append(text.slice(position, index));
    const mark = document.createElement('mark');
    mark.textContent = text.slice(index, index + query.length);
    fragment.append(mark);
    position = index + query.length;
  }
  fragment.append(text.slice(position));
  return fragment;
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

/** Update the header stats line. */
function renderStats() {
  const totalWords = state.chats.reduce((sum, c) => sum + (c.wordCount || 0), 0);
  statsLine.textContent = STRINGS.statsLine(state.chats.length, totalWords);
}

/** Show either the list view or the viewer. */
function showView(name) {
  viewList.classList.toggle('hidden', name !== 'list');
  viewChat.classList.toggle('hidden', name !== 'chat');
}

/** One clickable card. `extra` (optional) is appended under the meta line. */
function buildCard(chat, { badge, snippets } = {}) {
  const card = document.createElement('article');
  card.className = 'chat-card';
  card.tabIndex = 0;
  card.setAttribute('role', 'button');

  const title = document.createElement('h3');
  title.className = 'chat-card-title';
  title.append(highlightFragment(chat.title || 'Untitled chat', state.query));
  if (badge) {
    const span = document.createElement('span');
    span.className = 'match-count';
    span.textContent = badge;
    title.append(span);
  }
  card.append(title);

  const meta = document.createElement('p');
  meta.className = 'chat-card-meta';
  meta.textContent = STRINGS.cardMeta(
    formatDateTime(chat.updatedAt),
    chat.messageCount || (chat.messages ? chat.messages.length : 0),
    chat.wordCount || 0
  );
  card.append(meta);

  if (snippets && snippets.length) {
    const list = document.createElement('ul');
    list.className = 'snippets';
    for (const snippet of snippets) {
      const item = document.createElement('li');
      item.className = 'snippet';
      const role = document.createElement('span');
      role.className = 'snippet-role';
      role.textContent = roleLabel(snippet.role) + ':';
      item.append(role);
      item.append(highlightFragment(snippet.text, state.query));
      list.append(item);
    }
    card.append(list);
  }

  const open = () => openViewer(chat.id);
  card.addEventListener('click', open);
  card.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      open();
    }
  });

  return card;
}

/** Render the list view: all chats, or ranked search results. */
function renderList() {
  chatList.textContent = '';
  listEmpty.classList.add('hidden');

  if (state.query) {
    const results = searchChats(state.query);
    if (results.length === 0) {
      listEmpty.textContent = STRINGS.noResults(state.query);
      listEmpty.classList.remove('hidden');
      return;
    }
    for (const result of results) {
      chatList.append(
        buildCard(result.chat, {
          badge: STRINGS.matchBadge(result.matchCount),
          snippets: result.snippets,
        })
      );
    }
    return;
  }

  if (state.chats.length === 0) {
    listEmpty.textContent = STRINGS.emptyArchive;
    listEmpty.classList.remove('hidden');
    return;
  }
  for (const chat of state.chats) {
    chatList.append(buildCard(chat));
  }
}

/** Open one chat in the viewer. */
function openViewer(id) {
  const chat = state.chats.find((c) => c.id === id);
  if (!chat) return;
  state.currentId = id;

  viewerTitle.textContent = chat.title || 'Untitled chat';
  viewerMeta.textContent = STRINGS.viewerMeta(
    formatDateTime(chat.updatedAt),
    chat.messages.length,
    chat.wordCount || 0,
    chat.url || ''
  );

  viewerMessages.textContent = '';
  for (const message of chat.messages) {
    const box = document.createElement('section');
    box.className = 'message role-' + (message.role || 'unknown');

    const role = document.createElement('p');
    role.className = 'message-role';
    role.textContent = roleLabel(message.role);
    box.append(role);

    const text = document.createElement('p');
    text.className = 'message-text';
    text.append(highlightFragment(message.text, state.query));
    box.append(text);

    viewerMessages.append(box);
  }

  showView('chat');
  window.scrollTo(0, 0);
}

// ---------------------------------------------------------------------------
// Downloads (blob + anchor — no "downloads" permission needed)
// ---------------------------------------------------------------------------

/** Trigger a browser download of in-memory content. */
function downloadFile(filename, mimeType, contents) {
  const blob = new Blob([contents], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Export the chat open in the viewer as a Markdown file. */
function exportCurrentAsMarkdown() {
  const chat = state.chats.find((c) => c.id === state.currentId);
  if (!chat) return;
  downloadFile(slugify(chat.title) + '.md', 'text/markdown', chatToMarkdown(chat));
}

/** Export the whole archive as one JSON file. */
function exportAllAsJson() {
  const payload = {
    exportedAt: new Date().toISOString(),
    extension: 'Chat Archive & Search for Claude',
    version: chrome.runtime.getManifest().version,
    chats: state.chats,
  };
  const stamp = new Date().toISOString().slice(0, 10);
  downloadFile(
    'chat-archive-export-' + stamp + '.json',
    'application/json',
    JSON.stringify(payload, null, 2)
  );
}

// ---------------------------------------------------------------------------
// Delete
// ---------------------------------------------------------------------------

/** Delete the chat open in the viewer (with confirmation). */
async function deleteCurrent() {
  const chat = state.chats.find((c) => c.id === state.currentId);
  if (!chat) return;
  if (!window.confirm(STRINGS.confirmDelete(chat.title || 'Untitled chat'))) return;

  const response = await send({ type: 'delete-chat', id: chat.id });
  if (response && response.ok) {
    state.chats = state.chats.filter((c) => c.id !== chat.id);
    state.currentId = null;
    renderStats();
    renderList();
    showView('list');
  }
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

let searchTimer = null;

searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.query = searchInput.value.trim().toLowerCase();
    showView('list');
    renderList();
  }, SEARCH_DEBOUNCE_MS);
});

btnBack.addEventListener('click', () => {
  state.currentId = null;
  showView('list');
});

btnExportMd.addEventListener('click', exportCurrentAsMarkdown);
btnDelete.addEventListener('click', deleteCurrent);
btnExportAll.addEventListener('click', exportAllAsJson);

(async function init() {
  try {
    await loadChats();
    renderStats();
    renderList();
  } catch (err) {
    statsLine.textContent = STRINGS.loadError;
    listEmpty.textContent = STRINGS.loadError;
    listEmpty.classList.remove('hidden');
  }
})();
