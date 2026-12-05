import { useEffect, useLayoutEffect, useRef, useState } from 'react';

// How long the list takes to open and close.
const FOLD_MS = 380;

// cubic-bezier(x1, y1, x2, y2) as a function of time (0..1), like the CSS one.
const cubicBezier = (x1, y1, x2, y2) => {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  return (t) => {
    let s = t;
    for (let i = 0; i < 8; i += 1) {
      const err = ((ax * s + bx) * s + cx) * s - t;
      const slope = (3 * ax * s + 2 * bx) * s + cx;
      if (Math.abs(err) < 1e-5 || Math.abs(slope) < 1e-6) break;
      s = Math.min(1, Math.max(0, s - err / slope));
    }
    return ((ay * s + by) * s + cy) * s;
  };
};
// The notes panels' own easing ($ease in the stylesheets).
const ease = cubicBezier(0.2, 0.7, 0.2, 1);
const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

// From the top of a list's `count`-th last note to the bottom of its last one.
const lastNotesHeight = (el, count) => {
  const items = el.children;
  const first = items[Math.max(0, items.length - count)];
  const last = items[items.length - 1];
  return last.offsetTop + last.offsetHeight - first.offsetTop;
};

/**
 * "Show all notes" / "Show less" for a list of notes, the newest last (the
 * company cards, the Purchased list and the landing's demo card): the list
 * eases open from the `visible` newest notes and back up to them, the newest
 * note staying at the bottom edge. It's clipped while it moves, and folds to
 * the `visible` notes only once closing is done, with no jump; clicked again
 * halfway, it reopens. Reduced motion: instant.
 * `windowCount` (the Purchased list): it opens to a window that many notes
 * tall that scrolls, kept on the newest; a new note scrolls into view, a
 * deleted one leaves the scroll where it is. Otherwise it opens to every note.
 * `listRef` is the list (<ul>); `count` how many notes there are.
 * Returns `showAll` (render every note), `expanded` (for the button's label),
 * `windowed` (the scroll window is up), `toggle` and `reset` (fold at once,
 * e.g. when the notes panel closes).
 */
const useNotesFold = ({ listRef, count, visible = 2, windowCount = 0 }) => {
  const [showAll, setShowAll] = useState(false);
  // Closing (it folds back to `visible` notes once that's done).
  const [collapsing, setCollapsing] = useState(false);
  const shownCount = useRef(count);
  const wasAllShown = useRef(false);
  const openFrom = useRef(0);
  const collapsingRef = useRef(false);
  const frameRef = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  const allShown = showAll && count > visible;
  const windowed = windowCount > 0 && allShown;

  // Eases the list's height to `toHeight`. `toNewest` brings the newest note to
  // the bottom edge along the way (from wherever it was: already there, it stays
  // put). `clip` hides what's outside meanwhile (no scrollbar while it moves);
  // whoever asks for it takes it off again (`onDone`, or the fold).
  const tween = (toHeight, { toNewest = false, clip = false, onDone } = {}) => {
    const el = listRef.current;
    if (!el) return;
    cancelAnimationFrame(frameRef.current);
    if (clip) el.style.overflow = 'hidden';
    const fromHeight = el.getBoundingClientRect().height;
    const fromGap = el.scrollHeight - el.clientHeight - el.scrollTop;
    const duration = prefersReducedMotion() ? 0 : FOLD_MS;
    const start = performance.now();
    const step = (now) => {
      const t = duration ? Math.min(1, (now - start) / duration) : 1;
      const k = ease(t);
      el.style.height = `${fromHeight + (toHeight - fromHeight) * k}px`;
      if (toNewest) el.scrollTop = el.scrollHeight - el.clientHeight - fromGap * (1 - k);
      if (t < 1) {
        frameRef.current = requestAnimationFrame(step);
        return;
      }
      onDone?.();
    };
    frameRef.current = requestAnimationFrame(step);
  };

  // Open: to the window, or to every note, after which the list goes back to its own height.
  const open = (el) => {
    const unclip = () => {
      el.style.overflow = '';
    };
    if (windowCount > 0) {
      tween(lastNotesHeight(el, windowCount), { toNewest: true, clip: true, onDone: unclip });
      return;
    }
    tween(el.scrollHeight, {
      toNewest: true,
      clip: true,
      onDone: () => {
        el.style.height = '';
        unclip();
      }
    });
  };

  useLayoutEffect(() => {
    const el = listRef.current;
    const grew = count > shownCount.current;
    shownCount.current = count;
    if (!el || !allShown) {
      cancelAnimationFrame(frameRef.current);
      if (el) {
        el.style.height = '';
        el.style.overflow = '';
        openFrom.current = el.getBoundingClientRect().height;
      }
      wasAllShown.current = false;
      return;
    }
    if (collapsingRef.current) return;
    if (wasAllShown.current) {
      // A note added or deleted: the window follows (a full list just grows).
      if (windowCount > 0) tween(lastNotesHeight(el, windowCount), { toNewest: grew });
      return;
    }
    // Just opened: start at the newest notes' height, the newest at the bottom.
    wasAllShown.current = true;
    el.style.height = `${openFrom.current}px`;
    el.style.overflow = 'hidden';
    el.scrollTop = el.scrollHeight;
    open(el);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the list opens or its length changes, not on every render
  }, [allShown, count]);

  const toggle = () => {
    const el = listRef.current;
    if (!el) {
      setShowAll((prev) => !prev);
      return;
    }
    if (!showAll) {
      openFrom.current = el.getBoundingClientRect().height;
      setShowAll(true);
      return;
    }
    // Opened again halfway through closing.
    if (collapsingRef.current) {
      collapsingRef.current = false;
      setCollapsing(false);
      open(el);
      return;
    }
    collapsingRef.current = true;
    setCollapsing(true);
    tween(lastNotesHeight(el, visible), {
      toNewest: true,
      clip: true,
      onDone: () => {
        collapsingRef.current = false;
        setCollapsing(false);
        setShowAll(false);
      }
    });
  };

  const reset = () => {
    collapsingRef.current = false;
    setCollapsing(false);
    setShowAll(false);
  };

  return { showAll, expanded: showAll && !collapsing, windowed, toggle, reset };
};

export default useNotesFold;
