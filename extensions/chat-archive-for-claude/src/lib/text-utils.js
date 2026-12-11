/**
 * Shared text/formatting helpers for Chat Archive & Search for Claude.
 *
 * ES module — imported by the background service worker, popup, and archive
 * page. The content script cannot use modules (MV3), so it keeps its own
 * tiny private copies of the one or two helpers it needs.
 */

/** Count whitespace-separated words in a string. */
export function countWords(text) {
  if (!text) return 0;
  const matches = String(text).match(/\S+/g);
  return matches ? matches.length : 0;
}

/** Total word count across all messages of a chat. */
export function chatWordCount(messages) {
  return (messages || []).reduce((sum, m) => sum + countWords(m && m.text), 0);
}

/**
 * Normalize a claude.ai conversation URL so the same conversation always
 * produces the same archive id: origin + pathname, no query/hash, no
 * trailing slash.
 */
export function normalizeChatUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    const path = url.pathname.replace(/\/+$/, '');
    return url.origin + (path || '/');
  } catch (err) {
    return String(rawUrl || '');
  }
}

/** Format a ms-epoch timestamp as a readable local date + time. */
export function formatDateTime(ms) {
  if (!ms) return 'Unknown date';
  const d = new Date(ms);
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) +
    ', ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/** Human "x minutes ago" style relative time for a ms-epoch timestamp. */
export function timeAgo(ms) {
  if (!ms) return 'never';
  const seconds = Math.floor((Date.now() - ms) / 1000);
  if (seconds < 45) return 'just now';
  if (seconds < 90) return 'a minute ago';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return minutes + ' minutes ago';
  const hours = Math.floor(minutes / 60);
  if (hours < 2) return 'an hour ago';
  if (hours < 24) return hours + ' hours ago';
  const days = Math.floor(hours / 24);
  if (days < 2) return 'yesterday';
  if (days < 31) return days + ' days ago';
  return formatDateTime(ms);
}

/** Format an integer with locale thousands separators. */
export function formatNumber(n) {
  return Number(n || 0).toLocaleString();
}

/** Turn a chat title into a safe filename fragment. */
export function slugify(title) {
  const slug = String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || 'chat';
}

// Display labels for message roles, used in the viewer and Markdown export.
const ROLE_LABELS = {
  user: 'User',
  assistant: 'Assistant',
  unknown: 'Unknown speaker',
};

/** Display label for a message role. */
export function roleLabel(role) {
  return ROLE_LABELS[role] || ROLE_LABELS.unknown;
}

/**
 * Render one archived chat as a Markdown document (used by the
 * "Export Markdown" button on the archive page).
 */
export function chatToMarkdown(chat) {
  const lines = [];
  lines.push('# ' + (chat.title || 'Untitled chat'));
  lines.push('');
  lines.push('- Source: ' + (chat.url || 'unknown'));
  lines.push('- Archived: ' + formatDateTime(chat.updatedAt || chat.createdAt));
  lines.push('- Messages: ' + (chat.messages ? chat.messages.length : 0));
  lines.push('- Words: ' + chatWordCount(chat.messages));
  lines.push('');
  lines.push('---');

  for (const message of chat.messages || []) {
    lines.push('');
    lines.push('## ' + roleLabel(message.role));
    lines.push('');
    lines.push(message.text || '');
  }

  lines.push('');
  return lines.join('\n');
}
