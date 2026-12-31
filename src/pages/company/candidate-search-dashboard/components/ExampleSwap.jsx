import { Component, createRef } from 'react';
import { getPageScroller, scrollBehavior } from 'components/ui/appScroll';
import { SLIDE_EASE } from 'components/ui/slide';
import example from '../styles/prelaunch.module.scss';
import s from '../styles/startSearch.module.scss';

const DURATION = 520;
// Once back in New here?, the big card melts into the small one: unlocked or saved, it isn't quite the same.
const LANDING = 160;
const FADE = 56; // the small card's faded bottom, as .peek::after
const ROOM = 60; // around the card, for its shadow and the tag on its top edge

const part = (side, name) => side.querySelector(`.${CSS.escape(name)}`);

/** Where `el` is on the screen, from the top left corner of `box`. */
const placeIn = (box, el) => {
  const from = box.getBoundingClientRect();
  const { left, top, bottom, width, height } = el.getBoundingClientRect();
  return { left: left - from.left, top: top - from.top, bottom: bottom - from.top, width, height };
};

/** The card's place on this side, the small one's with where its peek ends. */
const measure = (box, side, open) => (open
  ? { card: placeIn(box, part(side, example.exampleCard)) }
  : { card: placeIn(box, part(side, s.peekCard)), end: placeIn(box, part(side, s.peek)).bottom });

/**
 * New here? and the open example (`open`) in each other's place. It is one card in both: the small one grows into the
 * big one, all of it comes into view on the way, and the rest fades in around it. Hiding runs the same backwards.
 *
 * Whichever side goes, a picture of it stays until the end; the card that moves is always the big one.
 */
class ExampleSwap extends Component {
  box = createRef();

  getSnapshotBeforeUpdate({ open }) {
    if (open === this.props.open || scrollBehavior() !== 'smooth') return null;
    this.stop?.(); // pressed again halfway: from its end
    const box = this.box.current;
    const side = box.firstElementChild;
    const page = getPageScroller();
    return { picture: side.cloneNode(true), height: box.offsetHeight, ...measure(box, side, open), page, scrolled: page.scrollTop };
  }

  componentDidUpdate(_, __, was) {
    if (was) this.move(was);
  }

  componentWillUnmount() {
    this.stop?.();
  }

  move({ picture, page, scrolled, ...was }) {
    const { open } = this.props;
    const box = this.box.current;
    const side = box.firstElementChild;
    const now = { height: box.offsetHeight, ...measure(box, side, open) };
    picture.inert = true;
    picture.setAttribute('aria-hidden', 'true');
    picture.classList.add(s.leaving);
    picture.style.zIndex = open ? -1 : 1; // the big card is above, on either side
    box.append(picture);
    box.classList.add(s.swapping);

    const [small, big] = open ? [picture, side] : [side, picture];
    const [from, to] = open ? [was, now] : [now, was];
    const smallCard = part(small, s.peekCard);
    const card = part(big, example.exampleCard);
    smallCard.style.visibility = 'hidden';
    card.style.transformOrigin = '0 0';

    const scale = from.card.width / to.card.width;
    const seen = (from.end - from.card.top) / scale;
    const fade = FADE / scale;
    const mask = {
      maskImage: `linear-gradient(#000 calc(100% - ${fade}px), transparent)`,
      maskPosition: `${-ROOM}px ${-ROOM}px`,
      maskRepeat: 'no-repeat',
      maskClip: 'no-clip',
    };
    const maskSize = (height) => `${to.card.width + 2 * ROOM}px ${ROOM + height}px`;
    const timing = { duration: DURATION, easing: SLIDE_EASE, fill: 'both', direction: open ? 'normal' : 'reverse' };
    const comesIn = [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 0, offset: 0.3 }, { opacity: 1, transform: 'none' }];

    const moves = [
      box.animate({ height: [`${from.height}px`, `${to.height}px`] }, timing),
      card.animate({
        transform: [`translate(${from.card.left - to.card.left}px, ${from.card.top - to.card.top}px) scale(${scale})`, 'translate(0, 0) scale(1)'],
      }, timing),
      card.animate([{ ...mask, maskSize: maskSize(seen) }, { ...mask, maskSize: maskSize(to.card.height + ROOM + fade) }], timing),
      small.animate([{ opacity: 1 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }], timing),
      part(big, example.exampleHead).animate(comesIn, timing),
      part(big, example.exampleNotes).animate(comesIn, timing),
    ];
    // The page was for a moment too short for its scroll, or moved to the button that got the focus.
    if (page.scrollTop !== scrolled) page.scrollTop = scrolled;

    this.stop = () => {
      this.stop = null;
      moves.forEach((move) => { move.onfinish = null; move.cancel(); });
      picture.remove();
      smallCard.style.visibility = '';
      card.style.transformOrigin = '';
      box.classList.remove(s.swapping);
    };
    moves[0].onfinish = open ? this.stop : () => {
      smallCard.style.visibility = '';
      const melt = picture.animate({ opacity: [1, 0] }, { duration: LANDING, fill: 'forwards' });
      moves.push(melt);
      melt.onfinish = this.stop;
    };
  }

  render() {
    return <div ref={this.box} className={s.swap}>{this.props.children}</div>;
  }
}

export default ExampleSwap;
