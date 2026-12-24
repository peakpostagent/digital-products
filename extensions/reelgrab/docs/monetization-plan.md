# ReelGrab — staged monetization plan (2026-12-23)

Adopted from a second-opinion review, adjusted against a same-day teardown of the
top 10 CWS results for "instagram downloader" (data below). Principle: staged
decisions with evidence gates, not a fixed schedule.

## Current state (Dec 23, 2026)
- 5 users, 6 days live, zero promotion. Not in top 10 for "instagram downloader".
- Free: unlimited single-click downloads; bulk ("Download All") metered at **25 files/day**.
- Pro: $12/yr (`pro-yearly`) or **$29 lifetime (`pro-lifetime`, added Dec 23)** — unlimited bulk.
- No telemetry of any kind (privacy declaration: no data collected).

## Competitor teardown — top 10 for "instagram downloader" (Dec 23, 2026)

| # | Extension | Users | Rating | Updated | Model |
|---|-----------|-------|--------|---------|-------|
| 1 | Ulti Downloader | 10K | — | Dec 4, 2026 | free (on-page buttons) |
| 2 | **Turbo Downloader** | **700K** | — | **Feb 24, 2026 (10 mo stale)** | free incl. bulk |
| 3 | Mass Downloader (SodaFox) | 50K | — | Dec 21, 2026 | freemium; "Download New" dedupe is its hook |
| 4 | Tuxedo | 9K | — | Dec 18, 2026 | freemium (trial-style "no time limit" free set); full-profile runs incl. highlights/tagged |
| 5 | Downloader for Instagram™ | 10K | 4.2 | Sep 21, 2026 | "free and unlimited" |
| 6 | Inflact | 1K | 4.2 | Oct 15, 2025 (14 mo stale) | premium full-profile gate |
| 7 | Web Downloads For Instagram | 10K | — | Aug 1, 2024 (2.4 yr stale) | free |
| 8 | **Takomi Saver** | 2K | **4.8** | Dec 18, 2026 | unlimited singles; **bulk 3 runs/month** (30 posts/30 days each); paid: date ranges, unlimited bulk, multi-device |
| 9 | AliSave | 1K | — | Sep 28, 2026 | free |
| 10 | Fast & Anonymous | 439 | — | Apr 15, 2026 | free incl. bulk ZIP |

### What the teardown says
1. **The market's price floor is free — including bulk.** The 700K incumbent (Turbo)
   gives bulk away; so do #1, #9, #10. The paying products (Takomi, Inflact, Tuxedo)
   win on *features* (date ranges, dedupe, full-profile depth), not on quota tightness.
2. **Quota verdict: 25/day is the right free tier for the growth phase.** Tightening
   toward Takomi's 3 runs/month would move us toward the *minority* paid model while
   we still lack its 4.8★ trust and its feature depth. Against the free giants, our
   quota already reads as a (small) limitation.
3. **The exploitable gap is staleness at the top.** #2 (700K) 10 months stale, #7
   (10K) 2.4 years stale, #6 14 months stale. Instagram DOM churn breaks these
   regularly. Fast update cadence + review-prompt flywheel is the realistic path up
   the rankings — same dynamic that let SodaFox (#3) build 50K while active.
4. **Conversion lever = paid features free giants lack**, per stage 2 below.

## Stages

### Stage 0 — now → 300 installs (growth phase; no quota changes)
- Free tier stays exactly as is (25 files/day bulk, unlimited singles).
- Pricing: $12/yr + $29 lifetime (both live on ExtensionPay as of Dec 23).
- Ship v1.0.1: one-time review prompt after a successful bulk download
  (ratings → rank → installs; Takomi's 4.8★ at rank 8 shows ratings beat size),
  founding-user flag (see grandfathering), lifetime price in upgrade copy.
- Watch weekly: install velocity (CWS analytics), rating count, uninstall rate.
- **Gate to stage 1: 300 installs.** Review conversion. If ≥1 sale, stay the course.

### Stage 1 — at 300 installs with ZERO sales
- Do **not** shrink the daily quota first. Instead ship paid-only features that
  don't reduce the free experience (ranked by teardown evidence):
  1. **Download New** (dedupe re-runs of a profile) — SodaFox's proven hook.
  2. **Date-range bulk** — Takomi's paid hook.
  3. **ZIP bundling** of bulk runs (+ CSV metadata export).
  4. Full-profile depth: highlights + tagged in one run (Tuxedo's hook).
  - Dropped from the second opinion: "multi-device licensing" — ExtensionPay
    subscriptions already follow the user's email across devices; it cannot be
    gated separately.
- **Gate to stage 2: 600 installs** (or 3 months post-stage-1) with still-zero sales.

### Stage 2 — quota restructure (only on evidence)
- Reframe metering from files/day to **runs/month** (how the paying market meters):
  e.g. free = 5 bulk runs/month, 25 files/run. Casual users never notice;
  archivists hit the wall with a $12/$29 button in front of them.
- **Grandfather rule:** users with the founding flag (installed before the change)
  keep 25 files/day forever. No review-bombing risk from early adopters.
- Success metrics per stage: install rate vs prior 4 weeks, rating trend,
  uninstall rate (CWS analytics), sales. Any stage that cuts install velocity
  >30% without producing sales gets rolled back.

## Instrumentation decision (differs from the second opinion)
No remote telemetry (paywall views, per-user bulk counts). Reasons:
- The extension's privacy declaration ("no data collected") is a review-speed and
  trust asset; phone-home metrics would force a disclosure change for ~5 users' data.
- Local lifetime counters already exist (`rgStats` in limits.js) and the founding
  flag ships in v1.0.1 — everything needed for grandfathering without collection.
- Visibility we DO have: CWS analytics (impressions/installs/uninstalls), ExtensionPay
  dashboard (paywall sign-ins, trials, sales). Revisit only if stage 2 decisions
  prove impossible to make from those.

## Rank note
ReelGrab is not in the top 10 for "instagram downloader" (its 5 installs come from
long-tail queries/name searches). Rank climbs with users + ratings, which is what
stage 0 optimizes.

## Lifetime-buyer retirement clause (2026-12-23)
Selling $29 lifetime creates an obligation if ReelGrab is ever retired. Policy:
retire only with (a) a final update that permanently unlocks Pro + a
downloadable copy, or (b) Stripe refunds for lifetime purchases <12 months old.
Honest caveat: ReelGrab is maintenance-dependent (Instagram DOM changes break
downloaders within months), so a frozen "own copy" loses value fast — for this
extension specifically, refunding recent lifetime buyers is the cleaner exit.
Unpublishing alone never uninstalls or breaks existing users on day one.
