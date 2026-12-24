# PeakRec Pro — one-time Cloudflare setup (user walkthrough)

Why Cloudflare and not Vercel: share links serve video. R2 has **zero
bandwidth (egress) fees** — on Vercel the same traffic would cost ~$0.15/GB
and eat the whole margin. With R2, a paying user costs us ~$0.03/month.

What you do once (~10 minutes). Everything after this is Claude's job
(Worker code, upload API, playback page, wiring into the extension).

## 1. Create the account
Go to https://dash.cloudflare.com/sign-up — sign up with
hello@kindlingandhammer.com. Free plan is fine to start.

## 2. Turn on R2
In the left sidebar click **R2 Object Storage** → **Get started** /
**Purchase R2** (it asks for a card but has a permanent free tier:
10 GB storage + 1M writes/month free; we stay inside it until real
customer volume exists).

## 3. Create the bucket
R2 → **Create bucket** → name exactly:
```
peakrec-shares
```
Location: automatic. Leave everything else default.

## 4. Make an API token
R2 → **Manage R2 API Tokens** → **Create API Token**
- Name: `peakrec-pro`
- Permissions: **Object Read & Write**, scoped to the `peakrec-shares` bucket
- TTL: forever
Click create, then copy the three values it shows.

## 5. Add to .env
Open `C:\Users\colet\.env` and add (replace the placeholders with the values
from step 4; Account ID is shown on the R2 overview page's right side):
```
CLOUDFLARE_ACCOUNT_ID=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET=peakrec-shares
```

Then tell Claude "cloudflare is set up" — the Pro build takes it from there.

## What Claude builds once the keys exist (no further user action)
1. Cloudflare Worker: signed upload URLs (gated by ExtensionPay license
   check), playback page (`share/<id>`), link expiry + password, delete.
2. Extension v1.1.0: "Copy share link" button in the library (Pro-gated via
   vendored ExtPay, same pattern as Security Headers Pro), new host
   permission + updated privacy disclosures (see the Pre-Pro reminder in
   `extensions/screen-recorder/store-listing/cws-fields.md`).
3. Storage caps: 10 GB and ~25 active links per user — the conversion levers
   live here, server-side, never in the free local features.

## Money pipeline (ExtensionPay) — done separately in the browser
- ID: `peakrec-screen-recorder`
- Plans: **$4.99/month**, **$19/year**, **$39 lifetime (one-time)**
- Registered on the PEAKPOST Stripe account like the other four.
