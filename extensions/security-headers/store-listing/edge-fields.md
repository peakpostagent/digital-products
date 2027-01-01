# Security Headers v1.4.0 — Edge Add-ons submission field sheet (NEW listing)

Dashboard: https://partner.microsoft.com/en-us/dashboard/microsoftedge/overview
Flow: Overview → "Create new extension" → upload package → Availability → Properties → Listings → Submit.

## Package
- Upload: `C:\Users\colet\Documents\Digital Product\Wokring Ideas\extensions\security-headers\security-headers-v1.4.0.zip`
  (the exact CWS zip — Edge takes Chromium MV3 unchanged)

## Availability
- Visibility: Public
- Markets: All markets

## Properties
- Category: Developer tools
- Privacy policy URL: `https://peakpostagent.github.io/digital-products/extensions/security-headers/store-listing/privacy-policy.html`
- Website: `https://peakpostagent.github.io/digital-products/`
- Support contact: `https://github.com/peakpostagent/digital-products/issues`
- Mature content: No

## Listings (English)
- Display name: `Security Headers`
- Short description (132 max, same as CWS manifest):
```
Security headers checker with letter grade, batch scan, fix snippets — plus Pro: scheduled monitoring, change alerts, and reports.
```
- Description: use the full CWS description block from `cws-fields-v1.4.0.md` (lines 12–30).
- Store logo (300x300 required): `C:\Users\colet\Documents\Digital Product\Wokring Ideas\extensions\security-headers\store-listing\edge-logo-300.png`
- Screenshots (1280x800, Edge accepts as-is):
  - `...\store-listing\screenshots\screenshot-1.png`
  - `...\store-listing\screenshots\screenshot-2.png`
  - `...\store-listing\screenshots\screenshot-3.png`
  - `...\store-listing\screenshots\screenshot-4.png`
  (full prefix: `C:\Users\colet\Documents\Digital Product\Wokring Ideas\extensions\security-headers`)
- Search terms: security headers, CSP, HSTS, security scanner, web security

## Notes for certification (reviewer notes box)
```
All scanning happens locally in the browser. The extensionpay.com host permission
is used only by the vendored ExtensionPay SDK (src/lib/extpay-sdk.js) to check
the user's optional Pro subscription; no browsing data is sent anywhere.
```

## While in Partner Center (one-time)
Publish API → generate credentials → add to C:\Users\colet\.env:
- `EDGE_CLIENT_ID=`
- `EDGE_API_KEY=`
(The API handles every future UPDATE browserlessly; only first submissions need this dashboard.)

## Submission record
- (pending)
