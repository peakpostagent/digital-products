# VaultLink — product spec, architecture, UI plan (2026-12-24)

Working name "VaultLink" (placeholder — naming options in §4). Based on the
user's vision (2026-12-24), the second-opinion brief, and this session's
market research. Everything below follows the brief's non-negotiable listing
rules; §0 lists where I corrected the brief.

---

## 0. Where this spec differs from the second-opinion brief (and why)

1. **Reveal feature is X-only in v1.** "Warning overlays on any site" isn't
   generically buildable: Reddit/Bluesky have native settings, Instagram and
   Tumblr gate server-side (no client click to automate). X is the one
   platform with a real, persistent click-through pain. The per-site opt-in
   architecture stays, so other sites can be added if a real case appears.
2. **Hard red line confirmed by research:** the most-installed userscript in
   this niche (AgebypassX, ~7.4K installs, ~44/day) works by *modifying X's
   client-side age-verification state*. That is exactly what we will never
   do — it's a CWS rejection, a ToS breach, and a legal exposure under
   age-verification laws (UK OSA etc.). Our reveal only clicks the "Show"
   button X itself offers the logged-in user. If X withholds media
   server-side, nothing happens. This is already the brief's rule; research
   says it's also the active fault line in the market.
3. **No Argon2/WASM.** House rules: vanilla JS, no bundlers. WebCrypto
   PBKDF2-SHA256 at ~600k iterations gives honest protection for a PIN/
   passphrase gate without a WASM dependency.
4. **License-key-without-account is deferred.** Our proven stack is
   ExtensionPay (email-based). A custom Stripe + license-key server on
   Vercel is buildable later if privacy-sensitive buyers demand it, but v1.1
   ships on ExtensionPay like MCC/Security Headers/CSSVI. (Mitigation for
   the identity concern: ExtensionPay never sees library contents, and we
   state that plainly.)
5. **X local copies don't need HLS muxing in most cases.** X serves
   progressive MP4 variants for most videos; grab the highest-bitrate MP4
   variant URL from the page. HLS-only cases (some long/live videos) get the
   plain-language "can't save this one" failure message in v1.1 rather than
   an ffmpeg.wasm dependency.
6. **Donations are out; the paid tier is in.** CWS allows a disclosed
   support link but forbids donations as a feature, enforcement is
   inconsistent, and this audience doesn't donate. The brief's $12–19/yr
   local-copies tier is the better model and matches our portfolio pattern.
7. **CWS item slot needed.** The publisher account is at 20 items. Delete
   the dead Pay Decoder draft (already unpublished, 3 users) to free a slot
   before submission.

## 1. Product spec + priority order

**One-liner:** every video you want to find again, in one private library on
your computer — no likes, no bookmarks, no follows, no account.

**v1 (free launch) — target 3–4 build sessions**
- Link library: save page URL + title + thumbnail + source + note from any
  site. On x.com: floating save button on video posts (ReelGrab pattern).
  Anywhere else: toolbar popup "Save this page's video" (activeTab) +
  right-click menu.
- Library tab: thumbnail grid/list, folders, tags, search, sort, bulk
  select, duplicate detection (URL canonicalization).
- Session reveal toggle (X only): per-session (storage.session — auto-off
  when Chrome closes), one-time confirmation dialog, auto-clicks X's own
  "Show" overlays. Off by default.
- Viewing toggles (free, X): autoplay off, mute by default, remember
  volume/speed, PiP button, loop.
- Privacy chrome (free): blur-until-hover thumbnails, panic key
  (Ctrl+Shift+X: blanks tab → neutral page + locks library), neutral
  name/icon/tab title. PIN protection is **Pro** (user decision
  2026-12-24: free = links + reveal toggle; paid = local copies + PIN).
- Support link in listing (allowed, disclosed) — not a feature.

**v1.1 (Pro, $14/yr or $29 lifetime, 30-day trial via ExtensionPay)**
- Local copies: download the actual MP4 to OPFS (unlimitedStorage), storage
  meter + user cap, survives post deletion.
- Real encryption: PBKDF2(WebCrypto) → AES-GCM over files + library
  metadata, auto-lock after N idle minutes, attempt throttling, optional
  passphrase. Honest threat-model copy in UI.
- Encrypted export/backup (.vaultlink file, only the extension opens it) +
  "clearing browser data deletes local data" warning (auto-backup reminder).
- Conversion levers that can tighten later (never free-tier promises):
  number of local copies, storage cap, export. Library/links stay free —
  wording in listing is present-tense, never "free forever" (PeakRec lesson).

**Explicitly refused forever:** YouTube/Google video domains (blocklist),
any DRM stream (Widevine/FairPlay/PlayReady detection → refuse), any
circumvention of server-side gating, any age-check manipulation.

## 2. Architecture

- **Manifest (v1):** permissions `["storage", "contextMenus", "activeTab"]`,
  host_permissions `["*://x.com/*", "*://twitter.com/*"]` only. v1.1 adds
  optional `unlimitedStorage` + `downloads` requested at first Pro use.
  Minimal set keeps review fast (PeakRec precedent).
- **Content script (X only):** MutationObserver, prefixed classes, fail-safe
  selectors (feature-detect; if DOM shifts, buttons just don't render — no
  errors, no broken page). Save button reads tweet URL + og/meta + video
  poster for thumbnail.
- **Reveal module:** queries only `[data-testid]` overlay buttons X renders;
  clicks at most N per scroll tick; disabled when logged out.
- **Storage:** chrome.storage.local for settings; IndexedDB `vaultlink` for
  library records (PeakRec `lib/db.js` pattern); OPFS for Pro video blobs.
- **Thumbnails:** stored as small JPEG blobs (canvas-downscaled) so the
  library renders offline and nothing hot-links.
- **Save pipeline (Pro):** variant-picker (progressive MP4 from page state)
  → fetch stream → OPFS write via WritableStream → library row links blob.
  Unsupported/protected → typed failure → plain-language message.
- **Encryption (Pro):** key = PBKDF2-SHA256(PIN|passphrase, salt, ~600k
  iter) via WebCrypto; AES-GCM per-file with random IVs; metadata DB
  encrypted as one blob; key held in memory only while unlocked;
  storage.session flag for auto-lock timer.
- **Reuse:** ReelGrab (floating buttons, X-adjacent DOM watching, free-tier
  gating), PeakRec (library UI, IndexedDB, download handling, build/test
  harness), house e2e harness (Playwright via msedge).

## 3. Wireframes (text)

- **Popup (320px):** [●VaultLink] / big primary "Save this video" / row:
  "Reveal on X — session" toggle + lock icon (state) / footer: "My library".
  Nothing else above the fold.
- **Library tab:** left rail (All · Folders · Tags · +); top bar (search,
  sort, view toggle, lock-now); responsive grid of 16:9 cards (blur-until-
  hover optional) with title, site favicon, date; bulk-select checkboxes on
  hover; drag to folder. Empty state: "Nothing saved yet — click the ● on
  any video on X, or use the toolbar button anywhere."
- **Lock screen:** full-cover neutral surface, no thumbnails behind it, PIN
  dots + optional big keypad, attempt counter, "Forgot PIN?" → explains
  reset wipes encrypted data (by design).
- **Floating button (X):** small ● top-right of video on hover, tooltip
  "Save to library"; saved state ✓; second button "Save all" on carousels
  (ReelGrab pattern).
- **Settings/upgrade:** storage meter, trial days, toggles grouped (Viewing
  / Privacy / Reveal), single inline "Pro" badges at point of need (e.g.
  grayed "Keep a local copy — Pro" on each card) — no modals during viewing.

## 4. Store-risk checklist + listing copy

Checklist:
- [ ] Mature flag ON (reveal feature ⇒ honest rating; listed to signed-in
      adult accounts only — acceptable tradeoff, protects the publisher).
- [ ] Zero adult language/imagery/example-sites in listing, screenshots
      show neutral content (nature videos, lectures).
- [ ] Reveal described neutrally and honestly: "optionally auto-expands
      X's 'potentially sensitive content' notices for media your account
      is already allowed to view. Per-session, per-site, off by default."
      No "bypass"/"age" words.
- [ ] Downloads copy: "Saves only videos you can already view. Does not
      work on YouTube and never circumvents DRM or other protections."
- [ ] Single purpose: "a private local library for videos you want to find
      again." Everything maps to it.
- [ ] Permissions minimal; justifications pre-written before sitting.
- [ ] No donation *feature*; support link only, disclosed.
- [ ] Free a CWS slot first (delete Pay Decoder draft).

Name candidates (search-term reality: discovery comes from "x video
downloader", "save twitter videos", "sensitive content"):
- "VaultTab — Private Video Library for X" (brandable, neutral)
- "Save for Later — Private Video Library" (plain-search)
Summary (≤132, draft): "Your private video library. Save any video's link
(or the video itself) to your computer — no likes, bookmarks, or follows.
PIN lock." (needs char-count pass before upload)

## 5. Test plan (X DOM volatility)

- Selector contract file: every X selector in one module with a health-check
  function; e2e smoke loads x.com logged-out fixture HTML snapshots (stored
  in tests/fixtures) and asserts buttons render or fail silent.
- Fail-safe rule: any selector miss → feature quietly absent, console.debug
  only, page never altered/broken.
- Weekly canary: nightly task (piggyback on existing schedule) opens one
  bookmarked X post in the fork browser *when already open*, checks health
  function, logs to docs/metrics-log.md on failure.
- Updates only via normal CWS releases (no remote code — MV3 rule anyway).

## 6. Staged conversion plan

Measure (all local, no analytics server — a privacy product must not phone
home; counters shown to user, reported only via voluntary review prompt):
installs (CWS), weekly users (CWS), library size distribution we DON'T see —
instead measure conversion events we can see: trial starts, purchases
(ExtensionPay), support-link clicks.
- Launch: links free/unlimited; Pro = local copies ∞ within cap + encryption
  + export, $14/yr · $29 lifetime, 30-day trial.
- Lever 1 (if conversion <1% at 2k users): free tier gets 3 local copies as
  taster; Pro unlimited. (Adding a free taster is a *loosening* — safe.)
- Lever 2: storage cap default 2 GB free-taster / unlimited-user-cap Pro.
- Lever 3: encrypted export Pro-only (already).
- Never metered: link library, reveal toggle, viewing toggles, PIN gate UI.
- Listing wording stays present-tense about free features (PeakRec rule).

## Market context (research, 2026-12-24)

- CWS incumbents for X reveal: Twitter Auto Show ~1K users, 4.2★, stale
  since Apr 2024; unBlurd ~1K, stale Nov 2024. Firefox InsensitiveX ~10K.
  Userscripts: AgebypassX ~7.4K total/44 daily (age-state manipulation —
  the red-line approach), Auto Show Sensitive Content ~2.8K.
- Read: demand is real but one-feature products stall at ~1–10K; the
  library+privacy product is the differentiator; reveal is the hook.
- CWS policy: explicit material banned; Mature rating exists for this;
  donations can't be a feature; affiliate/monetization rules tightened 2025.
- X native setting exists but platform-level flags, search-setting split,
  and reported resets keep the pain alive (why incumbents still grow).

## Build order recommendation

PeakRec Pro (Cloudflare pending) > this. Suggested: start VaultLink v1
sessions between PeakRec review-wait and Pro build; CWS submission after
the two Claude-extension v1.0.1 sittings clear, using the freed Pay Decoder
slot. ~3–4 sessions to v1 zip, 2 more to v1.1.
