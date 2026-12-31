# Chrome Web Store API — browserless publishing (LIVE as of 2026-12-31)

Uploads, review submissions, status checks and stats go through Google's official
API with a stored token. No browser, no session to expire, no sign-ins.

## What's set up (done 2026-12-31, nothing left to do)

- Google Cloud project **cws-publisher** (`cws-publisher-519418`) under the
  kindlingandhammer.com organization, Chrome Web Store API enabled.
- OAuth app **cws-publisher**, audience **Internal** (Workspace-only). Internal
  apps need no Google verification and their refresh tokens do not expire —
  this is what finally kills the recurring sign-in problem.
- Desktop OAuth client **cws-cli**; `CWS_CLIENT_ID`, `CWS_CLIENT_SECRET` and
  `CWS_REFRESH_TOKEN` live in `C:\Users\colet\.env`.
- Consent granted once by hello@kindlingandhammer.com (scope: Chrome Web Store
  only). Verified working: `status` returned live data for all items.

### Why not a service account
The original plan. Created `cws-publisher@cws-publisher-519418.iam.gserviceaccount.com`
and registered it on the CWS dashboard Settings page (it can stay; it's harmless
and ready if ever needed), but the org enforces a policy that blocks
service-account key creation. That policy is a good security default and was
left untouched. The Internal-OAuth route gives the same result.

## Commands (from the repo root)

- `node tools/cws-publish/publish.mjs status` — review state for every item in `items.json`
- `node tools/cws-publish/publish.mjs stats` — last 7 days of users/installs/impressions + rating
- `node tools/cws-publish/publish.mjs upload <item> <zip>` — upload a new version as a draft
- `node tools/cws-publish/publish.mjs submit <item>` — send the draft to review (live once approved)
- `node tools/cws-publish/publish.mjs get-token` — one-time consent flow (only needed again if the token is revoked)

`<item>` is a short name from `tools/cws-publish/items.json` (all 21 items are
listed) or a 32-letter ID.

## Still needs the dashboard (fork browser, occasional sign-in)

- Creating a new extension (first upload of a new item)
- Listing text, screenshots, privacy answers
- Reading a rejection's reason (the API only says the state; the "why" — e.g.
  the Red Nickel citation — is on the item's Status tab and in email)

## If a call starts failing with 401/invalid_grant

The refresh token was revoked (password change can do this, or an admin
removing the grant). Fix: `node tools/cws-publish/publish.mjs get-token`
and approve once in a browser signed in as hello@kindlingandhammer.com.
