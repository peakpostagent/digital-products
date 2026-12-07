/**
 * GEO / AI-Search Readiness Audit — Apify Actor
 *
 * Audits how visible a URL is to AI search engines and assistants
 * (ChatGPT Search, Perplexity, Claude, Gemini). Checks:
 *
 *   1. robots.txt access for 16 known AI crawlers (GPTBot, OAI-SearchBot,
 *      ClaudeBot, PerplexityBot, Google-Extended, ...), parsed per
 *      user-agent group per RFC 9309.
 *   2. CDN/WAF-level AI blocking: fetches the page with a browser UA and
 *      again with a GPTBot UA and compares status codes (catches
 *      Cloudflare "Block AI bots" toggles that robots.txt never shows).
 *   3. llms.txt / llms-full.txt presence (emerging standard).
 *   4. Content extractability WITHOUT JavaScript — this Actor fetches raw
 *      HTML exactly like AI crawlers do (they don't execute JS), so a
 *      React/Next shell with no server-rendered text scores poorly.
 *   5. Structured data (JSON-LD types; FAQ/Article/HowTo/Organization).
 *   6. Answer-engine content signals: title, meta description, canonical,
 *      published/modified dates, author (E-E-A-T), headings hierarchy.
 *   7. Sitemap presence.
 *
 * Output: 0-100 score, A-F grade, per-bot access matrix, and a
 * prioritized recommendations list.
 */

const { Actor } = require('apify');

async function chargeSafe(eventName, count = 1) {
  // Emit the pay-per-event charge. Never fail the run over billing: charge()
  // is a no-op / may throw when run outside a paid context (QA bot, local).
  if (count < 1) return;
  try {
    await Actor.charge({ eventName, count });
  } catch (err) {
    console.warn(`charge('${eventName}') skipped: ${err.message}`);
  }
}

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const GPTBOT_UA =
  'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.2; +https://openai.com/gptbot';

/**
 * Known AI crawlers. `role` drives scoring:
 *  - "search":    indexes content for AI search answers (blocking = invisible in AI search)
 *  - "assistant": fetches pages live when a user asks (blocking = assistants can't cite you)
 *  - "training":  collects training data only (blocking is a legitimate choice; informational)
 */
const AI_BOTS = [
  { name: 'GPTBot', operator: 'OpenAI', role: 'search' },
  { name: 'OAI-SearchBot', operator: 'OpenAI', role: 'search' },
  { name: 'ChatGPT-User', operator: 'OpenAI', role: 'assistant' },
  { name: 'ClaudeBot', operator: 'Anthropic', role: 'search' },
  { name: 'Claude-SearchBot', operator: 'Anthropic', role: 'search' },
  { name: 'Claude-User', operator: 'Anthropic', role: 'assistant' },
  { name: 'PerplexityBot', operator: 'Perplexity', role: 'search' },
  { name: 'Perplexity-User', operator: 'Perplexity', role: 'assistant' },
  { name: 'Google-Extended', operator: 'Google', role: 'training' },
  { name: 'DuckAssistBot', operator: 'DuckDuckGo', role: 'search' },
  { name: 'Applebot-Extended', operator: 'Apple', role: 'training' },
  { name: 'Meta-ExternalAgent', operator: 'Meta', role: 'training' },
  { name: 'Bytespider', operator: 'ByteDance', role: 'training' },
  { name: 'CCBot', operator: 'Common Crawl', role: 'training' },
  { name: 'Amazonbot', operator: 'Amazon', role: 'search' },
  { name: 'MistralAI-User', operator: 'Mistral', role: 'assistant' },
];

Actor.main(async () => {
  const input = (await Actor.getInput()) || {};
  const urls = Array.isArray(input.urls) && input.urls.length
    ? input.urls
    : input.url
      ? [input.url]
      : ['https://example.com'];
  const testUaBlocking = input.testUaBlocking !== false;

  for (const targetUrl of urls.slice(0, 500)) {
    const result = await auditGeo(targetUrl, { testUaBlocking });
    await Actor.pushData(result);
    if (!result.error) await chargeSafe('url-audited');
  }
});

async function auditGeo(targetUrl, opts) {
  let origin;
  try {
    origin = new URL(targetUrl).origin;
  } catch (_) {
    return { url: targetUrl, error: 'invalid-url', scannedAt: new Date().toISOString() };
  }

  // --- 1. Page fetch (browser UA) — raw HTML, exactly what non-JS AI crawlers see
  const page = await tryFetch(targetUrl, BROWSER_UA);
  if (!page.ok) {
    return { url: targetUrl, error: page.error || `HTTP ${page.status}`, scannedAt: new Date().toISOString() };
  }
  const html = page.body || '';

  // --- 2. UA-block test (GPTBot UA on the same URL)
  let uaBlockTest = null;
  if (opts.testUaBlocking) {
    const botResp = await tryFetch(targetUrl, GPTBOT_UA);
    const blockedStatuses = [401, 403, 406, 429, 451, 503];
    uaBlockTest = {
      browserStatus: page.status,
      gptBotStatus: botResp.ok || botResp.status ? botResp.status : null,
      cdnBlocksAiBots:
        page.status >= 200 && page.status < 300 &&
        (botResp.status ? blockedStatuses.includes(botResp.status) : false),
    };
  }

  // --- 3. robots.txt per-bot matrix
  const robotsResp = await tryFetch(`${origin}/robots.txt`, BROWSER_UA);
  const robotsTxt = robotsResp.ok && robotsResp.status === 200 ? robotsResp.body || '' : '';
  const { groups, sitemaps } = parseRobots(robotsTxt);
  const botAccess = AI_BOTS.map((bot) => ({
    bot: bot.name,
    operator: bot.operator,
    role: bot.role,
    allowed: robotsTxt ? isAllowed(groups, bot.name) : true,
    explicitlyNamed: robotsTxt ? groups.some((g) => g.agents.some((a) => a !== '*' && matchesAgent(a, bot.name))) : false,
  }));
  const searchBotsBlocked = botAccess.filter((b) => b.role === 'search' && !b.allowed);
  const assistantBotsBlocked = botAccess.filter((b) => b.role === 'assistant' && !b.allowed);
  const trainingBotsBlocked = botAccess.filter((b) => b.role === 'training' && !b.allowed);

  // --- 4. llms.txt
  const llms = await tryFetch(`${origin}/llms.txt`, BROWSER_UA);
  const llmsFull = await tryFetch(`${origin}/llms-full.txt`, BROWSER_UA);
  const hasLlmsTxt = llms.ok && llms.status === 200 && looksLikeText(llms);
  const hasLlmsFullTxt = llmsFull.ok && llmsFull.status === 200 && looksLikeText(llmsFull);

  // --- 5. Content extractability (no-JS view)
  const text = extractText(html);
  const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
  const h1Count = countMatches(html, /<h1[\s>]/gi);
  const h2Count = countMatches(html, /<h2[\s>]/gi);
  const hasSemantic = /<(main|article)[\s>]/i.test(html);
  const looksLikeJsShell =
    words < 150 && /<div[^>]+id=["'](root|app|__next|___gatsby)["']/i.test(html);

  // --- 6. Structured data
  const jsonLdTypes = extractJsonLdTypes(html);
  const hasAnswerFriendlySchema = jsonLdTypes.some((t) =>
    /^(FAQPage|QAPage|HowTo|Article|NewsArticle|BlogPosting|Organization|Product|LocalBusiness)$/i.test(t));

  // --- 7. Meta / E-E-A-T signals
  const title = metaTag(html, /<title[^>]*>([\s\S]*?)<\/title>/i);
  const metaDescription = metaContent(html, 'description');
  const canonical = (html.match(/<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']+)["']/i) ||
    html.match(/<link[^>]+href=["']([^"']+)["'][^>]*rel=["']canonical["']/i) || [])[1] || null;
  const publishedDate = metaProperty(html, 'article:published_time') ||
    (html.match(/"datePublished"\s*:\s*"([^"]+)"/) || [])[1] || null;
  const author = metaContent(html, 'author') ||
    (html.match(/"author"\s*:\s*\{[^}]*"name"\s*:\s*"([^"]+)"/) || [])[1] || null;

  // --- 8. Sitemap
  let hasSitemap = sitemaps.length > 0;
  if (!hasSitemap) {
    const sm = await tryFetch(`${origin}/sitemap.xml`, BROWSER_UA, 'HEAD');
    hasSitemap = Boolean(sm.ok && sm.status === 200);
  }

  // --- Scoring ---
  let score = 100;
  const recommendations = [];
  const rec = (priority, issue, fix) => recommendations.push({ priority, issue, fix });

  if (searchBotsBlocked.length > 0) {
    const names = searchBotsBlocked.map((b) => b.bot).join(', ');
    score -= Math.min(30, searchBotsBlocked.length * 6);
    rec('high', `robots.txt blocks AI search crawlers: ${names}`,
      'Allow these bots in robots.txt — blocked sites cannot appear in ChatGPT Search, Perplexity, or Claude answers.');
  }
  if (assistantBotsBlocked.length > 0) {
    const names = assistantBotsBlocked.map((b) => b.bot).join(', ');
    score -= Math.min(10, assistantBotsBlocked.length * 4);
    rec('medium', `robots.txt blocks on-demand assistant fetchers: ${names}`,
      'These bots fetch a page live when a user asks about it. Blocking them means assistants cannot read or cite your pages even when asked directly.');
  }
  if (uaBlockTest && uaBlockTest.cdnBlocksAiBots) {
    score -= 20;
    rec('high', `CDN/WAF blocks AI crawlers by user-agent (browser got ${uaBlockTest.browserStatus}, GPTBot UA got ${uaBlockTest.gptBotStatus})`,
      'A firewall rule (e.g. Cloudflare "Block AI bots") is rejecting AI crawlers regardless of robots.txt. Disable it or allowlist the AI search bots you want visibility in.');
  }
  if (looksLikeJsShell) {
    score -= 20;
    rec('high', `Page is a JavaScript shell — only ${words} words of extractable text without JS`,
      'AI crawlers do not execute JavaScript. Use server-side rendering (SSR) or static generation so your content exists in the raw HTML.');
  } else if (words < 100) {
    score -= 10;
    rec('medium', `Very little extractable text (${words} words)`,
      'Answer engines favor pages with substantive, self-contained text content in the raw HTML.');
  }
  if (!hasLlmsTxt) {
    score -= 10;
    rec('medium', 'No llms.txt file',
      `Publish ${origin}/llms.txt — a markdown index of your key pages for LLMs. Emerging standard already read by several AI crawlers.`);
  }
  if (jsonLdTypes.length === 0) {
    score -= 10;
    rec('medium', 'No JSON-LD structured data',
      'Add schema.org JSON-LD (Organization + Article/FAQPage/Product as appropriate). Answer engines use it to ground entities and quote answers.');
  } else if (!hasAnswerFriendlySchema) {
    score -= 5;
    rec('low', `JSON-LD present (${jsonLdTypes.join(', ')}) but no answer-friendly types`,
      'Add FAQPage, Article, HowTo, or Organization schema — the types answer engines quote most.');
  }
  if (!metaDescription) {
    score -= 5;
    rec('low', 'No meta description', 'Add one — AI search results frequently reuse it as the snippet.');
  }
  if (!publishedDate && !author) {
    score -= 5;
    rec('low', 'No authorship or date signals (E-E-A-T)',
      'Add datePublished/dateModified and author markup. Answer engines weigh freshness and attribution when choosing sources to cite.');
  }
  if (h1Count === 0) {
    score -= 5;
    rec('low', 'No <h1> heading', 'Give the page one clear H1 and a logical H2 outline — extraction models segment content by headings.');
  }
  if (!hasSitemap) {
    score -= 5;
    rec('low', 'No sitemap found', 'Publish /sitemap.xml and reference it in robots.txt so crawlers discover all pages.');
  }
  if (!targetUrl.startsWith('https://')) {
    score -= 10;
    rec('high', 'Not served over HTTPS', 'AI crawlers deprioritize or skip plain-HTTP pages.');
  }
  if (trainingBotsBlocked.length > 0) {
    // No deduction — opting out of training is a legitimate choice. Informational only.
    rec('info', `Training-data crawlers blocked: ${trainingBotsBlocked.map((b) => b.bot).join(', ')}`,
      'No action needed — blocking training-only bots does not affect AI search visibility.');
  }

  score = Math.max(0, score);
  let grade;
  if (score >= 95) grade = 'A+';
  else if (score >= 85) grade = 'A';
  else if (score >= 70) grade = 'B';
  else if (score >= 55) grade = 'C';
  else if (score >= 40) grade = 'D';
  else grade = 'F';

  return {
    url: targetUrl,
    finalUrl: page.finalUrl,
    httpStatus: page.status,
    grade,
    score,
    aiCrawlerAccess: {
      hasRobotsTxt: Boolean(robotsTxt),
      searchBotsAllowed: botAccess.filter((b) => b.role === 'search' && b.allowed).length,
      searchBotsTotal: botAccess.filter((b) => b.role === 'search').length,
      bots: botAccess,
    },
    uaBlockTest,
    llmsTxt: { present: hasLlmsTxt, fullPresent: hasLlmsFullTxt },
    contentExtractability: {
      wordsWithoutJs: words,
      looksLikeJsShell,
      h1Count,
      h2Count,
      hasSemanticTags: hasSemantic,
    },
    structuredData: { jsonLdTypes, hasAnswerFriendlySchema },
    contentSignals: {
      title: title ? title.slice(0, 200) : null,
      metaDescription: metaDescription ? metaDescription.slice(0, 300) : null,
      canonical,
      publishedDate,
      author,
    },
    hasSitemap,
    recommendations,
    scannedAt: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// robots.txt parsing (RFC 9309-style group matching)

function parseRobots(txt) {
  const groups = [];
  const sitemaps = [];
  let current = null;
  let lastWasAgent = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim();
    if (!line) continue;
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const field = m[1].toLowerCase();
    const value = m[2].trim();
    if (field === 'user-agent') {
      if (!lastWasAgent || !current) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if (field === 'allow' || field === 'disallow') {
      if (current) current.rules.push({ type: field, path: value });
      lastWasAgent = false;
    } else {
      if (field === 'sitemap' && value) sitemaps.push(value);
      lastWasAgent = false;
    }
  }
  return { groups, sitemaps };
}

function matchesAgent(agentToken, botName) {
  // Crawlers match when the robots.txt token is a case-insensitive
  // prefix/substring of the bot's product token.
  const a = agentToken.toLowerCase();
  const b = botName.toLowerCase();
  return a !== '*' && (b.includes(a) || a.includes(b));
}

function isAllowed(groups, botName, path = '/') {
  // Pick the most specific group set: groups naming this bot, else '*' groups.
  let applicable = groups.filter((g) => g.agents.some((a) => matchesAgent(a, botName)));
  if (applicable.length === 0) {
    applicable = groups.filter((g) => g.agents.includes('*'));
  }
  if (applicable.length === 0) return true;

  // Longest-match rule evaluation for the path; Allow wins ties.
  let best = null; // {type, len}
  for (const g of applicable) {
    for (const r of g.rules) {
      if (r.path === '') {
        // "Disallow:" (empty) = allow everything; weakest possible match
        if (!best) best = { type: 'allow', len: 0 };
        continue;
      }
      if (pathMatches(r.path, path)) {
        const len = r.path.replace(/\*/g, '').length;
        if (!best || len > best.len || (len === best.len && r.type === 'allow')) {
          best = { type: r.type, len };
        }
      }
    }
  }
  return !best || best.type === 'allow';
}

function pathMatches(pattern, path) {
  // robots.txt patterns: '*' wildcard, '$' end anchor, otherwise prefix match.
  const esc = pattern
    .replace(/[.+?^{}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*');
  const re = pattern.endsWith('$')
    ? new RegExp('^' + esc.slice(0, -1) + '$')
    : new RegExp('^' + esc);
  return re.test(path);
}

// ---------------------------------------------------------------------------
// HTML helpers

function extractText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function countMatches(html, re) {
  const m = html.match(re);
  return m ? m.length : 0;
}

function extractJsonLdTypes(html) {
  const types = new Set();
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    try {
      const data = JSON.parse(m[1]);
      collectTypes(data, types);
    } catch (_) { /* malformed JSON-LD — skip */ }
  }
  return Array.from(types);
}

function collectTypes(node, types) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) collectTypes(item, types);
    return;
  }
  const t = node['@type'];
  if (typeof t === 'string') types.add(t);
  else if (Array.isArray(t)) t.forEach((x) => typeof x === 'string' && types.add(x));
  if (node['@graph']) collectTypes(node['@graph'], types);
}

function metaTag(html, re) {
  const m = html.match(re);
  return m ? m[1].replace(/\s+/g, ' ').trim() : null;
}

function metaContent(html, name) {
  const re1 = new RegExp(`<meta[^>]+name=["']${name}["'][^>]*content=["']([^"']*)["']`, 'i');
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*name=["']${name}["']`, 'i');
  const m = html.match(re1) || html.match(re2);
  return m && m[1].trim() ? m[1].trim() : null;
}

function metaProperty(html, prop) {
  const re1 = new RegExp(`<meta[^>]+property=["']${prop}["'][^>]*content=["']([^"']*)["']`, 'i');
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*property=["']${prop}["']`, 'i');
  const m = html.match(re1) || html.match(re2);
  return m && m[1].trim() ? m[1].trim() : null;
}

function looksLikeText(resp) {
  // Guard against SPAs serving index.html for any path (fake 200s)
  const body = (resp.body || '').trim();
  if (!body) return false;
  if (/^\s*</.test(body)) return false; // HTML, not a text/markdown llms.txt
  return true;
}

async function tryFetch(url, userAgent, method = 'GET') {
  try {
    const r = await fetch(url, {
      method,
      headers: { 'user-agent': userAgent, accept: '*/*' },
      redirect: 'follow',
      signal: AbortSignal.timeout(20000),
    });
    let body = null;
    if (method === 'GET') {
      try {
        body = await r.text();
        if (body.length > 2_000_000) body = body.slice(0, 2_000_000);
      } catch (_) { body = null; }
    }
    return { ok: r.ok, status: r.status, finalUrl: r.url, body };
  } catch (err) {
    return { ok: false, status: null, error: err.message, body: null };
  }
}
