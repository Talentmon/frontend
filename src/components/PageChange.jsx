import { Component } from 'react';
import { useLocation } from 'react-router';
import { APP_SCROLL_ID, scrollBehavior } from './ui/appScroll';
import { cn } from '../utils/cn';
import styles from './pageChange.module.scss';

const TIMING = { duration: 220, easing: 'ease', fill: 'both' };
const BLOCK = 60; // smaller things are quick to lay out, and may stand in a line of text

/**
 * How the old page looks, read while it's still there: what moves in it (it will stand still, as it was), what is
 * scrolled, and what's off the screen, which only keeps its size, so there is less to lay out again. `middle`: what's in
 * the middle of the screen, to put it back exactly there (margins that reached out of what's hidden are gone).
 */
const stateOf = (root) => {
  const looks = root.getAnimations({ subtree: true }).filter(({ effect }) => !effect.pseudoElement).map(({ effect: { target } }) => {
    const { opacity, transform } = getComputedStyle(target);
    return [target, { opacity, transform }];
  });
  const scrolled = [];
  const middle = { far: Infinity };
  const look = (parent) => {
    for (const el of parent.children) {
      const { left, top, bottom, width, height } = el.getBoundingClientRect();
      if (height && (bottom < 0 || top > window.innerHeight)) {
        // A table's rows give its columns their width.
        if (height > BLOCK && !(el instanceof HTMLTableRowElement)) looks.push([el, { contentVisibility: 'hidden', width: `${width}px`, height: `${height}px` }]);
        continue;
      }
      if (el.scrollTop || el.scrollLeft) scrolled.push([el, el.scrollTop, el.scrollLeft]);
      if (el instanceof SVGElement) continue;
      look(el);
      const far = Math.hypot(left + width / 2 - window.innerWidth / 2, top + height / 2 - window.innerHeight / 2);
      if (!el.childElementCount && height && far < middle.far) Object.assign(middle, { far, el, top });
    }
  };
  look(root);
  return { looks, scrolled, middle };
};

/**
 * The page you leave fades out over the one that opens. The new page is there at once, under it; the bar both have
 * stands still. Only another address counts: `?tab=` and `#part` change something in the page (ContentSwap).
 *
 * React has taken the old page off by then: its elements are put back for a moment, where they were, out of reach.
 */
class LeavingPage extends Component {
  onPopState = (e) => { this.browserMovedIt = e.hasUAVisualTransition; };

  componentDidMount() {
    window.addEventListener('popstate', this.onPopState);
  }

  getSnapshotBeforeUpdate({ pathname }) {
    if (pathname === this.props.pathname) return null;
    // A swipe back on a phone: the browser has slid the page in itself.
    const { browserMovedIt } = this;
    this.browserMovedIt = false;
    if (browserMovedIt || scrollBehavior() !== 'smooth') return null;
    const root = document.getElementById('root');
    const area = document.getElementById(APP_SCROLL_ID);
    const { left, top } = area?.getBoundingClientRect() || {};
    return {
      ...stateOf(root),
      background: getComputedStyle(document.body).backgroundColor,
      all: [...root.childNodes],
      windowTop: window.scrollY,
      area: area && { el: area, page: [...area.childNodes], top: area.scrollTop, box: { left, top, width: area.clientWidth, height: area.clientHeight } },
    };
  }

  componentDidUpdate(_, __, was) {
    if (!was) return;
    const { all, area, windowTop } = was;
    if (area?.el.isConnected) this.fade(area.page, area.top, was, area.el, area.box);
    // Another bar too (the CV editor), or none.
    else this.fade(all, windowTop, was, document.body, { left: 0, top: 0, width: document.documentElement.clientWidth, height: window.innerHeight });
  }

  componentWillUnmount() {
    window.removeEventListener('popstate', this.onPopState);
  }

  /** `nodes`, scrolled to `top`, in this `box` on the screen: over `beside`, the page's area, or over all of the body. */
  fade(nodes, top, { looks, scrolled, middle, background, area }, beside, box) {
    const old = nodes.filter((node) => !node.isConnected);
    if (!old.length) return;
    const whole = beside === document.body;
    const ghost = document.createElement('div');
    ghost.className = cn(!whole && beside.className, styles.leaving, whole && styles.whole);
    ghost.inert = true;
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.backgroundColor = background;
    Object.entries(box).forEach(([side, px]) => { ghost.style[side] = `${px}px`; });
    ghost.append(...old);
    // Not what stays: the bar, and the area itself, where the new page starts at its top.
    const its = ([el]) => ghost.contains(el);
    looks.filter(its).forEach(([el, look]) => Object.assign(el.style, look));
    // Radios of one name are one group: these would take the tick off the new page's.
    ghost.querySelectorAll('input[type="radio"]').forEach((radio) => radio.removeAttribute('name'));
    ghost.querySelector(`#${APP_SCROLL_ID}`)?.removeAttribute('id'); // the page's area is the new one
    // Left halfway through the last change: the page before it goes on fading, over this one.
    if (whole) document.body.append(ghost);
    else beside.after(ghost);
    // Both pages are laid out once, as the screen is about to be drawn.
    requestAnimationFrame(() => {
      ghost.scrollTop = top;
      scrolled.filter(its).forEach(([el, y, x]) => { el.scrollTop = y; el.scrollLeft = x; });
      // Put back, its CSS animations start over.
      ghost.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
      if (ghost.contains(middle.el)) {
        const scroller = ghost.contains(area?.el) ? area.el : ghost;
        scroller.scrollTop += middle.el.getBoundingClientRect().top - middle.top;
      }
      ghost.animate({ opacity: [1, 0] }, TIMING).onfinish = () => ghost.remove();
    });
  }

  render() {
    return null;
  }
}

const PageChange = () => <LeavingPage pathname={useLocation().pathname} />;

export default PageChange;
