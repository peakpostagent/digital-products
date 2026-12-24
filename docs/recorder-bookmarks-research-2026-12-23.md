# New-extension targets: Screen Recorder vs Visual Bookmarks (2026-12-23)

Build plans for the two targets the user named, researched same-day on the live
store (fork browser, public pages only). Verdict up front: **build the screen
recorder; park visual bookmarks** — the bookmarks incumbent's 2M users turn out
to be a largely non-payable audience (detail below).

---

## Target 1 — Screen Recorder

### Incumbent
**"Screen Recorder"** (`hniebljpgcogalllopnjokppmgbhaden`) — 2M users, 3.8★
(1.9K ratings), **last updated June 17, 2024 (2.5 years stale)**. Listed free
("Record unlimited videos").

### Top-5 competing listings (Dec 23, 2026)

| Extension | Users | Rating | Updated | Model |
|---|---|---|---|---|
| Screencastify | 8M | ~4.5 (large) | Dec 7, 2026 | Paid SaaS: free = 10 videos, 30-min cap; paid ~$10–18/mo tiers |
| Awesome Screen Recorder & Screenshot | 4M | — | Dec 14, 2026 | Freemium; cloud features premium (JS-heavy pricing page; free tier $0 confirmed) |
| **Screen Recorder (incumbent)** | **2M** | **3.8** | **Jun 17, 2024** | Free… but see watermark finding |
| Screen Recorder for Google Chrome™ | 600K | — | Jul 10, 2026 | Free/unlimited/no-watermark positioning, on-device |
| Screen Recorder (freeonlineapps) | 400K | — | Nov 9, 2023 (3 yr stale) | Free + Google Drive |

### 1–3★ complaint mining (incumbent, recent reviews)
1. **Data loss**: "5 minutes recording and only saved 2 seconds" (Dec 2026) —
   truncated/corrupt saves are the top recent complaint.
2. **Watermark added server-side ~Oct 2026 WITHOUT a store update**: "Now they've
   updated it so all recordings have a watermark, so guess I won't be using it
   ever again" (4 helpful). The abandoned incumbent began monetizing via
   watermark — active user exodus in progress. This is the opening.
3. **Performance**: lag, stuttering webcam overlay, crashes.
4. **No MP4** — "please enable mp4 format" (5 helpful). WebM-only output is the
   most-upvoted feature request.

### Our build: "PeakRec" (working name)
**Free tier (beats every incumbent weakness):**
- Unlimited local recordings, no watermark, no time limit, no account — table
  stakes vs the 600K player, but PLUS:
- **MP4 export** (WebCodecs/mp4 muxing client-side) — the #1 asked-for feature,
  free where Screencastify-class tools charge.
- **Crash-proof saves**: stream chunks to IndexedDB during recording so a crash
  loses seconds, not the whole take — direct answer to complaint #1.
- Tab / window / desktop + mic + webcam bubble.

**Paid tier (server feature only, per directive): cloud sharing**
- One-click "copy share link" after recording (Loom-lite): upload to R2,
  shareable playback page, link expiry + password, 10 GB storage.
- Pricing (staged): **$2.99/mo · $19/yr · $39 lifetime** at launch.
  Matches our proven price points; massively undercuts Screencastify (~$120+/yr).

**Server cost per paying user (Cloudflare R2 + Workers):**
- Screen WebM/MP4 ≈ 10–20 MB/min → typical 5-min share ≈ 75 MB.
- R2 storage $0.015/GB-mo, **zero egress fees** (critical — Vercel egress at
  ~$0.15/GB would be ruinous for video; the backend must be R2/Workers, not
  the Vercel pattern used elsewhere in the stack).
- Typical paying user (≈2 GB retained): **~$0.03/mo**. Worst case at the 10 GB
  cap: ~$0.15/mo ($1.80/yr) — fine vs $19/yr; for lifetime buyers, bound it:
  unpinned videos expire after 90 days, max 25 pinned.
- Workers free tier covers signed uploads + playback pages at this scale.

**Effort:** the hardest build yet (MV3 offscreen-document recording, WebCodecs
MP4, chunked persistence ≈ 3 build sessions; R2 backend + share pages ≈ 2).
~5 sessions total before CWS submission.

**Tune gates:** 300 installs → review conversion & velocity; 1,000 installs →
tune price/caps. Same stage discipline as ReelGrab's plan.

---

## Target 2 — Visual Bookmarks

### Incumbent — and the finding that kills the briefing's premise
**"Visual Bookmarks"** (`pchfckkccldkbclgdepkaonamkignanh`) — 2M users, 3.9★
shown today (8.8K ratings), last updated Oct 28, 2024. **Developer:
https://yandex.ru — this is Yandex's own extension.** The Russian title slug
(Визуальные закладки) and review history say the 2M users are overwhelmingly
Russian-speaking; the most recent English review is from **2021** (a startup-
settings-hijack complaint). An abandoned-but-free product from a tech giant,
serving an audience that mostly can't pay USD via Stripe (sanctions) and sits
inside Yandex's ecosystem.

### Competing field
| Extension | Users | Rating | Updated | Model |
|---|---|---|---|---|
| Speed Dial [FVD] | 500K | 4.4 (**117.8K ratings**) | Dec 16, 2026 | Free incl. **sync** |
| Visual Bookmarks (Yandex, incumbent) | 2M | 3.9 | Oct 2024 | Free |
| Visual bookmarks (indie) | 20K | 4.7 | Nov 29, 2026 | Free |
| StartBoard [SVB] | 246 | 4.3 | Jan 2026 | Freemium (workspaces) |

### Why the paid-sync thesis fails
1. **Sync is commoditized**: Chrome syncs bookmarks natively; `chrome.storage.sync`
   gives any extension ~100 KB of free cross-device sync (≈500 bookmarks with
   client-side thumbnail regeneration); FVD — the active leader with 117.8K
   ratings — bundles sync free. Charging for sync here is charging for what the
   market gives away.
2. **The 2M-user gap isn't harvestable**: the disgruntled users are mostly
   RU-market Yandex users — wrong audience for a USD ExtensionPay checkout.
3. The payable English-speaking "visual new tab" buyer is already contested by
   active, well-rated products (FVD free; Toby/Workona own the work-tab angle).

**Verdict: park it.** If we ever enter this niche, the angle would be
work-oriented tab/bookmark workspaces (compete with Toby), not paid sync — a
different, bigger fight than this brief.

---

## Ranking: effort vs revenue

| | Effort | Revenue potential | Call |
|---|---|---|---|
| **Screen recorder** | High (~5 sessions) | **High** — proven paid market (Screencastify ~$120/yr at 8M installs), incumbent actively bleeding users over a watermark, top feature request (MP4) shippable free, our paid tier undercuts by 6–10× | **Build** |
| Visual bookmarks | Medium (~3 sessions) | **Low** — non-payable incumbent audience, paid feature (sync) is free elsewhere, active entrenched leader | **Park** |

### Caveats before the recorder build starts
- **CWS slot needed**: publisher is at the account cap; free a slot (Pay Decoder,
  4 users, is the weakest live listing) or request a limit raise from the
  dashboard (per-account caps are request-raisable since Aug 2026).
- New backend pattern: first Cloudflare (R2/Workers) service in the stack —
  one-time account + API token setup (user action), after which deploys are
  scriptable (wrangler).
- Free tier has zero server dependency, so the extension can launch
  free-only and the paid cloud tier can ship in a point release once the
  Cloudflare account exists.

---

## Addendum 2026-12-24 — second-opinion review adopted (user-supplied)

Corrected competitor pricing (Dec 2026, recheck before publishing comparisons):
- Screencastify: free = 10 videos / 30 min / watermark / 1080p / 5 exports per
  format. Starter $7/user/mo annual ($18 monthly) = 60 min, no watermark.
  Pro $10/user/mo annual ($24 monthly) = 180 min, 4K.
- Loom: free = 25 videos / 5 min / 720p. Business $18/user/mo (not $12.50).

Plan changes adopted:
1. **Data-loss fix (shipped in v1.0.0)**: IndexedDB is wiped by "Clear browsing
   data" → finished recordings now AUTO-DOWNLOAD to disk by default (pref
   toggle in the library), plus an explicit storage warning in the library
   header. Done before launch, not after the 1-star reviews.
2. **Monthly price floor**: $2.99/mo vs $19/yr was a bad anchor
   ($35.88/yr monthly-equivalent). Pro launches at **$4.99/mo · $19/yr ·
   $39 lifetime** (monthly = convenience price, yearly = the deal).
3. **More Pro levers that respect "local = free forever"**: share-link viewer
   counts (server-side anyway) and share-page quality options. 4K capture
   stays free (already shipped locally). Cloud knobs for later tuning:
   10 GB storage, active-link count (e.g. 25) — adjust conversion pressure
   without touching any free local feature.
