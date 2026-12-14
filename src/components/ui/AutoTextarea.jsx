import { forwardRef, useCallback, useLayoutEffect, useRef } from 'react';

// Grows the field to its text: never under its `rows`, never with a scrollbar
// unless a CSS max-height stops it.
const fit = (el) => {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  el.style.overflowY = el.scrollHeight > el.clientHeight + 1 ? 'auto' : 'hidden';
};

/**
 * The app's textarea, as in the candidate notes: it starts at `rows` (3) and
 * every further line makes it a line taller. No resize handle. A field that
 * should stop growing gets a CSS max-height and scrolls from there.
 */
const AutoTextarea = forwardRef(({ rows = 3, value, style, ...props }, forwardedRef) => {
  const ref = useRef(null);
  const setRef = useCallback(
    (el) => {
      ref.current = el;
      if (typeof forwardedRef === 'function') forwardedRef(el);
      else if (forwardedRef) forwardedRef.current = el;
    },
    [forwardedRef],
  );

  useLayoutEffect(() => fit(ref.current), [value]);

  // A narrower field wraps into more lines (and a hidden one has no height
  // until it shows): measure again when its width changes.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    let width = el.offsetWidth;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      if (el.offsetWidth === width) return;
      width = el.offsetWidth;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => fit(el));
    });
    observer.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return <textarea ref={setRef} rows={rows} value={value} style={{ resize: 'none', ...style }} {...props} />;
});

AutoTextarea.displayName = 'AutoTextarea';

export default AutoTextarea;
