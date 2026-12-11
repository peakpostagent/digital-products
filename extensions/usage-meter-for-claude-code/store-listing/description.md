# CWS Description — Usage Meter for Claude Code

Stop hitting Claude usage limits blind.

If you work in Claude Code (the CLI), there is no usage bar anywhere in sight — the first warning you get is often the lockout itself. But Claude's session and weekly limits are account-wide: the usage page on claude.ai already shows the very numbers that govern your terminal sessions. This extension puts those numbers on your toolbar.

HOW IT WORKS

1. Click the toolbar icon, then "Sync now".
2. The extension opens your own usage settings page (claude.ai/settings/usage) in a new tab.
3. Once the page renders, the extension reads the usage figures shown on it, stores them locally, and shows a small "Usage synced" toast. Close the tab whenever you like — it is never closed for you.
4. From then on the toolbar badge shows your highest limit utilization (for example "72"), color-coded: green under 60%, orange from 60–84%, red at 85% and above, and gray with "—" when there is no data or the snapshot is more than 24 hours old.

WHAT YOU GET

- Toolbar badge with your highest usage percentage, always visible
- Popup with session and weekly progress bars, reset times, and the age of the last sync
- Optional desktop notification when your limit window resets
- Built for Claude Code (CLI) users: limits are account-level, so the usage page you sync reflects your CLI usage too

PRIVACY — LOCAL ONLY

- Reads only the usage page you open, only when you open it
- Never calls any claude.ai endpoint in the background and never navigates anywhere on its own
- All data stays in your browser's local extension storage
- No analytics, no tracking, no remote code — nothing is transmitted anywhere, ever

HONEST BY DESIGN

If the usage page layout changes and the numbers cannot be read, the extension tells you exactly that and shows nothing — it never displays made-up numbers.

---

Not affiliated with or endorsed by Anthropic. "Claude" is a trademark of Anthropic, PBC; this is an independent companion tool.
