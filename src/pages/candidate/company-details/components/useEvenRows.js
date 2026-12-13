import { useLayoutEffect, useState } from 'react';

const px = (value) => parseFloat(value) || 0;

// A card's height with its [data-grows] part shut: its other children, the
// gaps between them, its padding and border (cards are border-box).
const shutHeight = (card) => {
  const css = getComputedStyle(card);
  const parts = [...card.children].filter((el) => !el.hasAttribute('data-grows'));
  const content = parts.reduce((sum, el) => sum + el.getBoundingClientRect().height, 0);
  return (
    content +
    px(css.rowGap) * Math.max(0, parts.length - 1) +
    px(css.paddingTop) +
    px(css.paddingBottom) +
    px(css.borderTopWidth) +
    px(css.borderBottomWidth)
  );
};

/**
 * Cards side by side in a grid (align-items: start) stay as tall as each other,
 * but only by what they show shut: opening a card's [data-grows] part (the
 * review comments) makes that card taller, never the one beside it. Each card
 * gets its row's tallest shut height as its min-height. Returns the grid's
 * ref (a callback, so a grid that shows up later is caught); `key` re-runs it
 * when the list changes.
 */
const useEvenRows = (key) => {
  const [grid, setGrid] = useState(null);

  useLayoutEffect(() => {
    if (!grid) return undefined;

    let live = true;
    let frame = 0;
    const even = () => {
      const cards = [...grid.children];
      const tops = cards.map((card) => Math.round(card.getBoundingClientRect().top));
      const rows = new Map();
      cards.forEach((card, i) => {
        rows.set(tops[i], Math.max(rows.get(tops[i]) ?? 0, shutHeight(card)));
      });
      cards.forEach((card, i) => {
        const minHeight = `${rows.get(tops[i])}px`;
        if (card.style.minHeight !== minHeight) card.style.minHeight = minHeight;
      });
    };

    even();
    // The text grows or shrinks once the web font loads.
    document.fonts?.ready.then(() => live && even());
    // Width changes rewrap the text. Next frame, so the heights it sets don't
    // resize the grid inside its own observer callback.
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(even);
    });
    observer.observe(grid);
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [grid, key]);

  return setGrid;
};

export default useEvenRows;
