# Apify Settings Audit — 2026-12-14

Full-surface audit of the `pattonholdings` Apify account and all 16 Actors via the Apify API (`/users/me`, `/acts` + per-actor detail/builds/runs, `/schedules`, `/webhooks`, `/store`, `/users/me/usage/monthly`, `/users/me/limits`), cross-checked against the local repo at `apify-actors/`.

**Headline:** every per-actor setting that past audits worried about (pricing, Actor.charge wiring, schemas, builds, SEO fields) is now correct on all 15 public actors. The problems found are all at the account/platform layer — and the biggest one is that **none of the 15 "public" actors appear in the Apify Store catalog at all.**

## Per-actor table

"Charge match" = local main.js charge events ≡ deployed main.js charge events ≡ pricingInfos event names (exact string match). "Schemas" = input schema + output_schema.json + dataset_schema.json all present on platform AND byte-identical (modulo line endings) to the local `.actor/` copies. "Build" = latest build SUCCEEDED and `latest` tag points at it.

| Actor | Public | Pricing ok | Charge match | Schemas | Build | SEO fields |
|---|---|---|---|---|---|---|
| security-headers-scanner | yes | PPE url-scanned $0.005 | yes (`url-scanned`) | yes, =local | 1.3.6 OK (Dec 10) | ok |
| meta-tag-inspector | yes | PPE url-scanned $0.005 | yes (`url-scanned`) | yes, =local | 1.0.6 OK (Dec 10) | ok |
| css-variables-inspector | yes | PPE url-scanned $0.05 | yes (`url-scanned`) | yes, =local | 1.0.7 OK (Dec 10) | ok |
| color-contrast-auditor | yes | PPE url-scanned $0.05 | yes (`url-scanned`) | yes, =local | 1.0.6 OK (Dec 10) | ok |
| web-vitals-reporter | yes | PPE url-scanned $0.05 | yes (`url-scanned`) | yes, =local | 1.0.7 OK (Dec 10) | ok |
| pwa-audit | yes | PPE url-scanned $0.05 | yes (`url-scanned`) | yes, =local | 1.0.7 OK (Dec 10) | ok |
| robots-sitemap-inspector | yes | PPE url-audited $0.005 | yes (`url-audited`) | yes, =local | 1.0.5 OK (Dec 10) | ok |
| schema-validator | yes | PPE url-validated $0.005 | yes (`url-validated`) | yes, =local | 1.0.6 OK (Dec 10) | ok |
| broken-link-crawler | yes | PPE site-crawled $0.05 | yes (`site-crawled`) | yes, =local | 1.0.5 OK (Dec 10) | ok |
| image-alt-auditor | yes | PPE url-audited $0.005 | yes (`url-audited`) | yes, =local | 1.0.6 OK (Dec 10) | ok |
| tracking-pixel-detector | yes | PPE url-scanned $0.005 | yes (`url-scanned`) | yes, =local | 1.0.6 OK (Dec 10) | ok |
| http-protocol-audit | yes | PPE url-audited $0.005 | yes (`url-audited`) | yes, =local | 1.0.5 OK (Dec 10) | ok |
| cookie-consent-audit | yes | PPE url-audited $0.005 | yes (`url-audited`) | yes, =local | 1.0.5 OK (Dec 10) | ok |
| ats-job-postings-scraper | yes | PPE job-scraped $0.001 | yes (`job-scraped`) | yes, =local | 1.0.6 OK (Dec 10) | ok |
| article-extractor | yes | PPE article-extracted $0.002 | yes (`article-extracted`) | yes, =local | 1.0.5 OK (Dec 7) | ok |
| geo-ai-readiness-audit | **no** (verification-blocked) | PPE url-audited $0.01 | yes (`url-audited`) | yes, =local | 1.0.2 OK (Dec 7) | **missing seoTitle, seoDescription, categories=[]** |

Also verified on all 16: not deprecated, description ≤300 chars, README.md deployed, valid-JSON `exampleRunInput`, single version with `sourceType: SOURCE_FILES` + `buildTag: latest`, no envVars (no secret leakage), source code hidden, `actorPermissionLevel: LIMITED_PERMISSIONS`. Charging confirmed live in run records: latest security-headers-scanner run has `chargedEventCounts: {url-scanned: 1}`, geo-ai-readiness-audit `{url-audited: 2}`.

Note on diffs: deployed source differs from local **only by CRLF/LF line endings** on all 16 actors — content is identical. Don't treat an EOL-only diff as drift in future audits.

## Account snapshot

- Plan: **FREE** — $5/mo platform credits, 7-day data retention, 16 GB max combined actor memory, 5 concurrent jobs, 100 schedules allowed.
- Monthly usage (Dec so far): **$0.126** — nowhere near the $5 cap, but only because nothing is running (see problem 2).
- Schedules: **0**. Webhooks: **0**. Actor tasks: 0.

## Ranked problems

### 1. CRITICAL — All 15 public actors are excluded from Store keyword search and the Store API
**Correction (Dec 15, after the user's own check):** the actors ARE visible on the Store website when searching the exact username "pattonholdings" (verified logged-out — all 15 render with correct user counts). The exclusion applies to (a) every keyword/topic search on the website — e.g. "security headers scanner" returns an identically-named competitor with the same 3 users (`mahogany_songbird/security-headers-scanner`) but not ours, proving exclusion rather than ranking — and (b) the entire `/v2/store` REST API (`username=pattonholdings` → total 0), which is what integrations and AI agents query. Original finding below kept for context; the fix (identity verification → support ticket) is unchanged and the evidence is now stronger.
`GET /v2/store?username=pattonholdings` returns **total: 0**. Name searches ("security headers scanner", "ats job postings", "GEO audit llms.txt") return 50 competitor results and none of ours. The endpoint itself is fine — `username=fayoussef` returns 68 items and the GEO-niche competitor appears in search. Direct URLs (apify.com/pattonholdings/...) still return 200, so the listing pages exist but are not in the store index. This means **zero browse/search discovery — organic revenue is impossible regardless of pricing correctness**, and it likely explains the 0–1 users/30d across the portfolio.

**Fix:** The most likely cause is the owner-identity-verification rule that already blocks publishing actor #16 (error `more-public-actors-require-verified-owner`) — the "grandfathering" apparently kept `isPublic: true` but dropped the actors from the store index. Complete identity verification at console.apify.com (Actors → Insights → Payouts / account settings), then re-run `GET /v2/store?username=pattonholdings` and confirm 15 items. If still 0 after verification, open an Apify support ticket citing isPublic=true + live listing pages + empty store query.

### 2. HIGH — The daily QA schedule does not exist (anywhere)
`GET /schedules` is empty (`scheduleCount: 0`), and there is no local Claude scheduled task for Apify QA either. Account run history shows the last QA-style sweep was **Nov 25** (06:30–06:40 UTC cluster across 13 actors) and the last owner-initiated run was Dec 7. Consequence: broken actors go unnoticed (the known failure → deprecation risk after ~3 days of failing), and there is no "recently succeeded" freshness signal.

**Fix:** Create Apify schedules via `POST /v2/schedules`: e.g. two schedules (`isEnabled: true`, `isExclusive: true`), cron `0 6 * * *` and `30 6 * * *`, each with up to 8 `RUN_ACTOR` actions covering all 16 actors with empty input (every actor has a safe default-input fallback). Do the memory reduction in problem 4 first so the QA pace stays ≈$2–4/mo inside the $5 free credits (at the current 4096 MB defaults, 16 daily runs of ~30–60 s ≈ $6–13/mo and would blow the cap).

### 3. HIGH — No webhooks: actor/build failures alert nowhere
`GET /webhooks` is empty. The repo's own autonomous-business rule says every alert routes through `apis/alerts/`, but an actor run or build failing on Apify currently reaches no one — which is exactly how the Jul–Dec $0-billing class of silent failure persists.

**Fix:** For each actor, `POST /v2/webhooks` with `eventTypes: ["ACTOR.RUN.FAILED", "ACTOR.RUN.TIMED_OUT", "ACTOR.BUILD.FAILED"]`, `condition: {actorId}`, `requestUrl` = the deployed `apis/alerts/` endpoint (include an idempotency/dedupe key — payload template can carry `{{runId}}`). 16 webhooks, one-time setup, free.

### 4. MEDIUM — defaultRunOptions oversized on all 16: 4096 MB memory + 3600 s timeout
Every actor defaults to 4 GB / 1 hour. Only 4 actors (css-variables-inspector, color-contrast-auditor, web-vitals-reporter, pwa-audit) use the Playwright image; the other 12 are fetch-only (`apify/actor-node:20`). Effects:
- **PPE unit economics:** under Apify's pay-per-event profit formula (80% of event revenue minus the platform compute the runs consume), a single-URL run of a $0.005 actor at 4 GB for ~30 s costs ≈$0.013 in compute against ≈$0.004 net revenue — **a net loss per run** unless users batch many URLs. At 1024 MB the same run costs ≈$0.003 and goes positive.
- **QA cost:** 4–8x more expensive than needed (see problem 2 math).
- **Concurrency:** 16 GB account cap ÷ 4 GB = max 4 concurrent runs, below the plan's 5-job limit.
- **Runaway risk:** a hung run can burn 4 CU ≈ $1.60 before the 1 h timeout fires.

**Fix:** `PUT /v2/acts/{id}` `defaultRunOptions`: fetch-only actors → `memoryMbytes: 1024, timeoutSecs: 300` (article-extractor/ats-job-postings maybe 600); Playwright actors → `memoryMbytes: 2048, timeoutSecs: 600`; broken-link-crawler → `1024 MB, timeoutSecs: 1800` (whole-site crawl). Changing defaults does not require a pricing notice period. Verify each actor still succeeds at the lower memory in the next QA sweep before considering it done (Playwright under 2 GB can OOM).

### 5. MEDIUM — geo-ai-readiness-audit will fail its publish PUT: categories is empty, seoTitle/seoDescription missing
Categories are a hard publish requirement; the planned "one PUT when identity verification completes" will be rejected (or go out store-SEO-naked) as currently configured. The other 15 all have categories + both SEO fields.

**Fix:** Now (no need to wait for verification): `PUT /v2/acts/s0VVwnbEQQbRTBh3E` with `categories: ["SEO_TOOLS", "AI"]`, a seoTitle (~60 chars, e.g. "GEO Audit: llms.txt, AI Crawler Access & AI-Search Readiness") and seoDescription (~150 chars). Then the verification-day PUT only flips `isPublic: true`.

### 6. LOW — The Dec 10 builds are live but have never been run
All 15 public actors were rebuilt Dec 10 05:18–05:22 UTC and `latest` now serves those builds, but the account's own runs all predate them (latest: Dec 7 on build 1.3.5). An external run of pwa-audit happened Dec 14/15 (stats), but its outcome isn't visible to us. 14–16 of 16 latest builds are unverified in production.

**Fix:** One manual sweep now — run each actor once with empty input and confirm SUCCEEDED + non-empty dataset + non-empty `chargedEventCounts`. This also doubles as the first run of the restored QA schedule (problem 2).

### 7. INFO — Things checked and found fine (no action)
- Pricing model PAY_PER_EVENT on all 16; no trial misconfig; no future-dated or stacked pricing entries; 20% Apify margin standard; $0.05 vs $0.005 split tracks Playwright vs fetch-only compute cost (intentional).
- Charge-call match is exact 16/16 in both local and deployed code — the Dec 7 billing fix is fully deployed.
- Input/output/dataset schemas deployed and identical to repo 16/16.
- Usage pace $0.126/mo, well under the $5 free credits (but see problem 2 — it's low because QA is off).
- 7-day data retention (free plan) applies to users' datasets; acceptable for audit-style outputs, just worth remembering in listing copy.

## Suggested order of operations
1. Set geo actor categories/SEO fields (5 min, unblocks nothing but costs nothing). (#5)
2. Lower defaultRunOptions on all 16. (#4)
3. Manual QA sweep to validate Dec-10 builds at the new memory settings. (#6)
4. Create the two daily QA schedules + 16 failure webhooks. (#2, #3)
5. Complete identity verification → re-check store visibility → publish actor #16. (#1)
