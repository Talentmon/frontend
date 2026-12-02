import React, { useEffect, useState } from 'react';
import Icon from 'components/AppIcon';
import { getAppScroller, scrollBehavior, scrollPageToTop } from './appScroll';

/** How far down, in screens, the page has to be before the button shows. */
const SHOW_AFTER_SCREENS = 0.75;

/**
 * The see-through "back to top" button in the bottom right corner of the public
 * pages (landings, About, legal). Rendered by <PublicScroll>, whose area it
 * follows on a computer; on touch screens the window scrolls instead.
 */
const PublicBackToTop = ({ areaRef }) => {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return undefined;
    // Only one of the two ever scrolls, so the larger offset is the page's.
    const update = () => setShown(Math.max(area.scrollTop, window.scrollY) > window.innerHeight * SHOW_AFTER_SCREENS);
    update();
    area.addEventListener('scroll', update, { passive: true });
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      area.removeEventListener('scroll', update);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [areaRef]);

  const goTop = () => {
    scrollPageToTop(scrollBehavior());
    // The button hides once at the top, so the focus goes back to the scroll
    // area, where Page Down, Space and the arrow keys keep working.
    const area = areaRef.current;
    if (area && getAppScroller() === area) area.focus({ preventScroll: true });
  };

  return (
    <button
      type="button"
      className={`public-top${shown ? ' is-shown' : ''}`}
      onClick={goTop}
      aria-label="Back to top"
    >
      <Icon name="ArrowUp" size={20} strokeWidth={2.4} />
    </button>
  );
};

export default PublicBackToTop;
