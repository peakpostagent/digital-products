# CWS Submission Fields — Usage Meter for Claude Code

Every dashboard field, in dashboard order, with the exact value to paste.
Package to upload: zip the contents of `src/` (manifest.json at zip root).

---

## Store listing tab

### Item name (max 45 chars — 27 used)
```
Usage Meter for Claude Code
```

### Summary (max 132 chars — 130 used; same as manifest `description`)
```
Session + weekly Claude usage limits on your toolbar badge (covers Claude Code CLI). Not affiliated with or endorsed by Anthropic.
```

### Detailed description
```
Stop hitting Claude usage limits blind.

If you work in Claude Code (the CLI), there is no usage bar anywhere in sight — the first warning you get is often the lockout itself. But Claude's session and weekly limits are account-wide: the usage page on claude.ai already shows the very numbers that govern your terminal sessions. This extension puts those numbers on your toolbar.

HOW IT WORKS

1. Click the toolbar icon, then "Sync now".
2. The extension opens your own usage settings page (claude.ai/settings/usage) in a new tab.
3. Once the page renders, the extension reads the usage figures shown on it, stores them locally, and shows a small "Usage synced" toast. Close the tab whenever you like — it is never closed for you.
4. From then on the toolbar badge shows your highest limit utilization (for example "72"), color-coded: green under 60%, orange from 60–84%, red at 85% and above, and gray with "—" when there is no data or the snapshot is more than 24 hours old.

WHAT YOU GET

- Toolbar badge with your highest usage percentage, always visible
- Popup with session and weekly progress bars, reset times, and the age of the last sync
- Optional desktop notification when your limit window resets
- Built for Claude Code (CLI) users: limits are account-level, so the usage page you sync reflects your CLI usage too

PRIVACY — LOCAL ONLY

- Reads only the usage page you open, only when you open it
- Never calls any claude.ai endpoint in the background and never navigates anywhere on its own
- All data stays in your browser's local extension storage
- No analytics, no tracking, no remote code — nothing is transmitted anywhere, ever

HONEST BY DESIGN

If the usage page layout changes and the numbers cannot be read, the extension tells you exactly that and shows nothing — it never displays made-up numbers.

---

Not affiliated with or endorsed by Anthropic. "Claude" is a trademark of Anthropic, PBC; this is an independent companion tool.
```

### Category
```
Tools
```

### Language
```
English (United States)
```

### Store icon (128x128)
Upload: `src/icons/icon128.png`

### Screenshots (1280x800)
Render and upload from the templates:
- `store-listing/screenshots/screenshot-1.html` (popup mockup, 72% / 41% bars)
- `store-listing/screenshots/screenshot-2.html` (toolbar badge concept)

### Small promo tile (440x280) — optional
Skip for v1.0.0 (generate later via `tools/extension-artwork/` if desired).

### Marquee promo tile (1400x560) — optional
Skip for v1.0.0.

### Official URL
```
(none — leave unset)
```

### Homepage URL
```
https://peakpostagent.github.io/digital-products/
```

### Support URL
```
mailto:peakpostagent@gmail.com
```

### Mature content
```
No
```

---

## Privacy tab

### Single purpose description
```
Displays the user's Claude usage-limit status (session and weekly utilization percentages and reset times), read from the claude.ai usage settings page the user opens, as a toolbar badge and popup. Because these limits are account-level, the same figures cover Claude Code (CLI) usage.
```

### Permission justification — storage
```
Stores the last usage snapshot (percentages, reset text, capture timestamp) and one user preference (the reset-notification toggle) in chrome.storage.local, so the badge and popup keep working between syncs. Nothing is transmitted off the device.
```

### Permission justification — alarms
```
Two alarms only: (1) an hourly check that grays the badge out once the stored snapshot is older than 24 hours, and (2) a single one-shot alarm, scheduled only when the user turns the optional toggle on, that fires when the user's usage limit window resets.
```

### Permission justification — notifications
```
Shows one optional desktop notification when the user's usage limit window resets. It is shown only if the user explicitly enables the "Notify me when my limit window resets" toggle in the popup.
```

### Host permission justification — https://claude.ai/*
```
Allows the content script to run on https://claude.ai/settings/usage (the content script match pattern is restricted to exactly that page) so it can read the usage percentages and reset times the page already displays to the signed-in user. The page is only opened when the user clicks "Sync now" or visits it themselves. The extension makes no network requests to claude.ai or anywhere else, and reads no other pages.
```

### Remote code
```
No, I am not using remote code.
```

### Data usage — what user data do you plan to collect?
Check NONE of the boxes (the extension collects no user data in CWS terms:
everything stays in local storage and is never transmitted):
- Personally identifiable information: NO
- Health information: NO
- Financial and payment information: NO
- Authentication information: NO
- Personal communications: NO
- Location: NO
- Web history: NO
- User activity: NO
- Website content: NO

### Certifications (check all three)
- [x] I do not sell or transfer user data to third parties, outside of the approved use cases
- [x] I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- [x] I do not use or transfer user data to determine creditworthiness or for lending purposes

### Privacy policy URL
```
https://peakpostagent.github.io/digital-products/extensions/usage-meter-for-claude-code/store-listing/privacy-policy.html
```

---

## Distribution tab

### Payments
```
Free of charge
```

### Visibility
```
Public
```

### Distribution regions
```
All regions
```
