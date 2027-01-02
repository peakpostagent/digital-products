// VaultLink Firefox smoke test.
//
// Installs the AMO zip (built by build-zip-firefox.ps1) as a temporary
// add-on in real Firefox via Selenium/geckodriver, then exercises:
//   - background event page (libs loaded via background.scripts)
//   - save round-trip through runtime messaging + IndexedDB
//   - OPFS offline copies, plain and AES-GCM encrypted
//   - storage.session from extension pages
//   - the PIN lock flow through the real library UI
//
// Run:  node tests/e2e/firefox-smoke.mjs     (headless, ~60s)
// The extension id is pinned to a fixed internal UUID via the
// extensions.webextensions.uuids pref so moz-extension:// URLs are known.

import { Builder, By, until } from 'selenium-webdriver';
import firefox from 'selenium-webdriver/firefox.js';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..');

const manifest = JSON.parse(readFileSync(resolve(root, 'src', 'manifest.json'), 'utf8'));
const zip = resolve(root, `vaultlink-firefox-v${manifest.version}.zip`);
if (!existsSync(zip)) {
  console.error(`Missing ${zip} — run build-zip-firefox.ps1 first.`);
  process.exit(1);
}

const UUID = 'a7c0de11-4a11-4b22-8c33-0123456789ab';
const BASE = `moz-extension://${UUID}`;

let passed = 0, failed = 0;
function ok(name, cond, extra) {
  if (cond) { passed++; console.log(`PASS ${name}`); }
  else { failed++; console.log(`FAIL ${name}${extra ? ' — ' + JSON.stringify(extra) : ''}`); }
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// Needed for chrome-context navigation to moz-extension:// pages (FF 139+).
// geckodriver and Firefox inherit this from the Node process.
process.env.MOZ_REMOTE_ALLOW_SYSTEM_ACCESS = '1';

const opts = new firefox.Options();
opts.addArguments('-headless');
opts.setPreference('extensions.webextensions.uuids',
  JSON.stringify({ 'vaultlink@peakpost.dev': UUID }));
opts.setPreference('xpinstall.signatures.required', false);
opts.setPreference('browser.shell.checkDefaultBrowser', false);

const driver = await new Builder().forBrowser('firefox').setFirefoxOptions(opts).build();

// Marionette refuses driver.get() on moz-extension:// URLs, so navigate
// from Firefox's privileged (chrome) context instead.
async function openExtensionPage(url) {
  await driver.setContext(firefox.Context.CHROME);
  await driver.executeScript(`openTrustedLinkIn(arguments[0], 'current');`, url);
  await driver.setContext(firefox.Context.CONTENT);
  await sleep(800);
}

try {
  await driver.installAddon(zip, true); // temporary install — no signing needed
  await sleep(1500); // let the event page start

  // ---------- library page on a fresh install ----------
  await openExtensionPage(`${BASE}/library/library.html`);
  await driver.wait(until.elementLocated(By.id('grid')), 15000);
  const fresh = await driver.executeScript(`
    return {
      lockHidden: document.getElementById('lock-screen').hidden,
      hasDB: typeof self.VaultDB !== 'undefined',
      hasCanon: typeof self.VaultCanon !== 'undefined',
      hasFiles: typeof self.VaultFiles !== 'undefined',
      hasCrypto: typeof self.VaultCrypto !== 'undefined'
    };`);
  ok('fresh install: no lock screen (no PIN yet)', fresh.lockHidden === true, fresh);
  ok('libs loaded in library page', fresh.hasDB && fresh.hasCanon && fresh.hasFiles && fresh.hasCrypto, fresh);

  // ---------- background event page: save round-trip ----------
  const save1 = await driver.executeAsyncScript(`
    const cb = arguments[arguments.length - 1];
    chrome.runtime.sendMessage({ action: 'vl-save', item: {
      url: 'https://example.com/videos/ff-smoke-1', title: 'FF smoke video', kind: 'video'
    }}).then(cb, e => cb({ error: String(e) }));`);
  ok('background saves an item', save1 && save1.saved === true, save1);

  const save2 = await driver.executeAsyncScript(`
    const cb = arguments[arguments.length - 1];
    chrome.runtime.sendMessage({ action: 'vl-save', item: {
      url: 'https://example.com/videos/ff-smoke-1', title: 'dup', kind: 'video'
    }}).then(cb, e => cb({ error: String(e) }));`);
  ok('duplicate save is deduped', save2 && save2.duplicate === true, save2);

  const found = await driver.executeAsyncScript(`
    const cb = arguments[arguments.length - 1];
    VaultDB.findByCanon(VaultCanon.canonicalize('https://example.com/videos/ff-smoke-1'))
      .then(it => cb({ found: !!it, title: it && it.title }), e => cb({ error: String(e) }));`);
  ok('saved item is in IndexedDB', found && found.found === true && found.title === 'FF smoke video', found);

  // ---------- storage.session from an extension page ----------
  const sess = await driver.executeAsyncScript(`
    const cb = arguments[arguments.length - 1];
    (async () => {
      await chrome.storage.session.set({ ffProbe: 42 });
      const r = await chrome.storage.session.get('ffProbe');
      cb({ value: r.ffProbe, hasSetAccessLevel: typeof chrome.storage.session.setAccessLevel === 'function' });
    })().catch(e => cb({ error: String(e) }));`);
  ok('storage.session works', sess && sess.value === 42, sess);
  console.log(`info setAccessLevel available: ${sess && sess.hasSetAccessLevel}`);

  // Firefox content scripts can't read storage.session — they ask the
  // background for the toggles instead. Verify that path serves them.
  const flags = await driver.executeAsyncScript(`
    const cb = arguments[arguments.length - 1];
    (async () => {
      await chrome.storage.session.set({ vlAutoScroll: true, vlCenterPlay: true });
      const res = await chrome.runtime.sendMessage({ action: 'vl-get-flags' });
      await chrome.storage.session.remove(['vlAutoScroll', 'vlCenterPlay']);
      cb(res);
    })().catch(e => cb({ error: String(e) }));`);
  ok('background serves session flags (content-script fallback)',
    flags && flags.vlAutoScroll === true && flags.vlCenterPlay === true && !flags.vlReveal, flags);

  // ---------- OPFS offline copies: plain + encrypted ----------
  const opfs = await driver.executeAsyncScript(`
    const cb = arguments[arguments.length - 1];
    (async () => {
      const bytes = new Uint8Array([9, 8, 7, 6, 5]);
      const blob = new Blob([bytes], { type: 'video/mp4' });

      const plainMeta = await VaultFiles.put('ff-plain', blob, null);
      const plainBack = new Uint8Array(await (await VaultFiles.get('ff-plain', plainMeta, null)).arrayBuffer());

      VaultCrypto.ITERATIONS = 1000; // fast test derivation
      const salt = VaultCrypto.newSaltHex();
      const key = await VaultCrypto.deriveRawKey('2468', salt);
      const encMeta = await VaultFiles.put('ff-enc', blob, key);
      const raw = new Uint8Array(await VaultFiles.getRaw('ff-enc'));
      const dec = new Uint8Array(await (await VaultFiles.get('ff-enc', encMeta, key)).arrayBuffer());
      let lockedThrew = false;
      try { await VaultFiles.get('ff-enc', encMeta, null); }
      catch (e) { lockedThrew = /locked/i.test(String(e && e.message || e)); }

      await VaultFiles.remove('ff-plain');
      await VaultFiles.remove('ff-enc');
      cb({
        plainOk: plainBack.join() === bytes.join(),
        encFlag: !!encMeta.enc,
        storedDiffers: raw.join() !== bytes.join(),
        decOk: dec.join() === bytes.join(),
        lockedThrew
      });
    })().catch(e => cb({ error: String(e) }));`);
  ok('OPFS plain copy round-trips', opfs && opfs.plainOk, opfs);
  ok('OPFS encrypted copy: stored bytes differ, decrypts with key', opfs && opfs.encFlag && opfs.storedDiffers && opfs.decOk, opfs);
  ok('OPFS encrypted copy locked without key', opfs && opfs.lockedThrew, opfs);

  // ---------- PIN flow through the real UI ----------
  await driver.executeScript(`
    document.getElementById('new-pin').value = '2468';
    document.getElementById('set-pin').click();`);
  let pinStored = null;
  for (let i = 0; i < 20 && !pinStored; i++) {
    await sleep(500);
    pinStored = await driver.executeAsyncScript(`
      const cb = arguments[arguments.length - 1];
      chrome.storage.local.get('vlPin').then(r => cb(r.vlPin || null), () => cb(null));`);
  }
  ok('PIN can be set through the UI', !!pinStored, { pinStored: !!pinStored });

  // Lock (clear the unlocked flag) and reload -> lock screen with version line.
  await driver.executeAsyncScript(`
    const cb = arguments[arguments.length - 1];
    chrome.storage.session.remove('vlUnlocked').then(() => cb(1), () => cb(0));`);
  await openExtensionPage(`${BASE}/library/library.html`);
  await driver.wait(until.elementLocated(By.id('lock-screen')), 15000);
  await sleep(1000);
  const locked = await driver.executeScript(`
    return {
      lockShown: !document.getElementById('lock-screen').hidden,
      version: document.getElementById('lock-version').textContent
    };`);
  ok('locked after reload once a PIN exists', locked.lockShown === true, locked);
  ok('lock screen shows the version', (locked.version || '').includes(manifest.version), locked);

  // Wrong PIN -> visible error, still locked.
  await driver.executeScript(`
    document.getElementById('pin-input').value = '0000';
    document.getElementById('unlock-btn').click();`);
  let wrongMsg = '';
  for (let i = 0; i < 20 && !wrongMsg; i++) {
    await sleep(400);
    wrongMsg = await driver.executeScript(`return document.getElementById('lock-msg').textContent.trim();`);
  }
  const stillLocked = await driver.executeScript(`return !document.getElementById('lock-screen').hidden;`);
  ok('wrong PIN shows an error and stays locked', wrongMsg.length > 0 && stillLocked, { wrongMsg, stillLocked });

  // Right PIN -> unlocks.
  await driver.executeScript(`
    document.getElementById('pin-input').value = '2468';
    document.getElementById('unlock-btn').click();`);
  let unlocked = false;
  for (let i = 0; i < 25 && !unlocked; i++) {
    await sleep(400);
    unlocked = await driver.executeScript(`return document.getElementById('lock-screen').hidden;`);
  }
  ok('correct PIN unlocks', unlocked === true);

  // ---------- popup page ----------
  await openExtensionPage(`${BASE}/popup/popup.html`);
  await driver.wait(until.elementLocated(By.id('save-btn')), 15000);
  const popup = await driver.executeScript(`
    return {
      reveal: !!document.getElementById('reveal-toggle'),
      scroll: !!document.getElementById('scroll-toggle'),
      center: !!document.getElementById('centerplay-toggle')
    };`);
  ok('popup loads with all three toggles', popup.reveal && popup.scroll && popup.center, popup);

  console.log(`\nFirefox ${await driver.getCapabilities().then(c => c.getBrowserVersion())}: ${passed} passed, ${failed} failed`);
  if (failed > 0) { console.log('FAILURE'); process.exitCode = 1; }
  else console.log('ALL PASS');
} catch (e) {
  console.error('Smoke run crashed:', e);
  process.exitCode = 1;
} finally {
  await driver.quit().catch(() => {});
}
