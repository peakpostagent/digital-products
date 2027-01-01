// Pre-submission double-check for Chrome Web Store listings.
//   node tools/cws-publish/preflight.mjs extensions/<name>
//
// Born from the PeakRec double rejection (Dec 2026): the artwork was clean on
// disk but the listing still served an old "100% free" image, because uploads
// into a full screenshot gallery silently no-op. This script verifies the
// local half and prints the listing-side steps that must be done by hand.
//
// Exit code 1 = at least one FAIL; fix before any dashboard sitting.

import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';

// Google's Red Nickel keyword list, plus the literal that got PeakRec.
const BANNED = [/\bfree\b/i, /\bnew\b/i, /\bpremium\b/i, /\brecommended\b/i, /#1/, /\b100%\b/];

const dir = process.argv[2];
if (!dir) { console.error('usage: node preflight.mjs <extension dir>'); process.exit(1); }

const shotsDir = path.join(dir, 'store-listing', 'screenshots');
const manifest = JSON.parse(readFileSync(path.join(dir, 'src', 'manifest.json'), 'utf8'));

let fails = 0, warns = 0;
const fail = (m) => { console.log('FAIL  ' + m); fails++; };
const warn = (m) => { console.log('warn  ' + m); warns++; };
const ok = (m) => console.log('ok    ' + m);

// What a reviewer sees in a template: text outside tags, style and script.
function visibleText(html) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/gi, ' ');
}

function bannedIn(text) {
  return BANNED.filter((re) => re.test(text)).map(String);
}

// 1. Image templates: banned marketing keywords are a hard fail (media is
//    exactly what Red Nickel cites).
const templates = existsSync(shotsDir) ? readdirSync(shotsDir).filter((f) => f.endsWith('.html')) : [];
if (!templates.length) warn(`no HTML templates in ${shotsDir}`);
for (const f of templates) {
  const hits = bannedIn(visibleText(readFileSync(path.join(shotsDir, f), 'utf8')));
  hits.length ? fail(`${f}: banned keyword(s) in visible text: ${hits.join(' ')}`) : ok(`${f}: clean`);
}

// 2. Renders must exist and be newer than their templates.
for (const f of templates) {
  if (f === 'icon.html') continue;
  const png = path.join(shotsDir, f.replace(/\.html$/, '.png'));
  if (!existsSync(png)) { fail(`${f}: no rendered PNG`); continue; }
  statSync(png).mtimeMs >= statSync(path.join(shotsDir, f)).mtimeMs
    ? ok(`${path.basename(png)}: fresh`)
    : fail(`${path.basename(png)}: STALE — rendered before its template was last edited`);
}

// 3. Item name and summary: Google's keyword list is about media, but a name
//    with 'free' invites the same reviewer attention. Warning only.
for (const [label, text] of [['manifest name', manifest.name], ['manifest description', manifest.description]]) {
  const hits = bannedIn(text || '');
  hits.length ? warn(`${label}: contains ${hits.join(' ')} — allowed in text fields, but reconsider`) : ok(`${label}: clean`);
}

// 4. Description file: same warning level.
const descFile = path.join(dir, 'store-listing', 'description.md');
if (existsSync(descFile)) {
  const hits = bannedIn(readFileSync(descFile, 'utf8'));
  hits.length ? warn(`description.md: contains ${hits.join(' ')} (text fields are not Red Nickel targets)`) : ok('description.md: clean');
}

console.log(`
---- LISTING-SIDE CHECKS (manual, in the dashboard sitting) ----
1. BEFORE uploading graphics: record every image's googleusercontent URL.
2. DELETE every image slot you intend to replace. Never upload into a full
   gallery: a 5/5 screenshots gallery silently ignores new uploads.
3. AFTER uploading: re-read the img URLs. Every replaced slot must have a NEW
   URL, and the count must match the plan.
4. Download each listing image full-size (append =s800) and LOOK at every one.
   The listing is the truth; local files are not.
5. Only then: Save draft -> Submit for review.
----------------------------------------------------------------`);

console.log(`\n${fails} fail(s), ${warns} warning(s).`);
if (fails) process.exit(1);
