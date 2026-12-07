# GEO Audit — llms.txt, AI Crawler Access & AI-Search Readiness

**Can ChatGPT, Perplexity, and Claude actually see your site?** Traffic is shifting from blue links to AI answers. If AI crawlers can't reach or read your pages, your site is invisible in ChatGPT Search, Perplexity, Claude, and Gemini answers — no matter how good your classic SEO is.

This Actor runs a complete **GEO (Generative Engine Optimization) / AEO (Answer Engine Optimization) technical audit** on any URL and returns an A–F grade with a prioritized fix list.

## What it checks

### 1. AI crawler access matrix (robots.txt)
Parses robots.txt per RFC 9309 and evaluates access for **16 AI crawlers**, classified by what blocking them actually costs you:

| Role | Bots | If blocked |
|---|---|---|
| **AI search indexing** | GPTBot, OAI-SearchBot, ClaudeBot, Claude-SearchBot, PerplexityBot, DuckAssistBot, Amazonbot | Your site cannot appear in AI search answers |
| **Live assistant fetchers** | ChatGPT-User, Claude-User, Perplexity-User, MistralAI-User | Assistants can't read your page even when a user asks directly |
| **Training-data only** | Google-Extended, Applebot-Extended, Bytespider, CCBot, Meta-ExternalAgent | No visibility impact — blocking these is a legitimate choice (reported as info, not penalized) |

### 2. CDN / WAF-level AI blocking (the check robots.txt can't show)
Many sites block AI bots at the firewall — e.g. Cloudflare's one-click "Block AI bots" — often **without the owner realizing it**. The Actor fetches your page twice, once with a browser user-agent and once with a GPTBot user-agent, and compares status codes. A 200 for browsers and 403 for GPTBot means you're invisible to AI search regardless of what robots.txt says.

### 3. llms.txt / llms-full.txt
Checks for the emerging [llms.txt standard](https://llmstxt.org/) — a markdown index of your key pages for LLMs — with SPA-fake-200 detection (an index.html served at /llms.txt doesn't count).

### 4. Content extractability without JavaScript
AI crawlers **do not execute JavaScript**. This Actor reads your raw HTML exactly like they do and measures how many words of real content are extractable. A React/Next/Vue shell that renders everything client-side scores poorly — because to GPTBot, that page is blank.

### 5. Structured data
Extracts all JSON-LD `@type`s and flags whether you have the answer-friendly types engines quote most: `FAQPage`, `Article`, `HowTo`, `Organization`, `Product`.

### 6. E-E-A-T and content signals
Title, meta description, canonical, published/modified dates, author markup, heading hierarchy (H1/H2), semantic tags, sitemap presence.

## Output

One JSON row per URL:

```json
{
  "url": "https://example.com",
  "grade": "C",
  "score": 60,
  "aiCrawlerAccess": {
    "searchBotsAllowed": 5,
    "searchBotsTotal": 7,
    "bots": [
      { "bot": "GPTBot", "operator": "OpenAI", "role": "search", "allowed": false, "explicitlyNamed": true },
      { "bot": "PerplexityBot", "operator": "Perplexity", "role": "search", "allowed": true, "explicitlyNamed": false }
    ]
  },
  "uaBlockTest": { "browserStatus": 200, "gptBotStatus": 403, "cdnBlocksAiBots": true },
  "llmsTxt": { "present": false, "fullPresent": false },
  "contentExtractability": { "wordsWithoutJs": 42, "looksLikeJsShell": true, "h1Count": 1, "h2Count": 0 },
  "structuredData": { "jsonLdTypes": ["Organization"], "hasAnswerFriendlySchema": true },
  "recommendations": [
    { "priority": "high", "issue": "CDN/WAF blocks AI crawlers by user-agent (browser got 200, GPTBot UA got 403)", "fix": "A firewall rule is rejecting AI crawlers regardless of robots.txt..." }
  ]
}
```

## Use cases

- **Agencies & consultants**: run the audit across a client list and sell GEO remediation — this is the fastest-growing service line in SEO right now.
- **Site owners**: find out in 30 seconds whether that Cloudflare toggle or an old robots.txt rule is silently removing you from AI search.
- **Lead generation**: audit a prospect list, filter for `cdnBlocksAiBots = true` or `looksLikeJsShell = true`, and reach out with a concrete, verifiable problem.
- **Monitoring**: schedule weekly runs and alert when a deploy breaks AI crawler access.

## Pricing

Pay per event: you're charged a small fee per URL successfully audited. Failed fetches are not charged.

## FAQ

**Why would I be invisible to ChatGPT but fine on Google?**
Because AI crawlers are different user-agents with different rules. A robots.txt written years ago, a CDN bot-protection preset, or client-side rendering can block AI crawlers while Googlebot (which executes JS and is always allowlisted) sails through.

**Does blocking GPTBot stop my content being in ChatGPT?**
Blocking GPTBot/OAI-SearchBot removes you from ChatGPT Search results and its browsing index. Blocking training-only bots (CCBot, Google-Extended, etc.) does **not** affect search visibility — this Actor distinguishes the two instead of scaring you about both.

**Does it render JavaScript?**
Deliberately not — that's the point. It sees your site exactly as AI crawlers do: raw HTML only.
