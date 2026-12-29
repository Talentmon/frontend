import { Component, createRef } from 'react';
import { cn } from 'utils/cn';
import { getPageScroller, scrollBehavior } from './appScroll';
import { MOVING } from './slide';
import styles from './contentSwap.module.scss';

// As long as the switches' thumb slides (styles/_slidingThumb.scss), so the two end together.
// `fill`: a busy browser can paint a frame just before an animation's start; without it both contents flash there.
const TIMING = { duration: 260, easing: 'cubic-bezier(.3, .7, .3, 1)', fill: 'backwards' };
const FALLBACK = Symbol('fallback');
// How long new content that is still loading is waited for, before its "Loading…" shows.
const PATIENCE = 1500;
const LOADING = '[data-loading]';
const WAITING = 0.45; // as .waiting

const isThere = (children) => children !== null && children !== undefined && children !== false;

/** Of a very long table the picture keeps the rows down to a little below the screen: all of them would take longer than the melt. */
const trim = (content, picture) => {
  const tables = picture.querySelectorAll('table');
  content.querySelectorAll('table').forEach((table, i) => {
    if (table.rows.length < 100) return;
    const { rows } = tables[i];
    const end = [...table.rows].findIndex((row) => row.getBoundingClientRect().top > window.innerHeight * 1.5);
    if (end < 1) return;
    // The columns stay as wide as all the rows made them.
    [...table.rows[0].cells].forEach((cell, n) => { rows[0].cells[n].style.width = `${cell.getBoundingClientRect().width}px`; });
    Object.assign(tables[i].style, { tableLayout: 'fixed', width: `${table.offsetWidth}px` });
    while (rows.length > end) rows[rows.length - 1].remove();
  });
};

/** A picture of `content` as it is on the screen: a function that puts it in the box and returns it. */
const pictureOf = (content) => {
  const picture = content.cloneNode(true);
  picture.classList.add(styles.picture);
  picture.inert = true;
  picture.setAttribute('aria-hidden', 'true');
  picture.style.opacity = getComputedStyle(content).opacity;
  // Radios of one name are one group: the copy's would take the tick off the real one.
  picture.querySelectorAll('input[type="radio"]').forEach((radio) => radio.removeAttribute('name'));
  // A table scrolled sideways stays where it was; a copy starts from its beginning.
  const copies = picture.getElementsByTagName('*');
  const scrolled = [];
  const moving = new Set(content.getAnimations({ subtree: true }).map((animation) => animation.effect.target));
  Array.from(content.getElementsByTagName('*')).forEach((el, i) => {
    // The copy stands still, as it was: a skeleton's grey shapes don't blink as they go.
    if (moving.has(el)) copies[i].style.opacity = getComputedStyle(el).opacity;
    if (el.scrollLeft || el.scrollTop) scrolled.push([copies[i], el.scrollLeft, el.scrollTop]);
  });
  trim(content, picture);
  const was = content.getBoundingClientRect();
  return (box) => {
    box.append(picture);
    // Over the spot the old content had on the screen, also when the page then goes to its top for the new one.
    const place = () => {
      const now = box.getBoundingClientRect();
      Object.assign(picture.style, { top: `${was.top - now.top}px`, left: `${was.left - now.left}px`, width: `${was.width}px` });
    };
    place();
    // Once it has its width: a wider one has nothing to scroll.
    scrolled.forEach(([copy, left, top]) => { copy.scrollLeft = left; copy.scrollTop = top; });
    requestAnimationFrame(place);
    return picture;
  };
};

/**
 * What stands under a switch or tabs: another `id` melts the old content into the new one, and the height follows.
 * Only a picture of the old content fades out, so nothing in the content starts over: an open form or typed text stays.
 *
 * Nothing as `children` means the content for this `id` isn't there yet: the old one stays meanwhile, faded, and before
 * the first one there is `fallback` (a Skeleton). `className` lays the content out.
 *
 * `wide`: the new content may be narrower than the old one, whose sides still show as it fades.
 *
 * New content that is nothing but a Skeleton at first (a tab of Settings; `data-loading` is on it): the old one stays,
 * faded, until that is gone. A smaller part that comes later (a list in one of the cards) has its own ContentSwap.
 */
class ContentSwap extends Component {
  box = createRef();
  content = createRef();
  state = {};

  static getDerivedStateFromProps({ id, fallback, children }, state) {
    if (isThere(children)) return { id, children, waiting: false };
    if (isThere(state.children) && state.id !== FALLBACK) return { waiting: true };
    return { id: FALLBACK, children: fallback, waiting: false };
  }

  getSnapshotBeforeUpdate(_, { id }) {
    const box = this.box.current;
    // Inside content that nobody sees yet (held below) nothing melts.
    if (id === this.state.id || scrollBehavior() !== 'smooth' || box.parentElement.closest(`.${styles.holding}`)) return null;
    const page = getPageScroller();
    return { height: box.offsetHeight, place: this.release ? null : pictureOf(this.content.current), page, scrolled: page.scrollTop };
  }

  componentDidUpdate(_, __, old) {
    if (!old) return;
    const box = this.box.current;
    const content = this.content.current;
    this.fadeIn?.cancel();
    this.stopResize?.();
    // Still held from the last switch: that picture is what's on the screen.
    const picture = old.place ? old.place(box) : this.release();
    box.classList.add(styles.swapping);
    box.setAttribute(MOVING, '');

    const { height, page, scrolled } = old;
    const moved = page.scrollTop - scrolled;
    const shorter = height - content.offsetHeight;
    const atEnd = page.scrollTop + page.clientHeight >= page.scrollHeight - 1;
    if (content.querySelector(LOADING)) this.hold(height, picture);
    else if (moved < 0 && -moved <= shorter && !atEnd) {
      // Shortened from its end, with its start above the screen: the browser has moved the scroll by the difference, so
      // what's below stands still. Then the box does too.
      this.melt(height + moved, picture);
      return;
    } else this.melt(height, picture);
    // The page may have been a moment too short for its scroll.
    if (page.scrollTop !== scrolled) page.scrollTop = scrolled;
  }

  componentWillUnmount() {
    this.release?.();
    this.stopResize?.();
  }

  melt(from, picture) {
    const box = this.box.current;
    this.resize(from);
    this.fadeIn = this.content.current.animate({ opacity: [0, 1] }, TIMING);
    const fadeOut = picture.animate({ opacity: [getComputedStyle(picture).opacity, 0] }, { ...TIMING, fill: 'both' });
    fadeOut.onfinish = () => {
      picture.remove();
      if (box.childElementCount > 1) return;
      box.classList.remove(styles.swapping);
      box.removeAttribute(MOVING);
    };
  }

  /** The old content's picture stays, faded, until the new content has loaded. */
  hold(height, picture) {
    const box = this.box.current;
    const content = this.content.current;
    const go = () => this.melt(height, this.release());
    const observer = new MutationObserver(() => { if (!content.querySelector(LOADING)) go(); });
    const timer = setTimeout(go, PATIENCE);
    this.release = () => {
      this.release = null;
      observer.disconnect();
      clearTimeout(timer);
      box.classList.remove(styles.holding);
      box.style.height = '';
      content.inert = false;
      return picture;
    };
    box.classList.add(styles.holding);
    box.style.height = `${height}px`;
    content.inert = true;
    picture.animate({ opacity: WAITING }, { duration: 200, fill: 'forwards' });
    observer.observe(content, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-loading'] });
  }

  /** Takes the box from this height to its content's, wherever that goes meanwhile (something in it loaded or opened). */
  resize(from) {
    const box = this.box.current;
    const content = this.content.current;
    const end = performance.now() + TIMING.duration;
    let to;
    let slide;
    const go = (height) => {
      if (content.offsetHeight === to) return;
      to = content.offsetHeight;
      slide?.cancel();
      slide = box.animate({ height: [`${height}px`, `${to}px`] }, { ...TIMING, duration: Math.max(0, end - performance.now()) });
      slide.onfinish = this.stopResize;
    };
    const observer = new ResizeObserver(() => go(box.offsetHeight));
    this.stopResize = () => {
      this.stopResize = null;
      observer.disconnect();
      slide.cancel();
    };
    go(from);
    observer.observe(content);
  }

  render() {
    const { children, waiting } = this.state;
    return (
      <div ref={this.box} className={cn(styles.box, this.props.wide && styles.wide)}>
        <div
          ref={this.content}
          className={cn(styles.content, waiting && styles.waiting, this.props.className)}
          inert={waiting}
          aria-busy={waiting}
        >
          {children}
        </div>
      </div>
    );
  }
}

export default ContentSwap;
