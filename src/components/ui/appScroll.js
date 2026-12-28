// The signed-in pages scroll inside the area under their bar (AppLayout), not the
// window, so the scrollbar starts under the bar. On a computer the public pages do
// the same (PublicScroll). Code that follows or sets the scroll uses this element.
export const APP_SCROLL_ID = 'app-scroll';

/**
 * The page's scroll area, or null where the window scrolls. On a phone the public
 * pages' area exists but doesn't scroll, so this returns null there too.
 */
export const getAppScroller = () => {
  const el = document.getElementById(APP_SCROLL_ID);
  return el && getComputedStyle(el).overflowY !== 'visible' ? el : null;
};

/** What scrolls the page: that area, or the document. */
export const getPageScroller = () => getAppScroller() || document.scrollingElement;

/** Scrolls the page back to its top, in whichever of the two scrolls it. */
export const scrollPageToTop = (behavior = 'auto') => {
  (getAppScroller() || window).scrollTo({ top: 0, behavior });
};

/** 'smooth', or 'auto' (a jump) for people whose system asks for less motion. */
export const scrollBehavior = () => (
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
);

/**
 * Glides a public page to one of its sections. The section stops right under
 * the nav, by its scroll-margin-top (styles/publicScroll.scss).
 */
export const scrollToSection = (el) => {
  el?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
};
