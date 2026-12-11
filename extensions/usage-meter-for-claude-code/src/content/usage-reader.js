// Usage Meter for Claude Code — content script.
//
// Runs ONLY on https://claude.ai/settings/usage* (see manifest.json).
// Passively reads the usage figures the page already shows the user,
// stores a snapshot in chrome.storage.local, and shows a small toast.
// It never calls any endpoint, never navigates, and never closes the tab.
//
// Content scripts cannot use ES modules, so everything lives in one IIFE.

(function () {
  "use strict";

  // -------------------------------------------------------------------------
  // User-facing strings — kept together so they are easy to find and change.
  // -------------------------------------------------------------------------
  var STRINGS = {
    toastSynced: "Usage synced ✓",
    toastFailed:
      "Usage Meter: couldn't read this page — its layout may have changed"
  };

  // -------------------------------------------------------------------------
  // PATTERNS — every selector / regex used to read the page lives HERE.
  // Layered fallbacks, tried in order:
  //   1. ARIA progress bars        ([aria-valuenow], normalized by valuemax)
  //   2. styled width bars         (inline style "width: NN%")
  //   3. generic scan              (any "NN%" text near usage-related words)
  // When claude.ai changes its markup, this object is the only place to fix.
  // -------------------------------------------------------------------------
  var PATTERNS = {
    ariaBars: "[aria-valuenow]",
    styledBars: '[style*="width"]',
    widthStyle: /width:\s*(\d{1,3}(?:\.\d+)?)\s*%/i,
    percentText: /(\d{1,3}(?:\.\d+)?)\s*%/,
    resetsLine: /\bresets?\b[^.\n|]{0,120}/i,
    keywords: {
      session: ["session", "5-hour", "5 hour", "current session"],
      weekly: ["week", "weekly", "7-day", "7 day"],
      remaining: ["remaining", "left"],
      anyContext: ["session", "week", "usage", "limit", "resets"]
    },
    maxAncestorHops: 5, // how far up we climb looking for label text
    contextChars: 240 // nearby-text window inspected per candidate
  };

  var SNAPSHOT_KEY = "usageSnapshot";
  var TIMEOUT_MS = 20000; // give the SPA 20s to render before giving up
  var DEBOUNCE_MS = 400; // settle time between mutation bursts

  // -------------------------------------------------------------------------
  // Text helpers
  // -------------------------------------------------------------------------

  // Normalized text content of an element.
  function textOf(el) {
    return (el.textContent || "").replace(/\s+/g, " ").trim();
  }

  // Case-insensitive "does this text mention any of these words".
  function containsAny(text, words) {
    for (var i = 0; i < words.length; i++) {
      if (text.indexOf(words[i]) !== -1) return true;
    }
    return false;
  }

  // Climb ancestors to find the short label text surrounding an element
  // (e.g. "Session 72% Resets 3:00 PM"). Stops before swallowing the page.
  function contextFor(el) {
    var node = el;
    var best = "";
    for (var hop = 0; hop <= PATTERNS.maxAncestorHops && node; hop++) {
      var text = textOf(node);
      if (text.length > PATTERNS.contextChars) break; // too much unrelated text
      best = text;
      node = node.parentElement;
    }
    return best.toLowerCase();
  }

  // -------------------------------------------------------------------------
  // Candidate collection (the three layers)
  // -------------------------------------------------------------------------

  // Gather every plausible percentage on the page with its nearby text.
  // All layers require a usage-related word nearby, so unrelated widgets
  // (sliders, volume bars, etc.) are never misread as usage numbers.
  function collectCandidates() {
    var candidates = [];
    var seen = []; // elements already claimed, to avoid double counting

    function push(el, pct, via) {
      if (pct === null || isNaN(pct) || pct < 0 || pct > 100) return;
      if (seen.indexOf(el) !== -1) return;
      var context = contextFor(el);
      if (!containsAny(context, PATTERNS.keywords.anyContext)) return;
      candidates.push({ pct: pct, context: context, via: via });
      seen.push(el);
    }

    var i, el, m;

    // Layer 1: ARIA progress bars.
    var ariaBars = document.querySelectorAll(PATTERNS.ariaBars);
    for (i = 0; i < ariaBars.length; i++) {
      el = ariaBars[i];
      var now = parseFloat(el.getAttribute("aria-valuenow"));
      if (isNaN(now)) continue;
      var max = parseFloat(el.getAttribute("aria-valuemax"));
      var pct = now;
      if (!isNaN(max) && max > 0 && max !== 100) pct = (now / max) * 100;
      push(el, pct, "aria");
    }

    // Layer 2: elements with an inline percentage width (visual bars).
    var styledBars = document.querySelectorAll(PATTERNS.styledBars);
    for (i = 0; i < styledBars.length; i++) {
      el = styledBars[i];
      m = PATTERNS.widthStyle.exec(el.getAttribute("style") || "");
      if (!m) continue;
      push(el, parseFloat(m[1]), "width");
    }

    // Layer 3: generic scan — any small element whose text contains "NN%".
    var all = document.body.querySelectorAll("*");
    for (i = 0; i < all.length; i++) {
      el = all[i];
      if (el.children.length > 4) continue; // leaf-ish elements only
      var text = textOf(el);
      if (!text || text.length > PATTERNS.contextChars) continue;
      m = PATTERNS.percentText.exec(text);
      if (!m) continue;
      push(el, parseFloat(m[1]), "text");
    }

    return candidates;
  }

  // Find up to two distinct "resets ..." lines anywhere on the page.
  function findResetsText() {
    var lines = [];
    var all = document.body.querySelectorAll("*");
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.children.length > 4) continue;
      var text = textOf(el);
      if (!text || text.length > 160) continue;
      var m = PATTERNS.resetsLine.exec(text);
      if (!m) continue;
      var line = m[0].replace(/\s+/g, " ").trim();
      // Nested parent/child elements yield the same line — dedupe by string.
      if (line && lines.indexOf(line) === -1) lines.push(line);
      if (lines.length >= 2) break;
    }
    return lines.length ? lines.join(" · ") : null;
  }

  // -------------------------------------------------------------------------
  // Snapshot assembly
  // -------------------------------------------------------------------------

  // Short human label for an extra (non session/weekly) field.
  function shortLabel(context) {
    var label = context.replace(/\d+(?:\.\d+)?\s*%/g, "").trim();
    return (label || "other limit").slice(0, 48);
  }

  // Classify candidates into {sessionPct, weeklyPct, extraFields[]}.
  function buildSnapshot(candidates) {
    var snapshot = {
      sessionPct: null,
      weeklyPct: null,
      extraFields: [],
      resetsText: null,
      capturedAt: Date.now()
    };

    candidates.forEach(function (c) {
      var pct = Math.round(c.pct);
      // Some layouts report what's LEFT; store utilization consistently.
      if (containsAny(c.context, PATTERNS.keywords.remaining)) {
        pct = 100 - pct;
      }
      pct = Math.max(0, Math.min(100, pct));

      if (
        snapshot.sessionPct === null &&
        containsAny(c.context, PATTERNS.keywords.session)
      ) {
        snapshot.sessionPct = pct;
        return;
      }
      if (
        snapshot.weeklyPct === null &&
        containsAny(c.context, PATTERNS.keywords.weekly)
      ) {
        snapshot.weeklyPct = pct;
        return;
      }

      // Anything else parseable is kept as an extra field (max 4, deduped).
      var duplicate =
        pct === snapshot.sessionPct ||
        pct === snapshot.weeklyPct ||
        snapshot.extraFields.some(function (f) {
          return f.pct === pct;
        });
      if (!duplicate && snapshot.extraFields.length < 4) {
        snapshot.extraFields.push({ label: shortLabel(c.context), pct: pct });
      }
    });

    return snapshot;
  }

  // -------------------------------------------------------------------------
  // Toast (shadow DOM so the host page's styling is never touched)
  // -------------------------------------------------------------------------

  function showToast(message, ok) {
    var host = document.createElement("div");
    host.setAttribute(
      "style",
      "position:fixed;top:16px;right:16px;z-index:2147483647;"
    );
    var root = host.attachShadow({ mode: "closed" });
    var box = document.createElement("div");
    box.textContent = message;
    box.setAttribute(
      "style",
      [
        "font:500 13px/1.4 system-ui,-apple-system,'Segoe UI',sans-serif",
        "color:#ffffff",
        "background:" + (ok ? "#0f766e" : "#b45309"),
        "padding:10px 14px",
        "border-radius:8px",
        "box-shadow:0 4px 12px rgba(15,23,42,0.25)",
        "max-width:320px"
      ].join(";")
    );
    root.appendChild(box);
    (document.body || document.documentElement).appendChild(host);
    setTimeout(function () {
      host.remove();
    }, 3000);
  }

  // -------------------------------------------------------------------------
  // Main flow: try now, watch mutations, give up after 20s
  // -------------------------------------------------------------------------

  var finished = false;
  var debounceTimer = null;
  var observer = null;
  var deadlineTimer = null;

  function finish(snapshot, ok) {
    if (finished) return;
    finished = true;
    if (observer) observer.disconnect();
    if (debounceTimer) clearTimeout(debounceTimer);
    if (deadlineTimer) clearTimeout(deadlineTimer);

    var items = {};
    items[SNAPSHOT_KEY] = snapshot;
    chrome.storage.local.set(items, function () {
      showToast(ok ? STRINGS.toastSynced : STRINGS.toastFailed, ok);
    });
  }

  function attempt() {
    if (finished || !document.body) return;
    var snapshot = buildSnapshot(collectCandidates());
    snapshot.resetsText = findResetsText();
    var usable =
      snapshot.sessionPct !== null ||
      snapshot.weeklyPct !== null ||
      snapshot.extraFields.length > 0;
    if (!usable) return; // keep waiting — the SPA may still be rendering
    finish(snapshot, true);
  }

  function giveUp() {
    // Never invent numbers: store an explicit error marker instead.
    finish({ error: "unreadable", capturedAt: Date.now() }, false);
  }

  function start() {
    attempt();
    if (finished) return;

    observer = new MutationObserver(function () {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(attempt, DEBOUNCE_MS);
    });
    observer.observe(document.body || document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true
    });

    deadlineTimer = setTimeout(giveUp, TIMEOUT_MS);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
