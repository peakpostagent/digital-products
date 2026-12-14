# Reddit launch posts — Claude companion extensions (2026-12-14)

Ready to post. One post per subreddit, same day is fine (different subs, different angles).

---

## Post 1 — r/ClaudeAI

**Flair:** "Built with Claude" (or "Productivity" if that flair is gone)

**Title:**
Kept losing old Claude conversations to the endless sidebar, so I built a free local archive + full-text search extension

**Body:**

Like a lot of people here, I ended up with hundreds of Claude conversations and no way to find anything — the sidebar scroll of doom, plus that stretch in October when half this sub started doing weekly manual exports "just in case."

So I built Chat Archive & Search for Claude. One click on any claude.ai conversation saves it into a private archive in your browser:

- Full-text search across every archived chat — ranked results with highlighted snippets
- Clean reader view with speaker labels
- Re-archive any time to update the saved copy
- Export any chat as Markdown, or the whole archive as one JSON file (no lock-in)
- Completely local: IndexedDB in your browser, zero network requests, no account, no cloud, no analytics

It's free. There's no catch — I wanted it to exist.

Chrome Web Store: https://chromewebstore.google.com/detail/dneekeiogacdonichcpmlhngfgbafgon

PS — if you live in Claude Code (the CLI), I also made a second tiny tool: Usage Meter for Claude Code. It puts your session + weekly limit percentages on the toolbar as a color-coded badge (green/orange/red), synced from your own claude.ai usage page when you click "Sync now." The limits are account-wide, so the badge covers your CLI usage too — no more surprise lockouts mid-task: https://chromewebstore.google.com/detail/pijolpllogbbdopoehgkkneaobbdamcf

Not affiliated with or endorsed by Anthropic — just an independent tool that works with the site. Claude's DOM changes often; if something breaks, comment here and I'll ship a fix fast.

---

## Post 2 — r/chrome_extensions

**Flair:** Self Promotion (or Showcase)

**Title:**
Shipped two companion extensions for Claude users — a local chat archive with full-text search, and a usage-limit toolbar badge

**Body:**

Launched both this week after watching two clear pain points go unsolved: Claude users manually exporting chats every week because there's no search over old conversations, and Claude Code (CLI) users getting surprise-locked because the CLI shows no usage bar at all.

**Chat Archive & Search for Claude** — one-click archiving of the conversation you're viewing into IndexedDB, full-text search with ranked + highlighted results, Markdown/JSON export, delete anytime. Zero network requests; the only permission is `storage` plus claude.ai host access for the content script.
https://chromewebstore.google.com/detail/dneekeiogacdonichcpmlhngfgbafgon

**Usage Meter for Claude Code** — reads the usage percentages your own claude.ai settings page already shows (only when you open it — strictly passive), stores them locally, and paints your highest utilization on the toolbar badge, color-coded. Optional one-shot notification when your limit window resets. If the page layout changes and numbers can't be read, it says so instead of showing stale/made-up values.
https://chromewebstore.google.com/detail/pijolpllogbbdopoehgkkneaobbdamcf

Build notes, since this sub appreciates them:

- MV3, vanilla JS, no frameworks, no bundler. Service worker owns the IndexedDB; popup/archive pages talk to it via messages.
- claude.ai ships breaking DOM changes every couple of months, so all scraping selectors live in one layered-fallback object (data-testid → render-count attributes → class heuristics → generic trunk walk), and the capture is click-only so nothing runs in the background.
- Trademark hygiene: trailing "for Claude" naming, affiliation disclaimer in the summary, description, and store listing — Anthropic enforces its mark (they forced a 60k-star project to rename in January).
- Both free, no monetization yet — audience first.

Feedback and roasts welcome, especially on the search ranking.

---

## Posting notes

- Account: needs the user's Reddit account (neither automation browser is signed in as of drafting).
- r/ClaudeAI: check current flair list before posting; avoid posting both products as separate posts there (PS-mention keeps it to one slot).
- r/chrome_extensions: explicitly allows dev self-promo with flair.
- Reply to every comment in the first 24h; breakage reports = same-day fix + reply.
