// popup.js — ReelGrab popup logic.
//
// Reads status from the service worker (single source of truth for paid
// state + counters) and renders the plan chip, daily bulk meter, lifetime
// stats, and the upgrade CTA. No inline scripts (MV3 CSP); limits.js and
// extpay.js are loaded first via <script> tags, so RgLimits.FREE_BULK_PER_DAY
// and RG_PRICE are available as globals.

(function () {
  'use strict';

  // --- User-facing strings (edit here, nowhere else) -------------------------
  var STRINGS = {
    chipFree: 'FREE',
    chipPro: 'PRO',
    meterUsed: 'Today: {used} of {max} bulk files used',
    meterPro: 'Bulk downloads: ∞ unlimited (Pro)',
    meterNoteFree: 'Single-click saves are always free & unlimited.',
    meterNotePro: 'Thanks for supporting ReelGrab!',
    upgrade: 'Upgrade — {price}',
    statusError: 'Could not load status — try reopening the popup.'
  };

  // Element lookups, once.
  var els = {
    chip: document.getElementById('plan-chip'),
    meterLabel: document.getElementById('meter-label'),
    meterBar: document.getElementById('meter-bar'),
    meterTrack: document.getElementById('meter-bar-track'),
    meterNote: document.getElementById('meter-note'),
    singles: document.getElementById('stat-singles'),
    bulk: document.getElementById('stat-bulk'),
    upgrade: document.getElementById('upgrade-btn')
  };

  /** Render one rg-get-status response into the UI. */
  function render(status) {
    var max = RgLimits.FREE_BULK_PER_DAY;

    if (status.paid) {
      // PRO: chip flips, meter becomes an infinity note, CTA disappears.
      els.chip.textContent = STRINGS.chipPro;
      els.chip.classList.remove('chip-free');
      els.chip.classList.add('chip-pro');
      els.meterLabel.textContent = STRINGS.meterPro;
      els.meterTrack.style.display = 'none';
      els.meterNote.textContent = STRINGS.meterNotePro;
      els.upgrade.classList.add('hidden');
    } else {
      // FREE: show the daily bulk meter and the upgrade CTA.
      var used = status.today.files;
      els.chip.textContent = STRINGS.chipFree;
      els.meterLabel.textContent = STRINGS.meterUsed
        .replace('{used}', used)
        .replace('{max}', max);
      var pct = Math.min(100, Math.round((used / max) * 100));
      els.meterBar.style.width = pct + '%';
      if (pct >= 80) els.meterBar.classList.add('warn');
      els.meterNote.textContent = STRINGS.meterNoteFree;
      els.upgrade.textContent = STRINGS.upgrade.replace('{price}', RG_PRICE);
    }

    els.singles.textContent = String(status.stats.singles);
    els.bulk.textContent = String(status.stats.bulkFiles);
  }

  /** Ask the service worker for the current status and render it. */
  function refresh() {
    try {
      chrome.runtime.sendMessage({ action: 'rg-get-status' }, function (status) {
        if (chrome.runtime.lastError || !status) {
          els.meterLabel.textContent = STRINGS.statusError;
          return;
        }
        render(status);
      });
    } catch (e) {
      els.meterLabel.textContent = STRINGS.statusError;
    }
  }

  // Upgrade CTA → hosted ExtensionPay payment page (opened by the SW).
  els.upgrade.addEventListener('click', function () {
    chrome.runtime.sendMessage({ action: 'rg-open-payment' });
  });

  refresh();
})();
