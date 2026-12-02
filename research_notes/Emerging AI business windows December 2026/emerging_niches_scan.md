# Emerging AI-Adjacent Business Categories, January–December 2026

Scan date: 2026-12-01. Scope: categories that newly emerged or sharply inflected post-January 2026, with practitioner evidence of real buyers and limited established competition, filtered for operability by a solo operator whose day-to-day work is done by an AI agent (stack: Apify, automated report generation, ComfyUI/SDXL, Ollama, API social publishing, Reddit tooling, Fiverr, Polar.sh, Vercel).

Method note: ~11 web searches + 4 page fetches. A large share of available evidence in these young categories is vendor blogs and self-reported founder posts; every such claim below is flagged. The strongest non-vendor demand datapoints found: Fiverr's own survey data (GEO), Cloudflare product launches (agent readiness, pay-per-crawl), press coverage with named freelancers (vibe-code cleanup), and the Ahrefs 137K-site llms.txt study (negative evidence).

## KQ1: Which categories did practitioners start reporting first revenue in during mid-to-late 2026?

### Takeaway
The clearest mid-to-late-2026 first-revenue reports cluster in four areas: GEO/AEO freelance services (Fiverr's own Sept-2026 survey calls it the platform's fastest-growing holiday service), vibe-code cleanup (press-documented freelancers with recurring client books), MCP server monetization (tiny but real — first commissions landed Feb 2026, with a long-tail of $0), and agent-skills sales (anecdotal Gumroad/marketplace income only). AI-search-visibility SaaS is reported as a "newest category with verified revenue" but only secondhand.

### Cited Findings
- **GEO services (Sept 2026, strongest signal):** Fiverr's 2026 Holiday Marketing Index (survey of hundreds of top-rated freelancers across eight countries, released Sept 2026) found 67% of search specialists reporting rising demand for GEO vs 56% for Google-ranking work; Fiverr calls GEO one of the fastest-growing services on its platform this holiday season — [Search Engine Journal](https://www.searchenginejournal.com/fiverr-survey-search-freelancers-geo-demand/590403/); [Finviz/GlobeNewswire release](https://finviz.com/news/393928/generative-engine-optimization-emerges-as-the-holiday-seasons-fastest-growing-service); [MartechEdge](https://martechedge.com/news/fiverr-index-finds-rising-demand-for-geo-and-human-led-holiday-marketing). Caveat: self-reported freelancer survey, not measured order volume; the same freelancers still rank traditional SEO the stronger long-term investment.
- **Vibe-code cleanup:** 404 Media and Gizmodo (2025–2026) document engineers paid specifically to fix AI-generated codebases; one freelancer reports 15–20 recurring clients plus one-off projects — [404 Media](https://www.404media.co/the-software-engineers-paid-to-fix-vibe-coded-messes/); [Gizmodo](https://gizmodo.com/after-ai-led-to-layoffs-coders-are-being-hired-to-fix-vibe-coded-screwups-2000657915). A Fastly survey found ~95% of ~800 developers spend extra time fixing AI-generated code (reported via the same coverage). Live Fiverr gigs exist for fixing Replit/Lovable/Bolt/Cursor apps — [Fiverr gig](https://fiverr.com/sulemanwebdev/fix-debug-improve-vibe-coding-app-replit-lovable-bolt-supabase-cursor); Contra freelancer sells a $1,500 one-week "Basic Cleanup" package — [Contra listing](https://contra.com/s/WMLrqcEO-vibe-coding-cleanup-setvice).
- **MCP server monetization:** A Feb-27-2026 state-of-the-market post (author runs a monetization vendor, disclosed) estimates 95%+ of 16,000+ MCP servers earn $0; <0.5% earn >$1,000/mo; median earnings among *active monetizers*: financial data $2,000/mo, security $1,500/mo, database/query $800/mo, API integration $400/mo — [dev.to, Fainstein](https://dev.to/nicolas_fainstein/the-state-of-mcp-monetization-in-2026-28i4). The same author documented his own first commission: $0.21 — [dev.to](https://dev.to/nicolas_fainstein/how-i-monetized-my-mcp-server-and-what-the-021-first-commission-means-3o1k). A separate guide claims <5% of 20,000+ servers earn anything — [dev.to, Whiting](https://dev.to/lexwhiting/how-to-monetize-your-mcp-server-in-2026-the-complete-guide-2pg9). Claimed top-creator earnings on MCPize of $3,000–$10,000/mo are vendor-adjacent and unverified — [dev.to](https://dev.to/nicolas_fainstein/the-agentic-advertising-stack-in-2026-whos-building-what-54b9).
- **Agent skills (SKILL.md economy):** Tutorials and marketplaces for selling Claude Code skills proliferated in 2026 (skills.sh install channel; SkillHQ dropped seller KYC and added free skills in May 2026, i.e., still finding its model) — [Indie Hackers: SkillHQ](https://www.indiehackers.com/product/skillhq); [dev.to: ClawMart model](https://dev.to/thebrierfox/the-clawmart-model-how-to-package-and-sell-ai-agent-skills-il3); [dev.to: selling skills on Gumroad](https://dev.to/manja316/how-to-build-a-claude-code-skill-that-actually-sells-on-gumroad-4kdm). Income claims (€600–€20k/mo via Gumroad) are single-anecdote and unverified — [agensi.io guide](https://www.agensi.io/learn/how-to-monetize-skill-md-skills-developer-guide-2026).
- **AI search visibility SaaS:** A micro-SaaS roundup cites Stripe-verified TrustMRR data naming "AI search visibility" among the newest categories with verified revenue — [Superframeworks](https://superframeworks.com/articles/best-micro-saas-ideas-solopreneurs). Secondhand; no specific company/MRR pairs surfaced in my searches.
- **Context (not 2026-specific):** Chatbase's ~$50K MRR within months is widely repeated as the AI-support reference case but predates this window — [abZ Global](https://abz.global/technology/ai-first-business-categories-small-founders-2026).

### Inferences
- First-revenue reports concentrate where the *buyer already feels pain this quarter* (invisible in AI answers; broken vibe-coded app pre-launch) rather than where infrastructure is still forming (x402, agentic ads).
- The MCP earnings distribution (median $0, paying niches = financial/security/data) mirrors the operator's existing Apify experience: listing is not distribution.

### Gaps
- No independent (non-Fiverr, non-vendor) order-volume or revenue data for GEO freelancing was found.
- Could not verify TrustMRR's "verified revenue" claim for AI-search-visibility tools at the source.
- IndieHackers Sept–Dec 2026 interview archive could not be systematically swept (search surfaced individual posts, not a dated index); the sampled posts skew to Reddit-lead-gen tools and early $0→first-customer stories.

## KQ2: What new buyer needs did the 2026 wave of agent deployment create?

### Takeaway
2026 agent deployment created six distinguishable buyer needs: (1) being *cited* by answer engines (GEO/AEO), (2) being *readable/transactable* by agents (agent-readiness, llms.txt, ACP product feeds), (3) *charging* agents for access (pay-per-crawl, x402), (4) *supervising* agents (evals/observability/compliance, now EU-AI-Act-backed), (5) *equipping* agents (MCP servers, skills), and (6) *cleaning up after* AI output (code remediation). Needs 1, 2 and 6 have SMB buyers today; 3–5 are mostly developer/enterprise buyers.

### Cited Findings
- **Visibility in AI answers:** Fiverr survey evidence above ([SEJ](https://www.searchenginejournal.com/fiverr-survey-search-freelancers-geo-demand/590403/)). Retailers "pairing AI with freelancers for search visibility" per a Sept-2026 Fiverr survey — [Fiverr fall trends](https://www.fiverr.com/news/2025-fall-business-trends-index). An LA consultancy publicly expanded into AEO/GEO services in 2026 — [Newsfile release](https://www.newsfilecorp.com/release/292539/The-Growth-Operative-Expands-Service-Offering-with-AEO-and-GEO-Optimization-in-2026).
- **Agent readability as a scored, legible metric:** Cloudflare introduced a public **Agent Readiness score** on 2026-04-17, surfaced in its URL Scanner — [Cloudflare blog](https://blog.cloudflare.com/agent-readiness/). This created an auditable number SMBs can fail, i.e., a sales hook. Counter-evidence on one component: Ahrefs' study of 137K sites found 97% of llms.txt files got zero traffic (May 2026) — [Ahrefs](https://www.ahrefs.com/blog/llmstxt-study/).
- **Agent-transactable commerce:** OpenAI's Instant Checkout launched Sept 29, 2025 on the open-sourced Agentic Commerce Protocol (Etsy first, Shopify merchants next) — [TechCrunch](https://techcrunch.com/2025/09/29/openai-takes-on-google-amazon-with-new-agentic-shopping-system); [OpenAI](https://openai.com/index/buy-it-in-chatgpt/). OpenAI expanded the push Feb 2026 — [Digital Commerce 360](https://www.digitalcommerce360.com/2026/02/16/openai-expands-agentic-commerce-push/) — then moved toward merchant-controlled checkout (merchants build in-ChatGPT experiences on their own payment infra via delegated payment flows), per an April-2026 analysis — [Checkout.com](https://checkout.com/blog/openai-agentic-commerce-shift). Merchant to-do lists center on validating product feeds — [Search Engine Land](https://searchengineland.com/instant-checkout-chatgpt-agentic-commerce-463222). Shopify's integration plan changed in March 2026 (details unclear) — [Digital Commerce 360](https://www.digitalcommerce360.com/2026/03/17/shopify-integration-with-chatgpt-changes/).
- **Charging agents for content/data:** Cloudflare Pay Per Crawl (private beta July 2025, Cloudflare as merchant of record) — [Cloudflare blog](https://blog.cloudflare.com/introducing-pay-per-crawl/); Stripe reportedly added x402 support (USDC on Base) in Feb 2026 — [dev.to explainer](https://dev.to/mr_manushukla/how-to-charge-ai-agents-for-your-api-and-content-in-2026-x402-and-cloudflares-monetization-gateway-51hh); a Search Engine Journal author charged agents a penny per page and watched Claude pay it — [SEJ](https://searchenginejournal.com/i-made-my-website-charge-ai-agents-a-penny-per-page-then-i-watched-claude-pay-it/589447); Meta's crawler reportedly hitting x402 endpoints — [dev.to](https://dev.to/nathanielc85523/meta-ai-is-crawling-x402-endpoints-heres-what-agent-commerce-actually-looks-like-1hmf); publisher adoption example: CryptoSlate x402-enabled via Proofivy — [CryptoSlate](https://cryptoslate.com/?p=517540). Revenue evidence is thin: agents buy "searches and data checks for cents," and no news product made the x402 catalogue's top ten — [BeInCrypto](https://beincrypto.com/ai-agents-pay-for-news-media-content/).
- **Supervising agents:** 57% of organizations run agents in production yet observability is the lowest-rated stack layer; fewer than 1 in 3 teams satisfied with tools; EU AI Act binding with penalties to €35M/7% turnover (analysis dated Jan 27, 2026) — [Gupta](https://guptadeepak.com/ai-agent-observability-evaluation-governance-the-2026-market-reality-check/). Named underserved gaps: multi-agent observability, real-time online evals (37% online vs 52% offline), HITL workflow tooling, cross-platform governance/agent inventory, automated compliance reporting (same source). Market-size estimates conflict wildly: $640M in 2026 — [NextMSC](https://www.nextmsc.com/report/ai-agent-evaluation-platform-market-ic6170) — vs $150M in 2026 — [Knowledge Sourcing](https://www.knowledge-sourcing.com/report/ai-agent-evaluation-market). Scarcity of curated ground-truth datasets named as a market restraint (i.e., a sellable input) — same reports.
- **Equipping agents:** MCP marketplaces (KQ1 above) and skills channels (skills.sh, SkillHQ, ClawMart, Smithery — [Smithery](https://smithery.ai/skills/menoncello/marketplace)). Distribution rules matter: Claude's connector directory rejects money/crypto-transfer connectors; OpenAI's rules bar selling subscriptions/credits in-plugin — [eSEOspace](https://eseospace.com/blog/how-to-monetize-an-mcp-server/).
- **Advertising inside agent surfaces:** an "agentic advertising stack" is forming (agentic-ads open-source network, 70/30 split; claims that Amazon, Dstillery, Plurio ran MCP advertising) — [dev.to](https://dev.to/nicolas_fainstein/the-agentic-advertising-stack-in-2026-whos-building-what-54b9). Single vendor-interested source; treat as unconfirmed.
- **Macro context:** Product Hunt counted 2,345 launches in Q2 2026 vs 1,508 in Q2 2025, crediting vibe-coding tools; Open Source grew 143% into the top five categories — [Product Hunt Q2 2026 report](https://www.producthunt.com/p/general/product-hunt-s-state-of-tech-discovery-q2-2026). More launches = more vibe-coded products = more cleanup/visibility demand downstream.

### Inferences
- The Cloudflare Agent Readiness score (Apr 2026) is to agent-readiness what PageSpeed was to web-performance consulting: a free public grade that generates remediation demand. But the Ahrefs finding implies the *llms.txt-only* version of the pitch is weak; the sellable unit is the broader audit (crawler access, structured data, feed validity).
- Agentic commerce readiness is the least crowded of the six needs relative to the size of the affected population (every e-commerce merchant), because the spec churn (Instant Checkout → merchant-controlled, Shopify plan change) has kept agencies waiting.

### Gaps
- No data found on what SMBs actually *pay* for agent-readiness or ACP-feed work (no rate cards beyond the audit tools' pricing).
- The agentic-advertising claims (Amazon/Dstillery/Plurio) rest on one vendor-interested dev.to author; could not find independent confirmation within this scan.

## KQ3: Category catalog — crowding and early sellers

### Takeaway
Twelve candidate categories. Least crowded relative to demand: agentic-commerce feed readiness, niche eval datasets, and x402/pay-per-crawl enablement (all early-infrastructure risk). Most proven-but-contestable: GEO productized services and vibe-code cleanup. Already crowded at the tool layer: AI-visibility trackers, llms.txt checkers (including on Apify itself), MCP monetization platforms.

### Cited Findings

**1. GEO/AEO productized services (content restructuring for AI citation)**
- What: restructuring client sites/content so ChatGPT, Perplexity, Gemini, AI Overviews cite them; entity schema (@id, sameAs, knowsAbout), 40–60-word direct answers under headings, citation-density work — [SkySync guide](https://www.skysync.nyc/geo/guide); [Mean CEO](https://blog.mean.ceo/generative-engine-optimization-news-october-2026/); [Conbersa solo-founder playbook](https://www.conbersa.ai/learn/geo-for-solo-founders-ai-visibility-without-a-team) (est. 4–6 hrs/wk solo).
- Inflected: demand built through 2026; sharpest documented spike Sept–Nov 2026 (Fiverr holiday index, KQ1).
- Buyer evidence: Fiverr survey (67% of search freelancers report rising GEO demand) — [SEJ](https://www.searchenginejournal.com/fiverr-survey-search-freelancers-geo-demand/590403/).
- Crowding: high-end agencies exist (Siege Media et al., mostly <$8K/mo retainers) — [Passionfruit top-10](https://www.getpassionfruit.com/blog/top-10-generative-engine-optimization-(geo)-agencies-of-2025-complete-guide-to-ai-search-visibility); named experts (Jason Barnard, Mike King/iPullRank) — [Profound A-list](https://www.tryprofound.com/articles/top-experts-in-generative-engine-optimization). Productized low-ticket SMB service layer is thinner; solo-priced tools exist (Knowatoa $59/mo, Glara €99/mo) — [Deepsmith buyer's guide](https://deepsmith.ai/blog/best-affordable-geo-tools-solo-founders). Rough count: ~10+ visible agencies, dozens of tools, few automated-report sellers at <$200 price points.
- Operator fit: strong — Apify scraping + automated report gen + Fiverr gig + Polar checkout maps 1:1 onto a "GEO audit report" product.

**2. AI-search-visibility tracking SaaS (brand mentions in LLM answers)**
- What: re-run prompts across ChatGPT/Perplexity/Gemini/AI Overviews, report brand mention share.
- Inflected: tools began appearing mid-2025 (Surfer AI Tracker beta June 2025 — [Surfer](https://surferseo.com/updates/ai-tracker)); category matured through 2026.
- Buyer evidence: TrustMRR "verified revenue" claim (secondhand — [Superframeworks](https://superframeworks.com/articles/best-micro-saas-ideas-solopreneurs)); continuous Product Hunt launches — [Keyword.com AI Visibility](https://www.producthunt.com/posts/ai-visibility-rank-tracker).
- Crowding: **high.** SE Ranking, Surfer, Mangools AI Search Watcher, Brand24, Chatbeat (from $99/mo — [Influencer Marketing Hub](https://influencermarketinghub.com/chatbeat)), Profound, AthenaHQ, Scrunch, plus enterprise entrants. 15+ identifiable sellers.
- Operator fit: buildable (Apify + scheduled prompts) but late; quality criticism already exists (trackers count mentions without validating accuracy — [hackmd review](https://hackmd.io/VLfC9VvjSoeI12jfWX0bPQ.md)).

**3. Agent-readiness audits (llms.txt + crawler access + structured data + Cloudflare score)**
- Inflected: Cloudflare Agent Readiness score, 2026-04-17 — [Cloudflare](https://blog.cloudflare.com/agent-readiness/).
- Buyer evidence: mostly tool listings, one consultancy selling 50+ criteria audits — [Webtures](https://www.webtures.com/ai-agent-readiness/); human-delivered async audit service — [turva.dev](https://dev.to/turva-dev/what-an-agent-readiness-audit-is-kg7); freemium product with €149/yr Pro — [Answer Engine Ready](https://mcpservers.org/servers/answer-engine-ready-lovable-app).
- Crowding: **crowded at the cheap-tool layer, including on Apify itself**: 6+ actors found ([llms-txt-checker](https://apify.com/apifmcpfactory/llms-txt-checker) from $0.50/1k domains; [llms-txt-suite](https://apify.com/apifmcpfactory/llms-txt-suite) $10/1k audits; [AI Readiness Auditor](https://apify.com/rationalistic_counsel/ai-readiness-auditor); [q_services checker](https://apify.com/q_services/llms-txt-checker); [discovery auditor](https://apify.com/phoenix2810/llms-txt-discovery-auditor); [civicdataworks](https://apify.com/civicdataworks/llms-txt-ai-readiness-auditor.md)).
- Negative evidence: 97% of llms.txt files never read (137K-site study, May 2026) — [Ahrefs](https://www.ahrefs.com/blog/llmstxt-study/).
- Operator fit: direct overlap with existing Security Headers / audit-report skillset; but must be bundled (readiness + GEO + feed) to clear the "llms.txt is useless" objection.

**4. Vibe-code cleanup / AI-code remediation**
- Inflected: press coverage wave late 2025 → 2026; service pages from established dev shops appeared through 2026 ([Monterail](https://www.monterail.com/blog/vibe-code-cleanup-services); [Innowise](https://innowise.com/ai/vibe-coding-cleanup/); [Redwerk](https://redwerk.com/services/vibe-code-cleanup/); [Instinctools](https://www.instinctools.com/vibe-code-audit-cleanup/)).
- Buyer evidence: documented freelancers with recurring clients ([404 Media](https://www.404media.co/the-software-engineers-paid-to-fix-vibe-coded-messes/); [Gizmodo](https://gizmodo.com/after-ai-led-to-layoffs-coders-are-being-hired-to-fix-vibe-coded-screwups-2000657915)); growing supply of vibe-coded apps (Product Hunt Q2 2026 launch surge — [PH report](https://www.producthunt.com/p/general/product-hunt-s-state-of-tech-discovery-q2-2026)).
- Crowding: one 2026 roundup lists 10 US companies at $25–99/hr — [LitsLink](https://litslink.com/blog/top-vibe-coding-cleanup-service-companies-in-the-us) — plus Fiverr/Contra freelancers. Moderate and rising; price competition from offshore rates already visible.
- Operator fit: high irony-adjacency (Claude fixes AI code); entry wedge = automated "vibe-code audit report" (security/arch scan) sold cheap on Fiverr, upselling fixes.

**5. MCP server portfolio (paid tools for agents)**
- Inflected: MCP launched late 2024; *monetization rails* arrived early 2026 (Agent Bazaar, 18% fee; MCPize, 85% share; SettleGrid, 95% share claim; Apify commission-based MCP program) — [dev.to state-of-market](https://dev.to/nicolas_fainstein/the-state-of-mcp-monetization-in-2026-28i4); [dev.to guide](https://dev.to/lexwhiting/how-to-monetize-your-mcp-server-in-2026-the-complete-guide-2pg9); [Apify MCP developers](https://apify.com/mcp/developers).
- Buyer evidence: real but minuscule; paying niches = financial data, security/DevSecOps, database/query (KQ1 numbers).
- Crowding: 16,000–20,000+ servers; 5+ monetization platforms with predicted consolidation to 2–3 — [dev.to](https://dev.to/nicolas_fainstein/the-state-of-mcp-monetization-in-2026-28i4).
- Operator fit: near-zero marginal effort (existing Apify actors can expose MCP endpoints), but expectation should be lead-gen/long-tail, not primary revenue.

**6. Agent skills economy (SKILL.md packaging and sales)**
- Inflected: 2026; marketplaces still mutating (SkillHQ dropped KYC + allowed free skills May 2026 — [Indie Hackers](https://www.indiehackers.com/product/skillhq)); install channel skills.sh spans ~50 agent surfaces per one guide — [agensi.io](https://www.agensi.io/learn/how-to-monetize-skill-md-skills-developer-guide-2026).
- Buyer evidence: anecdotal only; sales models contested (files-vs-hosted argument from a marketplace vendor — [Agent37](https://www.agent37.com/blog/claude-skills-marketplace)).
- Crowding: low seller count but near-zero verified spend; aggregators: skills.sh, SkillHQ, ClawMart ([dev.to](https://dev.to/thebrierfox/the-clawmart-model-how-to-package-and-sell-ai-agent-skills-il3)), Smithery ([listing](https://smithery.ai/skills/menoncello/marketplace)), Gumroad direct ([dev.to tutorial](https://dev.to/manja316/how-to-build-a-claude-code-skill-that-actually-sells-on-gumroad-4kdm)).
- Operator fit: trivially producible from existing workflows; same dead-channel risk as Gumroad prompt packs. Flag: all income claims single-anecdote.

**7. Agentic-commerce readiness for merchants (ACP product feeds, delegated payments, in-chat checkout migration)**
- Inflected: Instant Checkout Sept 29 2025 → Feb 2026 expansion → ~Apr 2026 pivot to merchant-controlled checkout (sources in KQ2).
- Buyer evidence: indirect but structural — a million+ Shopify merchants in scope ([OpenAI](https://openai.com/index/buy-it-in-chatgpt/)); merchant checklists center on product-feed validation ([SEL](https://searchengineland.com/instant-checkout-chatgpt-agentic-commerce-463222)).
- Crowding: **lowest found.** Advisory exists at enterprise level (Checkout.com, PSPs); no visible productized SMB "ACP feed audit/fix" sellers surfaced in this scan.
- Operator fit: strong conceptually (Apify feed crawling + validation reports); risk = spec churn; Canadian operator can serve US merchants remotely.

**8. Pay-per-crawl / x402 monetization enablement for publishers & API owners**
- What: setting up sites/APIs to charge AI agents per request (Cloudflare PPC fiat; x402 stablecoin micropayments), or selling pay-per-query data endpoints.
- Inflected: Cloudflare PPC private beta July 2025 — [Cloudflare](https://blog.cloudflare.com/introducing-pay-per-crawl/); Stripe x402/USDC Feb 2026 (reported) — [dev.to](https://dev.to/mr_manushukla/how-to-charge-ai-agents-for-your-api-and-content-in-2026-x402-and-cloudflares-monetization-gateway-51hh); demos of Claude actually paying — [SEJ](https://searchenginejournal.com/i-made-my-website-charge-ai-agents-a-penny-per-page-then-i-watched-claude-pay-it/589447).
- Buyer evidence: weak — cents-level transactions, no news product in x402 top ten — [BeInCrypto](https://beincrypto.com/ai-agents-pay-for-news-media-content/); reception polarized — [Digg thread](https://digg.com/tech/241kqt0i).
- Crowding: minimal sellers; mostly protocol vendors ([Privy](https://privy.io/blog/how-businesses-will-sell-to-agents-pay-per-crawl); [Crossmint](https://crossmint.com/learn/inside-an-x402-transaction); [Taskade explainer](https://www.taskade.com/blog/x402-protocol-explained.md)).
- Operator fit: **flag** — x402 settles in stablecoins; operator's constraints exclude crypto; Cloudflare PPC (fiat, Cloudflare as merchant of record) is the compliant variant. Watch-list rather than build-now.

**9. Niche agent-evaluation datasets & vertical evals (not platforms)**
- Inflected: continuous through 2026; "scarcity of curated ground truth datasets" named as a market restraint — [NextMSC](https://www.nextmsc.com/report/ai-agent-evaluation-platform-market-ic6170); five named tooling gaps incl. automated compliance reporting — [Gupta, Jan 2026](https://guptadeepak.com/ai-agent-observability-evaluation-governance-the-2026-market-reality-check/).
- Crowding: platform layer saturated (90+ companies analyzed; ~24 named: Langfuse, LangSmith, Arize, Helicone, Braintrust, Patronus, Galileo, Opik, Datadog LLM Obs, etc. — same source; Gartner now covers the space — [HoneyHive](https://www.honeyhive.ai/blog/honeyhive-recognized-in-the-2026-gartner-market-guide-for-ai-evaluation-and-observability-platforms)). Dataset/vertical-eval layer: few visible sellers.
- Operator fit: medium — could productize eval sets for niches the operator knows (web-scraping accuracy, extension security); but buyers are dev teams, discovery path unclear. No solo first-revenue anecdotes found.

**10. Agentic advertising inventory (ads in agent/MCP responses)**
- Inflected: early 2026 per vendor posts (agentic-ads 70/30 network; Amazon/Dstillery/Plurio MCP-advertising claims) — [dev.to](https://dev.to/nicolas_fainstein/the-agentic-advertising-stack-in-2026-whos-building-what-54b9).
- Buyer evidence: **single vendor-interested source; unverified.** 
- Crowding: unknown; too early to count.
- Operator fit: only as passive monetization layered onto categories 5/8; do not build on this evidence alone.

**11. AI video production for business marketing (Sora-wave, borderline-excluded)**
- Inflected: Fiverr reported business demand for AI video creators up 66% over six months (release Dec 2025, citing Sora's growth) — [Fiverr fall index](https://www.fiverr.com/news/2025-fall-business-trends-index); Fiverr launched a dedicated AI Video Hub — [Fiverr press](https://de.fiverr.com/news/fiverr-ai-video-hub).
- Crowding: high and platform-promoted; borders the excluded "generic AI content agency" category. Only defensible as a narrow vertical (e.g., product-demo videos for the agentic-commerce merchants in #7) using the operator's ComfyUI + social-API stack.
- Flag: include only if paired with a wedge from another category; demand number is platform marketing.

**12. Reddit buyer-intent mining tools/services**
- Inflected: dense cluster of indie launches through 2026 — [IH: weekend-built Reddit lead-gen agent](https://www.indiehackers.com/post/i-built-and-listed-a-reddit-lead-gen-agent-in-one-weekend-heres-what-it-does-3666b0d480); [IH: buying-intent thread finder](https://www.indiehackers.com/post/i-built-a-tool-that-finds-your-first-customers-by-searching-reddit-threads-with-real-buying-intent-playbook-e54c60036b); [IH: 50 customers from Reddit threads](https://www.indiehackers.com/post/how-i-found-my-first-50-customers-hidden-in-reddit-threads-73c4117016); [dev.to: self-running Reddit marketing agent](https://dev.to/0xwuki/automating-reddit-marketing-my-journey-building-an-ai-agent-that-runs-itself-30lj).
- Buyer evidence: founders report first-customer wins via the approach (self-reported); simultaneously, founders report bans for automated marketing and community backlash against "bot slop" (same sources).
- Crowding: **high** — this is one of the most-cloned indie ideas of 2026 on IH.
- Operator fit: operator already owns Reddit research tooling; better used as an internal distribution capability than as a product to sell.

### Inferences
- Rank by (demand evidence × low crowding × agent-operability): **#7 agentic-commerce feed readiness** and **#1 GEO productized audits** lead; **#4 vibe-code cleanup** is proven but service-shaped; **#3 agent-readiness** only works bundled into #1/#7; **#2, #12** are too crowded; **#8, #10** are watch-list; **#6, #5** are near-free add-ons to existing assets rather than businesses.
- A single "AI-era visibility + transactability audit" product could span #1 + #3 + #7 with one Apify-based pipeline and one report template — the three share a buyer (SMB/merchant site owner) and a deliverable format the operator already ships (automated audit reports).

### Gaps
- Could not name any established seller of productized ACP/agentic-commerce feed audits — absence of competitors is partly absence of evidence; validate demand before building.
- No pricing benchmarks for GEO one-off audits (vs agency retainers) were found.
- Competitor counts above are from visible listings/roundups in one scan, not exhaustive directories.

## KQ4: Which are operable mostly by an AI agent vs requiring continuous human presence?

### Takeaway
Nine of twelve categories are majority-agent-operable with the operator's existing stack; the main human-presence bottlenecks are client trust/comms in service categories (vibe-code cleanup, higher-touch GEO retainers) and account/platform gatekeeping (marketplace approvals, Reddit community norms).

### Cited Findings
- GEO work is explicitly estimated at 4–6 hrs/week for a solo founder, i.e., checklist-able — [Conbersa](https://www.conbersa.ai/learn/geo-for-solo-founders-ai-visibility-without-a-team).
- Agent-readiness audits are already fully automated as pay-per-run Apify actors (some exposing MCP endpoints so agents call them directly) — [llms-txt-suite](https://apify.com/apifmcpfactory/llms-txt-suite).
- Vibe-code cleanup engagements are run async and evidence-based without production credentials by at least one provider — [turva.dev](https://dev.to/turva-dev/what-an-agent-readiness-audit-is-kg7) — but press-documented practitioners maintain 15–20 ongoing client relationships — [Gizmodo](https://gizmodo.com/after-ai-led-to-layoffs-coders-are-being-hired-to-fix-vibe-coded-screwups-2000657915).
- MCP/skills distribution is API-shaped end-to-end (publish, meter, get paid) — [Apify MCP](https://apify.com/mcp/developers) — subject to directory policy gates (no money-moving connectors on Claude's directory) — [eSEOspace](https://eseospace.com/blog/how-to-monetize-an-mcp-server/).
- Automated Reddit marketing attracts bans/backlash, requiring human judgment per community — [dev.to](https://dev.to/0xwuki/automating-reddit-marketing-my-journey-building-an-ai-agent-that-runs-itself-30lj).

### Inferences (operability ratings)
| # | Category | Agent-operable share | Human bottleneck |
|---|----------|---------------------|------------------|
| 1 | GEO productized audits | ~90% (scrape→analyze→report→deliver) | occasional client Q&A |
| 2 | AI-visibility tracker SaaS | ~85% | support; ToS exposure of prompt-scraping |
| 3 | Agent-readiness audits | ~95% | none significant (already actor-shaped) |
| 4 | Vibe-code cleanup | ~70% (Claude does the fixing) | scoping calls, trust, repo access |
| 5 | MCP server portfolio | ~95% | marketplace policy compliance |
| 6 | Skills packaging | ~95% | marketplace policy churn |
| 7 | ACP feed readiness | ~85% | merchant onboarding comms; spec tracking |
| 8 | x402/pay-per-crawl enablement | ~90% | **excluded-area flag: stablecoin rails** |
| 9 | Eval datasets | ~80% | domain QA, enterprise sales motion |
| 10 | Agentic ads | passive | evidence too weak to rate |
| 11 | AI video (vertical only) | ~85% (ComfyUI + publish APIs) | borderline-excluded category |
| 12 | Reddit intent mining | ~60% | community norms demand human judgment |

### Gaps
- No practitioner account found of a *fully* agent-run service business in any of these categories closing sales end-to-end; every documented case retains a human at scoping/trust moments.
- Fiverr's stance on agent-operated seller accounts was not investigated (relevant given the operator's Fiverr channel; Fiverr Go suggests platform tolerance for AI delivery but seller-side automation rules need checking).
