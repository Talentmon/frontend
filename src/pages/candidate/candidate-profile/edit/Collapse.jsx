import { useEffect, useRef, useState } from 'react';
import './Collapse.scss';

/**
 * How long a slide takes for content this tall: short ones and long ones move at about the
 * same pace (user, 2026-12-17: "baš dobar smooth, izjednačen"), 240–480 ms.
 */
const durationFor = (height) => Math.round(Math.min(480, Math.max(240, 190 + Math.sqrt(height) * 8.5)));

/**
 * Slides its content open and shut: the CV editor's section bodies, an entry's form, the
 * "New entry" box, My CV's Profile strength steps. Rows 0fr → 1fr (Collapse.scss), the content
 * fading with them.
 * - Opening, the content is built first and the slide starts a frame later, so building it
 *   doesn't eat the first frames.
 * - `keepMounted`: the content stays once shut (a section's body); otherwise it goes when the
 *   slide ends (an entry's form, so it starts fresh the next time).
 * - `appear`: slides open when it first shows (a box that turns up open).
 * - `onOpened` / `onClosed`: once the slide has ended.
 */
const Collapse = ({ open, keepMounted = false, appear = false, onOpened, onClosed, className = '', children }) => {
  const [mounted, setMounted] = useState(open);
  const [expanded, setExpanded] = useState(open && !appear);
  const [ms, setMs] = useState(320);
  const clipRef = useRef(null);
  // Open on screen (or sliding open): one that turned up open has nothing to slide.
  const isOut = useRef(open && !appear);
  // Whether it was ever open: a closed one that only just turned up has nothing to report shut.
  const wasOpen = useRef(open && !appear);
  // The content has been on the page open once (and, with keepMounted, is still there).
  const built = useRef(open && !appear);
  const callbacks = useRef({});
  useEffect(() => {
    callbacks.current = { onOpened, onClosed };
  });
  if (open && !mounted) setMounted(true);

  useEffect(() => {
    const height = clipRef.current?.scrollHeight || 0;
    const duration = durationFor(height);
    setMs(duration);
    if (open) {
      if (isOut.current) return undefined;
      // Asked to open: shut again even before the slide starts, it still reports onClosed.
      wasOpen.current = true;
      // Content that's already built (a card opened before) slides at once: reading its height
      // above set the shut state, so the change is a transition.
      if (keepMounted && built.current) {
        isOut.current = true;
        setExpanded(true);
        const done = setTimeout(() => callbacks.current.onOpened?.(), duration);
        return () => clearTimeout(done);
      }
      let second = 0;
      let done = 0;
      const first = requestAnimationFrame(() => {
        second = requestAnimationFrame(() => {
          built.current = true;
          isOut.current = true;
          setExpanded(true);
          done = setTimeout(() => callbacks.current.onOpened?.(), duration);
        });
      });
      return () => {
        cancelAnimationFrame(first);
        cancelAnimationFrame(second);
        clearTimeout(done);
      };
    }
    isOut.current = false;
    setExpanded(false);
    const done = setTimeout(() => {
      if (!keepMounted) {
        setMounted(false);
        built.current = false;
      }
      if (wasOpen.current) callbacks.current.onClosed?.();
      wasOpen.current = false;
    }, duration + 20);
    return () => clearTimeout(done);
  }, [open, keepMounted]);

  return (
    <div className={`slide${expanded ? ' is-open' : ''}${className ? ` ${className}` : ''}`} style={{ '--slide': `${ms}ms` }} inert={!open}>
      <div className="slide-clip" ref={clipRef}>
        {mounted ? children : null}
      </div>
    </div>
  );
};

export default Collapse;
