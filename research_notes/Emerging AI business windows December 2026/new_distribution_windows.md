# New Distribution Channels and Platform Windows (Feb–Dec 2026)

Research date: 2026-12-01. Scope: young channels where early sellers still get outsized organic reach/placement as of Dec 2026, for a solo operator whose delivery/ops are agent-run (scraping APIs, report generation, social-publishing APIs, image gen, Vercel hosting). Headline up front: **most of the loudly-hyped "new" channels (MCP directories, GPT/agent app stores, x402 agent payments, AI-content licensing) are either already listing-saturated or demand-starved as of Q4 2026.** The genuinely open windows are narrower than the hype: AI-answer-engine citation optimization (demand confirmed, playbook partially validated), the Claude Marketplace self-serve portal (opened Sept 25, 2026, ~2,000 listings), Stripe's agentic-commerce directory (manual email submission = early), and ACP product-feed discovery in ChatGPT (post-Instant-Checkout pivot). Details and evidence quality per question below.

## KQ1: Agent-economy channels — MCP registries/marketplaces and Apify x402 agentic payments

### Takeaway
MCP *listing* is already saturated (60k–134k servers across registries, no gold rush left in raw listings) and no registry publishes evidence it sends real usage; x402 agent-buyer demand did not materialize — ~$1M/30 days across the entire protocol (Oct 2026) despite Apify putting ~20,000 paid Actors on it. The under-supplied sliver is *monetizable, reviewed* listings in the few channels that take payment or gate on quality (Stripe directory, AWS Marketplace AI agents category, Claude Connectors Directory) — but demand evidence there is thin too.

### Cited Findings
**Registry/listing density (saturation evidence):**
- The official MCP Registry (registry.modelcontextprotocol.io) listed 60,000+ servers as of Nov 15, 2026; free, ownership verified via GitHub or DNS; it removes only malware/spam/broken entries — [Metorial comparison](https://metorial.com/for-ai-crawlers/best-mcp-registries-and-marketplaces); [RoxyAPI guide](https://roxyapi.com/blogs/mcp-registries-where-to-list-your-server-2026) (attribution between these two pages uncertain; both are third-party blogs)
- Glama listed 96,198 servers on Oct 4, 2026 per a third-party check; Glama's own page showed 133,943 servers updated Dec 1, 2026 — [Glama](https://glama.ai/mcp/servers); [DesignRevision comparison](https://designrevision.com/blog/best-mcp-marketplaces-and-registries)
- MCP Market: 54,513 servers (Nov 15, 2026); mcp.so: 17,000–19,000+; PulseMCP: ~7,000 hand-curated; GitHub's registry: 790 (Nov 15, 2026); Smithery: 3,000+ verified listings mid-2026 — [Metorial](https://metorial.com/for-ai-crawlers/best-mcp-registries-and-marketplaces); [TrueFoundry](https://www.truefoundry.com/blog/best-mcp-registries); [AgentSkillsMarketplace](https://agentskillsmarketplace.dev/mcp-marketplace/)
- Smithery's hosted proxy shut down Oct 31, 2026; it now operates as a directory only — [eSEOspace, Nov 2/16 2026](https://eseospace.com/blog/where-to-sell-or-list-your-mcp-server/)
- No source found publishes install/usage statistics for any MCP registry; one comparison explicitly notes a listing means someone submitted or indexed it, not that anyone used it — [Metorial](https://metorial.com/for-ai-crawlers/best-mcp-registries-and-marketplaces)
- The official registry is "intended to be consumed primarily by downstream aggregators" — publish once there and aggregator directories pick it up — [eSEOspace](https://eseospace.com/blog/where-to-sell-or-list-your-mcp-server/)

**Which channels take payment / entry requirements (as checked Nov 2, 2026 by eSEOspace):**
- Apify Store: paid (pay-per-event / pay-per-usage), Apify keeps 20%, KYC for some payout options — [eSEOspace](https://eseospace.com/blog/where-to-sell-or-list-your-mcp-server/)
- AWS Marketplace "AI agents and tools" category (launched Jul 16, 2025): paid, seller registration, positioned for B2B sales to companies already buying through AWS — [eSEOspace](https://eseospace.com/blog/where-to-sell-or-list-your-mcp-server/)
- Stripe Directory: paid (payments go to your Stripe balance); entry = email Stripe with account details, an llms.txt link, and example prompts — a manual, low-volume submission process, which itself signals the channel is early — [eSEOspace](https://eseospace.com/blog/where-to-sell-or-list-your-mcp-server/)
- x402 Bazaar: discovery server for paid x402 resources (not a payment processor) — [eSEOspace](https://eseospace.com/blog/where-to-sell-or-list-your-mcp-server/)
- Claude Connectors Directory: free to users, no payments; requires a paid Claude plan to submit, OAuth 2.0 for authenticated services, tool annotations, privacy policy, docs, test account; submissions scanned then listed as Community or escalated to Verified review; no longer accepts MCPB bundles — [eSEOspace](https://eseospace.com/blog/where-to-sell-or-list-your-mcp-server/)
- ChatGPT plugins directory: physical goods only; digital products/services not allowed — [eSEOspace](https://eseospace.com/blog/where-to-sell-or-list-your-mcp-server/)

**x402 / agentic payments (did agent buyers materialize? No):**
- Apify CEO Jan Curn (talk, Oct 2026): public dashboards showed x402 carried ~$1M in payments over the prior 30 days protocol-wide; Stripe's MPP managed ~$1,500 in the same window — [AI Engineer talk](https://ai.engineer/talks/h6mi88VrPtQ-x402-isnt-good-yet); [IAM Insights recap](https://insights.bostonidentity.com/research/ai-engineer-worlds-fair-2026-10-18-ai-agents-still-won); [BigGo Finance](https://finance.biggo.com/news/63f41820354173bb)
- Apify made ~20,000 Pay-Per-Event Actors callable via x402 (with Coinbase), raising the protocol's tool catalog from ~2,000 to 20,000+ — [TestingCatalog](https://www.testingcatalog.com/apify-lets-ai-agents-pay-via-coinbase-x402-for-web-tools/); [daily.dev recap](https://daily.dev/posts/why-ai-agents-still-won-t-pay-for-anything-jan-curn-apify-1hvlywydn)
- One Apify x402 endpoint listing showed 30-day volume of $202.30 (on-chain, described as a conservative undercount; single endpoint, coverage unclear) — [x402-list.com](https://x402-list.com/services/apify-agentic-endpoint-agi)
- Curn's own read: low x402 volume reflects demand, not supply — agents (via their operators) do pay vendors millions per month, but through fixed accounts and API keys — [startuphub.ai recap](https://www.startuphub.ai/ai-news/artificial-intelligence/2026/why-ai-agents-still-won-t-pay-for-anything)

### Inferences
- The MCP "listing land grab" is over: with 60k–134k entries and free submission, a new listing buys no discoverability by itself. This is the Chrome Web Store pattern repeating, one year compressed.
- Supply of *paid-and-reviewed* agent tools is still thin (Stripe's email-me submission flow, Apify's 20k x402 Actors earning ~hundreds of dollars), but that's because buyer demand hasn't arrived — thin supply without demand is not a window, it's a waiting room. The honest play for the user: keep MCP endpoints listed (free, one server.json feeds aggregators) as a cheap option on future demand, not as a revenue channel for 2027 Q1.
- Apify's own CEO publicly saying "agents still won't pay" (Oct 2026) is a strong, against-interest signal — vendor-marketing risk here is low because the claim runs against Apify's book.

### Gaps
- No registry publishes per-listing install or invocation data, so "which ones send real usage" is unanswerable from public sources; nothing found Sept–Dec 2026 measuring referral traffic from any MCP directory.
- Apify-specific x402 revenue totals (vs. protocol-wide) not published anywhere found.
- No data on how many Stripe Directory or AWS AI-agents listings exist (i.e., exact seller density in the paid channels).

## KQ2: Content-to-AI licensing — Cloudflare Pay-Per-Crawl/Pay-Per-Use, TollBit, and peers: are small publishers getting paid as of Q4 2026?

### Takeaway
Mostly no. The rails exist and are free/cheap to join, but as of the most recent third-party synthesis (Prebid LLM Taskforce, Nov 2, 2026) **no confirmed payout figures to small publishers exist**; the only network-level number is TollBit's own CEO saying ~20% of its ~7,000 publisher sites had earned anything (April 2026) — meaning ~80% had earned $0. Big money flows only through direct deals to giant publishers.

### Cited Findings
- Cloudflare Pay Per Crawl: still in closed beta as of Nov 2026; minimum $0.001 per successful (HTTP 200) retrieval; Cloudflare is merchant of record, bills the AI company, pays the publisher, and does not publish its share; a cached page is paid for once; Cloudflare has not named which crawlers pay — [Prebid LLM Taskforce field guide, Nov 2, 2026](https://prebid.org/getting-paid-in-the-ai-era-a-field-guide-to-the-new-monetization-models/); [Blankspace comparison](https://blankspace.so/blog/tollbit-vs-cloudflare-pay-per-crawl-vs-ad-injection/)
- Cloudflare Pay Per Use (pays for content that appears in or grounds an AI product, not per fetch): in beta since Sept 30, 2026; pilots include Ceramic.ai and You.com — [Prebid field guide](https://prebid.org/getting-paid-in-the-ai-era-a-field-guide-to-the-new-monetization-models/); [AuthorityTech](https://authoritytech.io/curated/pay-per-crawl-ai-pricing-brand-visibility-4-platforms-2026)
- TollBit: publishers set rates per 1,000 pages (examples $1–$5) against Summarization and Full Display licenses; TollBit takes no share of the rate, charges the buyer a fee on top; free to publishers — [Prebid field guide](https://prebid.org/getting-paid-in-the-ai-era-a-field-guide-to-the-new-monetization-models/); [Origin Data Partners review](https://origindatapartners.com/guides/tollbit-review)
- TollBit earnings reach: per Digiday (April 2026), citing TollBit's CEO, nearly 20% of its network of ~7,000 publisher sites had made money from the AI bot paywall — vendor-sourced, not independently measured — [Origin Data Partners review](https://origindatapartners.com/guides/tollbit-review)
- Perplexity Comet Plus: $5/month subscription; per Axios, publishers receive 80%, Perplexity 20%, initial pool $42.5M (a pool, not a record of payouts) — [Prebid field guide](https://prebid.org/getting-paid-in-the-ai-era-a-field-guide-to-the-new-monetization-models/)
- ProRata: 50% revenue share to content partners; Google: invite-only pilot; Microsoft Publisher Content Marketplace: pilot still testing pricing as of Feb 2026; Dappier RAG Marketplace: publisher sets price per query; FORA: open protocol, proof-of-concept stage — [Prebid field guide](https://prebid.org/getting-paid-in-the-ai-era-a-field-guide-to-the-new-monetization-models/)
- Direct deals (giants only): Dotdash Meredith ≥$16M/yr from OpenAI; News Corp–Meta reportedly up to $50M/yr and a reported OpenAI deal >$250M over 5 years; NYT–Amazon reportedly ≥$20M/yr — [Prebid field guide](https://prebid.org/getting-paid-in-the-ai-era-a-field-guide-to-the-new-monetization-models/)
- The Prebid authors confirm no actual payout dollar figures to ordinary publishers are public as of Nov 2, 2026 — [Prebid field guide](https://prebid.org/getting-paid-in-the-ai-era-a-field-guide-to-the-new-monetization-models/)
- Conflicting pricing claims flagged: one source gives Cloudflare's per-fetch range as $0.0005–$0.05 and another estimates Cloudflare's cut at ~30%; neither is published by Cloudflare — [Digital Applied](https://www.digitalapplied.com/blog/ai-crawl-economics-pay-per-crawl-referral-data-2026); [nohacks.co](https://nohacks.co/blog/websites-get-paid-for-ai-use-who-sets-the-price)

### Inferences
- Unit economics kill this for small sites even if beta gates open: at the $0.001/page floor, 100,000 paid crawls = $100, and a cached page pays once. For a solo operator's new programmatic-SEO site, licensing revenue would be a rounding error vs. the referral/citation value of being crawled.
- Rational posture for the user's planned pSEO sites: leave AI crawlers ON (free ingestion = citation visibility, see KQ3), do not paywall via TollBit/PPC — the opposite of what the licensing vendors market. Revisit only if Cloudflare Pay Per Use (the grounding-based model) exits beta with published small-publisher rates.
- This channel fails the brief's test: it exists, but early small sellers are demonstrably NOT getting outsized payment.

### Gaps
- No TollBit Q3/Q4 2026 transparency report or per-publisher earnings data found (searched; nothing indexed).
- Cloudflare has never published its revenue share, the paying-crawler list, or beta payout totals.
- The Adweek/Digiday 20%-of-7,000 figure could not be checked against the original article.

## KQ3: AI-answer-engine visibility — what gets cited, and is there a validated early-mover playbook?

### Takeaway
This is the most genuinely open window found: AI referrals are small in volume (~39x less than organic in one benchmark) but convert better in most studies (1.2x–5x), and the *fake* playbook (llms.txt, JSON-LD schema) has been empirically debunked while the *real* playbook (citations, quotes, statistics, answer-first chunked structure) has benchmark support — meaning most competitors are still optimizing the wrong things, which is itself the early-mover edge. No study yet ties the playbook to sales end-to-end.

### Cited Findings
**Traffic/conversion evidence (mostly measured Jan–Oct 2026):**
- Similarweb: AI referrals converted ~11.4% vs ~5.3% for organic — [compilation](https://blog.mean.ceo/ai-search-referral-traffic-statistics/)
- SEO Works benchmark (63 sites): AI 7.18% vs organic 6.08%, but AI sent ~39x less traffic and converted worse than organic on 23 of 63 sites — [SEO Works](https://www.seoworks.co.uk/downloads/ai-referral-traffic-benchmark/)
- Opollo B2B benchmark (312 B2B tech firms): 14.2% AI-referral conversion vs 2.8% Google organic (~5x) — [via aeoboost](https://aeoboost.app/blog/ai-search-traffic-conversion-rate-2026)
- Shero Commerce (96M sessions): median lift ~25% (1.27% vs 1.09%) — the most conservative large-N figure — [via seresa.io](https://seresa.io/blog/server-side-tracking/ai-search-traffic-converts-4-4x-better-but-only-if-you-can-track-it)
- Adobe retail data: AI-referred retail conversion went from 38% worse than other traffic (Mar 2025) to 42% better (Mar 2026) — an inflection inside the window — [compilation](https://blog.mean.ceo/ai-search-referral-traffic-statistics/)
- Methodology caution from a peer-reviewed within-site fixed-effects study: median ChatGPT observation per site/device/week had zero transactions — small-sample noise inflates headline multipliers — [CiteLadder roundup](https://citeladder.com/blog/ai-referral-traffic-statistics-2026)

**Debunked tactics (the strongest third-party-measured results in this whole research task):**
- SE Ranking (~300,000 domains): no statistical or ML-model link between having llms.txt and AI citation frequency; the model predicted citations more accurately with the llms.txt variable removed; adoption 10.13% of domains — [SE Ranking study](https://seranking.com/blog/llms-txt/)
- Ahrefs (Jun 15, 2026; 137,000 domains): ~28% published llms.txt; 97% of published files received zero requests in May 2026; of files that were read, AI retrieval bots were 1.1% of requests — [via Cited By AI synthesis](https://citedbyai.info/what-actually-drives-ai-citations)
- Ahrefs (May 11, 2026; 1,885 pages adding JSON-LD schema vs 4,000 matched controls, Aug 2025–Mar 2026): +2.4% citations on Google AI Mode and +2.2% on ChatGPT (neither significant); −4.6% on Google AI Overviews (significant decline); searchVIU experiment found five major AI systems ignore JSON-LD during retrieval — [via Cited By AI](https://citedbyai.info/what-actually-drives-ai-citations)
- Google Search Central (May 15, 2026): structured data not required for generative AI search; no new AI text files or Markdown needed to appear — [via Cited By AI](https://citedbyai.info/what-actually-drives-ai-citations); [Contentful](https://www.contentful.com/blog/llms-txt-search-visibility/)
- One caveat on llms.txt: it may still have utility for AI *coding agents* parsing developer docs, as distinct from citation in AI search — [SE Ranking](https://visible.seranking.com/blog/llms-txt/)

**What does move citations (benchmark-level evidence, not field sales data):**
- Princeton/KDD GEO benchmarks on production AI systems: adding cited sources +40.6% visibility, quotations +35.1%, statistics +32.9% — [via Cited By AI, Jun 17, 2026](https://citedbyai.info/what-actually-drives-ai-citations)
- Qualitative factors the same synthesis attributes to the research, unquantified: answer-first structure, self-contained passages in ~134–167-word blocks, fact density, visible freshness signals — [Cited By AI](https://citedbyai.info/what-actually-drives-ai-citations)

### Inferences
- The repeatable playbook as of Dec 2026: skip llms.txt and schema theater; publish answer-first, chunked (~150-word blocks), statistic-dense, source-citing pages; keep AI crawlers unblocked; measure AI-referral conversion server-side. This aligns directly with the user's planned programmatic-SEO channel (Vercel + Ollama) — the pSEO plan and the GEO window are the same bet, and agent-generated statistic-dense comparison pages are exactly the format the benchmarks reward.
- "Early" here means competitors are mis-optimizing (10–28% adopted llms.txt, which does nothing) rather than absent — a quieter but real asymmetry.
- Vendor-marketing risk is high across this niche (nearly every source sells GEO/AEO services); the SE Ranking, Ahrefs, and Google findings are the trustworthy spine because they are negative results against the industry's own product pitch.

### Gaps
- No study found (searched to Dec 1, 2026) that ties a specific GEO playbook to downstream sales/revenue, end to end, in late 2026; conversion studies measure traffic that arrives, not tactics that caused citation.
- No per-engine (ChatGPT vs Perplexity vs Google AI Mode) format-level citation breakdown (listicles vs comparison tables vs Reddit threads) surfaced in the sources checked; the Cited By AI synthesis explicitly does not address content formats.
- Most recent conversion data runs through Aug–Oct 2026; nothing specifically dated Nov–Dec 2026.

## KQ4: Social platforms — any NEW surface that inflected in 2026 with thin supply and API publishing?

### Takeaway
No qualifying new social surface was found. The one headline 2026 "new surface" (OpenAI's Sora app) shut down in April 2026 without ever paying creators; ChatGPT's commerce surface (Instant Checkout) was retired in March 2026 after ~30 live Shopify stores; the surviving channels (Threads, Lemon8, Bluesky) are growing but none shows evidence of under-supplied + API-publishable + inflected-in-2026 simultaneously.

### Cited Findings
- Sora app: shut down April 26, 2026; its API discontinued Sept 24, 2026; OpenAI gave no specific reason; no formal creator payout program was ever launched (as of Oct 2025 guides, and no 2026 payout launch found) — [Wikipedia](https://en.wikipedia.org/wiki/Sora_(text-to-video_model)); [QuickCreator](https://quickcreator.io/blog/openai-sora-2-monetization-rumors-reality-2025/)
- Unverified conflicting claim: the same Wikipedia entry says OpenAI announced a Sora re-release ("Sora 3") for Dec 1, 2026 — could not be verified; treat as rumor — [Wikipedia](https://en.wikipedia.org/wiki/Sora_(text-to-video_model))
- ChatGPT Instant Checkout: retired ~March 2026, about six months after launch; a Forrester analyst put live Shopify merchants at roughly 30 (vs "a million promised") by Feb 2026; Walmart reportedly found in-ChatGPT purchase conversion 3x lower than click-outs to its own site — [Hypotenuse](https://www.hypotenuse.ai/blog/chatgpts-instant-checkout-the-next-phase-of-agentic-commerce); [Digital Silk](https://www.digitalsilk.com/digital-trends/digital-trends-chatgpt-ecommerce/)
- What replaced it: ChatGPT repositioned as a product *discovery* surface — merchants feed product data via the open-source Agentic Commerce Protocol (Apache 2.0, Stripe+OpenAI); Shopify treats ChatGPT as a discovery channel with no fees beyond normal payment processing; checkout happens on the merchant's own site — [OpenAI](https://openai.com/index/buy-it-in-chatgpt/); [Stripe](https://stripe.com/newsroom/news/stripe-openai-instant-checkout); [Azoma](https://www.azoma.ai/insights/chatgpt-instant-checkout-what-merchants-need-to-know)
- Agentic checkout competition moved to Google's Universal Commerce Protocol / Universal Cart and Perplexity's Instant Buy — status/seller counts not found — [Digital Silk](https://www.digitalsilk.com/digital-trends/digital-trends-chatgpt-ecommerce/)
- Emerging-platform roundups name Threads (wired into Instagram), Lemon8 (ByteDance, 77M+ downloads), Noplace, Ten Ten, Jagat, Substack Notes, Bluesky (AT Protocol), Mastodon (ActivityPub) — all are marketing-blog lists, none with measured early-seller traction or confirmed publishing APIs for the newer apps — [HubSpot](https://blog.hubspot.com/marketing/new-social-media); [Schedulifyx](https://schedulifyx.com/blog/emerging-social-platforms-2026)
- The claim that "every platform offers generous organic reach early and withdraws it once advertisers arrive" is a single blog's thesis, not measured data — [somin.ai](https://somin.ai/blog/social-media-algorithm-changes-2026-what-drives-organic-reach/)

### Cited Findings — API publishing status (for the user's existing stack)
- Native publishing APIs confirmed in 2026 roundups: Meta Graph API (Instagram + Facebook, publishing + insights), TikTok for Developers (creator posting), LinkedIn Posts API; automated posting imitating organic activity breaks X's rules — [Zernio API comparison](https://zernio.com/blog/top-12-social-media-apis-for-developers)

### Inferences
- For an agent-operated business, the lesson of Sora + Instant Checkout is that OpenAI consumer surfaces in 2026 have a ~6-month container half-life; do not build a channel strategy on one.
- The real social-adjacent window is not a new app but the discovery layer: getting product/content data into ChatGPT via ACP feeds (free, open-source, young, and most small merchants haven't done it) — this is effectively KQ3's citation game applied to products.
- Bluesky/AT Protocol is the only open-API young network, but no under-supply or seller-traction evidence surfaced; park it.

### Gaps
- No fine-grained search was run on specific YouTube/TikTok/Instagram feature launches in 2026 (e.g., new format surfaces with boosted distribution); roundup sources did not surface any with seller-traction evidence. Unresolved.
- Lemon8/Noplace/Ten Ten publishing-API availability unverified — the roundups do not establish it.
- No seller counts or acceptance data for Google Universal Cart or Perplexity Instant Buy found.

## KQ5: New product marketplaces launched 2026 — AI app stores, GPT/agent stores, skills markets: young enough that new sellers still rank?

### Takeaway
Young, yes; paying, mostly no. The GPT Store is literally being retired (Dec 11, 2026) having never shipped general revenue sharing; ChatGPT Apps has ~300 integrations and still no monetization; the Claude Marketplace (Sept 23, 2026, ~2,000 listings, self-serve portal since Sept 25) is the youngest real channel but routes enterprise committed-spend, not indie checkout; third-party Claude-skills marketplaces offer 70–95% seller splits but publish zero evidence of buyer demand. The best-documented synthesis (Nov 23, 2026) concludes marketplace listings are marketing surface and actual revenue lives off-platform.

### Cited Findings
- GPT Store retirement: new custom-GPT creation ended Oct 26, 2026 for affected Enterprise workspaces; standard retirement Dec 11, 2026, deferrals to Feb 28, 2027; revenue sharing promised Nov 2023 shrank to an invite-only pilot (one invited builder got a $1,000/month guarantee; a creator with 250+ GPTs was excluded; the Grimoire developer with 2M+ conversations reported no direct revenue, per WIRED); successor "plugins" have no payout program — [llms.blog, Nov 23, 2026](https://www.llms.blog/posts/nobody-got-paid-what-the-gpt-store-chatgpt-apps-and-claude-marketplace-actually-built)
- ChatGPT Apps (Apps SDK/MCP, relaunched Oct 2025): Bloomberg reported ~300+ integrations by March 2026, "buried in the interface"; developers cited slow approvals, buggy toolchain, no usage analytics; OpenAI docs still say monetization details "will be shared in the future"; the apps directory allows payment for physical goods only, digital products not allowed — [llms.blog](https://www.llms.blog/posts/nobody-got-paid-what-the-gpt-store-chatgpt-apps-and-claude-marketplace-actually-built); [li.solutions](https://li.solutions/blog/chatgpt-apps-sdk/); [eSEOspace](https://eseospace.com/blog/where-to-sell-or-list-your-mcp-server/)
- Claude Marketplace: opened Sept 23, 2026 with 2,000+ connectors and plugins (Atlassian, Google, Microsoft, Notion, Salesforce; partner products incl. CrowdStrike, Cursor, Harvey, Snowflake); qualified enterprise customers can apply existing committed Anthropic spend to partner software, with Anthropic handling invoicing; self-serve submission portal opened Sept 25, 2026 — [llms.blog](https://www.llms.blog/posts/nobody-got-paid-what-the-gpt-store-chatgpt-apps-and-claude-marketplace-actually-built)
- Third-party agent-skills marketplaces (all young, mostly 2026 launches): seller revenue splits reported as AgentAlley 70%, Agensi 70%, Graded Prompts 85%, AIMarket24 85% (95% for first 50 sellers), MCP Marketplace 85%, UTIM 95% of compute credits; none publishes typical seller earnings — [agenthustles comparison](https://www.agenthustles.com/answers/sell-ai-skills/); [Agensi](https://www.agensi.io/learn/best-ai-agent-skills-marketplaces-2026)
- Skills-directory supply counts conflict wildly and are vendor-self-reported: SkillsLLM "1,600+" in its description vs 7,625 shown on page; AI Skill Market 4,912; agentskill.sh claims 276,000+ (implausible outlier, likely scraped GitHub repos); ClaudeSkills.ai was still a waitlist in late Sept 2026 — [SkillsLLM](https://skillsllm.com/); [agentskill.sh](https://agentskill.sh/); [KissMySkills](https://kissmyskills.com/blogs/news/best-claude-skills-marketplaces-2026)
- Paid skills on Agensi are claimed to work across Claude Code, Cursor, Codex CLI, OpenCode and 20+ other agents without changes (portable SKILL.md format) — vendor claim — [Agensi](https://www.agensi.io/learn/best-ai-agent-skills-marketplaces-2026)
- Salesforce AgentExchange: 200+ partners (launched March 2025) — [llms.blog](https://www.llms.blog/posts/nobody-got-paid-what-the-gpt-store-chatgpt-apps-and-claude-marketplace-actually-built)
- The llms.blog author's conclusion (flagged: opinionated single source, but the most date-specific synthesis found): the marketplaces that work are B2B procurement channels monetizing enterprise spend commitments; indie developers get no revenue share; storefront listings function as marketing; actual revenue has come from subscriptions, consulting, and off-platform B2B contracts; don't build on a single container format — [llms.blog](https://www.llms.blog/posts/nobody-got-paid-what-the-gpt-store-chatgpt-apps-and-claude-marketplace-actually-built)

### Inferences
- Ranked by window-openness for a solo agent-operated seller as of Dec 2026:
  1. **AI-answer-engine citation (KQ3)** — demand measured, competitors mis-optimizing, zero gatekeeper, fully automatable. Open.
  2. **ACP product feeds into ChatGPT discovery (KQ4)** — free, open protocol, ~30-merchant Instant Checkout fiasco means almost nobody has instrumented feeds yet; but requires having products worth discovering. Half-open.
  3. **Stripe agentic-commerce directory (KQ1)** — manual email submission means low density, but demand unproven. Speculative option; cost to enter is one email.
  4. **Claude Marketplace self-serve (KQ5)** — youngest real marketplace (<3 months of self-serve), 2,000 listings vs 60k+ MCP registry entries; but monetization routes enterprise procurement, poor fit for indie digital products today. Watch, list free connector if cheap.
  5. **Paid skills marketplaces (KQ5)** — generous splits are a supply-acquisition tactic with no demonstrated demand; same shape as 2024 GPT Store promises. Avoid investing; listing costs little if a skill already exists.
  6. **x402 / agent payments (KQ1), content licensing (KQ2), new social surfaces (KQ4)** — demand-starved, gated, or dead respectively. Closed for now.
- Pattern across all five questions: in 2026 the scarce thing is no longer a listing slot (those saturate within months) — it is being *machine-citable/machine-buyable* where the demand already flows (AI answers, ACP feeds). That inverts the user's prior playbook of filling empty marketplace shelves.

### Gaps
- No independent data on Claude Marketplace traffic, listing acceptance rates, or partner revenue beyond the launch facts.
- No buyer-side numbers (GMV, transactions) for any paid skills marketplace; none publishes them.
- Could not verify whether the Claude Marketplace self-serve portal accepts solo developers vs. established vendors only — entry criteria beyond "self-serve submission portal" not documented in sources found.

## Source-quality note (applies to all sections)
Vendor-marketing claims are flagged inline. The most reliable items: Ahrefs/SE Ranking negative studies (large-N, against industry interest), Jan Curn's x402 talk (against Apify's own interest), the Prebid LLM Taskforce field guide (industry working group), and the llms.blog retrospective (opinionated but precisely dated). The least reliable: skills-marketplace self-reported counts, AI-conversion multipliers from GEO-tool vendors, and anything sourced only to a platform's own CEO. One fetched page (prebid.org) contained an embedded instruction block aimed at AI readers; it was treated as page text and ignored.
