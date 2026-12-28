import { useLayoutEffect, useRef } from 'react';

const PICKED = '[aria-pressed="true"], [aria-checked="true"], [aria-selected="true"], [aria-current="page"]';

/**
 * For a switch or tabs: the ref goes on what holds the buttons, which then has where the picked one is in --thumb-x and
 * --thumb-w, for the thumb drawn there (styles/_slidingThumb.scss). `value` is what's picked; where the switch isn't
 * always on the page, nothing while it isn't. `data-thumb` is on once the thumb is in its place, so it doesn't slide in
 * when the page opens or at the first pick.
 */
const useSlidingThumb = (value) => {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return undefined;
    const place = () => {
      const picked = box.querySelector(PICKED);
      if (!picked) {
        delete box.dataset.thumb;
        return;
      }
      box.style.setProperty('--thumb-x', `${picked.offsetLeft}px`);
      box.style.setProperty('--thumb-w', `${picked.offsetWidth}px`);
      if (box.dataset.thumb) return;
      void box.offsetWidth; // the thumb is in its place before it gets the transition
      box.dataset.thumb = 'placed';
    };
    place();
    // The screen's width, or a number that turned up beside a name.
    const observer = new ResizeObserver(place);
    [box, ...box.children].forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [value]);

  return ref;
};

export default useSlidingThumb;
