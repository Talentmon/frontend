import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { APP_SCROLL_ID, getAppScroller, scrollBehavior, scrollPageToTop, scrollToSection } from './appScroll';
import PublicBackToTop from './PublicBackToTop';
import '../../styles/publicScroll.scss';

/** Class for the root of a public page that puts everything under its nav in <PublicScroll>. */
export const PUBLIC_SHELL = 'public-shell';

/**
 * Public pages (landings, About, legal): wraps everything under the page's nav.
 * On a computer only this area scrolls, and its scrollbar starts under the nav,
 * as in the app. In Chrome, Edge and Safari the area runs under the see-through
 * nav, so the page still slides beneath it. Touch screens keep the window
 * scroll: their scrollbar floats over the page anyway, and a scroll area would
 * keep the browser's address bar from tucking away.
 */
const PublicScroll = ({ children }) => {
  const ref = useRef(null);

  // The nav's height (--public-nav-h): the room left above the page, and where
  // the scrollbar's track starts (styles/publicScroll.scss).
  useLayoutEffect(() => {
    const el = ref.current;
    const nav = el?.previousElementSibling;
    if (!el || !nav) return undefined;
    const update = () => el.style.setProperty('--public-nav-h', `${nav.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(nav);
    return () => observer.disconnect();
  }, []);

  // Page Down, Space and the arrow keys scroll the focused element's scroll
  // area, so on a computer this area takes focus when the page opens.
  useEffect(() => {
    const el = ref.current;
    if (el && getAppScroller() === el && !el.contains(document.activeElement)) el.focus({ preventScroll: true });
  }, []);

  // Links to a part of this page ("#pricing", or "#" for the top) glide there
  // instead of jumping, and the section stops under the nav. The listener is on
  // the document, so it runs after React's own click handlers: a link that
  // handles its click itself (preventDefault) is left alone. A link up in the
  // nav (#pricing, the logo) then gives the focus back to this area, for the
  // keys above, since it would otherwise stay in the nav.
  useEffect(() => {
    const el = ref.current;
    const shell = el?.parentElement;
    if (!el || !shell) return undefined;
    const onClick = (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target.closest?.('a[href^="#"]');
      if (!link || !shell.contains(link)) return;
      if (!e.defaultPrevented) {
        const hash = link.getAttribute('href');
        const target = hash.length > 1 ? document.getElementById(hash.slice(1)) : null;
        if (hash.length > 1 && !target) return;
        e.preventDefault();
        if (target) scrollToSection(target);
        else scrollPageToTop(scrollBehavior());
        // The address shows the section, as the plain link did.
        const { pathname, search } = window.location;
        window.history.replaceState(window.history.state, '', `${pathname}${search}${target ? hash : ''}`);
      }
      if (!el.contains(link) && getAppScroller() === el) requestAnimationFrame(() => el.focus({ preventScroll: true }));
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  // Opened with a section in the address (/#pricing from the About page's
  // footer, /privacy-policy#cookies): glide down to it once it is on the page
  // (the legal pages give their headings ids a moment after they show) and the
  // fonts are in, so the page doesn't grow under the scroll. ScrollToTop has put
  // the page at its top by then.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return undefined;
    let cancelled = false;
    let frame = 0;
    let tries = 0;
    const go = () => {
      if (cancelled) return;
      const target = document.getElementById(id);
      if (target) scrollToSection(target);
      else if (tries++ < 120) frame = requestAnimationFrame(go);
    };
    const fonts = document.fonts?.ready ?? Promise.resolve();
    Promise.race([fonts, new Promise((resolve) => setTimeout(resolve, 1000))]).then(() => {
      frame = requestAnimationFrame(go);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div id={APP_SCROLL_ID} ref={ref} tabIndex={-1} className="public-scroll">
      {children}
      <PublicBackToTop areaRef={ref} />
    </div>
  );
};

export default PublicScroll;
