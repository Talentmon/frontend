// Where the public site lives. Canonical links, Open Graph URLs, sitemap.xml and robots.txt are built
// from it. At launch set VITE_SITE_URL (Vercel → Environment Variables) to the real domain; until then
// it is the Vercel production URL.
export const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://frontend-mirkoez-aplika-553.vercel.app').replace(/\/+$/, '');

export const SITE_NAME = 'Talentmon';

// The picture link previews show (LinkedIn, Slack, X, Facebook…): 1200×630, in public/.
export const OG_IMAGE = {
  url: `${SITE_URL}/og-image.png`,
  width: 1200,
  height: 630,
  alt: 'Talentmon: find top talent without posting a job',
};
