# CSS Variables Inspector v1.1.0 — CWS submission fields (update to existing listing)

This is an UPDATE to the live listing (59 users at the 2026-12-16 pull). Only the fields below change; everything else stays as-is.

## Package tab
- Upload new package: `C:\Users\colet\Documents\Digital Product\Wokring Ideas\extensions\css-variables-inspector\css-variables-inspector-v1.1.0.zip`

## Store listing tab
- Description — REPLACE with:

```
See every CSS custom property that applies to the element you're inspecting — right in the Elements sidebar. Resolution chains show how var(--a) → var(--b) → #7c3aed actually resolves, color values get live swatches, and one click copies any name:value pair. Free, instant, and private: everything runs inside your DevTools.

NEW — PRO DESIGN TOKENS (optional): export the whole page's custom properties as ready-to-paste CSS, SCSS, or W3C-style design-token JSON, save palette snapshots per site, and diff the live page against your last snapshot to see exactly which variables were added, removed, or changed — perfect for catching unintended theme regressions after a deploy or dependency bump.

FREE FEATURES
• All CSS variables in scope of the selected element, grouped by source stylesheet
• Resolution chains for var() references, cycle-safe
• Color swatches for every color-valued variable
• Undefined-variable detection (referenced but never defined)
• Filter by name or value; copy name:value with one click

PRO ($2.99/mo or $19/yr)
• Export page tokens as CSS :root block, SCSS variables, or design-token JSON
• Copy to clipboard or download as a file named after the site
• Palette snapshots per site (last 5 kept per site)
• One-click diff: live page vs last snapshot — added / removed / changed values

Payments are handled by ExtensionPay (Stripe). The free tier stays free, forever.
```

## Privacy tab
- Single purpose (unchanged): Inspect the CSS custom properties (variables) that apply to elements on pages the user is actively debugging in DevTools.
- NEW permission justification to add:
  - Host permission `https://extensionpay.com/*`: "Required by the ExtensionPay payment library to check the user's Pro subscription status. No browsing data is ever sent to ExtensionPay."
- Existing `storage` justification (update if asked): "Stores the user's panel preferences, their cached subscription status, and — Pro only — palette snapshots the user explicitly saves (CSS variable names and values plus the site origin; no page content, no URLs beyond the origin)."
- Data usage: unchanged (no data collected). Payment processing happens on ExtensionPay's hosted page, outside the extension.

## Why this version will pass review
- Only ONE new permission: the narrow `https://extensionpay.com/*` host permission, with the same wording already approved on Security Headers v1.4.0 and Meeting Cost Calculator v1.2.0.
- Same vendored, auditable ExtensionPay SDK at `lib/extpay-sdk.js` as those two approved extensions.
- DevTools-only extension: no content scripts, no page injection beyond the DevTools inspectedWindow eval the free tier already used.

## Before the Pro tier can take money (one-time, ~5 min, fork browser sitting)
1. Log in at https://extensionpay.com (login id: peakpostagent@gmail.com)
2. Register a new extension with the EXACT id: `css-variables-inspector-pro`
3. Create two plans: $2.99/month and $19/year (same Stripe account PEAKPOST, already connected)
4. After the CWS update is live, paste the published extension ID into the ExtensionPay extension settings.
Until then the extension runs pure free tier (Pro buttons show the upgrade banner; the upgrade button opens a 404 — graceful).

## Submission timing
Per the spread-out rule: submit in its own sitting, not the same day as any other CWS action. ReelGrab was submitted Dec 17 and approved same-day; earliest comfortable slot for this one: on/after Dec 19 — any day works once another sitting hasn't happened that day.

---

## SUBMITTED — 2026-12-23 (sitting #3)

- Package v1.1.0 uploaded, description replaced, privacy justifications added (host permission + expanded storage), draft saved. **Status: Pending review**, auto-publish checked.
- CWS warned at the privacy step: "Due to the Host Permission, your extension may require an in-depth review which will delay publishing." Same warning as Security Headers v1.4.0, which cleared review anyway.
- **ExtensionPay registered same sitting**: permanent id `css-variables-inspector-pro`, plans $2.99/month (`pro-monthly`) + $19/year (`pro-yearly`), PEAKPOST Stripe. Money pipeline complete before approval — nothing left to wire.
- Dashboard counts at submission: CSS Variables Inspector 62 · ReelGrab 5 (live 6 days) · Security Headers 210 (weekly-users column).
