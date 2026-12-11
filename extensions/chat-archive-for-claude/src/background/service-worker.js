/**
 * Background service worker for Chat Archive & Search for Claude.
 *
 * Sole owner of the IndexedDB database. The content script, popup, and
 * archive page all talk to it via chrome.runtime messages:
 *
 *   { type: 'archive-chat', chat }  -> save/update a captured conversation
 *   { type: 'list-chats' }          -> lightweight summaries, newest first
 *   { type: 'get-chat', id }        -> one full chat record
 *   { type: 'get-all-chats' }       -> all full records (search / export all)
 *   { type: 'delete-chat', id }     -> remove one chat
 *   { type: 'get-stats' }           -> { totalChats, totalWords, lastArchivedAt }
 *
 * Every response is { ok: true, ... } or { ok: false, error }.
 *
 * A small mirror of the stats lives in chrome.storage.local (key
 * "archiveMeta") so the popup can render instantly without waiting for
 * IndexedDB. Nothing is ever transmitted off the device.
 */

import { putChat, getChat, getAllChats, deleteChat } from '../lib/db.js';
import { chatWordCount, normalizeChatUrl } from '../lib/text-utils.js';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const META_KEY = 'archiveMeta';

// Defensive caps so a pathological capture cannot bloat the database.
const MAX_TITLE_LENGTH = 300;
const MAX_MESSAGES = 2000;
const MAX_MESSAGE_LENGTH = 500000;

const VALID_ROLES = new Set(['user', 'assistant', 'unknown']);

// ---------------------------------------------------------------------------
// Message routing
// ---------------------------------------------------------------------------

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleMessage(message)
    .then(sendResponse)
    .catch((err) => sendResponse({ ok: false, error: errorText(err) }));
  return true; // keep the channel open for the async response
});

/** Route one message to its handler. */
async function handleMessage(message) {
  if (!message || typeof message.type !== 'string') {
    return { ok: false, error: 'Malformed message' };
  }

  switch (message.type) {
    case 'archive-chat':
      return archiveChat(message.chat);
    case 'list-chats':
      return listChats();
    case 'get-chat':
      return getOneChat(message.id);
    case 'get-all-chats':
      return getEverything();
    case 'delete-chat':
      return removeChat(message.id);
    case 'get-stats':
      return getStats();
    default:
      return { ok: false, error: 'Unknown message type: ' + message.type };
  }
}

// ---------------------------------------------------------------------------
// Handlers
// ---------------------------------------------------------------------------

/**
 * Save a captured conversation. Re-archiving the same URL updates the
 * existing record (same id), preserving its original createdAt.
 */
async function archiveChat(chat) {
  const clean = sanitizeCapture(chat);
  if (!clean) return { ok: false, error: 'Invalid capture payload' };
  if (clean.messages.length === 0) {
    return { ok: false, error: 'No messages found in capture' };
  }

  const id = normalizeChatUrl(clean.url);
  const existing = await getChat(id);
  const now = Date.now();

  const record = {
    id,
    url: clean.url,
    title: clean.title,
    createdAt: existing ? existing.createdAt : now,
    updatedAt: now,
    messages: clean.messages,
    messageCount: clean.messages.length,
    wordCount: chatWordCount(clean.messages),
    captureMethod: clean.captureMethod,
  };

  await putChat(record);
  await refreshMeta();

  return { ok: true, updated: Boolean(existing), chat: summarize(record) };
}

/** Lightweight summaries of every chat, newest first. */
async function listChats() {
  const all = await getAllChats();
  all.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  return { ok: true, chats: all.map(summarize) };
}

/** One full chat record. */
async function getOneChat(id) {
  if (!id) return { ok: false, error: 'Missing chat id' };
  const chat = await getChat(id);
  if (!chat) return { ok: false, error: 'Chat not found' };
  return { ok: true, chat };
}

/** Every full record — used by the archive page for search and export-all. */
async function getEverything() {
  const all = await getAllChats();
  all.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  return { ok: true, chats: all };
}

/** Delete one chat and refresh the stored stats mirror. */
async function removeChat(id) {
  if (!id) return { ok: false, error: 'Missing chat id' };
  await deleteChat(id);
  await refreshMeta();
  return { ok: true };
}

/** Aggregate stats for the popup and archive header. */
async function getStats() {
  const all = await getAllChats();
  const stats = computeStats(all);
  return { ok: true, stats };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Validate and trim a capture coming from the content script. Returns a
 * clean object or null when the payload is unusable.
 */
function sanitizeCapture(chat) {
  if (!chat || typeof chat !== 'object') return null;
  if (typeof chat.url !== 'string' || !chat.url) return null;
  if (!Array.isArray(chat.messages)) return null;

  const title = String(chat.title || 'Untitled chat').trim().slice(0, MAX_TITLE_LENGTH)
    || 'Untitled chat';

  const messages = [];
  for (const raw of chat.messages.slice(0, MAX_MESSAGES)) {
    if (!raw || typeof raw.text !== 'string') continue;
    const text = raw.text.trim().slice(0, MAX_MESSAGE_LENGTH);
    if (!text) continue;
    const role = VALID_ROLES.has(raw.role) ? raw.role : 'unknown';
    messages.push({ role, text });
  }

  return {
    url: chat.url,
    title,
    messages,
    captureMethod: chat.captureMethod === 'selector' ? 'selector' : 'fallback',
  };
}

/** Strip message bodies from a record for list views. */
function summarize(record) {
  return {
    id: record.id,
    url: record.url,
    title: record.title,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    messageCount: record.messageCount,
    wordCount: record.wordCount,
  };
}

/** Compute the aggregate numbers shown in the popup. */
function computeStats(all) {
  let totalWords = 0;
  let lastArchivedAt = 0;
  let lastArchivedTitle = '';
  for (const chat of all) {
    totalWords += chat.wordCount || 0;
    if ((chat.updatedAt || 0) > lastArchivedAt) {
      lastArchivedAt = chat.updatedAt;
      lastArchivedTitle = chat.title || '';
    }
  }
  return { totalChats: all.length, totalWords, lastArchivedAt, lastArchivedTitle };
}

/**
 * Mirror the stats into chrome.storage.local so the popup can show them
 * immediately on open. Local only — never synced, never transmitted.
 */
async function refreshMeta() {
  const all = await getAllChats();
  await chrome.storage.local.set({ [META_KEY]: computeStats(all) });
}

/** Normalize any thrown value into a short string. */
function errorText(err) {
  if (err && err.message) return String(err.message);
  return String(err);
}
