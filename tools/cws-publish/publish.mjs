// Chrome Web Store API v2 client. No browser and no sign-in: it logs in with a
// Google service account key file. Setup steps: docs/cws-api-setup.md
//
//   node tools/cws-publish/publish.mjs status [item ...]      (default: all in items.json)
//   node tools/cws-publish/publish.mjs stats  [item ...]      (last 7 days, plus rating)
//   node tools/cws-publish/publish.mjs upload <item> <zipPath>
//   node tools/cws-publish/publish.mjs submit <item>
//
// <item> is a short name from items.json or a 32-letter extension ID.
// Optional settings in C:\Users\colet\.env:
//   CWS_SERVICE_ACCOUNT_FILE  path to the key file (default below)
//   CWS_PUBLISHER_ID          publisher ID (default below, not a secret)

import { createSign } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ENV_PATH = 'C:/Users/colet/.env';
const DEFAULT_KEY_FILE = 'C:/Users/colet/.secrets/cws-service-account.json';
const DEFAULT_PUBLISHER_ID = 'd59e16fe-786e-4bba-bd46-05e75a540acf';
const SCOPE = 'https://www.googleapis.com/auth/chromewebstore';
const HOST = 'https://chromewebstore.googleapis.com';
const REQUEST_TIMEOUT_MS = 60000;
const ITEMS = JSON.parse(readFileSync(new URL('./items.json', import.meta.url), 'utf8'));

const USAGE = 'usage: status [item ...] | stats [item ...] | upload <item> <zip> | submit <item>';

// Read one setting from the environment, or from the .env file.
function setting(name) {
  if (process.env[name]) return process.env[name];
  if (!existsSync(ENV_PATH)) return null;
  const line = readFileSync(ENV_PATH, 'utf8').split(/\r?\n/).find((l) => l.startsWith(name + '='));
  return line ? line.slice(name.length + 1).trim().replace(/^["']|["']$/g, '') : null;
}

// Turn a short name or an ID into an ID.
export function resolveItem(nameOrId) {
  const id = Object.hasOwn(ITEMS, nameOrId) ? ITEMS[nameOrId] : nameOrId;
  if (!/^[a-p]{32}$/.test(id || '')) throw new Error(`Unknown item "${nameOrId}". Add it to items.json or use its 32-letter ID.`);
  return id;
}

// Build the signed request that Google exchanges for a one-hour access token.
export function buildJwt(key, nowSeconds = Math.floor(Date.now() / 1000)) {
  const encode = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
  const claims = {
    iss: key.client_email,
    scope: SCOPE,
    aud: 'https://oauth2.googleapis.com/token',
    iat: nowSeconds,
    exp: nowSeconds + 3600
  };
  const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode(claims)}`;
  return `${unsigned}.${createSign('RSA-SHA256').update(unsigned).sign(key.private_key, 'base64url')}`;
}

// Send a request and return its JSON. Any HTTP error becomes a readable Error.
async function request(url, options = {}) {
  const res = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS), ...options });
  const text = await res.text();
  let body;
  try { body = text ? JSON.parse(text) : {}; } catch { body = { raw: text.slice(0, 500) }; }
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${JSON.stringify(body.error ?? body)}`);
  return body;
}

export async function getAccessToken(key) {
  const body = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion: buildJwt(key)
  });
  return (await request('https://oauth2.googleapis.com/token', { method: 'POST', body })).access_token;
}

// OAuth path: the org blocks service-account keys, so an Internal OAuth app
// (refresh tokens never expire for Internal apps) is the standing login.
async function getOauthToken() {
  const body = new URLSearchParams({
    client_id: setting('CWS_CLIENT_ID'),
    client_secret: setting('CWS_CLIENT_SECRET'),
    refresh_token: setting('CWS_REFRESH_TOKEN'),
    grant_type: 'refresh_token'
  });
  return (await request('https://oauth2.googleapis.com/token', { method: 'POST', body })).access_token;
}

// One-time: run the loopback consent flow and store the refresh token in .env.
async function getToken() {
  const { createServer } = await import('node:http');
  const { appendFileSync } = await import('node:fs');
  const id = setting('CWS_CLIENT_ID');
  if (!id) throw new Error('CWS_CLIENT_ID missing from .env — follow docs/cws-api-setup.md first.');
  const redirect = 'http://localhost:8765';
  const url = 'https://accounts.google.com/o/oauth2/v2/auth?response_type=code'
    + '&scope=' + encodeURIComponent(SCOPE)
    + '&client_id=' + encodeURIComponent(id)
    + '&redirect_uri=' + encodeURIComponent(redirect)
    + '&access_type=offline&prompt=consent';
  console.log('\nOpen this URL in a browser signed in as hello@kindlingandhammer.com:\n\n' + url + '\n\nWaiting for the approval redirect on ' + redirect + ' ...');
  const code = await new Promise((resolve) => {
    const srv = createServer((req, res) => {
      const c = new URL(req.url, redirect).searchParams.get('code');
      res.end(c ? 'Done - you can close this tab.' : 'No code in request.');
      if (c) { srv.close(); resolve(c); }
    }).listen(8765);
  });
  const body = new URLSearchParams({
    code, client_id: id, client_secret: setting('CWS_CLIENT_SECRET'),
    redirect_uri: redirect, grant_type: 'authorization_code'
  });
  const tok = await request('https://oauth2.googleapis.com/token', { method: 'POST', body });
  if (!tok.refresh_token) throw new Error('Google returned no refresh token: ' + JSON.stringify(tok).slice(0, 200));
  appendFileSync(ENV_PATH, `CWS_REFRESH_TOKEN=${tok.refresh_token}\n`);
  console.log('CWS_REFRESH_TOKEN written to .env — API publishing is live.');
}

export function createClient({ token, publisherId, pollMs = 3000, maxPolls = 20 }) {
  const headers = { Authorization: `Bearer ${token}` };
  const path = (id) => `publishers/${publisherId}/items/${id}`;
  const status = (id) => request(`${HOST}/v2/${path(id)}:fetchStatus`, { headers });

  async function upload(id, zip) {
    const result = await request(`${HOST}/upload/v2/${path(id)}:upload`, { method: 'POST', headers, body: zip });
    let state = result.uploadState;
    // Large packages are processed in the background, so wait for the outcome.
    for (let i = 0; /IN_PROGRESS$/.test(state) && i < maxPolls; i++) {
      await new Promise((resolve) => setTimeout(resolve, pollMs));
      state = (await status(id)).lastAsyncUploadState;
    }
    if (state !== 'SUCCEEDED') throw new Error(`Upload did not succeed (state: ${state}).`);
    return { ...result, uploadState: state };
  }

  // Sends the uploaded draft to Google's review. It goes live once approved.
  const submit = (id) => request(`${HOST}/v2/${path(id)}:publish`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: '{}'
  });

  async function stats(id, today = new Date()) {
    const first = new Date(today.getTime() - 7 * 86400000);
    const query = new URLSearchParams();
    for (const [name, d] of [['firstDate', first], ['lastDate', today]]) {
      query.set(`timeSpec.${name}.year`, d.getUTCFullYear());
      query.set(`timeSpec.${name}.month`, d.getUTCMonth() + 1);
      query.set(`timeSpec.${name}.day`, d.getUTCDate());
    }
    for (const m of ['users-7d', 'installs', 'uninstalls', 'impressions', 'page-views']) query.append('metrics', m);
    const [metrics, rating] = await Promise.all([
      request(`${HOST}/v2/${path(id)}:queryMetrics?${query}`, { headers }),
      request(`${HOST}/v2/${path(id)}/ratingSummary`, { headers })
    ]);
    return { metricRows: metrics.metricRows ?? [], rating: rating.rating, ratingCount: rating.ratingCount };
  }

  return { status, upload, submit, stats };
}

function loadKey() {
  const file = setting('CWS_SERVICE_ACCOUNT_FILE') || DEFAULT_KEY_FILE;
  if (!existsSync(file)) throw new Error(`No key file at ${file}. Follow docs/cws-api-setup.md first.`);
  const key = JSON.parse(readFileSync(file, 'utf8'));
  if (!key.client_email || !key.private_key) throw new Error(`${file} is not a service account key.`);
  return key;
}

async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (command === 'get-token') return getToken();
  const valid = { status: true, stats: true, upload: args.length === 2, submit: args.length === 1 };
  if (!Object.hasOwn(valid, command ?? '') || !valid[command]) throw new Error(USAGE);

  // Check the inputs before logging in, so typos fail fast.
  const names = command === 'upload' ? [args[0]] : args.length ? args : Object.keys(ITEMS);
  const ids = names.map(resolveItem);
  const zip = command === 'upload' ? readFileSync(args[1]) : null;

  // Prefer the OAuth refresh token; fall back to a service-account key file.
  const token = setting('CWS_REFRESH_TOKEN') ? await getOauthToken() : await getAccessToken(loadKey());
  const client = createClient({ token, publisherId: setting('CWS_PUBLISHER_ID') || DEFAULT_PUBLISHER_ID });

  // One failing item must not hide the results of the others.
  const results = await Promise.allSettled(ids.map((id) => client[command](id, ...(zip ? [zip] : []))));
  results.forEach((r, i) => {
    console.log(`\n${names[i]}`);
    if (r.status === 'fulfilled') return console.log(JSON.stringify(r.value, null, 2));
    console.error(`FAILED: ${r.reason.message}`);
    process.exitCode = 1;
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((e) => { console.error(e.message); process.exitCode = 1; });
}
