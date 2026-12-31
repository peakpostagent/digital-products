// Chrome Web Store Publish API client — no browser, no sign-in.
//   node tools/cws-publish/publish.mjs get-token
//   node tools/cws-publish/publish.mjs upload <zipPath> <itemId>
//   node tools/cws-publish/publish.mjs submit <itemId>
//   node tools/cws-publish/publish.mjs status <itemId>
// Reads CWS_CLIENT_ID / CWS_CLIENT_SECRET / CWS_REFRESH_TOKEN from C:\Users\colet\.env

import { readFileSync, appendFileSync } from 'node:fs';
import { createInterface } from 'node:readline';

const ENV_PATH = 'C:/Users/colet/.env';

function env(name) {
  const line = readFileSync(ENV_PATH, 'utf8').split(/\r?\n/)
    .find((l) => l.startsWith(name + '='));
  return line ? line.slice(name.length + 1).trim().replace(/^"|"$/g, '') : null;
}

async function accessToken() {
  const body = new URLSearchParams({
    client_id: env('CWS_CLIENT_ID'),
    client_secret: env('CWS_CLIENT_SECRET'),
    refresh_token: env('CWS_REFRESH_TOKEN'),
    grant_type: 'refresh_token'
  });
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body });
  const j = await r.json();
  if (!j.access_token) throw new Error('token refresh failed: ' + JSON.stringify(j));
  return j.access_token;
}

// One-time: exchange a consent code for a refresh token (desktop-app OOB-style flow).
async function getToken() {
  const id = env('CWS_CLIENT_ID');
  if (!id) { console.error('CWS_CLIENT_ID missing from .env — do the setup doc first.'); process.exit(1); }
  const url = 'https://accounts.google.com/o/oauth2/v2/auth?response_type=code'
    + '&scope=' + encodeURIComponent('https://www.googleapis.com/auth/chromewebstore')
    + '&client_id=' + encodeURIComponent(id)
    + '&redirect_uri=' + encodeURIComponent('http://localhost:8765')
    + '&access_type=offline&prompt=consent';
  console.log('\nOpen this URL in your own browser, approve with hello@kindlingandhammer.com:\n\n' + url + '\n');
  // Catch the redirect on localhost so nothing needs pasting.
  const { createServer } = await import('node:http');
  const code = await new Promise((resolve) => {
    const srv = createServer((req, res) => {
      const c = new URL(req.url, 'http://localhost:8765').searchParams.get('code');
      res.end(c ? 'Done - you can close this tab.' : 'No code.');
      if (c) { srv.close(); resolve(c); }
    }).listen(8765);
  });
  const body = new URLSearchParams({
    code, client_id: id, client_secret: env('CWS_CLIENT_SECRET'),
    redirect_uri: 'http://localhost:8765', grant_type: 'authorization_code'
  });
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body });
  const j = await r.json();
  if (!j.refresh_token) { console.error('No refresh token: ' + JSON.stringify(j)); process.exit(1); }
  appendFileSync(ENV_PATH, `\nCWS_REFRESH_TOKEN=${j.refresh_token}\n`);
  console.log('CWS_REFRESH_TOKEN written to .env — API publishing is live.');
}

const API = 'https://www.googleapis.com/chromewebstore/v1.1';
const UP  = 'https://www.googleapis.com/upload/chromewebstore/v1.1';

async function main() {
  const [cmd, a, b] = process.argv.slice(2);
  if (cmd === 'get-token') return getToken();
  const tok = await accessToken();
  const H = { Authorization: 'Bearer ' + tok, 'x-goog-api-version': '2' };
  if (cmd === 'upload') {
    const r = await fetch(`${UP}/items/${b}`, { method: 'PUT', headers: H, body: readFileSync(a) });
    console.log(JSON.stringify(await r.json(), null, 2));
  } else if (cmd === 'submit') {
    const r = await fetch(`${API}/items/${a}/publish`, { method: 'POST', headers: H });
    console.log(JSON.stringify(await r.json(), null, 2));
  } else if (cmd === 'status') {
    const r = await fetch(`${API}/items/${a}?projection=DRAFT`, { headers: H });
    console.log(JSON.stringify(await r.json(), null, 2));
  } else {
    console.log('usage: get-token | upload <zip> <itemId> | submit <itemId> | status <itemId>');
  }
}
main().catch((e) => { console.error(e.message); process.exit(1); });
