// node scripts/og-image.mjs — renders scripts/og-image.html into public/og-image.png (1200×630), the
// picture link previews show. Run it again after changing the HTML; the PNG is committed.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(path.join(here, 'og-image.html')).href, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
const out = path.join(here, '..', 'public', 'og-image.png');
await page.screenshot({ path: out });
await browser.close();
console.log('wrote', out);
