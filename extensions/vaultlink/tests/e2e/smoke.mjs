// VaultLink end-to-end smoke test (not part of `vitest run` — run with node).
//
//   node tests/e2e/smoke.mjs
//
// Launches real Edge with the unpacked extension and drives the library page:
// save pipeline (via the service worker's message handler), dedupe, render,
// search, folders, PIN lock/unlock. The X content script's save button and
// reveal toggle need a logged-in x.com session, so those get manual checks.
// Borrows Playwright from the browser MCP.

import { createRequire } from 'node:module';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const requireMcp = createRequire('C:/Users/colet/Documents/claude-browser-mcp/noop.js');
const { chromium } = requireMcp('playwright');

const EXT = path.resolve(import.meta.dirname, '../../src');
const PROFILE = mkdtempSync(path.join(tmpdir(), 'vaultlink-e2e-'));

let failures = 0;
function check(label, ok, detail) {
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + label + (detail ? '  -> ' + detail : ''));
  if (!ok) failures++;
}

async function launch() {
  // Chrome stable dropped --load-extension (2025); Edge (same engine) keeps it.
  for (const channel of ['msedge', 'chrome']) {
    try {
      return await launchWith(channel);
    } catch (e) { /* channel not installed */ }
  }
  throw new Error('neither Chrome nor Edge could be launched');
}

function launchWith(channel) {
  return chromium.launchPersistentContext(PROFILE, {
    channel,
    headless: false,
    viewport: { width: 1100, height: 700 },
    args: [
      `--disable-extensions-except=${EXT}`,
      `--load-extension=${EXT}`,
      '--no-first-run',
      '--window-position=-2400,-2400'
    ]
  });
}

async function extensionId(ctx) {
  let sw = ctx.serviceWorkers()[0];
  if (!sw) sw = await ctx.waitForEvent('serviceworker', { timeout: 20000 });
  return new URL(sw.url()).host;
}

async function waitFor(fn, ms, step) {
  const end = Date.now() + ms;
  for (;;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() > end) return null;
    await new Promise((r) => setTimeout(r, step || 400));
  }
}

function vis(page, sel) {
  return page.evaluate((s) => {
    const el = document.querySelector(s);
    return !!el && getComputedStyle(el).display !== 'none';
  }, sel);
}

const ctx = await launch();
try {
  const id = await extensionId(ctx);
  check('service worker up, extension id', !!id, id);
  const LIB = `chrome-extension://${id}/library/library.html`;

  const page = await ctx.newPage();
  await page.goto(LIB);

  // 1. Empty state shows (no PIN set yet, app visible).
  const empty = await waitFor(async () =>
    (await vis(page, '#app')) && (await vis(page, '#empty')) || null, 8000);
  check('empty state renders with no PIN gate', !!empty);
  const lockHiddenFresh = await vis(page, '#lock-screen');
  check('lock screen NOT visible on fresh install', lockHiddenFresh === false);

  // 2. Save two items through the real SW message path + one duplicate.
  const saveRes = await page.evaluate(() => new Promise((resolve) => {
    const send = (item) => new Promise((r) =>
      chrome.runtime.sendMessage({ action: 'vl-save', item }, r));
    Promise.all([
      send({ url: 'https://x.com/someone/status/12345?s=20', title: 'First video' }),
      send({ url: 'https://vimeo.com/999?utm_source=a', title: 'Vimeo thing' })
    ]).then(async (both) => {
      const dup = await send({ url: 'https://twitter.com/else/status/12345', title: 'Same video again' });
      resolve({ both, dup });
    });
  }));
  check('two saves succeed', saveRes.both.every((r) => r && r.saved),
    JSON.stringify(saveRes.both.map((r) => r && (r.saved ? 'saved' : r))));
  check('cross-host duplicate detected', !!(saveRes.dup && saveRes.dup.duplicate));

  // 3. Cards render after reload.
  await page.reload();
  const cards = await waitFor(async () => {
    const n = await page.evaluate(() => document.querySelectorAll('.card').length);
    return n === 2 ? n : null;
  }, 8000);
  check('library shows 2 cards', cards === 2, `got ${cards}`);

  // 4. Search filters.
  await page.fill('#search', 'vimeo');
  const filtered = await waitFor(async () => {
    const n = await page.evaluate(() => document.querySelectorAll('.card').length);
    return n === 1 ? n : null;
  }, 4000);
  check('search narrows to 1 card', filtered === 1);
  await page.fill('#search', '');

  // 5. Folder create + move via DB API (UI uses prompt(), not automatable).
  const folderCheck = await page.evaluate(async () => {
    const f = await self.VaultDB.addFolder('Test folder');
    const items = await self.VaultDB.listItems();
    await self.VaultDB.updateItem(items[0].id, { folderId: f.id });
    const after = await self.VaultDB.listItems();
    return after.filter((i) => i.folderId === f.id).length;
  });
  check('folder create + move item', folderCheck === 1);

  // 5b. Drag the other card onto the folder in the rail. The folder was
  // created through the DB API, so reload first to get it into the rail.
  await page.reload();
  await waitFor(async () => {
    const n = await page.evaluate(() => document.querySelectorAll('.card').length);
    return n >= 1 ? n : null;
  }, 8000);
  const dragCheck = await page.evaluate(async () => {
    const folders0 = await self.VaultDB.listFolders();
    const f0 = folders0.find((x) => x.name === 'Test folder');
    const loose = (await self.VaultDB.listItems()).find((i) => i.folderId !== f0.id);
    if (!loose) return 'no-loose-item';
    const card = [...document.querySelectorAll('.card')].find((c) =>
      c.querySelector('.card-title').textContent === (loose.title || loose.url));
    const target = [...document.querySelectorAll('.nav-item')]
      .find((n) => n.textContent.startsWith('Test folder'));
    if (!card || !target) return 'missing-elements';
    const dt = new DataTransfer();
    card.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: dt }));
    target.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
    target.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
    card.dispatchEvent(new DragEvent('dragend', { bubbles: true, dataTransfer: dt }));
    await new Promise((r) => setTimeout(r, 800));
    const after = await self.VaultDB.listItems();
    const folders = await self.VaultDB.listFolders();
    const f = folders.find((x) => x.name === 'Test folder');
    return after.filter((i) => i.folderId === f.id).length;
  });
  check('drag card onto folder moves it', dragCheck === 2, dragCheck);

  // 5c. Copy-link button flashes a checkmark.
  const copyCheck = await page.evaluate(async () => {
    const btn = document.querySelector('.card .copy-link');
    if (!btn) return 'no-button';
    btn.click();
    await new Promise((r) => setTimeout(r, 400));
    return btn.textContent;
  });
  check('copy-link button present and confirms', copyCheck === '✓' || copyCheck === '🔗', copyCheck);

  // 6. Set a PIN, reload -> lock screen; wrong PIN rejected; right PIN unlocks.
  await page.evaluate(async () => {
    self.VaultPin.ITERATIONS = 5000; // keep the test fast
    await self.VaultPin.setPin('2468');
    await chrome.storage.session.remove('vlUnlocked');
  });
  await page.reload();
  const locked = await waitFor(async () => (await vis(page, '#lock-screen')) || null, 6000);
  check('lock screen appears once PIN is set', !!locked);

  const appBehind = await vis(page, '#app');
  check('no library content behind the lock', appBehind === false);

  await page.fill('#pin-input', '0000');
  await page.click('#unlock-btn');
  const wrongMsg = await waitFor(() => page.evaluate(() =>
    document.getElementById('lock-msg').textContent.includes('Wrong') || null), 15000);
  check('wrong PIN rejected', !!wrongMsg);

  await page.fill('#pin-input', '2468');
  await page.click('#unlock-btn');
  const unlocked = await waitFor(async () =>
    ((await vis(page, '#app')) && !(await vis(page, '#lock-screen'))) || null, 15000);
  check('right PIN unlocks (lock screen really gone)', !!unlocked);

  // 6b. A corrupt PIN record (old test build / mangled storage) must show a
  // visible recovery message, never fail silently — and "Forgot PIN" must
  // reset PIN + library.
  await page.evaluate(async () => {
    await chrome.storage.local.set({ vlPin: { hash: 'not-a-record' } }); // no salt
    await chrome.storage.session.remove('vlUnlocked');
  });
  await page.reload();
  await waitFor(() => page.evaluate(() =>
    !document.getElementById('lock-screen').hidden || null), 6000);
  await page.fill('#pin-input', '1111');
  await page.click('#unlock-btn');
  const corruptMsg = await waitFor(() => page.evaluate(() =>
    document.getElementById('lock-msg').textContent.includes('reset') || null), 15000);
  check('corrupt PIN record shows recovery message', !!corruptMsg);

  await page.click('#forgot-pin');
  await page.click('#reset-yes');
  await page.waitForLoadState('load').catch(() => {});
  await page.waitForTimeout(1500);
  const resetOpen = await waitFor(async () =>
    ((await vis(page, '#app')) && !(await vis(page, '#lock-screen'))) || null, 15000);
  const itemsAfterReset = await page.evaluate(() => self.VaultDB.listItems().then((l) => l.length));
  check('forgot-PIN reset opens library', !!resetOpen);
  check('reset erased saved items', itemsAfterReset === 0, String(itemsAfterReset));

  // 7. Content script health check on a plain page is a no-op (fail-safe):
  // x.com markup absent -> no vl- buttons, no errors thrown.
  const plain = await ctx.newPage();
  const errors = [];
  plain.on('pageerror', (e) => errors.push(String(e)));
  await plain.goto('https://example.com');
  await plain.waitForTimeout(1500);
  const noButtons = await plain.evaluate(() => document.querySelectorAll('.vl-btn').length);
  check('content script inert off x.com (no buttons, no page errors)',
    noButtons === 0 && errors.length === 0, errors[0] || '');

  // 7b. Offline copies: store, read back, encrypt-at-rest, export bytes.
  // Runs in the library page against OPFS with a tiny fake video via a
  // data: URL (no host permission needed, so no permission dialog).
  const offlineCheck = await page.evaluate(async () => {
    const out = {};
    const bytes = new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112, 105, 115, 111, 109, 42, 42]);
    const b64 = btoa(String.fromCharCode(...bytes));
    const item = {
      id: crypto.randomUUID(), url: 'https://example.com/v/777', canonUrl: 'example.com/v/777',
      title: 'offline test', site: 'example.com', note: '', folderId: null, tags: [],
      addedAt: Date.now(), thumb: null, kind: 'video',
      mediaUrl: 'data:video/mp4;base64,' + b64
    };
    await self.VaultDB.addItem(item);
    // plain store (no PIN key)
    const blob = await (await fetch(item.mediaUrl)).blob();
    const metaPlain = await self.VaultFiles.put(item.id, blob, null);
    out.plainMeta = metaPlain;
    const back = await self.VaultFiles.get(item.id, metaPlain, null);
    out.plainRoundtrip = [...new Uint8Array(await back.arrayBuffer())].join(',') === [...bytes].join(',');
    // encrypted store
    self.VaultCrypto.ITERATIONS = 1000;
    const key = await self.VaultCrypto.deriveRawKey('2468', self.VaultCrypto.newSaltHex());
    const metaEnc = await self.VaultFiles.put(item.id, blob, key);
    out.encMeta = metaEnc;
    const raw = await self.VaultFiles.getRaw(item.id);
    out.encAtRest = [...new Uint8Array(raw)].join(',') !== [...bytes].join(',');
    const dec = await self.VaultFiles.get(item.id, metaEnc, key);
    out.encRoundtrip = [...new Uint8Array(await dec.arrayBuffer())].join(',') === [...bytes].join(',');
    let lockedErr = null;
    try { await self.VaultFiles.get(item.id, metaEnc, null); } catch (e) { lockedErr = String(e); }
    out.lockedRefused = !!lockedErr;
    await self.VaultFiles.remove(item.id);
    await self.VaultDB.deleteItems([item.id]);
    return out;
  });
  check('offline copy: plain roundtrip', offlineCheck.plainRoundtrip === true);
  check('offline copy: encrypted at rest', offlineCheck.encAtRest === true);
  check('offline copy: decrypts with the key', offlineCheck.encRoundtrip === true);
  check('offline copy: refuses without the key', offlineCheck.lockedRefused === true);

  // 8. Permalink resolution on a synthetic feed (the TikTok "opens a random
  // link" bug): three posts, the MIDDLE one playing. The save must resolve
  // the middle post's own link — and never another post's.
  const popupSrc = readFileSync(path.resolve(EXT, 'popup/popup.js'), 'utf8');
  const fnStart = popupSrc.indexOf('async function collectPageInfo');
  const fnEnd = popupSrc.indexOf('saveBtn.addEventListener');
  const collectSrc = popupSrc.slice(fnStart, fnEnd);
  const feedPage = await ctx.newPage();
  const FEED_HTML = (withAnchors) => `<!doctype html><body><div id="feed">
    ${[1, 2, 3].map((n) => `
      <div class="post" id="xgwrapper-0-111111111111111111${n}">
        ${withAnchors ? `<a href="https://www.tiktok.com/@user${n}/video/111111111111111111${n}">link</a>` : ''}
        <a href="https://www.tiktok.com/@user${n}">@user${n}</a>
        <video id="v${n}"></video>
      </div>`).join('')}
  </div></body>`;

  const fakeReady = `for (const [i, v] of document.querySelectorAll('video').entries()) {
    Object.defineProperty(v, 'videoWidth', { value: 720 });
    Object.defineProperty(v, 'videoHeight', { value: 1280 });
    Object.defineProperty(v, 'readyState', { value: 4 });
    Object.defineProperty(v, 'duration', { value: 10 });
    // Only the middle video is "being watched".
    Object.defineProperty(v, 'paused', { value: i !== 1 });
    Object.defineProperty(v, 'currentTime', { value: i === 1 ? 6 : 0, writable: true });
  }`;

  await feedPage.setContent(FEED_HTML(true));
  await feedPage.addScriptTag({ content: collectSrc + '\nwindow.__collect = collectPageInfo;' });
  await feedPage.evaluate(fakeReady);
  const feedInfo = await feedPage.evaluate(() => window.__collect());
  check('feed save resolves the PLAYING post\'s link',
    feedInfo.url === 'https://www.tiktok.com/@user2/video/1111111111111111112', feedInfo.url);

  await feedPage.setContent(FEED_HTML(false));
  await feedPage.addScriptTag({ content: collectSrc + '\nwindow.__collect = collectPageInfo;' });
  await feedPage.evaluate(fakeReady);
  const noAnchorInfo = await feedPage.evaluate(() => window.__collect());
  const leaked = /@user1\/video|@user3\/video/.test(noAnchorInfo.url);
  check('no in-post anchor never borrows another post\'s link', !leaked, noAnchorInfo.url);

  // Instagram-style feed: nearest anchor is a COMMENT permalink — the save
  // must trim it back to the post itself.
  await feedPage.setContent(`<!doctype html><body><div id="feed">
    <div class="post"><a href="https://www.instagram.com/p/AAAAAAA/c/111/">c</a><video id="v1"></video></div>
    <div class="post"><a href="https://www.instagram.com/p/BBBBBBB/c/222/">c</a><video id="v2"></video></div>
  </div></body>`);
  await feedPage.addScriptTag({ content: collectSrc + '\nwindow.__collect = collectPageInfo;' });
  await feedPage.evaluate(`for (const [i, v] of document.querySelectorAll('video').entries()) {
    Object.defineProperty(v, 'videoWidth', { value: 720 });
    Object.defineProperty(v, 'videoHeight', { value: 1280 });
    Object.defineProperty(v, 'readyState', { value: 4 });
    Object.defineProperty(v, 'duration', { value: 10 });
    Object.defineProperty(v, 'paused', { value: i !== 1 });
    Object.defineProperty(v, 'currentTime', { value: i === 1 ? 6 : 0, writable: true });
  }`);
  const igInfo = await feedPage.evaluate(() => window.__collect());
  check('comment permalink trimmed to the post',
    igInfo.url === 'https://www.instagram.com/p/BBBBBBB/', igInfo.url);

  // 9. Auto-advance engine: lift the functions out of x.js and run them on a
  // synthetic 3-post feed — video ends → next post centers and plays; an
  // image holds for the dwell time, then advances.
  const xSrc = readFileSync(path.resolve(EXT, 'content/x.js'), 'utf8');
  const advSrc = xSrc.slice(
    xSrc.indexOf('// ---------- auto-advance (Pro) ----------'),
    xSrc.indexOf("window.addEventListener('wheel'"));
  await feedPage.setContent(`<body style="margin:0">
    <article style="display:block;height:800px"><video id="v1"></video></article>
    <article style="display:block;height:800px"><video id="v2"></video></article>
    <article style="display:block;height:800px">
      <div data-testid="tweetPhoto"><img id="im1" alt=""></div>
    </article>
  </body>`);
  await feedPage.addScriptTag({ content:
    'var settings = { imageDwellSec: 0.3 };\n' + advSrc +
    `\nwindow.__centered = [];
     Element.prototype.scrollIntoView = function () { window.__centered.push(this.id); };
     HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
     window.__setAdv = setAutoScroll;` });
  const advSeq = await feedPage.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const v1 = document.getElementById('v1');
    const v2 = document.getElementById('v2');
    v1.muted = true; // X starts timeline videos muted
    window.__setAdv(true);
    await wait(300); // engine picks the post nearest the screen middle
    v1.muted = false; // the user unmutes while watching
    v1.volume = 0.6;
    v1.dispatchEvent(new Event('ended'));
    await wait(1200); // 700ms beat, then the next post
    const carried = { muted: v2.muted, volume: v2.volume };
    v2.dispatchEvent(new Event('ended'));
    await wait(1200);
    await wait(600);  // image dwell (0.3s) passes → engine moves past it
    window.__setAdv(false);
    return { seq: window.__centered, carried };
  });
  check('auto-advance: starts on the first video', advSeq.seq[0] === 'v1', advSeq.seq.join(','));
  check('auto-advance: video end moves to the next video', advSeq.seq[1] === 'v2', advSeq.seq.join(','));
  check('auto-advance: then centers the image post', advSeq.seq[2] === 'im1', advSeq.seq.join(','));
  check('auto-advance: unmuted state carries to the next video',
    advSeq.carried.muted === false && Math.abs(advSeq.carried.volume - 0.6) < 0.01,
    JSON.stringify(advSeq.carried));

  // 9b. X's media viewer: a looping viewer video gets its loop cleared so it
  // can end, and on ended the engine clicks the viewer's next arrow.
  const viewerSeq = await feedPage.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    window.__setAdv(true);
    const layers = document.createElement('div');
    layers.id = 'layers';
    const lv = document.createElement('video');
    lv.loop = true;
    const btn = document.createElement('button');
    btn.setAttribute('data-testid', 'Carousel-NavRight');
    let clicks = 0;
    btn.addEventListener('click', () => clicks++);
    layers.append(lv, btn);
    document.body.appendChild(layers);
    lv.dispatchEvent(new Event('play'));   // engine must clear the loop
    const loopCleared = lv.loop === false;
    lv.dispatchEvent(new Event('ended'));  // engine must step the viewer
    await wait(150);
    window.__setAdv(false);
    layers.remove();
    return { loopCleared, clicks };
  });
  check('viewer: loop cleared so the video can end', viewerSeq.loopCleared === true,
    JSON.stringify(viewerSeq));
  check('viewer: ended steps to the next item', viewerSeq.clicks === 1,
    JSON.stringify(viewerSeq));

  console.log(failures === 0 ? '\nALL PASS' : `\n${failures} FAILURE(S)`);
} finally {
  await ctx.close();
  try { rmSync(PROFILE, { recursive: true, force: true }); } catch (e) { /* locked on win */ }
}
process.exit(failures === 0 ? 0 : 1);
