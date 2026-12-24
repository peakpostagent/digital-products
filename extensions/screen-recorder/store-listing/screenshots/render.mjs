// Render the CWS store graphics from the HTML templates.
//   node store-listing/screenshots/render.mjs
// Borrows Playwright from the browser MCP install (no local dependency).

import { createRequire } from 'node:module';
import path from 'node:path';

const requireMcp = createRequire('C:/Users/colet/Documents/claude-browser-mcp/noop.js');
const { chromium } = requireMcp('playwright');

const DIR = import.meta.dirname;

const PAGES = [
  { file: 'icon.html',         out: 'icon128.png',       w: 128,  h: 280, clip: { x: 0, y: 0, width: 128, height: 128 } },
  { file: 'screenshot-1.html', out: 'screenshot-1.png',  w: 1280, h: 800 },
  { file: 'screenshot-2.html', out: 'screenshot-2.png',  w: 1280, h: 800 },
  { file: 'screenshot-3.html', out: 'screenshot-3.png',  w: 1280, h: 800 },
  { file: 'screenshot-4.html', out: 'screenshot-4.png',  w: 1280, h: 800 },
  { file: 'screenshot-5.html', out: 'screenshot-5.png',  w: 1280, h: 800 },
  { file: 'promo-small.html',  out: 'promo-small.png',   w: 440,  h: 280 },
  { file: 'marquee.html',      out: 'marquee.png',       w: 1400, h: 560 },
];

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
for (const p of PAGES) {
  await page.setViewportSize({ width: p.w, height: p.h });
  await page.goto('file://' + path.join(DIR, p.file));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(DIR, p.out), clip: p.clip });
  console.log('rendered', p.out);
}
await browser.close();
