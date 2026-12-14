import { useLayoutEffect, useRef, useState } from 'react';
import { getAppScroller } from 'components/ui/appScroll';

// The About tab's two layout choices that depend on measuring the page:
// how many benefits sit side by side, and where the registration numbers go.

const px = (value) => parseFloat(value) || 0;

/**
 * The most benefits a row, at their own widths and at most four. Up to four
 * benefits only split evenly: four go two a row, never three and one. More than
 * four fill rows of four, three or two. One a row when not even two fit.
 */
export const benefitColumns = (widths, room, gap) => {
  const count = widths.length;
  for (let cols = Math.min(count, 4); cols > 1; cols -= 1) {
    if (count > 4 || count % cols === 0) {
      let need = (cols - 1) * gap;
      for (let col = 0; col < cols; col += 1) {
        let widest = 0;
        for (let i = col; i < count; i += cols) widest = Math.max(widest, widths[i]);
        need += widest;
      }
      if (need <= room) return cols;
    }
  }
  return 1;
};

// Columns line up from row to row, each as wide as its widest benefit plus an
// even share of the room left over.
const layOutBenefits = (list) => {
  const widths = [...list.children].map((item) => {
    const was = item.style.width;
    item.style.width = 'max-content';
    const width = item.getBoundingClientRect().width;
    item.style.width = was;
    return width;
  });
  const cols = benefitColumns(widths, list.clientWidth, px(getComputedStyle(list).columnGap));
  list.style.gridTemplateColumns = cols === 1 ? 'minmax(0, 1fr)' : `repeat(${cols}, minmax(0, auto))`;
};

// The page's height from the top of the area that scrolls it.
const pageHeight = (main, scroller) => {
  const top = scroller
    ? main.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop
    : main.getBoundingClientRect().top + window.scrollY;
  return top + main.offsetHeight;
};

/**
 * Lays out the benefits, and says whether the registration numbers go up beside
 * the "Contact & details" title (true) or stay under the contacts (false). They
 * go up only when the card comes close to the screen's height: when under the
 * contacts the page would scroll and beside the title it fits. A page that
 * scrolls either way keeps them under the contacts.
 */
const useAboutLayout = ({ rootRef, listRef, headRef, titleRef, legalRef, legalMovable, watch }) => {
  const [legalUp, setLegalUp] = useState(false);
  const wanted = useRef(false);
  const saving = useRef(null); // how much shorter the page is with them up

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    // In the company's "Preview profile" the modal's body scrolls the card
    // ([data-scroll-area], its content [data-scroll-page]), not the app.
    const area = root.closest('[data-scroll-area]');
    const main = (area ? root.closest('[data-scroll-page]') : root.closest('main')) || root;
    const scroller = area || getAppScroller();
    let live = true;

    const update = () => {
      if (!live) return;
      if (listRef.current) layOutBenefits(listRef.current);

      const head = headRef.current;
      const title = titleRef.current;
      const legal = legalRef.current;
      if (!legalMovable || !head || !title || !legal) return;

      const room = scroller ? scroller.clientHeight : window.innerHeight;
      const height = pageHeight(main, scroller);
      let up;
      // The page as it is on screen now decides which way to measure.
      if (!head.contains(legal)) {
        const style = getComputedStyle(legal);
        const chipsRow = legal.clientHeight - px(style.paddingTop) - px(style.paddingBottom);
        const rowGap = px(getComputedStyle(legal.parentElement).rowGap);
        saving.current = legal.offsetHeight + rowGap - Math.max(0, chipsRow - title.offsetHeight);
        const chips = [...legal.children];
        const chipsWidth = chips.reduce((sum, chip) => sum + chip.offsetWidth, 0) + (chips.length - 1) * px(style.columnGap);
        const fitsBeside = title.scrollWidth + px(getComputedStyle(head).columnGap) + chipsWidth <= head.clientWidth;
        up = fitsBeside && height > room && height - saving.current <= room;
      } else {
        const beside = legal.getBoundingClientRect().top < title.getBoundingClientRect().bottom;
        up = beside && saving.current != null && height <= room && height + saving.current > room;
      }
      if (up !== wanted.current) {
        wanted.current = up;
        setLegalUp(up);
      }
    };

    update();
    // A frame later: changing the layout inside the observer's own call would
    // set off another round of it.
    let frame = 0;
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(later);
    observer.observe(scroller || document.documentElement);
    window.addEventListener('resize', later);
    document.fonts?.ready.then(later);
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', later);
    };
  }, [rootRef, listRef, headRef, titleRef, legalRef, legalMovable, watch]);

  return legalUp;
};

export default useAboutLayout;
