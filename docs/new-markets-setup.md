# New markets: Edge Add-ons + Firefox AMO (started 2027-01-01)

Goal: distribute existing Chromium extensions beyond CWS. Brave needs nothing
(installs from CWS). Safari skipped ($99/yr + Mac).

## Status

| Market | Account | Tooling | First submission |
|---|---|---|---|
| Edge Add-ons | user enrolling at partner.microsoft.com (Individual, Canada) | Publish API exists — wire up after enrollment | Security Headers v1.4.0 — the CWS zip works unchanged |
| Firefox AMO | user registering at addons.mozilla.org | `tools/amo-publish/publish.mjs` READY (JWT auth, upload/create/version/status) | `extensions/security-headers/security-headers-firefox-v1.4.0.zip` BUILT + validated locally |

User chose to do both signups in their own browser (avoid automation-fingerprint
flags — Microsoft blocked MSA creation from the automation browser AND their
phone on 2027-01-01; pattonholdingsmaster@gmail.com may unblock in 24-48h).

## What the user must deliver

1. **Edge**: finish Partner Center enrollment (publisher display name is public;
   their call). Then I pull API credentials from Partner Center → .env.
2. **Firefox**: Mozilla account + accept dev agreement, then generate API keys at
   addons.mozilla.org/en-US/developers/addon/api/key/ and put them in
   `C:\Users\colet\.env` as `AMO_JWT_ISSUER=` / `AMO_JWT_SECRET=`.

## Then (agent side, no browser needed for Firefox)

```
cd tools/amo-publish
node publish.mjs upload ../../extensions/security-headers/security-headers-firefox-v1.4.0.zip
node publish.mjs create <upload-uuid>     # first release of a new add-on
```

Listing copy: reuse CWS description; finish categories/screenshots on the AMO
listing page once (AMO listings are editable post-submission, unlike CWS).

## Firefox port pattern (repeat for other extensions)

- `build-zip-firefox.ps1` per extension (see security-headers): swaps
  `background.service_worker` → `background.scripts` event page (libs listed in
  dependency order, worker file last) + adds `browser_specific_settings.gecko`
  (`<name>@peakpost.dev`, strict_min_version 121.0).
- Guard `importScripts` in the worker: `if (typeof importScripts === 'function')`.
  Same file then runs in both browsers; Chrome zip needs no changes.
- `chrome.*` namespace, storage.local, alarms, notifications, scripting all work
  in Firefox MV3. ExtensionPay SDK supports Firefox.
- Caveat: Firefox MV3 treats `<all_urls>` host permission as opt-in for users —
  current-tab scans (activeTab) work out of the box; batch scan may need the
  user to grant access in Firefox's extension settings. Mention in listing.

## Port order

1. Security Headers (done, zip built) — top performer, 237 users, has Pro.
2. Chat Archive + Usage Meter — Claude-adjacent audience skews dev/privacy = AMO's crowd.
3. VaultLink once CWS review passes.
4. PeakRec when un-iced.
