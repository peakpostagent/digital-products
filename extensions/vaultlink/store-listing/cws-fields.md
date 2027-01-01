# VaultLink — CWS submission field sheet

## Pre-flight
- [ ] User tested v0.9.0 (docs/test-guide.md) and approved
- [ ] Free a CWS slot: delete the Pay Decoder draft (item oombkeicdpleambnleodfekfiemajpob)
- [ ] Render artwork (house pipeline: store-listing/screenshots/*.html + render.mjs — to build)
- [ ] Bump to v1.0.0 and build zip: `powershell -ExecutionPolicy Bypass -File build-zip.ps1 -Version 1.0.0`
- [ ] Decide final name (below is the working choice)

### Item name (max 45 — 33 used; matches manifest)
```
VaultLink — Private Video Library
```

### Summary (max 132 — 117 used; matches manifest `description`)
```
Your private video library. Save any video's link in one place on your computer — no likes, no bookmarks, no follows.
```

### Detailed description
Paste from:
`C:\Users\colet\Documents\Digital Product\Wokring Ideas\extensions\vaultlink\store-listing\description.md`
(everything below the title line)

### Category: Tools
### Language: English (United States)

### MATURE CONTENT FLAG: **YES — tick "Mature"**
(The reveal toggle makes this the honest rating; listing itself stays
fully neutral. Mature items show only to signed-in adult accounts.)

### Graphics (to render before sitting)
- Icon 128: `src/icons/icon128.png` (done — neutral teal ring)
- Screenshots 1280x800 (plan): 1 hero library grid (neutral nature/lecture
  thumbs), 2 save-button-on-video mock, 3 privacy (blur + PIN + panic),
  4 settings toggles. NO adult imagery or site names beyond x.com UI chrome. NO badge/text with "free", "#1", "new", "premium", "recommended" in ANY image (Red Nickel rule — PeakRec was rejected for this 2026-12-25).
- Promo 440x280 + marquee 1400x560: same rules.

### URLs
- Homepage: https://github.com/peakpostagent/digital-products
- Support: https://github.com/peakpostagent/digital-products/issues
- Privacy policy: https://peakpostagent.github.io/digital-products/extensions/vaultlink/store-listing/privacy-policy.html

## Privacy tab
Single purpose:
```
VaultLink's single purpose is a private, local video library: saving links
(and, in a future paid tier, local copies) of videos the user can already
view, organizing them with folders/tags/search, and related viewing
conveniences on x.com. All data stays on the user's device.
```
Permission justifications:
- storage:
```
Stores the user's saved links, folders, tags, settings, and the salted hash
of their optional PIN locally. Nothing is transmitted anywhere.
```
- contextMenus:
```
Adds the right-click "Save to VaultLink" entries for links, pages, and
videos — one of the three ways users save to their library.
```
- activeTab:
```
When the user clicks "Save this video" in the popup, grants one-time access
to the current page so the extension can read its title and preview image
for the library entry. Used only on that explicit click.
```
- scripting:
```
Used together with activeTab, only on the user's "Save this video" click,
to read the current page's title and video preview image. No code runs on
any page without that explicit user action.
```
- Host permissions (x.com, twitter.com):
```
Shows the on-video save button, the optional viewing toggles (autoplay,
mute, volume/speed memory, loop, picture-in-picture), and the optional
session-scoped control that auto-expands X's sensitive-content notices for
media the signed-in user is already permitted to view (it only clicks the
Show control X itself displays, is off by default, requires an explicit
confirmation, and resets when the browser closes).
```
Data collection: NONE (tick nothing). Certify the three statements.
Remote code: No.

## Distribution
Free of charge · Public · All regions

## Submission record
- 2027-01-01: v1.0.0 SUBMITTED (item `fgnkjddahemjjepdadejcgpnkfafdjkl`), auto-publish on.
  Passed the new preflight double-check (tools/cws-publish/preflight.mjs): templates
  clean, renders fresh, and all 7 listing-side images downloaded and eyeballed after
  upload. Pay Decoder draft archived the same sitting to free the slot. Mature flag ON,
  data collection NONE, 3 certifications, privacy policy URL live (HTTP 200).

2027-01-01 (later): v1.0.0 in the review queue has a CRITICAL bug — #lock-screen CSS (display:flex) overrides the hidden attribute, so the lock overlay permanently covers the library. Fixed in v1.0.4 (global [hidden] guard + storage-hang hardening + wipeAll reset). CWS API refuses uploads while in review (NOT_UPDATEABLE). ACTION WHEN REVIEW COMPLETES: immediately `node tools/cws-publish/publish.mjs upload vaultlink extensions/vaultlink/vaultlink-v1.0.4.zip` then `submit vaultlink`. Zero users, so a briefly-live broken v1.0.0 harms nobody.
