import { useEffect, useRef } from 'react';

const MIN_THUMB = 40;
// How long it stays darker after the last scroll.
const REST_MS = 700;

/**
 * A thin scrollbar beside the box it scrolls, instead of the browser's inside it (user, 2026-12-31): barely there at
 * rest, darker while the box scrolls or the pointer is on it, gone when everything fits. The box scrolls by itself as
 * before (wheel, touch, keys); this shows where it is and can be dragged. `boxRef`: the box, with its content in one
 * element. The bar sits in their shared, positioned parent.
 */
const SideScrollbar = ({ boxRef }) => {
  const barRef = useRef(null);
  const thumbRef = useRef(null);

  useEffect(() => {
    const box = boxRef.current;
    const bar = barRef.current;
    const thumb = thumbRef.current;
    const hiddenHeight = () => box.scrollHeight - box.clientHeight;
    const freeTrack = () => bar.clientHeight - thumb.offsetHeight;

    const draw = () => {
      const fits = hiddenHeight() <= 1;
      bar.classList.toggle('is-off', fits);
      if (fits) return;
      thumb.style.height = `${Math.max(MIN_THUMB, (bar.clientHeight * box.clientHeight) / box.scrollHeight)}px`;
      thumb.style.transform = `translateY(${(freeTrack() * box.scrollTop) / hiddenHeight()}px)`;
    };

    let rest;
    const onScroll = () => {
      draw();
      bar.classList.add('is-moving');
      clearTimeout(rest);
      rest = setTimeout(() => bar.classList.remove('is-moving'), REST_MS);
    };

    // Dragged from where it's held; a press beside it brings its middle there.
    const onPointerDown = (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const { top, bottom, height } = thumb.getBoundingClientRect();
      const held = e.clientY >= top && e.clientY <= bottom ? e.clientY - top : height / 2;
      const drag = ({ clientY }) => {
        box.scrollTop = ((clientY - held - bar.getBoundingClientRect().top) / freeTrack()) * hiddenHeight();
      };
      drag(e);
      bar.setPointerCapture(e.pointerId);
      bar.addEventListener('pointermove', drag);
      bar.addEventListener('lostpointercapture', () => bar.removeEventListener('pointermove', drag), { once: true });
    };

    // The wheel over the bar scrolls its box, not the page behind it.
    const onWheel = (e) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      box.scrollTop += e.deltaY;
    };

    box.addEventListener('scroll', onScroll, { passive: true });
    bar.addEventListener('pointerdown', onPointerDown);
    bar.addEventListener('wheel', onWheel, { passive: false });
    const observer = new ResizeObserver(draw);
    observer.observe(box);
    observer.observe(box.firstElementChild);
    return () => {
      clearTimeout(rest);
      observer.disconnect();
      box.removeEventListener('scroll', onScroll);
      bar.removeEventListener('pointerdown', onPointerDown);
      bar.removeEventListener('wheel', onWheel);
    };
  }, [boxRef]);

  return (
    <div ref={barRef} className="side-bar is-off" aria-hidden="true">
      <span ref={thumbRef} className="side-bar-thumb" />
    </div>
  );
};

export default SideScrollbar;
