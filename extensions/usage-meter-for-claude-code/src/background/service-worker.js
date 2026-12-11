// Usage Meter for Claude Code — background service worker.
//
// Responsibilities:
//   1. Keep the toolbar badge in sync with the last stored usage snapshot
//      (highest known utilization percent, color-coded, gray when stale).
//   2. Schedule and fire the optional "limit window reset" notification.
//
// The snapshot itself is written by content/usage-reader.js when the user
// opens https://claude.ai/settings/usage (usually via the popup's "Sync now").
// This worker never makes network requests and never opens pages on its own.

"use strict";

// ---------------------------------------------------------------------------
// User-facing strings — kept together so they are easy to find and change.
// ---------------------------------------------------------------------------
var STRINGS = {
  notificationTitle: "Limit window reset",
  notificationBody:
    "Your Claude usage window should have reset, so fresh capacity is " +
    "available (Claude Code CLI included). Open the popup and sync to confirm.",
  badgeNoData: "—" // shown when there is no data, or the data is stale
};

// Storage keys (shared with the popup and content script by convention).
var SNAPSHOT_KEY = "usageSnapshot";
var NOTIFY_KEY = "notifyOnReset";

// Alarm names.
var RESET_ALARM = "usage-meter-reset";
var STALENESS_ALARM = "usage-meter-staleness";

// A snapshot older than this is treated as "no data" (gray badge).
var STALE_AFTER_MS = 24 * 60 * 60 * 1000;

// Badge colors — neutral palette, no vendor trade dress.
var BADGE_COLORS = {
  green: "#16a34a",
  orange: "#ea580c",
  red: "#dc2626",
  gray: "#64748b"
};

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

// Read the snapshot and the notify flag in one round trip.
function readState(callback) {
  chrome.storage.local.get([SNAPSHOT_KEY, NOTIFY_KEY], function (items) {
    callback(items[SNAPSHOT_KEY] || null, Boolean(items[NOTIFY_KEY]));
  });
}

// Highest known utilization percent across every parsed field, or null.
function highestPercent(snapshot) {
  var values = [];
  if (typeof snapshot.sessionPct === "number") values.push(snapshot.sessionPct);
  if (typeof snapshot.weeklyPct === "number") values.push(snapshot.weeklyPct);
  (snapshot.extraFields || []).forEach(function (field) {
    if (field && typeof field.pct === "number") values.push(field.pct);
  });
  return values.length ? Math.max.apply(null, values) : null;
}

// True when a snapshot is missing, errored, or older than 24 hours.
function isStale(snapshot) {
  return (
    !snapshot ||
    Boolean(snapshot.error) ||
    typeof snapshot.capturedAt !== "number" ||
    Date.now() - snapshot.capturedAt > STALE_AFTER_MS
  );
}

// ---------------------------------------------------------------------------
// Badge
// ---------------------------------------------------------------------------

// Paint the toolbar badge from the stored snapshot.
function updateBadge() {
  readState(function (snapshot) {
    var text = STRINGS.badgeNoData;
    var color = BADGE_COLORS.gray;

    if (!isStale(snapshot)) {
      var pct = highestPercent(snapshot);
      if (pct !== null) {
        pct = Math.max(0, Math.min(100, Math.round(pct)));
        text = String(pct);
        if (pct >= 85) {
          color = BADGE_COLORS.red;
        } else if (pct >= 60) {
          color = BADGE_COLORS.orange;
        } else {
          color = BADGE_COLORS.green;
        }
      }
    }

    chrome.action.setBadgeText({ text: text });
    chrome.action.setBadgeBackgroundColor({ color: color });
    if (chrome.action.setBadgeTextColor) {
      chrome.action.setBadgeTextColor({ color: "#ffffff" });
    }
  });
}

// ---------------------------------------------------------------------------
// Reset-time parsing (defensive, layered — returns epoch ms or null)
// ---------------------------------------------------------------------------

// Layer 1: relative durations — "resets in 2 hours 15 minutes", "in 3 hr".
// Only looks at text after the word "in" so "5-hour limit" is never misread.
function parseRelativeReset(text, base) {
  var inMatch = text.match(/\bin\b([^.;]*)/);
  if (!inMatch) return null;
  var scope = inMatch[1];
  var total = 0;
  var days = scope.match(/(\d+)\s*(?:days?|d)\b/);
  var hours = scope.match(/(\d+)\s*(?:hours?|hrs?|h)\b/);
  var minutes = scope.match(/(\d+)\s*(?:minutes?|mins?|m)\b/);
  if (days) total += parseInt(days[1], 10) * 86400000;
  if (hours) total += parseInt(hours[1], 10) * 3600000;
  if (minutes) total += parseInt(minutes[1], 10) * 60000;
  return total > 0 ? base + total : null;
}

// Layer 2: clock times and weekdays — "resets at 3:00 PM", "resets Tuesday 9am".
// Resolves to the next future occurrence after the capture time.
function parseClockReset(text, base) {
  var ampm = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  var mil = ampm ? null : text.match(/\b(\d{1,2}):(\d{2})\b/);
  var day = text.match(
    /\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/
  );
  if (!ampm && !mil && !day) return null;

  var hour = 0;
  var minute = 0;
  if (ampm) {
    hour = parseInt(ampm[1], 10) % 12;
    if (ampm[3] === "pm") hour += 12;
    minute = ampm[2] ? parseInt(ampm[2], 10) : 0;
  } else if (mil) {
    hour = parseInt(mil[1], 10);
    minute = parseInt(mil[2], 10);
    if (hour > 23 || minute > 59) return null;
  }

  var when = new Date(base);
  when.setHours(hour, minute, 0, 0);

  if (day) {
    var names = [
      "sunday", "monday", "tuesday", "wednesday",
      "thursday", "friday", "saturday"
    ];
    var target = names.indexOf(day[1]);
    var delta = (target - when.getDay() + 7) % 7;
    if (delta === 0 && when.getTime() <= base) delta = 7;
    when = new Date(when.getTime() + delta * 86400000);
  } else if (when.getTime() <= base) {
    when = new Date(when.getTime() + 86400000); // next occurrence is tomorrow
  }
  return when.getTime() > base ? when.getTime() : null;
}

// Layer 3: let the Date parser try whatever follows the word "resets",
// e.g. "Resets Dec 14, 5:00 PM". Rejects past dates and absurd ones.
function parseLooseReset(rawText, base) {
  var cleaned = rawText
    .replace(/^[\s\S]*?\bresets?\b/i, "")
    .replace(/^[\s:,–—-]*(?:at|on)?\s*/i, "")
    .trim();
  if (!cleaned) return null;

  var parsed = Date.parse(cleaned);
  if (isNaN(parsed)) {
    // Retry with the capture year appended, e.g. "Dec 14 5:00 PM 2026".
    var year = new Date(base).getFullYear();
    parsed = Date.parse(cleaned.replace(/\bat\b/i, " ") + " " + year);
  }
  if (isNaN(parsed)) return null;

  var MAX_AHEAD_MS = 60 * 86400000; // more than ~2 months out = misparse
  return parsed > base && parsed - base < MAX_AHEAD_MS ? parsed : null;
}

// Turn free-form "resets ..." text into a future timestamp, or null.
function parseResetTime(resetsText, baseMs) {
  if (!resetsText || typeof resetsText !== "string") return null;
  var base = typeof baseMs === "number" ? baseMs : Date.now();
  var text = resetsText.toLowerCase();
  return (
    parseRelativeReset(text, base) ||
    parseClockReset(text, base) ||
    parseLooseReset(resetsText, base)
  );
}

// ---------------------------------------------------------------------------
// Reset notification alarm
// ---------------------------------------------------------------------------

// (Re)schedule the one-shot reset alarm from the current snapshot.
// Calls back with { scheduled, when, reason } so the popup can explain itself.
function rescheduleResetAlarm(callback) {
  readState(function (snapshot, notifyOn) {
    chrome.alarms.clear(RESET_ALARM, function () {
      function done(result) {
        if (callback) callback(result);
      }
      if (!notifyOn) {
        done({ scheduled: false, when: null, reason: "off" });
        return;
      }
      if (!snapshot || snapshot.error || !snapshot.resetsText) {
        done({ scheduled: false, when: null, reason: "no-data" });
        return;
      }
      var when = parseResetTime(snapshot.resetsText, snapshot.capturedAt);
      if (!when || when <= Date.now() + 5000) {
        // Unparseable or already in the past — fail gracefully, never guess.
        done({ scheduled: false, when: null, reason: "unparseable" });
        return;
      }
      chrome.alarms.create(RESET_ALARM, { when: when });
      done({ scheduled: true, when: when, reason: null });
    });
  });
}

// Show the single "your window reset" notification.
function showResetNotification() {
  chrome.notifications.create("usage-meter-reset-fired", {
    type: "basic",
    iconUrl: chrome.runtime.getURL("icons/icon128.png"),
    title: STRINGS.notificationTitle,
    message: STRINGS.notificationBody,
    priority: 1
  });
}

// ---------------------------------------------------------------------------
// Event wiring
// ---------------------------------------------------------------------------

function initialize() {
  // Hourly re-check so the badge grays out once the snapshot goes stale.
  chrome.alarms.create(STALENESS_ALARM, { periodInMinutes: 60 });
  updateBadge();
  rescheduleResetAlarm(null);
}

chrome.runtime.onInstalled.addListener(initialize);
chrome.runtime.onStartup.addListener(initialize);

// A new snapshot (written by a sync) refreshes the badge and the reset alarm.
chrome.storage.onChanged.addListener(function (changes, area) {
  if (area !== "local") return;
  if (changes[SNAPSHOT_KEY]) {
    updateBadge();
    rescheduleResetAlarm(null);
  }
});

chrome.alarms.onAlarm.addListener(function (alarm) {
  if (alarm.name === STALENESS_ALARM) {
    updateBadge();
  } else if (alarm.name === RESET_ALARM) {
    showResetNotification();
  }
});

// Popup messages: toggling the reset notification and asking for its status.
chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
  if (!message || typeof message.type !== "string") return false;

  if (message.type === "notify-toggle") {
    var items = {};
    items[NOTIFY_KEY] = Boolean(message.enabled);
    chrome.storage.local.set(items, function () {
      rescheduleResetAlarm(sendResponse);
    });
    return true; // sendResponse is called asynchronously
  }

  if (message.type === "get-notify-status") {
    readState(function (snapshot, notifyOn) {
      chrome.alarms.get(RESET_ALARM, function (alarm) {
        sendResponse({
          enabled: notifyOn,
          scheduled: Boolean(alarm),
          when: alarm ? alarm.scheduledTime : null
        });
      });
    });
    return true; // sendResponse is called asynchronously
  }

  return false;
});

// Repaint the badge whenever the worker wakes up for any reason.
updateBadge();
