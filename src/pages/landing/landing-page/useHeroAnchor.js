import { useLayoutEffect } from 'react';

// Headline and demo card side by side (at 960px and under they stack).
const SIDE_BY_SIDE = '(min-width: 961px)';

const px = (value) => parseFloat(value) || 0;

/**
 * The hero centres its content in the window and the headline beside the
 * demo card, by CSS (styles.scss: .hero, .hero-grid). Side by side, this does
 * the same centring by hand but leaves the card's notes out of it, so opening
 * them, and "Show all notes", grows the card downwards and nothing else
 * moves: not the headline, not the card's top. The hero grows at its bottom
 * when it has to. Anything else that changes the card's height (unlocking,
 * Hire tracking) re-centres as before. Stacked, the CSS is left alone.
 */
const useHeroAnchor = ({ heroRef, gridRef, copyRef, stageRef }) => {
  useLayoutEffect(() => {
    const hero = heroRef.current;
    const grid = gridRef.current;
    const copy = copyRef.current;
    const stage = stageRef.current;
    if (!hero || !grid || !copy || !stage) return undefined;
    const sideBySide = window.matchMedia(SIDE_BY_SIDE);

    const clear = () => {
      hero.style.justifyContent = '';
      grid.style.alignItems = '';
      grid.style.marginTop = '';
      copy.style.marginTop = '';
      stage.style.marginTop = '';
    };

    const update = () => {
      if (!sideBySide.matches) {
        clear();
        return;
      }
      // The notes' share of the card: their panel and its margins (0 when closed).
      const wrap = stage.querySelector('.tc-notes-wrap');
      let notes = 0;
      if (wrap) {
        const ws = getComputedStyle(wrap);
        notes = wrap.offsetHeight + px(ws.marginTop) + px(ws.marginBottom);
      }
      const hs = getComputedStyle(hero);
      const room = px(hs.minHeight) - px(hs.paddingTop) - px(hs.paddingBottom);
      const card = stage.offsetHeight - notes;
      const text = copy.offsetHeight;
      const row = Math.max(card, text);
      hero.style.justifyContent = 'flex-start';
      grid.style.alignItems = 'start';
      grid.style.marginTop = `${Math.max(0, (room - row) / 2)}px`;
      copy.style.marginTop = `${Math.max(0, (row - text) / 2)}px`;
      stage.style.marginTop = `${Math.max(0, (row - card) / 2)}px`;
    };

    const observer = new ResizeObserver(update);
    observer.observe(stage);
    observer.observe(copy);
    window.addEventListener('resize', update);
    sideBySide.addEventListener?.('change', update);
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
      sideBySide.removeEventListener?.('change', update);
      clear();
    };
  }, [heroRef, gridRef, copyRef, stageRef]);
};

export default useHeroAnchor;
