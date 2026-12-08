import { useEffect, useRef } from 'react';

// What Tab can land on inside a dialog.
const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

// Open dialogs, newest last: only the top one reacts to Tab and Escape.
const stack = [];

const visible = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';

/**
 * Keyboard behaviour every modal shares: focus moves into the dialog when it opens, Tab and Shift+Tab
 * stay inside it, Escape closes it (unless `onClose` is left out, for dialogs that already handle
 * Escape themselves), and focus goes back to whatever opened it when it closes.
 *
 * An Escape that a list inside the dialog already used (Select, Combobox call preventDefault when they
 * close their list) doesn't close the dialog too.
 *
 *   const ref = useRef(null);
 *   useDialogFocus(ref, { onClose, active: isOpen, disabled: busy });
 *   <section ref={ref} role="dialog" aria-modal="true">…</section>
 */
export default function useDialogFocus(ref, { onClose, active = true, disabled = false, initialFocus } = {}) {
  const closeRef = useRef(onClose);
  const disabledRef = useRef(disabled);
  closeRef.current = onClose;
  disabledRef.current = disabled;

  useEffect(() => {
    if (!active) return undefined;
    const node = ref.current;
    if (!node) return undefined;
    const opener = document.activeElement;
    const token = {};
    stack.push(token);

    const focusables = () => [...node.querySelectorAll(FOCUSABLE)].filter(visible);

    // Into the dialog: the field/button asked for, else its first control (not a close X if there's more).
    if (!node.contains(document.activeElement)) {
      const list = focusables();
      const preferred = (initialFocus && node.querySelector(initialFocus))
        || list.find((el) => !/close|cancel/i.test(el.getAttribute('aria-label') || ''))
        || list[0];
      if (preferred) preferred.focus({ preventScroll: true });
      else {
        if (!node.hasAttribute('tabindex')) node.setAttribute('tabindex', '-1');
        node.focus({ preventScroll: true });
      }
    }

    const onKeyDown = (e) => {
      if (stack[stack.length - 1] !== token) return;
      if (e.key === 'Escape') {
        if (e.defaultPrevented || !closeRef.current || disabledRef.current) return;
        e.preventDefault();
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const list = focusables();
      if (!list.length) {
        e.preventDefault();
        return;
      }
      const first = list[0];
      const last = list[list.length - 1];
      const inside = node.contains(document.activeElement);
      if (e.shiftKey && (!inside || document.activeElement === first)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (!inside || document.activeElement === last)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      const i = stack.indexOf(token);
      if (i >= 0) stack.splice(i, 1);
      // Back to the button that opened it, if it's still on the page.
      if (opener && opener !== document.body && document.contains(opener)) opener.focus?.({ preventScroll: true });
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per opening; callbacks are read through refs
  }, [active]);
}
