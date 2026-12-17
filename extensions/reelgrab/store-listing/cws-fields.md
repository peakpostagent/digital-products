# CWS Submission Fields — ReelGrab

Every dashboard field, in dashboard order, with the exact value to paste.
Package to upload: zip the contents of `src/` (manifest.json at zip root).

---

## Store listing tab

### Item name (max 45 chars — 38 used)
```
ReelGrab — Save Videos, Reels & Photos
```

### Summary (max 132 chars — 129 used; same as manifest `description`)
```
Save videos, reels & photos from your instagram.com feed in one click. Generous free tier. Not affiliated with Instagram or Meta.
```

### Detailed description
Paste the full text of `store-listing/description.md` (everything below the
title line).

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
- `store-listing/screenshots/screenshot-1.html` (popup + injected save button over a neutral feed mock)
- `store-listing/screenshots/screenshot-2.html` (free vs Pro comparison)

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
https://peakpostagent.github.io/digital-products/
```
(CWS rejects `mailto:` URLs here — "Support URL is not valid." Support email stays in the description text.)

### Mature content
```
No
```

---

## Privacy tab

### Single purpose description
```
Lets the user save a copy of the photo or video they are currently viewing on instagram.com to their Downloads folder, for personal archiving of their own or authorized content.
```

### Permission justification — storage
```
Stores two small local records: the daily bulk-download counter (date + file count) and a cached paid-status flag with its timestamp, plus lifetime save counts shown in the popup. All of it lives in chrome.storage.local only; nothing is transmitted off the device.
```

### Permission justification — downloads
```
Saves the media file the user explicitly clicked the save button for to their Downloads folder (in a "ReelGrab" subfolder, with a readable username_postcode filename). Downloads happen only on a user click — never automatically.
```

### Host permission justification — https://www.instagram.com/*
```
The content script runs only on instagram.com: it shows the save button on posts and reads the media URLs the page itself already loaded for display, so the user can save the file they are looking at. It runs on no other site and makes no background requests of its own.
```

### Host permission justification — https://extensionpay.com/*
```
Used only by the vendored ExtensionPay payment library to check whether the user has purchased Pro and to open the hosted payment page. No browsing data, media data, or personal data is sent — payment itself is handled entirely on ExtensionPay/Stripe's own pages.
```

### Remote code
```
No, I am not using remote code.
```

### Data usage — what user data do you plan to collect?
Check NONE of the boxes (the extension collects no user data in CWS terms:
counters stay in local storage and are never transmitted):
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
https://peakpostagent.github.io/digital-products/extensions/reelgrab/store-listing/privacy-policy.html
```

---

## Distribution tab

### Payments
```
Free of charge
```
Reasoning: same answer the Security Headers v1.4.0 listing used. ReelGrab is
freemium, but the Pro purchase happens entirely on ExtensionPay/Stripe's own
site (external payment), not through Chrome Web Store payments — CWS retired
its own payment integration, so "Free of charge" is the correct selection for
externally-billed freemium items. The listing text itself discloses the $12/yr
Pro tier openly.

### Visibility
```
Public
```

### Distribution regions
```
All regions
```

---

## Submission record

- **2026-12-17**: Submitted to CWS. Item ID `nhhemcicjnjcmifiojfmbhiaonnmjfnd`,
  status "Pending review", auto-publish on approval checked. Slot freed by
  unpublishing Regex Tester (2 users). Support URL submitted as the GitHub
  Pages homepage (mailto rejected by the form).
- **2026-12-17**: Registered on ExtensionPay — permanent ID `reelgrab`, plan
  $12 USD/year (nickname `pro-yearly`), Stripe price
  `price_1UnhkuIIicnlwjANFC5axcDn` on the connected PEAKPOST Stripe account.
  Money pipeline complete; extension runs pure-free until review approves.
