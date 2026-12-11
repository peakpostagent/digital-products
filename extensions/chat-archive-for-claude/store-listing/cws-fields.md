# CWS submission fields — Chat Archive & Search for Claude v1.0.0

Every Chrome Web Store dashboard field, in dashboard order, with the exact value to enter.

---

## Store listing tab

### Item name (max 45 chars)
```
Chat Archive & Search for Claude
```
(32 characters. "for Claude" stays trailing — never reorder.)

### Summary (max 132 chars — comes from the manifest `description`)
```
Save claude.ai chats to a local, searchable archive. Data never leaves your browser. Not affiliated with or endorsed by Anthropic.
```
(130 characters.)

### Detailed description
Paste the full contents of `store-listing/description.md` (everything below the `#` title line).

### Category
```
Workflow & Planning
```
Fallback if unavailable in the dropdown: `Tools`

### Language
```
English
```

### Store icon
Upload `src/icons/icon128.png` (128x128).

### Screenshots (1280x800)
1. `store-listing/screenshots/screenshot-1.png` — archive page with search results (render from `screenshot-1.html`)
2. `store-listing/screenshots/screenshot-2.png` — floating "Archive chat" button over a neutral mock chat page (render from `screenshot-2.html`)

### Promotional images
Optional — none required for initial submission. Generate later via `tools/extension-artwork/` if desired (neutral blue/slate palette only; no Anthropic trade dress).

### Official URL / Homepage URL
Leave blank (or `https://peakpostagent.github.io/digital-products/`).

### Support URL
```
mailto:peakpostagent@gmail.com
```
(If the field requires http(s), use `https://peakpostagent.github.io/digital-products/`.)

---

## Privacy tab

### Single purpose description
```
Lets the user save a local, searchable copy of the claude.ai conversation they are currently viewing. Archiving happens only on the user's explicit click; the extension then provides search, viewing, export, and deletion of those locally stored copies.
```

### Permission justification — `storage`
```
chrome.storage.local keeps a small on-device summary of the archive (number of saved chats, time of last archive) so the popup can display it instantly. No data is synced or transmitted; everything stays on the user's device.
```

### Permission justification — host permission `https://claude.ai/*`
```
The extension's single purpose is archiving the conversation the user is viewing on claude.ai. The content script runs only on https://claude.ai/* to display the "Archive chat" button and, when the user clicks it, read the conversation text already rendered on the page. It makes no requests to claude.ai or any other server, and runs on no other site.
```

### Remote code
```
No, I am not using remote code.
```
Justification (if a text box appears): All JavaScript is packaged inside the extension. No external scripts, no eval, no remotely hosted code.

### Data usage — "What user data do you plan to collect?"
Check NOTHING. The extension collects no data in every category:

- Personally identifiable information: **No**
- Health information: **No**
- Financial and payment information: **No**
- Authentication information: **No**
- Personal communications: **No** (conversation text is stored only locally on the user's own device at the user's request and is never collected, transmitted, or accessible to the developer)
- Location: **No**
- Web history: **No**
- User activity: **No**
- Website content: **No** (same note as above: read on user click, stored locally only, never transmitted)

### Data usage certifications (check all three)
- [x] I do not sell or transfer user data to third parties, outside of the approved use cases
- [x] I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- [x] I do not use or transfer user data to determine creditworthiness or for lending purposes

### Privacy policy URL
```
https://peakpostagent.github.io/digital-products/extensions/chat-archive-for-claude/store-listing/privacy-policy.html
```

---

## Distribution tab

- Visibility: **Public**
- Distribution: **All regions**
- Pricing: **Free**

---

## Pre-submission checklist

- [ ] `src/` zipped with `manifest.json` at the zip root
- [ ] Permissions audit: only `storage` + host permission `https://claude.ai/*` (matches CLAUDE.md minimize-permissions rule)
- [ ] Privacy policy pushed to GitHub Pages at the URL above before submitting
- [ ] Screenshots rendered from the HTML templates at exactly 1280x800
- [ ] Name/summary keep "for Claude" trailing; disclaimer present in summary and description
