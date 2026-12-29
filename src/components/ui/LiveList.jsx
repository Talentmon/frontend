import { Children, Component, createRef } from 'react';
import { cn } from 'utils/cn';
import { getPageScroller, scrollBehavior } from './appScroll';
import { MOVING, SLIDE_EASE, slideTime } from './slide';
import styles from './liveList.module.scss';

const TIMING = { easing: SLIDE_EASE, fill: 'backwards' };
// A row that goes further than this much of the screen doesn't fly over it: it fades there and here.
const NEAR = 0.7;

const keysOf = (children) => Children.toArray(children).map((child) => child.key).join('|');

// The lists that changed together. The one around another goes first: it measures that one before it starts to move.
let turns = [];
const inTurn = (play) => {
  if (!turns.length) {
    // Once React is done with everything around them too, before the screen is drawn.
    queueMicrotask(() => {
      const plays = turns.reverse(); // React comes to the inner ones first
      turns = [];
      plays.forEach((go) => go());
    });
  }
  turns.push(play);
};

/** Nothing in it can be clicked or read out, and it's in nobody's way. `at`: where it was in the list. */
const leaveBehind = (box, row, { left, top, width, height }) => {
  row.inert = true;
  row.setAttribute('aria-hidden', 'true');
  row.querySelectorAll('input[type="radio"]').forEach((radio) => radio.removeAttribute('name'));
  row.classList.add(styles.leaving);
  Object.assign(row.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
  box.append(row);
  return row;
};

/**
 * A list whose rows come, go or change places while it's looked at (a bookmark removed, a request answered, a filter):
 *
 *   <LiveList as="ul" className={styles.rows}>{rows.map((row) => <Row key={row.id} … />)}</LiveList>
 *
 * What goes fades out where it was, the others glide to their new places, what comes fades in, and the height follows
 * with what's below. It may lay its rows out as a column, a grid or in lines. Every child is one element with a key; one
 * that comes back under another key (saved, it has its id from the server) is still the same.
 *
 * Another `set`: a list of something else, or one that its owner moves: it's there at once. Inside a ContentSwap or an
 * Unfold that moves it anyway nothing else does. For a list that ends up empty put what stands there instead among the
 * children (with a key), or a ContentSwap around both. `boxRef`: the element, when it's needed outside.
 */
class LiveList extends Component {
  box = this.props.boxRef || createRef();
  glides = new Map();

  getSnapshotBeforeUpdate({ children, set }) {
    if (set !== this.props.set || keysOf(children) === keysOf(this.props.children) || scrollBehavior() !== 'smooth') return null;
    const box = this.box.current;
    const page = getPageScroller();
    const rows = new Map();
    for (const row of box.children) {
      if (row.classList.contains(styles.leaving)) continue;
      rows.set(row, { rect: row.getBoundingClientRect(), opacity: getComputedStyle(row).opacity });
    }
    return { rect: box.getBoundingClientRect(), scrolled: [box.scrollLeft, box.scrollTop], rows, page, pageTop: page.scrollTop };
  }

  componentDidUpdate(_, __, was) {
    if (!was || this.was) return;
    this.was = was;
    inTurn(() => {
      this.was = null;
      if (this.box.current) this.play(was);
    });
  }

  play({ rect: before, scrolled, rows: old, page, pageTop }) {
    const box = this.box.current;
    if (box.closest(`[${MOVING}]`)) return;
    this.stopSlide?.();
    this.glides.forEach((glide) => glide.cancel());
    this.glides.clear();

    const now = box.getBoundingClientRect();
    const rows = [...box.children].filter((row) => !row.classList.contains(styles.leaving));
    const gone = [...old.keys()].filter((row) => !row.isConnected);
    const from = new Map();
    rows.forEach((row) => {
      let same = row;
      if (!old.has(row)) {
        const i = gone.findIndex((other) => other.textContent === row.textContent);
        if (i < 0) return;
        [same] = gone.splice(i, 1);
      }
      from.set(row, old.get(same));
    });

    // The page got too short for its scroll: it goes back there below, and follows the height. A scroll the browser has
    // moved to hold in place what's on the screen stays, with the list as it is there.
    const moved = page.scrollTop - pageTop;
    const held = !moved || (moved < 0 && page.scrollTop + page.clientHeight >= page.scrollHeight - 1);
    const start = held ? before : now;
    const seen = ({ top, bottom }) => bottom > 0 && top < window.innerHeight;
    const place = ({ left, top, width, height }) => ({
      left: left - start.left - box.clientLeft + scrolled[0],
      top: top - start.top - box.clientTop + scrolled[1],
      width,
      height,
    });

    const glides = [];
    const comes = [];
    const pictures = [];
    rows.forEach((row) => {
      const rect = row.getBoundingClientRect();
      const on = held ? new DOMRect(rect.left - now.left + before.left, rect.top - now.top + before.top, rect.width, rect.height) : rect;
      const was = from.get(row);
      if (!was) {
        if (seen(on)) comes.push(row);
        return;
      }
      if (!seen(on) && !seen(was.rect)) return;
      const x = was.rect.left - on.left;
      const y = was.rect.top - on.top;
      const taller = was.rect.height - on.height;
      if (Math.hypot(x, y) > window.innerHeight * NEAR) {
        comes.push(row);
        if (seen(was.rect)) pictures.push([row.cloneNode(true), was]);
        return;
      }
      if (Math.abs(x) > 0.5 || Math.abs(y) > 0.5 || Math.abs(taller) > 1.5) glides.push([row, x, y, taller, on.height]);
    });
    gone.forEach((row) => { if (seen(old.get(row).rect)) pictures.push([row, old.get(row)]); });

    const far = Math.max(Math.abs(now.height - before.height), ...glides.map(([, x, y]) => Math.hypot(x, y)));
    const timing = { ...TIMING, duration: slideTime(Math.min(far, window.innerHeight)) };

    glides.forEach(([row, x, y, taller, height]) => {
      const frames = [{ translate: `${x}px ${y}px` }, { translate: '0px 0px' }];
      if (Math.abs(taller) > 1.5) {
        // Its height too (a grid's rows are as tall as their tallest), the room it takes staying as it is.
        const below = parseFloat(getComputedStyle(row).marginBottom) || 0;
        Object.assign(frames[0], { height: `${height + taller}px`, marginBottom: `${below - taller}px` });
        Object.assign(frames[1], { height: `${height}px`, marginBottom: `${below}px` });
      }
      this.move(row, frames, timing);
    });
    // What comes waits a little for the others to make room.
    comes.forEach((row) => row.animate([{ opacity: 0, offset: 0 }, { opacity: 0, offset: 0.2 }], timing));
    pictures.forEach(([row, { rect, opacity }]) => {
      row.getAnimations().forEach((animation) => animation.cancel());
      leaveBehind(box, row, place(rect));
      row.animate({ opacity: [opacity, 0] }, { ...timing, duration: timing.duration * 0.5, fill: 'both' }).onfinish = () => row.remove();
    });
    if (held) {
      this.slide(before, now, timing);
      if (page.scrollTop !== pageTop) page.scrollTop = pageTop;
    }
  }

  move(row, frames, timing) {
    const glide = row.animate(frames, timing);
    this.glides.set(row, glide);
    glide.onfinish = () => { if (this.glides.get(row) === glide) this.glides.delete(row); };
  }

  /**
   * The height, from what it was to what it is. Of a long list only what's on the screen shortens; it grows by a
   * screenful, or what shuts under it meanwhile (the last "Show more") would pull the page up.
   */
  slide({ top, height: from }, { height: to }, timing) {
    if (Math.abs(from - to) < 0.5) return;
    const box = this.box.current;
    const end = window.innerHeight - top;
    const heights = [Math.min(from, Math.max(to, end)), Math.min(to, from + window.innerHeight)];
    const slide = box.animate({ height: heights.map((height) => `${height}px`) }, timing);
    const moving = [styles.sliding, getComputedStyle(box).flexDirection === 'column' && styles.column].filter(Boolean);
    box.classList.add(...moving);
    this.stopSlide = () => {
      this.stopSlide = null;
      slide.cancel();
      box.classList.remove(...moving);
    };
    slide.onfinish = this.stopSlide;
  }

  render() {
    const { as: Tag = 'div', set: _, boxRef: __, className, ...rest } = this.props;
    return <Tag ref={this.box} className={cn(styles.box, className)} {...rest} />;
  }
}

export default LiveList;
