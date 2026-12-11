// Usage Meter for Claude Code — popup script.
// Renders the last stored snapshot and drives "Sync now" + the reset toggle.

"use strict";

// ---------------------------------------------------------------------------
// User-facing strings — kept together so they are easy to find and change.
// ---------------------------------------------------------------------------
var STRINGS = {
  neverSynced:
    "No usage data yet — click “Sync now” to read your usage page.",
  syncedPrefix: "Last synced ",
  attemptPrefix: "Last sync attempt ",
  staleWarning:
    "This snapshot is over 24 hours old — the badge stays gray until you sync again.",
  unreadable:
    "The usage page couldn’t be read — its layout may have changed and this " +
    "extension may need an update. Nothing is shown rather than made-up numbers.",
  justNow: "just now",
  minutesAgo: " min ago",
  hoursAgo: " h ago",
  noValue: "—",
  notifyScheduledPrefix: "Reset notification scheduled for ",
  notifyUnparseable:
    "Couldn’t work out a future reset time from the last sync — try syncing again.",
  notifyNoData: "Sync at least once so a reset time is known."
};

// Storage keys and the page that "Sync now" opens (shared by convention
// with the service worker and content script).
var SNAPSHOT_KEY = "usageSnapshot";
var NOTIFY_KEY = "notifyOnReset";
var USAGE_URL = "https://claude.ai/settings/usage";
var STALE_AFTER_MS = 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------------------
// Element lookups
// ---------------------------------------------------------------------------
var els = {
  syncStatus: document.getElementById("syncStatus"),
  staleWarning: document.getElementById("staleWarning"),
  errorBox: document.getElementById("errorBox"),
  meters: document.getElementById("meters"),
  sessionValue: document.getElementById("sessionValue"),
  sessionBar: document.getElementById("sessionBar"),
  weeklyValue: document.getElementById("weeklyValue"),
  weeklyBar: document.getElementById("weeklyBar"),
  extraFields: document.getElementById("extraFields"),
  resetsText: document.getElementById("resetsText"),
  syncBtn: document.getElementById("syncBtn"),
  notifyToggle: document.getElementById("notifyToggle"),
  notifyStatus: document.getElementById("notifyStatus")
};

// ---------------------------------------------------------------------------
// Rendering helpers
// ---------------------------------------------------------------------------

// "just now" / "12 min ago" / "3 h ago" / locale date for older snapshots.
function relativeTime(ts) {
  var diff = Date.now() - ts;
  if (diff < 90 * 1000) return STRINGS.justNow;
  if (diff < 60 * 60 * 1000) {
    return Math.round(diff / 60000) + STRINGS.minutesAgo;
  }
  if (diff < 24 * 60 * 60 * 1000) {
    return Math.round(diff / 3600000) + STRINGS.hoursAgo;
  }
  return new Date(ts).toLocaleString();
}

// Same thresholds as the badge: green <60, orange 60-84, red >=85.
function barClass(pct) {
  if (pct >= 85) return "bar red";
  if (pct >= 60) return "bar orange";
  return "bar green";
}

// Paint one progress bar; a null pct renders as an empty "—" bar.
function renderMeter(valueEl, barEl, pct) {
  if (typeof pct === "number") {
    var clamped = Math.max(0, Math.min(100, pct));
    valueEl.textContent = clamped + "%";
    barEl.className = barClass(clamped);
    barEl.style.width = clamped + "%";
  } else {
    valueEl.textContent = STRINGS.noValue;
    barEl.className = "bar";
    barEl.style.width = "0%";
  }
}

// Render extra parsed fields (anything that wasn't session/weekly).
function renderExtras(extraFields) {
  els.extraFields.textContent = "";
  (extraFields || []).forEach(function (field) {
    if (!field || typeof field.pct !== "number") return;
    var li = document.createElement("li");
    var label = document.createElement("span");
    label.textContent = field.label || "other limit";
    var pct = document.createElement("span");
    pct.className = "pct";
    pct.textContent = field.pct + "%";
    li.appendChild(label);
    li.appendChild(pct);
    els.extraFields.appendChild(li);
  });
}

// Full render from a snapshot (or from nothing).
function renderSnapshot(snapshot) {
  els.staleWarning.hidden = true;
  els.errorBox.hidden = true;
  els.meters.hidden = true;

  if (!snapshot) {
    els.syncStatus.textContent = STRINGS.neverSynced;
    return;
  }

  var when =
    typeof snapshot.capturedAt === "number"
      ? relativeTime(snapshot.capturedAt)
      : STRINGS.noValue;

  if (snapshot.error) {
    // The reader found nothing parseable — say so, never invent numbers.
    els.syncStatus.textContent = STRINGS.attemptPrefix + when;
    els.errorBox.textContent = STRINGS.unreadable;
    els.errorBox.hidden = false;
    return;
  }

  els.syncStatus.textContent = STRINGS.syncedPrefix + when;

  var stale =
    typeof snapshot.capturedAt !== "number" ||
    Date.now() - snapshot.capturedAt > STALE_AFTER_MS;
  if (stale) {
    els.staleWarning.textContent = STRINGS.staleWarning;
    els.staleWarning.hidden = false;
  }

  els.meters.hidden = false;
  renderMeter(els.sessionValue, els.sessionBar, snapshot.sessionPct);
  renderMeter(els.weeklyValue, els.weeklyBar, snapshot.weeklyPct);
  renderExtras(snapshot.extraFields);

  if (snapshot.resetsText) {
    els.resetsText.textContent = snapshot.resetsText;
    els.resetsText.hidden = false;
  } else {
    els.resetsText.hidden = true;
  }
}

// Show what happened with the reset-notification toggle.
function renderNotifyStatus(enabled, result) {
  if (!enabled) {
    els.notifyStatus.hidden = true;
    return;
  }
  els.notifyStatus.hidden = false;
  if (result && result.scheduled && result.when) {
    els.notifyStatus.textContent =
      STRINGS.notifyScheduledPrefix + new Date(result.when).toLocaleString();
  } else if (result && result.reason === "no-data") {
    els.notifyStatus.textContent = STRINGS.notifyNoData;
  } else {
    // Unparseable reset text (or no reply) — degrade gracefully, never guess.
    els.notifyStatus.textContent = STRINGS.notifyUnparseable;
  }
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function init() {
  chrome.storage.local.get([SNAPSHOT_KEY, NOTIFY_KEY], function (items) {
    renderSnapshot(items[SNAPSHOT_KEY] || null);

    var notifyOn = Boolean(items[NOTIFY_KEY]);
    els.notifyToggle.checked = notifyOn;
    if (notifyOn) {
      chrome.runtime.sendMessage({ type: "get-notify-status" }, function (res) {
        if (chrome.runtime.lastError || !res) return;
        renderNotifyStatus(true, {
          scheduled: res.scheduled,
          when: res.when,
          reason: res.scheduled ? null : "unparseable"
        });
      });
    }
  });

  // "Sync now" opens the usage page in a new tab; the content script
  // (which only runs on that page) does the reading. The user closes the
  // tab whenever they like — it is never closed automatically.
  els.syncBtn.addEventListener("click", function () {
    chrome.tabs.create({ url: USAGE_URL });
    window.close();
  });

  // The service worker owns alarm scheduling; the popup just asks.
  els.notifyToggle.addEventListener("change", function () {
    var enabled = els.notifyToggle.checked;
    chrome.runtime.sendMessage(
      { type: "notify-toggle", enabled: enabled },
      function (res) {
        if (chrome.runtime.lastError) res = null;
        renderNotifyStatus(enabled, res);
      }
    );
  });
}

init();
