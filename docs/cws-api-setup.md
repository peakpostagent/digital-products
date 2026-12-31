# Chrome Web Store API setup

Uploads, review submissions, status checks and stats go through Google's official
API, using a service account (a robot login). That needs no browser sign-in.

Updated 2026-12-31: replaces the earlier OAuth "Testing mode" plan. Google expires
those logins after 7 days, so the sign-in problem would have come back.

## Your one-time setup (in your normal browser)

Sign in as **hello@kindlingandhammer.com** throughout.

1. Turn on 2-Step Verification at https://myaccount.google.com/security if it is
   off. Google requires it for publishing.
2. Open https://console.cloud.google.com/projectcreate and create a project named
   `cws-publisher`. Accept Google Cloud's terms if asked.
3. Open https://console.cloud.google.com/apis/library/chromewebstore.googleapis.com,
   check that `cws-publisher` is selected at the top, and click **Enable**.
4. Open https://console.cloud.google.com/iam-admin/serviceaccounts and click
   **Create service account**. Name it `cws-publisher`, click **Create and
   continue**, skip the optional role steps, and click **Done**.
5. Copy the service account's email address (it ends in `.iam.gserviceaccount.com`).
   Open the Chrome Web Store Developer Dashboard, go to **Account**, and add that
   email as the service account. A publisher can have only one.
6. Back in Google Cloud, click the service account, then **Keys > Add key > Create
   new key > JSON > Create**. A file downloads.
7. Move that file to `C:\Users\colet\.secrets\` and rename it to
   `cws-service-account.json`.

Treat the key file like a password: never paste it in chat, email it, or put it in
this project folder.

**If step 6 says key creation is disabled:** Google blocks keys by default on some
newer Workspace accounts. Stop there and tell Claude, rather than changing the policy.

## Commands

- `node tools/cws-publish/publish.mjs status` shows review state for every item in `items.json`
- `node tools/cws-publish/publish.mjs stats` shows the last 7 days of users, installs and impressions, plus rating
- `node tools/cws-publish/publish.mjs upload <item> <zip>` uploads a new version as a draft
- `node tools/cws-publish/publish.mjs submit <item>` sends the draft to review; it goes live once approved

`<item>` is a short name from `tools/cws-publish/items.json` or a 32-letter ID.
Only six items are listed so far; add the rest from the next `cws_pull_items` run.

## Still needs the dashboard

- Creating a new extension
- Listing text, screenshots and privacy answers (Google's API docs do not mention them)
- Reading why something was rejected (the API only says `REJECTED`)
