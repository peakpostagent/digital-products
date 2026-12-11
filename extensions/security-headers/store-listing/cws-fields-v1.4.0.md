# Security Headers v1.4.0 — CWS submission fields (update to existing listing)

This is an UPDATE to the live listing (237 users). Only the fields below change; everything else stays as-is.

## Package tab
- Upload new package: `C:\Users\colet\Documents\Digital Product\Wokring Ideas\extensions\security-headers\security-headers-v1.4.0.zip`

## Store listing tab
- Description — REPLACE the first paragraph block with:

```
Check any site's security headers in one click — get a letter grade, severity-ranked issues, copy-paste fix snippets for Nginx/Apache/Express/Cloudflare, batch scanning, and site comparison. Free, fast, and private: all scanning happens in your browser.

NEW — PRO MONITORING (optional): put your sites on a watchlist and the extension re-scans them on a schedule (6/12/24h), alerts you the moment a security header is added, removed, or changed or a grade drops, and exports a client-ready HTML report of your whole watchlist. Built for consultants, agencies, and anyone who ships: a CSP or HSTS header silently disappearing in a deploy is exactly the kind of regression nobody notices until it matters.

FREE FEATURES
• Letter grade (A+ to F) with weighted, severity-aware scoring
• 12+ headers analyzed: CSP, HSTS, X-Frame-Options, COOP/COEP/CORP, Referrer-Policy, Permissions-Policy and more
• What each missing header exposes you to, with real-world breach context
• Copy-paste fix snippets for Nginx, Apache, Express, and Cloudflare
• Batch scan a list of URLs; compare two sites side by side
• Shareable report card image

PRO ($2.99/mo or $19/yr)
• Watchlist up to 20 sites with scheduled re-scans
• Desktop notifications on any header change or grade drop
• Change log — what changed, when
• One-click HTML report export for clients and audits

Payments are handled by ExtensionPay (Stripe). The free tier stays free, forever.
```

## Privacy tab
- Single purpose (unchanged): Inspect and grade HTTP security headers of websites the user chooses to scan.
- NEW permission justifications to add:
  - `alarms`: "Schedules the periodic re-scan of sites the user added to their Pro watchlist (every 6–24 hours, user-configurable)."
  - `notifications`: "Shows a desktop notification when a scheduled re-scan detects that a watched site's security headers changed or its grade dropped. Only fires for sites the user explicitly chose to watch."
  - Host permission `https://extensionpay.com/*`: "Required by the ExtensionPay payment library to check the user's Pro subscription status. No browsing data is ever sent to ExtensionPay."
- Data usage: unchanged (no data collected). Payment processing happens on ExtensionPay's hosted page, outside the extension.

## Why this version will pass review
- No new broad permissions: host access was already `<all_urls>` for the existing batch-scan feature; alarms/notifications are narrow, purpose-stated additions.
- ExtensionPay host permission matches the vendored, auditable SDK at src/lib/extpay-sdk.js (same pattern already approved for Meeting Cost Calculator v1.2.0).

## Before the Pro tier can take money (one-time, ~5 min)
1. Log in at https://extensionpay.com (account: peakpostagent@gmail.com)
2. Register a new extension with the EXACT id: `security-headers-pro`
3. Create two plans: $2.99/month and $19/year
4. After the CWS update is live, paste the published extension ID into the ExtensionPay extension settings.
Until then the extension runs pure free tier (upgrade button opens a 404 — Pro stays hidden-locked, graceful).
