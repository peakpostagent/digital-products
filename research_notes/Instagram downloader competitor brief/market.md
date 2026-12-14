# Instagram Video Downloader — Chrome Extension Competitive + Policy Brief

Researched 2026-12-14. All CWS numbers pulled live from chromewebstore.google.com listing pages today (ratings "updated daily" per Google). Goal: scope a cheaper, more generous freemium competitor.

---

## 1. The field (top extensions, live as of 2026-12-14)

| Rank | Name (as listed) | ID | Users | Rating | Updated | Category | Model |
|---|---|---|---|---|---|---|---|
| 1 | INSSIST \| Web Client for Instagram | `bcocdbombenodlegijagbhdjbifpiijp` | **600K** | 4.6 (8.6K) | 2026-12-11 | Social Networking | Freemium, in-app purchases |
| 2 | Turbo Downloader for Instagram | `cpgaheeihidjmolbakklolchdplenjai` | **700K** | **2.2** (1.7K) | 2026-02-24 | Social Networking | Free (abandoned since Feb '26) |
| 3 | FastSave (fastsave for instagram) | `pnlphjjfielecalmmjjdhjjninkbjdod` | 100K | 2.8 (347) | 2026-11-25 | Entertainment | Free, no login |
| 4 | IMDownloader (ex-"Downloader for Instagram™ + DM", the historic #1) | `fkilgeompmipodhkdmafejpfgnfbjmkk` | 30K | 4.1 (177) | 2026-12-07 | Tools, **Featured badge** | Freemium |
| 5 | Web Client for Instagram™ - Sidegram | `cfegchignldpfnjpodhcklmgleaoanhi` | 20K | 3.6 (220) | 2025-09-17 | — | Unstated |
| 6 | Downloader for Instagram™ - Download Reels, Story & Highlights | `ekldpgadmeldbcdhehncdgdgnphmeecl` | 10K | 4.1 (119) | 2026-09-21 | Social Networking | Free (qooly.com privacy policy — data-broker smell) |
| 7 | Mass downloader for Instagram | `jpnbcindffcnijceeglnjchedjmpjoop` | 6K | 4.4 (59) | 2026-12-09 | Social Networking | Free, "no limits, no paid subscription" |
| 8 | Bulk Downloader for Instagram | `ijiainppdmcpppjaiapaoppieepioeip` | 4K | 4.6 (66) | 2026-12-08 | Entertainment | Free |
| 9 | Ultra Downloader - Save Videos, Reels, Stories & Photos | `daokalfcfkhheoiimjbmfclcogpgahkm` | 3K | 4.9 (179) | 2026-11-13 | Tools | "Offers in-app purchases", prices undisclosed |
| 10 | Super Downloader for Instagram | `kdpcjcgijfbmpgejeefddlmmppecmkfh` | 2K | 4.9 (64) | 2026-12-07 | Social Networking | Free (EU trader-registered dev, Lviv UA) |

CWS search ranking for "instagram video downloader" today (top 10, in order): Turbo, Web Downloads For Instagram™, Instagram Video Downloader (neverzerolab), Ultra, Super, Downloader for Instagram™ (ekldpg…), Sidegram, Bulk, Assistant for Instagram™ (NNT), Instagram Video Downloader (neocortexai.in).

**Removed/dead listings found during research (404 → "empty-title" shell, verified by curl today):**
- `gckohonmfhjelapjafolhognbegeifig` — "IG Downloader" (was indexed by Google as recently as June 2026)
- `gchclloppbdjidoeipnmbjgfijhgjobc` — "Instagram Video Photo Download - IG Downloader" (4.1★, 55 ratings when indexed)
- `ldoldiahbhnbfdihknppjbhgjngibdbe` — "Mass Downloader for Instagram" (ESUIT, the paid one, 100K users when indexed)

**Market shape:** the #1 by users with active development (INSSIST, 600K, 4.6★) is a full web-client suite where downloading is one Pro feature. The pure downloaders churn constantly: the top pure downloader (Turbo, 700K) is abandoned at 2.2★, the historic #1 got renamed and reset to 30K, and three mid-size listings vanished within the last ~18 months. Nobody in the pure-downloader lane combines: active maintenance + honest privacy + published pricing + generous free tier. That's the open slot.

---

## 2. Pricing & free-tier limits

| Product | Free tier | Paid | Forces own-service login? |
|---|---|---|---|
| **INSSIST** | Single-post download free; bulk profile download excluded | **Pro $14.5/mo** (crossed-out $19.5), **Lifetime $145 one-time**, Agency = contact sales. Per-Instagram-account pricing | No login to start; Pro requires INSSIST account |
| **IMDownloader** | One-click button/right-click/shortcut downloads **unlimited**; limits only on its "board": first page of posts, first 10 highlight items, 10 "Download All" files/day, 2 favorites, 10-item history | Pro = **one payment for a year, does not auto-renew** (price not on listing or onlinetoolset.com; shown only in purchase flow). Unlocks all pages, unlimited Download All, audio extraction, CSV/JSON export | **"No sign-up and no password"** |
| Ultra Downloader | Undisclosed | "Offers in-app purchases", nothing published | No |
| Turbo, FastSave, Mass, Bulk, Super, ekldpg… | Everything free | — | No (Super requires being logged into Instagram itself) |

Takeaways:
- The monetization ceiling is INSSIST's $14.5/mo — but that buys a whole growth suite, not just downloads.
- The only pure-downloader freemium (IMDownloader) monetizes **bulk/archive features**, not single downloads, and uses a **non-renewing annual payment** (psychologically easy; mirrors our ExtensionPay pattern).
- Every free competitor with volume is either abandoned (Turbo), broken-ish (FastSave 2.8★), or anonymous-gmail-dev quality. None publish prices on the listing — an opportunity for transparency as a differentiator.
- Nobody forces signup to the developer's own service. Don't introduce one.

---

## 3. What 1-star reviews complain about

Dominant theme by far: **breakage when Instagram changes its frontend/API** — not price, not watermarks, not ads.

Turbo Downloader (2.2★, abandoned):
- "Hasn't worked since September 2026" — Chase Steel, Nov 24, 2026
- "Stopped working recently and i dont think it is actively managed anymore." — Geethika M, Nov 21, 2026
- "Your extension is broken." (quotes error "Could not find account. Are you signed in?", blames Meta account changes) — Jim, Nov 18, 2026
- "It works only for account pages, not Reel scrolling." — Jon Wilyms, Dec 5, 2026

FastSave (2.8★):
- "FastSave currently causes an issue with Chrome pop-ups and modal dialogs." — Diono Corbel, Sep 26, 2026 (breaks host pages — violates exactly the rule our CLAUDE.md already enforces: don't break host page styling)
- "The images make it look like you can download clicking a button but you gotta copy and paste the links." — Edgardo Díaz, Aug 7, 2026 (listing over-promise)
- "This extension is broken for the posts with multiple images. It downloads wrong image in a sequence." — Kostya Bakay, Feb 21, 2026 (carousel index bugs)

IMDownloader (4.1★ — the model to copy):
- "having the 400 server error when downloading as of 22/10/2026 :(" — MARS ZINC, Oct 22, 2026 — then *edited to say the dev fixed it*; dev (Faruk Çepni) replies to reviews within days, shipped 4.0.5 citing "Instagram changed its side."

Lesson: **speed-of-repair is the product.** An October 2026 IG change broke everyone simultaneously; the dev who patched within 48h kept 4.1★, the one who didn't is at 2.2★ with 700K users bleeding. Reviews barely mention price — a generous free tier costs almost nothing in goodwill terms. Secondary complaints: wrong carousel item, broken host-page modals, stories/highlights failing before posts do.

---

## 4. Policy risk (CWS)

**Exact policy language that applies** — "Malicious and Prohibited Products" (under *Fostering a Safe Ecosystem*, developer.chrome.com/docs/webstore/program-policies):
- "Do not encourage, facilitate, or enable the unauthorized access, download, or streaming of copyrighted content or media."
- "Do not facilitate unauthorized access to content on websites, such as circumventing paywalls or login restrictions."

And "Impersonation & Intellectual Property" (under *Ensuring Responsible Marketing and Monetization*):
- "Don't infringe on the intellectual property rights of others, including patent, trademark, trade secret, copyright, and other proprietary rights."
- "Don't pretend to be someone else, and don't represent that your product is authorized by, endorsed by, or produced by another company."

**Enforcement reality:**
- YouTube downloaders are enforced hard because Google owns YouTube. Rejection text seen in the wild (chromium-extensions, Mar 12, 2026, violation ref "Blue Zinc"): "Facilitating unauthorized access to or download of copyrighted content or media, specifically, YouTube." That extension only copied transcripts/thumbnails — Google enforces broadly *on YouTube*.
- **No equivalent category wave against Instagram downloaders.** The category is openly indexed in CWS search; downloaders are even eligible for listing (just excluded from "Featured" placement per featured-products rules) — yet IMDownloader currently carries a Featured badge.
- The enforcement that *does* hit Instagram downloaders is **trademark complaints from Meta via Tracer Company** (brand-protection firm). Documented complaint (chromium-extensions, Aug 2023): "The app infringes Instagram's rights in its registered mark INSTAGRAM by using 'for Instagram' in the app branding without any other branding that is distinctive to the app" — plus objection to using the Instagram multi-color gradient implying "an association or other relationship with, or authorization by, Instagram."
- Observed casualties/renames: "Downloader for Instagram™ + DM" → **IMDownloader**; one dev "renamed to Instant Downloader, due to Instagram's trademark conditions"; Turbo's own changelog: "changed name to Turbo Downloader because we were required to change our name due to Chrome Web Store policies"; the three removed listings above all led with "IG Downloader" / "Instagram" / were paid mass-scrapers.
- Enforcement is **inconsistent**: "Downloader for Instagram™" (ekldpg…) and several "…for Instagram™" names are live today. But every multi-year survivor has either (a) a distinctive primary brand (INSSIST, FastSave, Sidegram, IMDownloader) or (b) stayed small.

**How survivors position themselves (listing copy):**
- IMDownloader: "Photos and videos belong to the people who posted them… Download only what you have the right to use." + "not affiliated with Instagram or Meta."
- Ultra: "independent, third-party tool not affiliated with Instagram or Meta… Please respect copyright and only download content you have the right to use."
- Super: "Save only content you own or have permission to keep, and respect creators' rights and Instagram's terms." + non-affiliation line.
- Bulk: "All content downloaded through this extension is the sole responsibility of the user… only works with publicly available content or content from accounts you follow."

**Risk delta vs. our existing portfolio:** this would be the first extension in the portfolio whose core function a platform owner actively dislikes. Meta can't remove it for copyright the way Google removes YouTube tools, but Meta's trademark agent can and does file name/logo complaints, and IG deliberately breaks scrapers several times a year (Sept 2026 and Oct 2026 breakages observed in reviews). Treat it as a maintenance-heavy, deplatformable asset — the opposite of "deploy and walk away."

---

## 5. Naming & category patterns

- **Dying pattern:** leading with the brand — "IG Downloader", "Instagram Video Photo Download" (both removed), "Instagram Downloader – X" (low users).
- **Surviving pattern:** **distinctive brand first, trademark trailing or absent**: INSSIST, FastSave, Sidegram, IMDownloader, Turbo Downloader, Grabowl (Firefox). "for Instagram™" as a *suffix* survives but is exactly what the 2023 Tracer complaint objected to — it survives on enforcement inconsistency, not permission.
- Never use the Instagram gradient, glyph, or camera icon in artwork (explicitly cited in the trademark complaint).
- Always include "not affiliated with Instagram or Meta" in the description; it doesn't prevent complaints (per the Tracer thread) but is table stakes.
- Categories used: Social Networking (INSSIST, Turbo, Super, Mass, ekldpg…), Tools (IMDownloader, Ultra), Entertainment (FastSave, Bulk). No ranking advantage evident for any; Tools fits our portfolio conventions.
- Keyword reach comes from the long listing title after the brand: "— Save Videos, Reels, Stories & Photos" (Ultra, 4.9★) is the cleanest template.

## 6. Permissions & disclosure patterns (from Privacy tabs / listings)

- **IMDownloader** (the best-practice example, "follows recommended practices" badge): `storage`, `contextMenus`, **optional** `downloads` (only for saving into subfolders), host access limited to instagram.com + its CDN. "No personal data is collected" + anonymous usage stats, privacy policy linked. Store disclosure: data not sold/not unrelated-use/not credit.
- **Turbo** removed the `downloads` permission in v4.12.6 (changelog) — pure anchor-click saving needs no special permission at all.
- **Super Downloader**: declares "will not collect or use your data"; anonymized telemetry (random install ID, event counts, "never include links, usernames, captions, file names or media"), opt-out in settings; works "only on instagram.com and its media servers."
- **Bulk** is the cautionary one: discloses collecting "User activity" and "Website content" — the thing to visibly NOT do.
- Single-purpose statements of survivors describe the function neutrally ("download/save media from instagram.com"); the "own content only" framing lives in the description/disclaimer, not the single-purpose field.
- Minimal viable manifest: `storage` + host_permissions `*://*.instagram.com/*` + `*://*.cdninstagram.com/*` + `*://*.fbcdn.net/*`; `downloads` optional-only. Matches our "minimize permissions" convention.

## 7. Technical approach (MV3, current)

Three approaches in the wild, in order of robustness:

1. **Main-world fetch/XHR interception (the current standard).** Content script injects a page-context script (`<script src=chrome.runtime.getURL(...)>`, world: MAIN) that wraps `window.fetch` and `XMLHttpRequest`, filters URLs containing `/graphql` or `/api/v1/`, clones responses, and relays matching JSON to the content script via CustomEvent → `chrome.runtime.sendMessage` → service worker → `chrome.storage.local`. (Documented in a Jun 13, 2025 dev.to write-up, "Chrome Extension Network Interception: The Modern Way to Scrape Instagram"; same pattern mirrored on kitemetric.com.) Instagram's web app delivers media metadata through GraphQL (`PolarisPostRootQuery`-style doc_ids / `xdt_api__v1__media…` payloads) containing `video_versions[]` (direct mp4 URLs by quality) and `image_versions2.candidates[]`. The payload names churn — filter loosely, parse defensively.
2. **On-demand authenticated re-fetch.** When the user clicks download, call Instagram's own web API for that shortcode/media-id with the user's session cookies (the old `?__a=1` is dead; current equivalents are the `/api/v1/media/{id}/info/` family or a graphql doc_id POST). Works for stories/highlights too since the user's session authorizes it. Fragile against endpoint renames and rate-limit/bot checks — Greasy Fork script authors warn heavy use "may trigger Instagram's automation bot checks, potentially leading to account warnings."
3. **DOM/ReactFiber reading** (HOAIAN2/Instagram-Downloader, 486★ open-source reference): locate the post React fiber under the cursor via "regex and some ReactFiber magic," then fetch the API for media. Note: **reels/newer videos are DASH-split** — separate video and audio streams that must be muxed client-side ("without re-encoding" — i.e. remux in JS/WASM); grabbing the `<video>` element fails because the src is a MediaSource `blob:` URL. Carousels need index tracking (source of FastSave's wrong-image bug).

Surface differences: **posts/carousels** = GraphQL payload already on page or one fetch; **reels** = same but DASH muxing needed for best quality (a low-res progressive mp4 in `video_versions` often still exists — ship that first, add muxing later); **stories/highlights** = require logged-in session + `/api/v1/feed/reels_media/`-style call, and are consistently the first thing to break (Oct 2026 wave: 400/500 errors on story endpoints specifically).

Fragility budget: IG shipped breaking changes at least twice in 2026 (Sept, Oct). Plan for a same-week patch SLA; architecture should isolate endpoint/doc_id constants in one file (IMDownloader's `IG_`-prefixed constants pattern) so fixes are one-line.

---

## Recommendations

**Price point:** **$12/year, one-time, non-renewing** (ExtensionPay/Stripe) — undercuts INSSIST ($14.5/*month*) by ~93% on an annual basis and matches IMDownloader's proven non-renewing-annual psychology while being visibly cheap enough to publish on the listing (nobody else publishes a price — do it as a trust signal).

**Free daily limit:** **unlimited single-click downloads forever** (posts, reels, stories — the thing people actually do); gate the *bulk/archive* features: free = 25 "Download All" items/day, 3 pinned profiles, 25-item history; Pro = unlimited + audio extraction + CSV export. This is strictly more generous than IMDownloader (10/day) and avoids the #1 goodwill-killer, since reviews show users punish breakage, not limits.

**Name:** a distinctive brand leading, no "Instagram" in the brand itself — e.g. **"ReelGrab — Save Videos, Reels, Stories & Photos"** (or SnapCrate/GrabDeck; final name needs a CWS collision check). No IG gradient/glyph in artwork, "not affiliated with Instagram or Meta" + "download only content you own or have rights to" in the description, single-purpose statement phrased neutrally.

**Policy go/no-go: conditional GO** — CWS demonstrably tolerates the category long-term (INSSIST 600K users, years live; IMDownloader Featured-badged *today*) and the only observed enforcement vector is Meta trademark complaints against names/logos, which a distinctive brand sidesteps — but it is a **maintenance-heavy GO** (IG broke the category twice in 2026; budget same-week fix capacity, which conflicts with the "walk away" autonomy mandate unless the fix loop is itself agent-automated).
