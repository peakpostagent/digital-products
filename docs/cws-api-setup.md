# Chrome Web Store API — kill the sign-in problem for good (2026-12-31)

Google expires the automation browser's session every few days and blocks new
sign-ins there ("browser not secure"). That can't be patched. What CAN be done:
the official **Chrome Web Store Publish API** uploads packages, submits for
review, and checks item status with a stored token — no browser, no session,
no sign-in, ever. The dashboard is then only needed for listing copy and
graphics edits (rare), where a lingering signed-in window usually survives.

## Your one-time setup (~15 min, in your own normal browser)

1. Go to https://console.cloud.google.com/ and sign in as
   **hello@kindlingandhammer.com** (the CWS publisher account — must be this one).
2. Create a project (name: `cws-publisher`).
3. In "APIs & Services → Library", search **Chrome Web Store API** and click Enable.
4. In "APIs & Services → OAuth consent screen": User type **External**, app name
   `cws-publisher`, your email for the contact fields, Save. Under "Audience",
   add **hello@kindlingandhammer.com** as a test user (stays in Testing mode —
   fine for personal use; token refresh works indefinitely for test users on
   desktop-app clients).
5. In "APIs & Services → Credentials": Create Credentials → **OAuth client ID**
   → Application type **Desktop app**, name `cws-cli`. Copy the **Client ID**
   and **Client secret**.
6. Add both to `C:\Users\colet\.env`:
   ```
   CWS_CLIENT_ID=<the client id>
   CWS_CLIENT_SECRET=<the client secret>
   ```
7. Tell Claude "CWS API keys are in". Claude then runs the one-time token
   script, which prints a Google URL — open it, approve with
   hello@kindlingandhammer.com, and paste the code shown back into the
   terminal prompt. The refresh token lands in `.env` as `CWS_REFRESH_TOKEN`
   and never expires in normal use.

## What Claude gets from it (tools/cws-publish/)

- `node tools/cws-publish/publish.mjs upload <zip> <itemId>` — upload a new package
- `node tools/cws-publish/publish.mjs submit <itemId>` — submit/publish the draft
- `node tools/cws-publish/publish.mjs status <itemId>` — review state via API

Every version bump across all 21 items becomes a 10-second API call instead of
a dashboard sitting. New-item creation, listing text, and graphics still need
the dashboard (the API can't set those) — roughly one sitting per new launch
instead of one per update.

## Item IDs (for reference)

PeakRec `cionlkdpmnjnmeahieoeiohcepilninb` · ReelGrab `nhhemcicjnjcmifiojfmbhiaonnmjfnd`
· Security Headers `oahaipcejmlamohcchffgpcnfbidaklj` · CSS Variables Inspector
`imgnnkjbloefaenecpfhhalpinmmoemg` — full list via `cws_pull_items`.
