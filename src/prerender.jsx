// Server entry for the build's prerender (scripts/prerender.mjs): the public pages rendered to HTML,
// so crawlers and link previews get real content and tags without running JavaScript. Built with
// `vite build --ssr`; the browser never loads this file.
import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import { ClerkProvider } from '@clerk/react';
import { CurrentUserProvider } from 'lib/CurrentUserContext';
import LandingPage from 'pages/landing/landing-page';
import LandingPageCandidates from 'pages/landing/landing-page-candidates';
import About from 'pages/landing/about';
import TermsOfService from 'pages/landing/legal/TermsOfService';
import PrivacyPolicy from 'pages/landing/legal/PrivacyPolicy';
import RefundPolicy from 'pages/landing/legal/RefundPolicy';

export { SITE_URL } from 'utils/seo';

// path: the URL; file: the HTML file it becomes in the build; changefreq/priority: for sitemap.xml.
export const PAGES = [
  { path: '/', file: 'index.html', Page: LandingPage, changefreq: 'weekly', priority: '1.0' },
  { path: '/landing-page-candidates', file: 'landing-page-candidates.html', Page: LandingPageCandidates, changefreq: 'weekly', priority: '0.9' },
  { path: '/about', file: 'about.html', Page: About, changefreq: 'monthly', priority: '0.7' },
  { path: '/terms-of-service', file: 'terms-of-service.html', Page: TermsOfService, changefreq: 'yearly', priority: '0.3' },
  { path: '/privacy-policy', file: 'privacy-policy.html', Page: PrivacyPolicy, changefreq: 'yearly', priority: '0.3' },
  { path: '/refund-policy', file: 'refund-policy.html', Page: RefundPolicy, changefreq: 'yearly', priority: '0.3' },
];

/** The page at `path` as HTML: React 19 puts its <title>, <meta> and <link> tags first. */
export function render(path) {
  const { Page } = PAGES.find((p) => p.path === path);
  return renderToString(
    <ClerkProvider publishableKey={import.meta.env.VITE_CLERK_PUBLISHABLE_KEY}>
      <CurrentUserProvider>
        <StaticRouter location={path}>
          <Page />
        </StaticRouter>
      </CurrentUserProvider>
    </ClerkProvider>,
  );
}
