// node scripts/prerender.mjs [--out build] [--ssr build-ssr]
// Last step of `npm run build`, after the client build (into --out) and `vite build --ssr src/prerender.jsx`
// (into --ssr). Writes into the client build:
//   - one HTML file per public page (src/prerender.jsx PAGES): the page's own <head> tags and its content,
//     so crawlers and link previews that don't run JavaScript see the real page; the browser then loads
//     the app as usual and React draws the same page over it;
//   - app.html: the plain app shell (every other URL gets it, see vercel.json), with the site's default
//     description and Open Graph tags;
//   - sitemap.xml and robots.txt, with absolute URLs from SITE_URL (VITE_SITE_URL).
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return path.resolve(i > 0 ? process.argv[i + 1] : fallback);
};
const outDir = arg('out', 'build');
const ssrDir = arg('ssr', 'build-ssr');
const { PAGES, SITE_URL, render } = await import(pathToFileURL(path.join(ssrDir, 'prerender.mjs')).href);

const template = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
const SHELL_TITLE = '<title>Talentmon</title>';
const ROOT = '<div id="root"></div>';
const DEFAULT_DESCRIPTION = /<meta name="description"[^>]*data-seo[^>]*>\s*/;
for (const [what, found] of [['title', template.includes(SHELL_TITLE)], ['root', template.includes(ROOT)], ['description', DEFAULT_DESCRIPTION.test(template)]]) {
  if (!found) throw new Error(`prerender: index.html has no ${what} where expected`);
}
// Tags carry data-seo so src/index.jsx can drop them before React adds its own.
const mark = (tag) => (tag.startsWith('<title>') ? tag.replace('<title>', '<title data-seo>') : tag.replace(/\s*\/?>$/, ' data-seo />'));
const escape = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// ---- app.html: the shell, with site-wide preview tags ----
const description = template.match(/<meta name="description" content="([^"]*)"/)[1];
const siteTags = [
  '<meta property="og:type" content="website">',
  '<meta property="og:site_name" content="Talentmon">',
  '<meta property="og:title" content="Talentmon">',
  `<meta property="og:description" content="${description}">`,
  `<meta property="og:image" content="${escape(`${SITE_URL}/og-image.png`)}">`,
  '<meta property="og:image:width" content="1200">',
  '<meta property="og:image:height" content="630">',
  '<meta name="twitter:card" content="summary_large_image">',
].map(mark);
const shell = template.replace(DEFAULT_DESCRIPTION, (m) => m + siteTags.join('\n  ') + '\n  ');
fs.writeFileSync(path.join(outDir, 'app.html'), shell);

// ---- one file per public page ----
// React 19 renders a page's <title>, <meta> and <link> tags (and image preloads) before its content.
const HEAD_TAGS = /^(?:<title>[^<]*<\/title>|<(?:meta|link)\b[^>]*>)+/;
for (const page of PAGES) {
  const html = render(page.path);
  const head = html.match(HEAD_TAGS)?.[0] ?? '';
  if (!/<title>/.test(head) || !/<link rel="canonical"/.test(head)) throw new Error(`prerender: ${page.path} has no title or canonical link`);
  const body = html.slice(head.length);
  const tags = head.match(/<title>[^<]*<\/title>|<(?:meta|link)\b[^>]*>/g).map(mark);
  const out = template
    .replace(DEFAULT_DESCRIPTION, '')
    // Before the shell's title: the first <title> is the one browsers and crawlers use.
    .replace(SHELL_TITLE, `${tags.join('\n  ')}\n  ${SHELL_TITLE}`)
    // Without JavaScript the page is all there: no "enable JavaScript" notice, and the sections that
    // fade in as they scroll into view (.fx, shown by script) are shown straight away.
    .replace(/\s*<noscript>[\s\S]*?<\/noscript>/, '')
    .replace('</head>', '  <noscript><style>.fx { opacity: 1 !important; transform: none !important; }</style></noscript>\n</head>')
    .replace(ROOT, `<div id="root">${body}</div>`);
  fs.writeFileSync(path.join(outDir, page.file), out);
  console.log(`prerender: ${page.path} -> ${page.file} (${Math.round(out.length / 1024)} KB, ${tags.length} head tags)`);
}

// ---- sitemap.xml ----
const today = new Date().toISOString().slice(0, 10);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PAGES.map((p) => `  <url><loc>${escape(SITE_URL + p.path)}</loc><lastmod>${today}</lastmod><changefreq>${p.changefreq}</changefreq><priority>${p.priority}</priority></url>`).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemap);

// ---- robots.txt ----
// Everything behind a login stays out of search results; the public pages are in the sitemap.
const APP_PATHS = [
  '/admin', '/accept-invite',
  '/candidate-search-dashboard', '/bookmarked-candidates', '/purchased-profiles', '/credit-management',
  '/company-profile-settings', '/help', '/suggestions',
  '/candidate-profile', '/candidate-settings', '/company-list', '/company-details', '/my-ratings',
];
const robots = `User-agent: *
Allow: /
${APP_PATHS.map((p) => `Disallow: ${p}`).join('\n')}

Sitemap: ${SITE_URL}/sitemap.xml
`;
fs.writeFileSync(path.join(outDir, 'robots.txt'), robots);
console.log(`prerender: app.html, sitemap.xml (${PAGES.length} URLs), robots.txt for ${SITE_URL}`);
