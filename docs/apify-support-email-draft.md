# Apify Support Email — Draft (ready to send)

**To:** support@apify.com
**From:** your Apify account email (pattonholdingsmaster@gmail.com)
**Subject:** Public monetized Actors not appearing in Store search — account pattonholdings

---

Hi Apify team,

I publish 15 public, monetized Actors under the username **pattonholdings** (userId: 4DyRexVA4uWNgoEYR), and none of them appear in Apify Store search — including exact-name searches — even though they've been public for over 3 months.

What I've verified (Console + API, most recently December 15):

- All 15 Actors are `isPublic: true` with monetization **Active** (pay-per-event, since July 1, 2026) and `categories` set
- **Beneficiary/payout details are complete** (PayPal) in Edit billing details
- All pass the daily automated QA (empty prefilled input succeeds with non-empty dataset — months of green runs, zero deprecation notices, zero Console warnings)
- All run with LIMITED_PERMISSIONS, no standby; Display information, Input schema, and Actor permissions all show green checks on the Publication tab
- My public profile is enabled and live (apify.com/pattonholdings), Store terms accepted (first Actor published through the Console wizard on July 2, 2026, the rest via API)
- Example: searching the Store for "security headers" or even "pattonholdings" returns zero of my Actors, while `https://apify.com/pattonholdings/security-headers-scanner` loads fine directly
- **The public Store API confirms the gap is total and account-specific:** `GET https://api.apify.com/v2/store?username=pattonholdings` returns `total: 0`, while the same query for other creators' usernames returns their full catalogs. So all 15 Actors are `isPublic: true` with live listing pages (HTTP 200), yet absent from the Store index entirely
- Output schemas are now deployed on all 15 Actors (added December), and all 15 were rebuilt successfully December 10 — the index did not pick them up after rebuild either

One possible cause I'd like you to check: publishing Actor #16 is blocked by `more-public-actors-require-verified-owner`, so owner identity verification is pending on my side. If incomplete verification also silently removes already-public Actors from the Store index (while leaving them isPublic), that would explain everything — please confirm whether that's the behavior.

Questions:

1. Is there an account-level or per-Actor review/approval step my Actors are stuck in, and if so, what's needed to clear it?
2. Is anything besides the above required for Store search indexing? Is a missing Output schema enough to exclude an Actor from search entirely?
3. My Actors also show no `isWhiteListedForAgenticPayments` flag — what's required to become eligible for x402 agentic payments, given monetization + payout details are complete?

Happy to provide any further detail. Thanks!

Coleton Patton
apify.com/pattonholdings

---

**Send it from:** Gmail (the account above) → paste subject + body. Then tell Claude "support email sent" so follow-up tracking starts.
