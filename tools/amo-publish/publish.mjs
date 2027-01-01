// Browserless Firefox Add-ons (AMO) publishing via the addons.mozilla.org v5 API.
//
// Auth: JWT (HS256) minted per-request from AMO_JWT_ISSUER / AMO_JWT_SECRET in
// C:\Users\colet\.env — generate the pair once at
// https://addons.mozilla.org/en-US/developers/addon/api/key/
//
// Commands:
//   node publish.mjs upload <zip>                upload a build, poll validation
//   node publish.mjs create <upload-uuid>        create a NEW listed add-on from an upload
//   node publish.mjs version <guid> <upload-uuid>  add a version to an existing add-on
//   node publish.mjs status <guid>               show an add-on's current state
//
// Typical first release:  upload -> (validation passes) -> create
// Typical update:         upload -> version
//
// items.json maps short names to gecko GUIDs, same pattern as tools/cws-publish.

import { createHmac } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { basename } from 'node:path';

const ENV_PATH = 'C:/Users/colet/.env';
const API = 'https://addons.mozilla.org/api/v5';

function setting(name) {
  if (!existsSync(ENV_PATH)) return '';
  const line = readFileSync(ENV_PATH, 'utf8')
    .split(/\r?\n/)
    .find((l) => l.startsWith(name + '='));
  return line ? line.slice(name.length + 1).trim().replace(/^"|"$/g, '') : '';
}

function b64url(buf) {
  return Buffer.from(buf).toString('base64url');
}

// AMO requires a fresh short-lived JWT on every request (max age 5 min).
function jwt() {
  const issuer = setting('AMO_JWT_ISSUER');
  const secret = setting('AMO_JWT_SECRET');
  if (!issuer || !secret) {
    throw new Error('AMO_JWT_ISSUER / AMO_JWT_SECRET missing from ' + ENV_PATH);
  }
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = b64url(JSON.stringify({
    iss: issuer,
    jti: Math.random().toString(36).slice(2) + now,
    iat: now,
    exp: now + 300,
  }));
  const sig = createHmac('sha256', secret).update(header + '.' + payload).digest('base64url');
  return header + '.' + payload + '.' + sig;
}

async function api(method, path, body, isForm) {
  const headers = { Authorization: 'JWT ' + jwt() };
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  const res = await fetch(API + path, {
    method,
    headers,
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { raw: text.slice(0, 500) }; }
  if (!res.ok) {
    throw new Error(`${method} ${path} -> HTTP ${res.status}: ${JSON.stringify(json).slice(0, 600)}`);
  }
  return json;
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function upload(zipPath) {
  if (!existsSync(zipPath)) throw new Error('zip not found: ' + zipPath);
  const form = new FormData();
  form.append('upload', new Blob([readFileSync(zipPath)], { type: 'application/zip' }), basename(zipPath));
  form.append('channel', 'listed');
  let u = await api('POST', '/addons/upload/', form, true);
  console.log('upload uuid:', u.uuid);
  // Poll until AMO's validator finishes (usually well under a minute).
  for (let i = 0; i < 30 && !u.processed; i++) {
    await sleep(5000);
    u = await api('GET', `/addons/upload/${u.uuid}/`);
    console.log('  processed:', u.processed, ' valid:', u.valid);
  }
  if (u.validation) {
    const v = u.validation;
    console.log(`validation: errors=${v.errors} warnings=${v.warnings} notices=${v.notices}`);
    for (const m of (v.messages || []).slice(0, 15)) {
      console.log(`  [${m.type}] ${m.message}`);
    }
  }
  console.log(u.valid ? 'VALID — ready for create/version' : 'NOT VALID — fix errors above');
  return u;
}

async function main() {
  const [cmd, a, b] = process.argv.slice(2);
  if (cmd === 'upload') {
    await upload(a);
  } else if (cmd === 'create') {
    // New listed add-on from a validated upload. Categories/summary are read
    // from the manifest where possible; the rest is finished on the AMO site.
    const r = await api('POST', '/addons/addon/', { version: { upload: a } });
    console.log('created:', r.guid, r.slug, '| status:', r.status);
    console.log('listing url:', r.url);
  } else if (cmd === 'version') {
    const r = await api('POST', `/addons/addon/${a}/versions/`, { upload: b });
    console.log('new version:', r.version, '| id:', r.id);
  } else if (cmd === 'status') {
    const r = await api('GET', `/addons/addon/${a}/`);
    console.log(JSON.stringify({
      guid: r.guid, slug: r.slug, status: r.status,
      current_version: r.current_version && r.current_version.version,
      url: r.url,
    }, null, 1));
  } else {
    console.log('usage: node publish.mjs upload <zip> | create <upload-uuid> | version <guid> <upload-uuid> | status <guid>');
    process.exitCode = 1;
  }
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; });
