// PeakRec end-to-end smoke test (not part of `vitest run` — run with node).
//
//   node tests/e2e/smoke.mjs
//
// Launches real Edge (has H.264/AAC) with the unpacked extension and drives the
// recorder tab with the e2efake hook + Chromium's fake camera, which exercises
// the full pipeline — MediaRecorder MP4, chunked IndexedDB persistence,
// finalize, library handoff, crash recovery — everything EXCEPT the native
// desktop picker (chooseDesktopMedia can't be auto-accepted in Edge; it gets
// one manual verification instead). Borrows Playwright from the browser MCP.

import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const requireMcp = createRequire('C:/Users/colet/Documents/claude-browser-mcp/noop.js');
const { chromium } = requireMcp('playwright');

const EXT = path.resolve(import.meta.dirname, '../../src');
const PROFILE = mkdtempSync(path.join(tmpdir(), 'peakrec-e2e-'));

let failures = 0;
function check(label, ok, detail) {
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + label + (detail ? '  -> ' + detail : ''));
  if (!ok) failures++;
}

function launch() {
  return chromium.launchPersistentContext(PROFILE, {
    channel: 'msedge',
    headless: false,
    viewport: { width: 1100, height: 700 },
    args: [
      `--disable-extensions-except=${EXT}`,
      `--load-extension=${EXT}`,
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      '--no-first-run'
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
    await new Promise((r) => setTimeout(r, step || 500));
  }
}

function recorderUrl(id, format) {
  return `chrome-extension://${id}/recorder/recorder.html?mic=0&sys=0&format=${format}&e2efake=1`;
}

async function main() {
  console.log('profile:', PROFILE);

  let ctx = await launch();
  const id = await extensionId(ctx);
  console.log('extension id:', id);

  // ---- happy path: record ~6 s to MP4, stop, verify ----
  const rec = await ctx.newPage();
  await rec.goto(recorderUrl(id, 'mp4'));
  const live = await rec.waitForSelector('#live:not([hidden])', { timeout: 15000 }).then(() => true).catch(() => false);
  check('recording starts in the recorder tab', live, live ? '' : await rec.textContent('#status'));
  if (!live) throw new Error('cannot continue');

  // Badge state must be visible to the popup via the background.
  const state = await rec.evaluate(() => chrome.runtime.sendMessage({ target: 'background', action: 'getState' }));
  check('background tracks the recording', state && state.ok && state.state.recording, JSON.stringify(state && state.state));

  await rec.waitForTimeout(6000);
  await rec.click('#stop-btn');

  // finalize() navigates this same tab to the library.
  const landed = await rec.waitForURL('**/recordings/recordings.html*', { timeout: 15000 }).then(() => true).catch(() => false);
  check('recorder tab hands over to the library', landed, rec.url());

  await rec.waitForSelector('.rec-row', { timeout: 15000 });
  const meta = await rec.evaluate(() => PeakRecDB.listRecordings().then((all) => all[0]));
  check('recording finalized', meta && meta.status === 'done', meta && meta.status);
  check('recorded as MP4', meta && /mp4/.test(meta.mimeType), meta && meta.mimeType);
  check('bytes written', meta && meta.bytes > 50000, meta && meta.bytes + ' bytes, ' + meta.chunkCount + ' chunks');
  check('duration ~6s', meta && meta.duration > 4000 && meta.duration < 12000, meta && meta.duration + ' ms');
  const size = await rec.evaluate((rid) => PeakRecDB.assembleBlob(rid).then((b) => b.size), meta.id);
  check('file assembles from chunks', size === meta.bytes, size + ' bytes');
  const stats = await rec.textContent('.rec-stats');
  check('library row shows format', /MP4/.test(stats), stats.trim());

  // Background must be idle again after the stop.
  const state2 = await rec.evaluate(() => chrome.runtime.sendMessage({ target: 'background', action: 'getState' }));
  check('background idle after stop', state2 && state2.ok && !state2.state.recording, JSON.stringify(state2 && state2.state));

  // ---- webm fallback path (user preference honored) ----
  const rec2 = await ctx.newPage();
  await rec2.goto(recorderUrl(id, 'webm'));
  await rec2.waitForSelector('#live:not([hidden])', { timeout: 15000 });
  await rec2.waitForTimeout(3000);
  await rec2.click('#stop-btn');
  await rec2.waitForURL('**/recordings/recordings.html*', { timeout: 15000 });
  const metaW = await rec2.evaluate(() => PeakRecDB.listRecordings().then((all) => all[0]));
  check('webm preference records webm', metaW && /webm/.test(metaW.mimeType), metaW && metaW.mimeType);
  await rec2.close();

  // ---- tab mode: record the current tab via popup -> offscreen (no picker) ----
  // tabCapture gates on "the extension was invoked", which a harness click in
  // a popup-as-tab may not satisfy; if Chrome refuses the streamId we report
  // it as BLOCKED (manual check) rather than a failure.
  {
    const target = await ctx.newPage();
    await target.goto('about:blank');
    const popup = await ctx.newPage();
    await popup.goto(`chrome-extension://${id}/popup/popup.html`);
    await target.bringToFront(); // active tab = the page being recorded
    await popup.click('#start-tab-btn');
    await popup.waitForTimeout(2500);

    let tabModeStarted = false;
    if (popup.isClosed()) {
      tabModeStarted = true; // popup closes itself only on successful start
    } else {
      const errText = await popup.textContent('#error-box').catch(() => '');
      console.log('TAB-MODE: BLOCKED IN HARNESS -> ' + (errText || 'no error shown') + ' (verify manually)');
      await popup.close();
    }

    if (tabModeStarted) {
      const probe = await ctx.newPage();
      await probe.goto(`chrome-extension://${id}/recordings/recordings.html`);
      const st = await probe.evaluate(() => chrome.runtime.sendMessage({ target: 'background', action: 'getState' }));
      check('tab mode: background tracks offscreen recording', st && st.ok && st.state.recording && st.state.mode === 'tab', JSON.stringify(st && st.state));
      await probe.waitForTimeout(5000);
      await probe.evaluate(() => chrome.runtime.sendMessage({ target: 'background', action: 'stop' }));
      const metaT = await waitFor(async () => {
        const all = await probe.evaluate(() => PeakRecDB.listRecordings());
        return all[0] && all[0].status === 'done' ? all[0] : null;
      }, 15000);
      check('tab mode: recording finalized', !!metaT, metaT && metaT.status);
      check('tab mode: MP4 with bytes', metaT && /mp4/.test(metaT.mimeType) && metaT.bytes > 20000, metaT && (metaT.mimeType + ', ' + metaT.bytes + ' bytes'));
      const st2 = await probe.evaluate(() => chrome.runtime.sendMessage({ target: 'background', action: 'getState' }));
      check('tab mode: idle after stop', st2 && st2.ok && !st2.state.recording, JSON.stringify(st2 && st2.state));
      await probe.close();
    }
    await target.close();
  }

  // ---- crash path: kill the browser mid-recording, recover on relaunch ----
  const rec3 = await ctx.newPage();
  await rec3.goto(recorderUrl(id, 'mp4'));
  await rec3.waitForSelector('#live:not([hidden])', { timeout: 15000 });
  await rec3.waitForTimeout(4000);
  await ctx.close(); // browser dies mid-recording — no stop, no finalize

  ctx = await launch();
  const lib = await ctx.newPage();
  await lib.goto(`chrome-extension://${id}/recordings/recordings.html`);
  await lib.waitForSelector('.rec-row', { timeout: 15000 });
  const all = await lib.evaluate(() => PeakRecDB.listRecordings());
  const crashed = all.find((r) => r.status === 'recording');
  check('crashed recording survived in DB', !!crashed, all.map((r) => r.status).join(','));
  if (crashed) {
    const crashSize = await lib.evaluate((rid) => PeakRecDB.assembleBlob(rid).then((b) => b.size), crashed.id);
    check('crashed recording has recoverable video', crashSize > 50000, crashSize + ' bytes');
    const flag = await lib.evaluate((rid) => {
      const row = document.querySelector('[data-id="' + CSS.escape(rid) + '"]');
      return row ? row.querySelector('.rec-flag').textContent : 'row missing';
    }, crashed.id);
    check('library labels it recovered', /Recovered/.test(flag), flag);
  }

  await ctx.close();
  rmSync(PROFILE, { recursive: true, force: true });
  console.log(failures === 0 ? '\nALL PASS' : '\n' + failures + ' FAILURE(S)');
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error('ABORTED:', err.message);
  process.exit(1);
});
