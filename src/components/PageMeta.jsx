import React from 'react';
import { OG_IMAGE, SITE_NAME, SITE_URL } from 'utils/seo';

/**
 * The <head> of a public page: title, description, canonical link and the Open Graph / X tags link
 * previews use. React 19 moves these tags into <head>, and the build's prerender writes them into
 * the page's HTML file, so crawlers that don't run JavaScript see them too.
 *
 * path is the page's canonical path (e.g. "/" for both / and /landing-page).
 */
const PageMeta = ({ title, description, path }) => {
  const url = SITE_URL + path;
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={OG_IMAGE.url} />
      <meta property="og:image:width" content={String(OG_IMAGE.width)} />
      <meta property="og:image:height" content={String(OG_IMAGE.height)} />
      <meta property="og:image:alt" content={OG_IMAGE.alt} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={OG_IMAGE.url} />
    </>
  );
};

export default PageMeta;
