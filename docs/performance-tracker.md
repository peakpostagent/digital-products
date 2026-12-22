# Product Performance Tracker

**Last Updated:** 2026-12-22
**Tracking Period:** Mar 10 – Jul 3, 2026

---

## FIRST REVENUE — 2026-12-22

**First dollar earned: $19.00 USD gross** (~$17.20 net after Stripe ~$0.85 + ExtensionPay 5% ~$0.95).

- Product: **Security Headers Pro — annual plan ($19/yr)**
- When: Dec 22, 2026, 8:10 AM — 5 days after v1.4.0 (Pro tier) went live to the 240-user base
- Payment: Stripe `pi_3UpO9uIIicnlwjAN0g7xERta`, via Link, subscription (renews Dec 2027)
- Customer: abdelrhmanmostafa333@gmail.com
- Significance: validates the "add Pro tier to the organic-growth breakout" strategy over new-product bets. Conversion so far: 1/240 = 0.4%.

## Revenue Status (2026-07-03 baseline — Fable 5 audit)

**Lifetime revenue across all channels: $0.** Two channels are now genuinely revenue-capable:

| Channel | Live since | Purchasable? | Notes |
|---|---|---|---|
| MCC Pro ($4.99/mo, $39/yr) | **2026-07-03** | ✅ YES | Stripe Connect onboarding completed 2026-07-03 — checkout was broken from May ship until now. ~15 extension users can now upgrade. Health check: `GET extensionpay.com/extension/meeting-cost-calculator/api/v2/current-plans` |
| Apify portfolio (13 Actors) | 2026-07-02 | ✅ YES | Pay-per-event pricing active ($0.005-$0.05/result). All public. NOT yet ranked in Store search (cold-start). Daily watchdog cron monitors deltas at 8:01 AM. |
| Gumroad (7 products) | 2026-03 | dormant | Dead channel — no investment |
| ExtKit Pro ($79) | unshipped | — | ~90% built, needs Polar.sh account |

## Apify — baseline snapshot 2026-07-03

13 Actors public + priced. 0 external users. Search-invisible (cold-start: ranking requires users/bookmarks/ratings). Automated daily snapshots in `automation/apify-daily-stats/`. Launch-post drafts awaiting user approval in `docs/launch-posts-drafts.md`.

### Monthly totals
- 2026-08-04 (Aug summary; the Aug 1 watchdog run did not fire): 15 Actors, 28 total users, 682 total runs. 7-day active users: 1 (cookie-consent-audit) — first non-owner usage recorded.
- 2026-10-01 (Oct summary; no Sep 1 entry was recorded): 15 Actors, 26 total users, 1598 total runs. 7-day active users: 4 (web-vitals-reporter, schema-validator, image-alt-auditor, http-protocol-audit). All public, all builds SUCCEEDED.

---

## Chrome Extensions — CWS Performance

| Extension | Published | Active Users (28d) | Status | Notes |
|-----------|-----------|-------------------|--------|-------|
| DotEnv Preview | Mar 11 | **8** | Working | Only extension with organic traction. Developer tool niche. |
| Review Clock | Mar 11 | 0 | Not working | No installs detected. Needs CWS SEO or marketing push. |
| Job Match Score | Mar 11 | 0 | Not working | LinkedIn job matching — competitive niche. |
| Pay Decoder | Mar 11 | 0 | Not working | Salary decoder — may need better keywords. |
| Meeting Cost Calculator | Mar 10 | 0 | Not working | Meeting timer — competitive category. |
| Read Cost | Mar 16 | Rejected | Blocked | Rejected for unused activeTab permission. Needs resubmit. |
| Tab Brake | Mar 23 | Pending review | New | Just submitted. |
| Snippet Vault | Mar 23 | Pending review | New | Just submitted. |
| API Echo | Mar 23 | Pending review | New | Just submitted. Developer tools — same niche as DotEnv Preview. |
| Color Contrast Checker | Mar 23 | Pending review | New | Accessibility niche — less competition. |

### What's Working
- **DotEnv Preview** is the only extension getting organic installs (8 users in ~12 days)
- Developer Tools category appears to have better discoverability than general Tools
- Niche utility tools (specific problem → specific solution) perform better than broad tools

### What's Not Working
- General productivity tools (Review Clock, Meeting Cost Calculator) — too much competition
- Job-specific tools (Job Match Score, Pay Decoder) — may need LinkedIn/Indeed marketing to drive installs
- No marketing efforts have been made yet — all growth is pure CWS organic discovery

### Hypotheses to Test
1. **API Echo** may perform well — same Developer Tools category as DotEnv Preview
2. **Color Contrast Checker** could do well in Accessibility category (less competition)
3. CWS title keyword optimization could improve discoverability for underperforming extensions
4. Cross-linking between extensions (e.g., "More from this developer") may help

---

## Gumroad Products — Store Performance

| Product | Price | Published | Sales | Revenue | Notes |
|---------|-------|-----------|-------|---------|-------|
| Developer AI Prompt Toolkit | CAD$48/$68 | ~Mar 15 | 0 | $0 | No sales yet. Needs traffic. |
| Freelancer Business-in-a-Box | CAD$34 | ~Mar 18 | 0 | $0 | No sales yet. |
| 30-Day Habit Tracker | CAD$13.99 | ~Mar 20 | 0 | $0 | No sales yet. |
| AI Character Image Generator Kit | CAD$29 | ~Mar 20 | 0 | $0 | No sales yet. |
| iPhone Security Camera Guide | $12.99 USD | Not listed | — | — | Not yet on Gumroad. |

### What's Working
- Nothing yet — no sales recorded. All products need traffic.

### What's Not Working
- Pure marketplace discovery (Gumroad Discover) is not generating traffic yet
- No external marketing has been done
- Profile may need optimization (bio, avatar, branding)

---

## Key Takeaways

1. **Developer tools > general tools** for organic CWS discovery
2. **Gumroad requires active marketing** — unlike CWS, products don't get discovered organically without effort
3. **Next priority:** Drive traffic to Gumroad via Reddit, Twitter, or content marketing (see traffic-and-marketing-strategy.md)
4. **Monitor API Echo and Color Contrast Checker** — if they follow DotEnv Preview's pattern, developer/accessibility niches are the sweet spot

---

## Action Items
- [ ] Resubmit Read Cost (fixed ZIP ready)
- [ ] Optimize CWS titles with better keywords for underperforming extensions
- [ ] Add cross-promo links in extension popups
- [ ] Write first Reddit value post targeting r/webdev or r/programming
- [ ] Update Gumroad profile (bio, avatar, links)
- [ ] Check analytics again in 1 week (Mar 30) for new extensions
