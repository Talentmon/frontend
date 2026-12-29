import { Component, createRef } from 'react';
import { cn } from 'utils/cn';
import { getPageScroller, scrollBehavior } from './appScroll';
import { MOVING, SLIDE_EASE, slideTime } from './slide';
import styles from './unfold.module.scss';

// `backwards`: a busy browser can paint a frame just before an animation's start; without it the end shows there.
const TIMING = { easing: SLIDE_EASE, fill: 'backwards' };
// That many of the new (or old) rows fade; the ones after them are below the screen.
const FADING = 40;

/**
 * Something in a page that opens and shuts, on a change of `when`: a list's other rows ("Show all"), a row of filters,
 * a form. The height slides, at the CV editor's pace (Collapse), and what's below goes along:
 *
 *   <Unfold when={open}>{open && <Form />}</Unfold>
 *   <Unfold as="ul" when={all} className={styles.list}>{(all ? rows : rows.slice(0, 3)).map(…)}</Unfold>
 *
 * What React adds fades in. What it takes out is put back, out of reach, until the slide ends. Empty, it takes no room,
 * nor a gap in its parent. Around a grid of cards, not the grid itself: its rows would squeeze into the height on the
 * way. For one thing in the place of another there is ContentSwap.
 */
class Unfold extends Component {
  box = createRef();

  getSnapshotBeforeUpdate({ when }) {
    if (when === this.props.when || scrollBehavior() !== 'smooth') return null;
    const box = this.box.current;
    // Changed again halfway: from how it looks now.
    const look = {
      height: box.getBoundingClientRect().height,
      margin: box.childElementCount ? getComputedStyle(box).marginTop : null,
      opacity: this.fading && getComputedStyle(this.fading).opacity,
    };
    const page = getPageScroller();
    this.stop?.();
    const places = new Map([[box]]);
    box.querySelectorAll('*').forEach((el) => places.set(el, { parent: el.parentNode, next: el.nextSibling }));
    return { ...look, places, page, scrolled: page.scrollTop };
  }

  componentDidUpdate(_, __, was) {
    if (was) this.slide(was);
  }

  slide({ height: from, margin, opacity, places, page, scrolled }) {
    const box = this.box.current;
    const to = box.getBoundingClientRect().height;
    const empty = !box.childElementCount;
    const rest = parseFloat(getComputedStyle(box).marginTop);
    const shut = `${rest - (parseFloat(getComputedStyle(box.parentElement).rowGap) || 0)}px`; // over the gap

    const came = [...box.querySelectorAll('*')].filter((el) => !places.has(el) && places.has(el.parentNode));
    // With something new in its place, the old goes at once.
    const gone = came.length ? [] : [...places].filter(([el]) => !el.parentNode).reverse();
    gone.forEach(([el, { parent, next }]) => {
      el.inert = true;
      el.style.overflowAnchor = 'none'; // the browser holds in place what stays: the button under a shortened list
      parent.insertBefore(el, next?.parentNode === parent ? next : null);
    });
    // Only a screenful of a very long list slides.
    const near = (height, other) => `${Math.min(height, other + window.innerHeight)}px`;
    const duration = slideTime(Math.min(Math.abs(to - from), window.innerHeight));
    const slide = box.animate(
      [{ height: near(from, to), marginTop: margin ?? shut }, { height: near(to, from), marginTop: empty ? shut : `${rest}px` }],
      { ...TIMING, duration },
    );
    const rows = (came.length ? came : gone.map(([el]) => el)).slice(0, FADING);
    const fades = rows.map((el) => (came.length
      ? el.animate([{ opacity: opacity ?? 0, offset: 0 }], { ...TIMING, duration })
      : el.animate([{ opacity: opacity ?? 1 }, { opacity: 0 }], { ...TIMING, duration: duration * 0.7, fill: 'both' })));
    box.style.overflowY = 'clip';
    box.setAttribute(MOVING, '');
    // Everything is where it was before the change; so is the scroll, which the browser moved to fit the end.
    if (page.scrollTop !== scrolled) page.scrollTop = scrolled;
    // Safari holds nothing in place: a list shortened from far down goes back to its start, or it runs off the screen.
    if (!CSS.supports('overflow-anchor: none') && gone.length && !empty && box.getBoundingClientRect().top < 0) {
      box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    [this.fading] = rows;

    this.stop = () => {
      this.stop = null;
      this.fading = null;
      [slide, ...fades].forEach((animation) => animation.cancel());
      gone.forEach(([el]) => el.remove());
      box.style.overflowY = '';
      box.removeAttribute(MOVING);
    };
    slide.onfinish = this.stop;
  }

  render() {
    const { as: Tag = 'div', when: _, className, ...rest } = this.props;
    return <Tag ref={this.box} className={cn(styles.box, className)} {...rest} />;
  }
}

export default Unfold;
