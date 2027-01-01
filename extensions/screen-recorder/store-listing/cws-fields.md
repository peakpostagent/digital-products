# CWS Submission Fields — PeakRec Screen Recorder v1.0.0

Every dashboard field, in dashboard order, with the exact value to paste.
Package to upload: `C:\Users\colet\Documents\Digital Product\Wokring Ideas\extensions\screen-recorder\peakrec-screen-recorder-v1.0.0.zip`

**BEFORE submitting:** the two manual checks automation can't do (Chrome gates
both on a real toolbar click) — load
`C:\Users\colet\Documents\Digital Product\Wokring Ideas\extensions\screen-recorder\src`
unpacked, then:
1. Click the icon → "Record this tab" → recording starts with NO new page;
   stop from the popup → library opens with the file.
2. Click the icon → "Record screen or window…" → pick a screen → record ~10 s
   → stop → confirm the MP4 plays and seeks in a desktop player.
(~3 minutes. Everything else is covered by the e2e + unit suites.)

---

## Store listing tab

### Item name (max 45 chars — 44 used; matches manifest `name`)
```
PeakRec — Screen Recorder, No Watermark
```

### Summary (max 132 chars — 121 used; same as manifest `description`)
```
Screen recorder with no watermark, no time limit and no video cap. No account. Records your screen, tab or window straight to MP4.
```

### Detailed description
Paste the full text of
`C:\Users\colet\Documents\Digital Product\Wokring Ideas\extensions\screen-recorder\store-listing\description.md`
(everything below the title line).

### Category
```
Tools
```

### Language
```
English (United States)
```

### Store icon (128x128)
Upload: `C:\Users\colet\Documents\Digital Product\Wokring Ideas\extensions\screen-recorder\src\icons\icon128.png`

### Screenshots (1280x800) — upload all 5, in this order
1. `C:\Users\colet\Documents\Digital Product\Wokring Ideas\extensions\screen-recorder\store-listing\screenshots\screenshot-1.png` (hero: keep every minute)
2. `C:\Users\colet\Documents\Digital Product\Wokring Ideas\extensions\screen-recorder\store-listing\screenshots\screenshot-5.png` (comparison table: the deal at a glance)
3. `C:\Users\colet\Documents\Digital Product\Wokring Ideas\extensions\screen-recorder\store-listing\screenshots\screenshot-2.png` (crash-proof library)
4. `C:\Users\colet\Documents\Digital Product\Wokring Ideas\extensions\screen-recorder\store-listing\screenshots\screenshot-3.png` (format choice)
5. `C:\Users\colet\Documents\Digital Product\Wokring Ideas\extensions\screen-recorder\store-listing\screenshots\screenshot-4.png` (privacy/local library)

### Small promo tile (440x280)
Upload: `C:\Users\colet\Documents\Digital Product\Wokring Ideas\extensions\screen-recorder\store-listing\screenshots\promo-small.png`

### Marquee promo tile (1400x560)
Upload: `C:\Users\colet\Documents\Digital Product\Wokring Ideas\extensions\screen-recorder\store-listing\screenshots\marquee.png`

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
https://peakpostagent.github.io/digital-products/
```
(CWS rejects `mailto:` URLs. Support email stays in the description text.)

### Mature content
```
No
```

---

## Privacy tab

### Single purpose description
```
Records the user's screen, window or tab to a local video file (MP4 or WebM) that stays on their device.
```

### Permission justification — tabCapture
```
Records the user's current tab when they click "Record this tab" in the popup — the extension's primary action. Capture can only start from that explicit click (user gesture). No captured media is transmitted anywhere — recordings are written to the browser's local IndexedDB on the user's device.
```

### Permission justification — desktopCapture
```
Shows Chrome's native source picker so the user can choose which screen, window or tab to record when they click "Record screen or window". It is invoked only by that click and is a core recording function. No captured media is transmitted anywhere — recordings are written to the browser's local IndexedDB on the user's device.
```

### Permission justification — offscreen
```
Hosts the current-tab recording in an offscreen document (reason: USER_MEDIA) so the user can keep working on their page while recording, without a new tab being opened. The document exists only for the duration of a recording and only processes the media stream locally.
```

### Permission justification — storage
```
Stores the user's three recording preferences (output format, microphone toggle, system-audio toggle) in chrome.storage.local, and a transient recording-state flag in chrome.storage.session so the toolbar badge and popup show whether a recording is running. Nothing is transmitted off the device.
```

### Remote code
```
No, I am not using remote code.
```

### Data usage — what user data do you plan to collect?
Check NONE of the boxes (the extension makes no network requests at all —
it has no host permissions):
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
https://peakpostagent.github.io/digital-products/extensions/screen-recorder/store-listing/privacy-policy.html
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

---

## Pre-Pro reminder

The description and privacy screenshot claim **zero network requests** — true
today (no host permissions). The Pro release (cloud share links) must update
the description, privacy policy, privacy screenshot, and CWS data-usage
answers in the same submission that adds the network capability.

## Submission record

- 2026-12-24: v1.0.0 submitted (auto-publish on).
- 2026-12-25: REJECTED — "Red Nickel" / Content Policies. Graphics used badge text
  with banned keywords ("100% free" badges, "Free" cells). RULE: no 'free', '#1',
  'new', 'premium', 'recommended' as badge/text in ANY store image; scrub every
  future listing's artwork before submission. Metadata softened too (name/summary).
- 2026-12-31: v1.0.1 resubmitted (neutral name, scrubbed artwork + description,
  auto-publish on). Status: Pending review.

- 2027-01-01: v1.0.1 REJECTED again (Red Nickel, "media has 100% free badge"). Root cause found: the Dec 31 screenshot re-upload silently no-opped because the gallery was full — slots 1/2/4/5 still held the OLD v1.0.0 set. COOLING OFF per user. Before any resubmit: delete all 5 screenshots, upload the clean set, run tools/cws-publish/preflight.mjs and its listing-side checks.
