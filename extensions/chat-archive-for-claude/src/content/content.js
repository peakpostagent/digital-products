/**
 * Content script for Chat Archive & Search for Claude.
 * Runs on https://claude.ai/* only.
 *
 * Behavior (strictly passive):
 *  - Injects one floating "Archive chat" button, rendered inside a shadow DOM
 *    so the host page's styling is never touched and ours never leaks out.
 *  - ONLY when the user clicks the button (or triggers "Archive current chat"
 *    from the popup) it reads the conversation already rendered in the DOM
 *    and sends it to the background service worker for local storage.
 *  - No auto-capture, no background scraping, no network requests, and no
 *    calls to claude.ai private APIs. Ever.
 *
 * Content scripts cannot use ES modules, so this file is self-contained.
 */
(() => {
  'use strict';

  // -------------------------------------------------------------------------
  // User-facing strings
  // -------------------------------------------------------------------------
  const STRINGS = {
    buttonLabel: 'Archive chat',
    buttonBusy: 'Archiving…',
    buttonSaved: 'Saved to archive',
    buttonUpdated: 'Archive updated',
    buttonFailed: 'Archive failed',
    errorNoConversation: 'No conversation found on this page.',
    errorGeneric: 'Could not archive this chat.',
    untitled: 'Untitled chat',
  };

  // -------------------------------------------------------------------------
  // SELECTORS — every DOM selector lives here, with layered fallbacks.
  // Each list is ordered most-specific-first; the first selector that yields
  // usable results wins. If none match, a generic walk of <main> takes over,
  // so the extension keeps working (with role "unknown") through UI churn.
  // -------------------------------------------------------------------------
  const SELECTORS = {
    // Candidate "one element per message" selectors.
    messageBlocks: [
      '[data-testid*="message"]',
      '[data-test-render-count]',
      'div[class*="font-claude-message"], div[class*="font-user-message"]',
    ],
    // Hints that a block (or an ancestor/descendant of it) is a USER message.
    userHints: [
      '[data-testid*="user-message"]',
      '[data-testid*="user"]',
      '[class*="font-user-message"]',
      '[data-is-author="user"]',
    ],
    // Hints that a block is an ASSISTANT message.
    assistantHints: [
      '[data-testid*="assistant"]',
      '[class*="font-claude-message"]',
      '[data-is-author="assistant"]',
    ],
    // Where the conversation lives; the generic fallback walks the first match.
    conversationRoot: ['main', 'body'],
  };

  // Minimum trimmed text length for a block found by the generic fallback
  // (filters out buttons, timestamps, and other chrome around the thread).
  const FALLBACK_MIN_CHARS = 40;

  // Internal constants.
  const HOST_ID = 'chat-archive-for-claude-host';
  const MSG_ARCHIVE = 'archive-chat'; // to background
  const MSG_CAPTURE = 'capture-request'; // from popup
  const STATUS_RESET_MS = 2500;

  // -------------------------------------------------------------------------
  // Capture: read the rendered conversation from the DOM
  // -------------------------------------------------------------------------

  /** First element matching any selector in an ordered list, or null. */
  function firstMatch(selectorList) {
    for (const selector of selectorList) {
      try {
        const el = document.querySelector(selector);
        if (el) return el;
      } catch (err) {
        // Invalid selector on this browser — skip to the next layer.
      }
    }
    return null;
  }

  /** Trimmed visible text of an element, with runs of blank lines collapsed. */
  function blockText(el) {
    const text = (el.innerText || '').trim();
    return text.replace(/\n{3,}/g, '\n\n');
  }

  /** Keep only elements that are not contained inside another kept element. */
  function outermostOnly(elements) {
    return elements.filter(
      (el) => !elements.some((other) => other !== el && other.contains(el))
    );
  }

  /**
   * Try each message-block selector in order; return the first non-empty set
   * of message elements (in document order), or null.
   */
  function findBlocksBySelector() {
    for (const selector of SELECTORS.messageBlocks) {
      let matched;
      try {
        matched = Array.from(document.querySelectorAll(selector));
      } catch (err) {
        continue; // invalid selector — try the next layer
      }
      const withText = matched.filter((el) => blockText(el).length > 0);
      let blocks = outermostOnly(withText);
      // If one matched wrapper (e.g. a "message-list" container) swallowed
      // the real per-message matches, drop the wrapper and use the inner ones.
      if (blocks.length === 1 && withText.length > 1) {
        const inner = withText.filter((el) => el !== blocks[0]);
        const innerBlocks = outermostOnly(inner);
        if (innerBlocks.length > 1) blocks = innerBlocks;
      }
      if (blocks.length > 0) return blocks;
    }
    return null;
  }

  /**
   * Generic fallback: descend from the conversation root toward the element
   * whose children split the thread into multiple substantial text blocks.
   * Works with any markup, at the cost of role information.
   */
  function findBlocksByWalk() {
    const root = firstMatch(SELECTORS.conversationRoot) || document.body;
    let node = root;
    for (let depth = 0; depth < 30; depth++) {
      const kids = Array.from(node.children).filter(
        (child) => blockText(child).length >= FALLBACK_MIN_CHARS
      );
      if (kids.length >= 2) return kids; // found the row of message blocks
      if (kids.length === 1) {
        node = kids[0]; // single trunk — keep descending
        continue;
      }
      break; // no substantial children below this point
    }
    return blockText(node).length >= FALLBACK_MIN_CHARS ? [node] : [];
  }

  /** True when the element, an ancestor, or a descendant matches any hint. */
  function hasRoleHint(el, hintSelectors) {
    for (const selector of hintSelectors) {
      try {
        if (el.closest(selector)) return true; // self or ancestor
        if (el.querySelector(selector)) return true; // descendant
      } catch (err) {
        // Invalid selector — ignore this hint layer.
      }
    }
    return false;
  }

  /** Best-effort role guess; "unknown" when hints are absent or conflicting. */
  function guessRole(el) {
    const looksUser = hasRoleHint(el, SELECTORS.userHints);
    const looksAssistant = hasRoleHint(el, SELECTORS.assistantHints);
    if (looksUser && !looksAssistant) return 'user';
    if (looksAssistant && !looksUser) return 'assistant';
    return 'unknown';
  }

  /** Page title with a trailing " - Claude" style suffix removed. */
  function cleanTitle(rawTitle) {
    const title = String(rawTitle || '').trim();
    const stripped = title.replace(/\s*[-–—|]\s*Claude\s*$/i, '').trim();
    return stripped || title || STRINGS.untitled;
  }

  /** Current conversation URL without query/hash or trailing slash. */
  function normalizeUrl(href) {
    try {
      const url = new URL(href);
      const path = url.pathname.replace(/\/+$/, '');
      return url.origin + (path || '/');
    } catch (err) {
      return String(href || '');
    }
  }

  /**
   * Read the currently rendered conversation. Returns a capture payload
   * (possibly with zero messages — the caller shows a friendly error then).
   */
  function captureConversation() {
    let captureMethod = 'selector';
    let blocks = findBlocksBySelector();
    if (!blocks || blocks.length === 0) {
      captureMethod = 'fallback';
      blocks = findBlocksByWalk();
    }

    const messages = [];
    for (const el of blocks) {
      const text = blockText(el);
      if (!text) continue;
      messages.push({
        role: captureMethod === 'selector' ? guessRole(el) : 'unknown',
        text,
      });
    }

    return {
      url: normalizeUrl(location.href),
      title: cleanTitle(document.title),
      capturedAt: Date.now(),
      captureMethod,
      messages,
    };
  }

  // -------------------------------------------------------------------------
  // Archiving: send the capture to the background service worker
  // -------------------------------------------------------------------------

  /**
   * Capture and persist the current conversation.
   * Resolves with the background's { ok, updated?, error? } response.
   */
  async function archiveNow() {
    const capture = captureConversation();
    if (capture.messages.length === 0) {
      return { ok: false, error: STRINGS.errorNoConversation };
    }
    try {
      const response = await chrome.runtime.sendMessage({
        type: MSG_ARCHIVE,
        chat: capture,
      });
      return response || { ok: false, error: STRINGS.errorGeneric };
    } catch (err) {
      return { ok: false, error: STRINGS.errorGeneric };
    }
  }

  // -------------------------------------------------------------------------
  // Floating button (inside a shadow DOM — host page styling is untouched)
  // -------------------------------------------------------------------------

  let buttonEl = null;
  let statusTimer = null;

  /** Button stylesheet. Lives inside the shadow root; never leaks out. */
  const BUTTON_CSS = `
    :host { all: initial; }
    button {
      all: initial;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 13px;
      font-weight: 600;
      line-height: 1;
      color: #ffffff;
      background: #3e5c76;
      border: 1px solid #2f4858;
      border-radius: 999px;
      padding: 10px 16px;
      cursor: pointer;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.25);
      user-select: none;
      transition: background 120ms ease, transform 120ms ease;
    }
    button:hover { background: #2f4858; }
    button:active { transform: scale(0.97); }
    button:focus-visible { outline: 2px solid #93b7d1; outline-offset: 2px; }
    button.saved { background: #2e6e4e; border-color: #245a40; }
    button.failed { background: #8a3b3b; border-color: #702f2f; }
  `;

  /** Set the button label + visual state, auto-reverting after a moment. */
  function setButtonStatus(label, stateClass) {
    if (!buttonEl) return;
    buttonEl.textContent = label;
    buttonEl.classList.remove('saved', 'failed');
    if (stateClass) buttonEl.classList.add(stateClass);
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
      if (!buttonEl) return;
      buttonEl.textContent = STRINGS.buttonLabel;
      buttonEl.classList.remove('saved', 'failed');
      buttonEl.disabled = false;
    }, STATUS_RESET_MS);
  }

  /** Click handler: capture, save, and report back on the button itself. */
  async function onButtonClick() {
    if (!buttonEl || buttonEl.disabled) return;
    buttonEl.disabled = true;
    buttonEl.textContent = STRINGS.buttonBusy;

    const result = await archiveNow();
    if (result && result.ok) {
      setButtonStatus(result.updated ? STRINGS.buttonUpdated : STRINGS.buttonSaved, 'saved');
    } else {
      setButtonStatus((result && result.error) || STRINGS.buttonFailed, 'failed');
    }
  }

  /** Create the floating button host (idempotent). */
  function injectButton() {
    if (document.getElementById(HOST_ID)) return;

    const host = document.createElement('div');
    host.id = HOST_ID;
    // Only positioning lives on the host; everything else is in the shadow.
    host.style.cssText =
      'position:fixed;bottom:24px;right:24px;z-index:2147483646;';

    const shadow = host.attachShadow({ mode: 'closed' });

    const style = document.createElement('style');
    style.textContent = BUTTON_CSS;
    shadow.appendChild(style);

    buttonEl = document.createElement('button');
    buttonEl.type = 'button';
    buttonEl.textContent = STRINGS.buttonLabel;
    buttonEl.title = STRINGS.buttonLabel;
    buttonEl.addEventListener('click', onButtonClick);
    shadow.appendChild(buttonEl);

    (document.body || document.documentElement).appendChild(host);
  }

  /**
   * claude.ai is a single-page app that can replace large chunks of the DOM.
   * A cheap periodic check re-attaches the button if it was removed.
   */
  function keepButtonAlive() {
    setInterval(() => {
      const host = document.getElementById(HOST_ID);
      if (!host || !host.isConnected) {
        buttonEl = null;
        injectButton();
      }
    }, 3000);
  }

  // -------------------------------------------------------------------------
  // Popup bridge: "Archive current chat" in the popup asks us to capture
  // -------------------------------------------------------------------------

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message && message.type === MSG_CAPTURE) {
      archiveNow()
        .then(sendResponse)
        .catch(() => sendResponse({ ok: false, error: STRINGS.errorGeneric }));
      return true; // async response
    }
    return undefined;
  });

  // -------------------------------------------------------------------------
  // Boot
  // -------------------------------------------------------------------------

  injectButton();
  keepButtonAlive();
})();
