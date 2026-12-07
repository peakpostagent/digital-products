# ROI Ledger — as of 2026-12-07

Revenue to date, all channels, all time: **$0.00**. This ledger itemizes the investment side. Figures marked (est.) are estimates; everything else is verified from account data or on-disk evidence. Currency USD unless noted.

## List A — Out-of-pocket WITHOUT Claude

| Item | Basis | Cost |
|---|---|---|
| Chrome Web Store developer fee | one-time, verified requirement | $5.00 |
| peakpost.ca domain (Squarespace) | ~1 yr registration (est.) | ~$20–25 CAD |
| Apify platform | FREE plan; usage stayed inside $5/mo free credits every month (verified: $0.24–$0.25/mo consumed) | $0.00 |
| OpenAI API | key funded but mcc-insights never deployed; negligible-to-no usage (est.) | $0–10 |
| Anthropic API | key configured with caps, never wired to production (est.) | $0–5 |
| Fiverr, Gumroad, Stripe, ExtensionPay, Resend, Vercel, ntfy, Polar | all on free tiers / rev-share-only / never activated | $0.00 |
| Railway Hobby plan | $5/mo — pre-existing before this project; Telegram bot never deployed on it | $0 attributed (opt.: $5/mo) |
| Local compute (ComfyUI/Ollama electricity) | negligible (est.) | ~$0 |
| **Total cash, ex-Claude** | | **≈ $25–45 USD total** (not monthly) |

## List B — WITH Claude

Same as List A **plus** the Claude subscription — which is, by an enormous margin, the entire real cost of this venture:

| Claude Max tier | Monthly | If since May 2026 (8 mo) | If since Mar 2026 (10 mo) |
|---|---|---|---|
| Max 5x ($100/mo) | $100 | $800 | $1,000 |
| Max 20x ($200/mo) | $200 | $1,600 | $2,000 |

(I don't have visibility into your tier or start date — tell me both and I'll pin this to one number. Fair-allocation caveat: the subscription also powers your other projects and uses, so attributing 100% of it to this venture overstates this venture's cost.)

**Totals: ex-Claude ≈ $25–45 one-time. With Claude ≈ $825–$2,045 depending on tier/start/allocation.**

## Time invested (yours)

Rough reconstruction from session history: initial API-key/account setup (~3.5 hrs planned), publish/approval sprints (multiple 10–15 min sessions), Stripe/ExtensionPay recovery (~1 hr), Fiverr seller setup (~45 min), Apify publication clicks and settings checks. **Estimate: 15–25 hours total since March 2026.** Not monetized in the totals above; at even $50/hr opportunity cost it would dominate List A.

## Readings

1. **The stack itself cost almost nothing.** Twenty-two extensions, 15 priced API products, a services kit, and delivery tooling were built on ~$30 of cash. The venture's cash burn ≈ the Claude subscription, full stop.
2. **Break-even is therefore one subscription-sized revenue stream**: ~2 ExtKit-style sales/mo, ~1 audit order/mo at $99–297, or 20–40 paying Apify users. Nothing exotic.
3. **ROI is -100% on cash to date.** The honest driver analysis is already on file: production was never the constraint; distribution/selling actions were ([docs/agentic-income-research-2026-07-03.md](agentic-income-research-2026-07-03.md), [reports/Emerging AI business windows December 2026.md](../reports/Emerging%20AI%20business%20windows%20December%202026.md)).
4. One expense-side win this week: the pay-per-event billing defect (charges never emitted) is fixed and deployed, so any future paid-plan user actually generates revenue.

## Standing TODO (user)

- **Apify identity verification** (console.apify.com → Actors → Insights → Payouts) — **upgraded from non-blocking on 2026-12-07**: Apify now requires owner verification to publish a 16th public Actor. It currently blocks publishing `geo-ai-readiness-audit` (built, priced, tested, waiting). Verification also unlocks x402 agentic-payment eligibility. The payout *method* itself (beneficiary = PayPal) is already complete; this is the identity/KYC step.
