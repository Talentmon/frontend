import { useEffect, useRef } from 'react';

/**
 * Escape closes an open list (Select, Combobox) also when the cursor is no longer in it: picking an option with the
 * mouse takes it out, and the field's own key handler doesn't hear the Escape then. Caught first (capture) and used
 * up, so the dialog around the open list stays open.
 *
 *   useListEscape(isOpen, [fieldRef, listRef], close);
 */
export default function useListEscape(isOpen, refs, onEscape) {
  const latest = useRef(null);
  latest.current = { refs, onEscape };

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key !== 'Escape' || latest.current.refs.some((ref) => ref.current?.contains(document.activeElement))) return;
      e.preventDefault();
      latest.current.onEscape();
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen]);
}
