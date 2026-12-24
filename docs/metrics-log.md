# Metrics log — what's working, what isn't

Append-only snapshots, newest first. Collection rules (user directive 2026-12-23):
- **Never open a browser just for analytics.** CWS numbers get captured as a
  side-effect of whatever sitting already has the dashboard open
  (`cws_pull_items` returns clean JSON — no screenshots needed). Apify and
  Stripe have APIs; use those any time.
- Each snapshot records the numbers plus a one-line working/not-working verdict
  per channel, so trend calls are evidence-based.

---

## 2026-12-23

**Revenue to date: $19.00** — Security Headers Pro annual, Dec 22 (first-ever sale,
5 days after the Pro tier shipped). 4 extensions ExtensionPay-registered
(security-headers-pro, css-variables-inspector-pro, reelgrab, meeting-cost-calculator).

**CWS weekly users** (dashboard JSON pull during today's Pay Decoder sitting — no extra browser trip):

| Extension | Weekly users | Trend | Verdict |
|---|---|---|---|
| Security Headers | 209 | ~flat vs Dec 17 (210); public installs ~240 | ✅ The breakout. Converted first $19. Watch Pro conversions. |
| CSS Variables Inspector | 64 | 59 (Dec 16) → 64 | ✅ Growing organically; v1.1.0 Pro pending review |
| LocalStorage Manager | 49 | — | Steady mid-tier, no Pro angle yet |
| Service Worker Inspector | 40 | — | Steady mid-tier |
| DevTools Decoder | 36 | — | Steady mid-tier |
| Shadow DOM Debugger | 25 | — | Mid-tier |
| API Rate Limiter | 23 | — | Mid-tier |
| Job Match Score | 22 | 6 (Apr) → 22 | 📈 Quiet grower — worth watching |
| Console Catcher | 19 | — | Mid-tier |
| Snippet Vault | 19 | — | Mid-tier |
| Color Contrast Checker | 17 | — | Mid-tier |
| DotEnv Preview | 11 | — | Low |
| ReelGrab | 6 | Live Dec 17 → 6 in 6 days, zero promotion | 🟡 Fastest start of any launch; needs the Reddit distribution |
| Review Clock | 6 | 10 (Apr) → 6 | 🔻 Declining |
| Meeting Cost Calculator | 4 | 15 (Apr) → 4 | 🔻 Declining; retirement candidate (playbook applies — has ExtensionPay) |
| Usage Meter for Claude Code | 2 | 12 days old | 🟡 Too young + zero promotion |
| Chat Archive for Claude | 2 | 12 days old | 🟡 Too young + zero promotion |
| Pay Decoder | (4) | — | ❌ Unpublished today; slot freed for recorder |

**Apify (API pull, zero browser):** **0 external users in 30 days across all 16
Actors.** The ~150–190 runs each are our own health checks. Channel remains
dead until identity verification unlocks store visibility. ❌

**Gumroad:** 7 products, $0 lifetime, channel confirmed dead (no change). ❌

**Reddit distribution:** u/Fancy_Cow_2775 at ~1–3 karma; Dec 22 + 23 runs lost
to the browser-profile clash (now fixed: task moved to 02:43 AM + lock
protocol). Launch posts still gated on 50 karma. 🟡

### Verdict this snapshot
- **Working:** developer-tool extensions with organic CWS search traffic
  (Security Headers, CSS Variables Inspector), and the Pro-tier playbook on top
  of them — the only revenue so far came from exactly that combination.
- **Not working:** Apify (invisible), Gumroad (dead), consumer-ish utilities
  without search volume (MCC, Review Clock, Pay Decoder), and anything relying
  on promotion we haven't been able to do yet (Claude extensions, ReelGrab).
- **Thesis unchanged, sharpened:** users come from CWS search; money comes from
  Pro tiers on whatever already has users. Next conversion test: CSS Variables
  Inspector Pro (64 users) once v1.1.0 clears review.

## 2026-12-24 (CWS, piggybacked on PeakRec submission sitting)
Weekly users: Security Headers 200 (v1.4.0 live) · CSS Variables Inspector 63 (**v1.1.0 Pro cleared review, now live**) · Z-Index Inspector 100 (draft/unpublished!) · LocalStorage Manager 48 · Service Worker Inspector 40 · DevTools Decoder 36 · Shadow DOM Debugger 25 · API Rate Limiter 22 · Job Match Score 21 · Console Catcher 19 · Snippet Vault 17 · Color Contrast 16 · DotEnv Preview 10 · ReelGrab 6 · Review Clock 5 · MCC 3 · Pay Decoder 3 (unpublished) · Regex Tester 3 (draft) · Claude Chat Archive 2 · Claude Usage Meter 2.
Events: **PeakRec submitted** (new item cionlkdpmnjnmeahieoeiohcepilninb, pending review, auto-publish on). Verdict unchanged: CWS-search dev tools grow; everything else flat. NOTE: Z-Index Inspector has 100 weekly users while sitting in Draft status — investigate (was it unpublished by Google or never republished? 100 users = third-biggest extension).
