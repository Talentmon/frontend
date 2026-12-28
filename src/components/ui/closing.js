import { useCallback } from 'react';
import { scrollBehavior } from './appScroll';

const TIMING = { duration: 180, easing: 'ease-out', fill: 'both' };

/** The parts that open: the element itself and, in a modal, the box on the dimmed page. */
const partsOf = (node) => [node, ...node.children];

/** Plays `node`, which React has just taken off the page, out of its place there. `was`: how it stood before that. */
const playOut = (node, was) => {
  const { parent, next, box, looks, times, scrolled } = was;
  // Still there (only the ref changed), or gone together with the page around it.
  if (node.isConnected || !parent.isConnected) return;
  // Nothing in it can be clicked, reached with Tab or read out any more, and it no longer counts as an open list.
  node.inert = true;
  node.removeAttribute('data-floating-menu');
  if (box) Object.assign(node.style, { position: 'fixed', margin: 0, top: `${box.top}px`, left: `${box.left}px`, width: `${box.width}px`, height: `${box.height}px` });
  parent.insertBefore(node, next?.parentNode === parent ? next : null);
  scrolled.forEach(([el, top, left]) => { el.scrollTop = top; el.scrollLeft = left; });

  // Put back, its CSS animations start over. The opening goes back to where it began, from how it looks now
  // (it may still be opening); the others go on from where they were, or stay ended.
  node.getAnimations({ subtree: true }).forEach((animation) => {
    const { target, pseudoElement } = animation.effect;
    const endless = animation.effect.getTiming().iterations === Infinity;
    const look = !pseudoElement && !endless && looks.get(target);
    if (look) {
      const { offset, computedOffset, easing, composite, ...start } = animation.effect.getKeyframes()[0];
      animation.cancel();
      target.animate([Object.fromEntries(Object.keys(start).map((key) => [key, look[key]])), start], TIMING);
    } else if (times.has(target)) animation.currentTime = times.get(target);
    else if (!endless) animation.finish();
  });
  node.animate({ opacity: [looks.get(node).opacity, 0] }, TIMING).onfinish = () => node.remove();
};

/**
 * Lets whatever opens over the page (a modal, a list, a menu, a toast) close smoothly: `ref={closing}` on its outermost
 * element, and it stays a moment after React has taken it off the page, going back the way it came in (its CSS
 * animation, see styles/_opening.scss) while it fades. What renders it stays as simple as `{open && <div ref={closing}>}`.
 * With reduced motion it's gone at once.
 */
export const closing = (node) => () => {
  if (scrollBehavior() !== 'smooth') return;
  const { display, position } = getComputedStyle(node);
  if (display === 'none') return;
  const was = {
    parent: node.parentNode,
    next: node.nextSibling,
    // One that takes up room (a toast in a stack) lets the others move at once, and leaves over them.
    box: /fixed|absolute/.test(position) ? null : node.getBoundingClientRect(),
    looks: new Map(partsOf(node).map((el) => {
      const { opacity, transform, translate } = getComputedStyle(el);
      return [el, { opacity, transform, translate }];
    })),
    times: new Map(node.getAnimations({ subtree: true }).map((animation) => [animation.effect.target, animation.currentTime])),
    scrolled: [node, ...node.querySelectorAll('*')].filter((el) => el.scrollTop || el.scrollLeft).map((el) => [el, el.scrollTop, el.scrollLeft]),
  };
  // Right after React is done, before the screen is drawn.
  queueMicrotask(() => playOut(node, was));
};

/** The same for an element whose ref is needed too: `ref={useClosing(listRef)}`. */
export const useClosing = (ref) => useCallback((node) => {
  ref.current = node;
  const close = closing(node);
  return () => {
    ref.current = null;
    close();
  };
}, [ref]);
