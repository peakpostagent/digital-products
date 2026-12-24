# Marketing overhaul — recent extensions (2026-12-24)

Goal (user directive): make every listing's value **as clear and obvious as
possible** — the PeakRec standard: lead with what you get and what it costs
(usually: free), concrete numbers instead of adjectives, the whole pitch in
the first three lines before "Read more".

Summary = manifest `description`, so a summary change needs a version bump +
package re-upload (full review). Detailed description changes are
dashboard-only.

| Extension | Change | Vehicle | When |
|---|---|---|---|
| Chat Archive for Claude | summary + description | v1.0.1 package | next sitting after PeakRec |
| Usage Meter for Claude Code | summary + description | v1.0.1 package | same sitting |
| ReelGrab | summary + description tweak | fold into queued v1.0.1 | when v1.0.1 ships |
| Security Headers | description opening only | dashboard edit | after v1.4.0 review clears |
| CSS Variables Inspector | description opening only | dashboard edit | after v1.1.0 review clears |

**Do not touch an item whose review is pending** — editing restarts the queue.

---

## Chat Archive & Search for Claude

Summary — old (126):
`Save claude.ai chats to a local, searchable archive. Data never leaves your browser. Not affiliated with or endorsed by Anthropic.`

Summary — new (129):
`Finally search your Claude chats. One click saves any conversation to a private local archive. Free, no account, no cloud. Unofficial.`
(If over limit on recount, drop "Unofficial." — the disclaimer also sits in the description; verify before upload.)

Description opening — new (replaces the first two paragraphs):
```
Finally, search for your Claude chats.

One click saves the conversation you're reading into a private archive on
your computer — then find anything again in seconds with full-text search.
Free. No account, no cloud, no subscription. (Not affiliated with Anthropic.)
```
Rest of the description stays; move the "October 2026 wave" paragraph to the
bottom or delete it (insider context, not customer value).

## Usage Meter for Claude Code

Summary — old (126):
`Session + weekly Claude usage limits on your toolbar badge (covers Claude Code CLI). Not affiliated with or endorsed by Anthropic.`

Summary — new (~130):
`Your Claude usage % on the toolbar, before the lockout. Session + weekly limits, synced from your own usage page. Free. Unofficial.`

Description opening — new:
```
See the lockout coming.

Claude Code has no usage bar — the first warning is usually the lockout
itself. This puts your real usage percentage on your toolbar, color-coded,
synced from your own claude.ai usage page. Free, local-only, no account.
(Not affiliated with Anthropic.)
```

## ReelGrab (fold into queued v1.0.1)

Summary — old (129):
`Save videos, reels & photos from your instagram.com feed in one click. Generous free tier. Not affiliated with Instagram or Meta.`

Summary — new (~131):
`One-click saves on instagram.com — unlimited and free. Bulk "save all" 25/day free, $12/yr unlimited. Not affiliated with Meta.`
("Generous free tier" → the actual numbers. Concrete beats adjectives.)

Description: opening is already strong; just make line 1 concrete:
`Unlimited one-click saves, free — and the price of everything else is printed right here on the listing.`

## Security Headers (dashboard edit, after v1.4.0 clears)

Description opening — new:
```
Grade your site's security headers in one click — free.

Instant A+ to F letter grade, what each missing header lets attackers do,
and ready-to-paste fixes for Nginx, Apache, Express, and Cloudflare.
Scanning is free and unlimited. Pro ($2.99/mo or $19/yr) adds scheduled
monitoring, change alerts, and reports.
```

## CSS Variables Inspector (dashboard edit, after v1.1.0 clears)

Description opening — new:
```
See every CSS variable on any page — and where its value really comes from.

Free: live inspection in DevTools with resolution chains and color swatches.
Pro ($2.99/mo or $19/yr): one-click design-token export (CSS, SCSS, JSON),
palette snapshots per site, and before/after diffs that catch theme
regressions.
```

---

## Rollout log
- (pending) —
