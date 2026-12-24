// Regenerates the screenshots in public/candidate-help/ used by the candidate Help page
// (/candidate-help), the way scripts/help-screenshots.mjs does for the company guide.
//
// Usage: start the frontend and the backend it talks to, then run
//   HELP_SHOTS_EMAIL=<test candidate email> HELP_SHOTS_PASSWORD=<password> [HELP_SHOTS_BASE=http://localhost:4029] \
//     [HELP_SHOTS_API=http://localhost:3001] node scripts/candidate-help-screenshots.mjs
// HELP_SHOTS_ONLY=cv,editor redoes just those shots (names in SHOTS at the bottom);
// HELP_SHOTS_FILES=add-section,rating-form then writes only those images of them.
// Then put the printed sizes into src/pages/candidate/candidate-help/shotSizes.js.
//
// The two modals (add-section, rating-form) are cut out with see-through corners that follow
// their own rounding, so the Help page frames them with the app's corners (Figure `radius`).
//
// It logs in as a test candidate with a full CV and shows that candidate's real data,
// with the login email swapped for a made-up one in every answer. All non-GET API
// requests are blocked, so nothing is saved to the database.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public', 'candidate-help');
const BASE = process.env.HELP_SHOTS_BASE || 'http://localhost:4029';
const API = process.env.HELP_SHOTS_API || 'http://localhost:3001';
const EMAIL = process.env.HELP_SHOTS_EMAIL;
const PASSWORD = process.env.HELP_SHOTS_PASSWORD;
const CODE = process.env.HELP_SHOTS_CODE || '424242'; // Clerk dev test code for +clerk_test emails
const SHOWN_EMAIL = 'vuk.markovic@example.com';
const SCALE = 1.5;
const WEBP_QUALITY = 0.86;

if (!EMAIL || !PASSWORD) {
  console.error('Set HELP_SHOTS_EMAIL and HELP_SHOTS_PASSWORD (a test candidate with a full CV).');
  process.exit(1);
}

// ---------- Helpers ----------

async function login(page) {
  await page.goto(`${BASE}/login?tab=candidate&mode=login`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.Clerk?.loaded, null, { timeout: 60000 });
  if (await page.evaluate(() => !!window.Clerk?.session)) return;
  await page.fill('#email', EMAIL);
  await page.fill('#password', PASSWORD);
  await page.click('form button[type="submit"]');
  const next = await Promise.race([
    page.waitForSelector('#loginCode', { timeout: 60000 }).then(() => 'code'),
    page.waitForFunction(() => !!window.Clerk?.session, null, { timeout: 60000 }).then(() => 'in'),
  ]);
  if (next === 'code') {
    await page.fill('#loginCode', CODE);
    await page.click('form button[type="submit"]');
  }
  await page.waitForFunction(() => !!window.Clerk?.session, null, { timeout: 60000 });
}

// Per-shot answers to change on top of the real ones: { 'candidates/me': (real) => changed }.
let overrides = {};

async function installApi(page) {
  const apiPattern = new RegExp(`^${API.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/api/`);
  await page.route(apiPattern, async (route) => {
    const req = route.request();
    if (req.method() !== 'GET') {
      console.log('  blocked', req.method(), new URL(req.url()).pathname);
      return route.abort();
    }
    const response = await route.fetch();
    const text = (await response.text()).split(EMAIL).join(SHOWN_EMAIL);
    const key = new URL(req.url()).pathname.replace(/^\/api\//, '');
    if (!overrides[key]) return route.fulfill({ response, body: text });
    return route.fulfill({ response, json: overrides[key](JSON.parse(text)) });
  });
}

let converter;
const sizes = {};
const files = process.env.HELP_SHOTS_FILES?.split(',').map((name) => name.trim());

async function save(buffer, name) {
  if (files && !files.includes(name)) return console.log(`  kept ${name}.webp (not in HELP_SHOTS_FILES)`);
  const result = await converter.evaluate(
    async ({ src, quality }) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext('2d').drawImage(img, 0, 0);
      return { url: canvas.toDataURL('image/webp', quality), w: img.naturalWidth, h: img.naturalHeight };
    },
    { src: `data:image/png;base64,${buffer.toString('base64')}`, quality: WEBP_QUALITY }
  );
  const webp = Buffer.from(result.url.split(',')[1], 'base64');
  writeFileSync(path.join(OUT, `${name}.webp`), webp);
  sizes[`/candidate-help/${name}.webp`] = [result.w, result.h];
  console.log(`  saved ${name}.webp ${result.w}×${result.h} (${Math.round(webp.length / 1024)} KB)`);
}

const settle = (page, ms = 700) => page.waitForTimeout(ms);

async function open(page, route, readySelector) {
  await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded' });
  // The first request after the dev database has been idle can fail — one reload covers it.
  await page.waitForSelector(readySelector, { timeout: 30000 }).catch(async () => {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector(readySelector, { timeout: 45000 });
  });
  await settle(page, 1400);
}

// The scroll area under the bar is what scrolls (components/ui/AppLayout).
const scrollTo = (page, selector) =>
  page.evaluate((sel) => {
    const el = document.querySelector(sel);
    const area = document.querySelector('.ui-app__scroll');
    if (el && area) area.scrollTop += el.getBoundingClientRect().top - area.getBoundingClientRect().top - 24;
  }, selector);

// For a modal: everything but the element goes invisible (the dimmed backdrop and the page
// behind it, the element's own shadow), so its rounded corners come out see-through.
async function isolate(page, selector) {
  await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    el.setAttribute('data-shot-target', '');
    for (let node = el; node.parentElement; node = node.parentElement) {
      node.parentElement.setAttribute('data-shot-around', '');
      for (const sibling of node.parentElement.children) if (sibling !== node) sibling.setAttribute('data-shot-hide', '');
    }
    const style = document.createElement('style');
    style.id = 'shot-isolate';
    style.textContent = `
      [data-shot-hide] { visibility: hidden !important; }
      [data-shot-around] { background: transparent !important; backdrop-filter: none !important; box-shadow: none !important; }
      [data-shot-around]::before, [data-shot-around]::after { visibility: hidden !important; }
      [data-shot-target] { box-shadow: none !important; }`;
    document.head.appendChild(style);
  }, selector);
}

async function unisolate(page) {
  await page.evaluate(() => {
    document.getElementById('shot-isolate')?.remove();
    for (const attr of ['data-shot-target', 'data-shot-around', 'data-shot-hide']) {
      document.querySelectorAll(`[${attr}]`).forEach((node) => node.removeAttribute(attr));
    }
  });
}

// An element taller than the window only gets painted where the scroll area shows it,
// so element shots use a taller window for a moment. `cutOut`: see isolate().
async function element(page, selector, name, { pad = 0, height = 1500, cutOut = false } = {}) {
  const size = page.viewportSize();
  await page.setViewportSize({ width: size.width, height });
  await settle(page, 500);
  try {
    await scrollTo(page, selector);
    await settle(page, 400);
    const box = await page.locator(selector).first().boundingBox();
    const clip = { x: Math.max(0, box.x - pad), y: Math.max(0, box.y - pad), width: box.width + pad * 2, height: box.height + pad * 2 };
    if (cutOut) await isolate(page, selector);
    await save(await page.screenshot({ clip, omitBackground: cutOut }), name);
  } finally {
    if (cutOut) await unisolate(page);
    await page.setViewportSize(size);
    await settle(page, 300);
  }
}

const viewport = async (page, name) => save(await page.screenshot(), name);

// ---------- Shots ----------

async function shotMyCv(page) {
  await open(page, '/candidate-profile', '.cv-toggle');
  await viewport(page, 'my-cv');
  await page.click('.cv-toggle button:first-of-type');
  await settle(page, 900);
  await viewport(page, 'anonymous-cv');
  await page.click('.cv-toggle button:last-of-type');
  await settle(page, 600);
  await element(page, '.side .sb-card:nth-of-type(1)', 'status', { pad: 2 });
  await element(page, '.side .sb-card:nth-of-type(2)', 'reach', { pad: 2 });
  await page.click('.sb-str-head');
  await settle(page, 900);
  await element(page, '.sb-strength', 'strength', { pad: 2 });
}

async function shotSearchGate(page) {
  // As a CV that still misses its summary and a language would show it.
  overrides = { 'candidates/me': (me) => ({ ...me, searchMissing: ['summary', 'language'] }) };
  await open(page, '/candidate-profile', '.search-gate');
  await element(page, '.search-gate', 'search-gate', { pad: 2 });
  overrides = {};
}

async function shotEditor(page) {
  await open(page, '/candidate-profile/edit', '.add-content');
  await viewport(page, 'editor');
}

// The Add section window of a CV with the Core sections and Certificates (user 2026-12-24: with
// every section "Added", it looked as if a CV had to have them all).
async function shotAddSection(page) {
  const kept = ['preferences', 'summary', 'experience', 'education', 'skills', 'languages', 'certificates'];
  overrides = {
    'candidates/me': (me) => ({
      ...me,
      ...Object.fromEntries(['interests', 'projects', 'courses', 'awards', 'organizations', 'publications', 'websites'].map((field) => [field, []])),
      customSections: me.customSections.filter((section) => section.type === 'summary'),
      sectionLayout: me.sectionLayout.filter((section) => kept.includes(section.type)),
    }),
  };
  await open(page, '/candidate-profile/edit', '.add-content');
  await page.click('.add-content');
  await page.waitForSelector('.as-modal');
  await page.mouse.move(0, 0); // no card under the pointer, so none is lit
  await settle(page, 700);
  await element(page, '.as-modal', 'add-section', { height: 1100, cutOut: true });
  const added = await page.locator('.as-opt:disabled .as-opt-title').allTextContents();
  console.log('  Added:', added.join(', ') || 'none');
  await page.keyboard.press('Escape');
  overrides = {};
}

async function shotCompanies(page) {
  await open(page, '/company-list', 'h1');
  await settle(page, 800);
  await viewport(page, 'companies');
  await page.locator('a', { hasText: 'Nordlight Software' }).first().click();
  await page.waitForURL(/company-details/);
  await settle(page, 2000);
  await viewport(page, 'company-details');
}

async function shotRatings(page) {
  await open(page, '/my-ratings', 'h1');
  await settle(page, 800);
  await viewport(page, 'my-ratings');
  const rate = page.locator('button:has-text("Rate company")').first();
  const edit = page.locator('[aria-label="Edit rating"], button:has-text("Edit rating")').first();
  if (await rate.count()) await rate.click();
  else if (await edit.count()) await edit.click();
  else return console.log('  no company to rate or rating to edit: rating-form skipped');
  await page.waitForSelector('[role="dialog"]');
  // A new rating starts with "Did … contact you?": Yes opens the whole form.
  const yes = page.locator('[role="dialog"] button', { hasText: /^Yes$/ }).first();
  if (await yes.count()) await yes.click();
  await settle(page, 900);
  await element(page, '[role="dialog"] section, [role="dialog"]', 'rating-form', { height: 1700, cutOut: true });
  await page.keyboard.press('Escape');
}

async function shotPrivacy(page) {
  await open(page, '/candidate-settings?tab=privacy', 'nav[aria-label="Settings sections"]');
  await settle(page, 900);
  await element(page, 'main [class*="_panel_"]', 'privacy', { pad: 2, height: 1400 });
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: SCALE });
converter = await context.newPage();
const page = await context.newPage();
const errors = [];
page.on('pageerror', (err) => errors.push(String(err)));

await login(page);
await installApi(page);

const SHOTS = {
  cv: shotMyCv,
  gate: shotSearchGate,
  editor: shotEditor,
  'add-section': shotAddSection,
  companies: shotCompanies,
  ratings: shotRatings,
  privacy: shotPrivacy,
};
const only = process.env.HELP_SHOTS_ONLY?.split(',').map((name) => name.trim());

try {
  for (const [name, shot] of Object.entries(SHOTS)) {
    if (!only || only.includes(name)) await shot(page);
  }
} catch (err) {
  console.error(`Failed on ${page.url()}\n`, err.message);
  process.exitCode = 1;
}

console.log('\nSizes for shotSizes.js:');
for (const [src, [w, h]] of Object.entries(sizes)) console.log(`  '${src}': [${w}, ${h}],`);
if (errors.length) console.log('page errors:', errors);
await browser.close();
