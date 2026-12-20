import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  closestCenter,
  defaultDropAnimationSideEffects,
  getScrollableAncestors,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';

/*
 * Drag to reorder, one way everywhere (user, 2026-12-20): the card you hold lifts and follows the
 * pointer, the others slide apart to open the place where it will land, and the new order counts
 * only when you let go. A click without moving stays a click; on a touch screen you hold the card
 * a moment first, so a swipe still scrolls the page.
 *
 *   <SortableList ids={ids} onMove={(fromId, toId, after) => …} renderOverlay={(id) => <Card … />}>
 *     {items.map((item) => <Item key={item.id} … />)}   // each item: useSortableItem(item.id)
 *   </SortableList>
 *
 * The item stays in the list as the empty place (`isPlaceholder`); what follows the pointer is
 * renderOverlay's copy, drawn where the list is (position: fixed), so the page's styles reach it.
 */

const STRATEGIES = { list: verticalListSortingStrategy, grid: rectSortingStrategy };

const DROP_MS = 200;
const dropAnimation = {
  duration: DROP_MS,
  easing: 'cubic-bezier(0.2, 0, 0, 1)',
  sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: '0' } } }),
};
// The page scrolls by itself only when the pointer is close to its top or bottom edge (10%).
const autoScroll = { threshold: { x: 0, y: 0.1 }, layoutShiftCompensation: false };

// The items' elements, by id, for measuring the one you pick up.
const NodesContext = createContext(null);

/**
 * What an item of a SortableList needs: `ref` and `style` go on its element, `handle` on what you
 * grab it by (the item itself, or a grip in it). `isPlaceholder`: it's the empty place while held.
 */
export const useSortableItem = (id, { disabled = false } = {}) => {
  const nodes = useContext(NodesContext);
  const { setNodeRef, setActivatorNodeRef, listeners, transform, transition, isDragging } = useSortable({ id, disabled });
  const ref = useCallback(
    (el) => {
      setNodeRef(el);
      if (el) nodes?.set(id, el);
      else if (nodes?.get(id)) nodes.delete(id);
    },
    [setNodeRef, nodes, id],
  );
  return {
    ref,
    style: {
      transform: transform ? `translate3d(${Math.round(transform.x)}px, ${Math.round(transform.y)}px, 0)` : undefined,
      transition,
    },
    handle: { ref: setActivatorNodeRef, ...listeners },
    isPlaceholder: isDragging,
  };
};

/** The element that scrolls `node` (the page's scroll area here, AppLayout). */
const scrollerOf = (node) => getScrollableAncestors(node, 1)[0] || document.scrollingElement;

/**
 * - `layout`: 'list' (one under the other) or 'grid' (cards and chips in rows).
 * - `onMove(fromId, toId, after)`: dropped on another item's place; `after`: below / behind it.
 * - `renderOverlay(id)`: the lifted copy; `overlayAs` / `overlayClassName`: the element around it.
 * - `onDragStart(id)` renders in the same frame as the pick-up, so the page can change around the
 *   held item then (the CV editor folds its sections to their headers). `onDropped()` comes once
 *   the card has settled into its place.
 * - `keepInPlace`: when the page changes around the held item, at the pick-up and after
 *   onDropped, the page scrolls so it stays where it is on screen; where it can't scroll that far,
 *   it gets room at the top for the drag.
 * - `labelOf(id)`: what screen readers call an item.
 */
export const SortableList = ({
  ids,
  layout = 'list',
  onMove,
  renderOverlay,
  overlayAs = 'div',
  overlayClassName,
  keepInPlace = false,
  onDragStart,
  onDropped,
  labelOf,
  children,
}) => {
  const [activeId, setActiveId] = useState(null);
  const [nodes] = useState(() => new Map());
  // Where the held item was on screen when it was picked up: the lifted copy stays at that spot
  // relative to the pointer, even when the page moves under it at the pick-up.
  const grab = useRef(null);
  // { id, top }: the item to keep at `top` (on screen) through the next render.
  const anchor = useRef(null);
  // The room added at the top of the scroll area: { el, prev }.
  const room = useRef(null);
  // The card that was let go, until it has settled into its place (the drop animation).
  const settleTimer = useRef(0);
  const pendingSettle = useRef(null);
  const [layoutTick, setLayoutTick] = useState(0);
  const callbacks = useRef({});
  useEffect(() => {
    callbacks.current = { onDropped };
  });

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 160, tolerance: 8 } }),
  );

  // Keeps the lifted copy where the item was picked up, relative to the pointer.
  const holdGrabPoint = useCallback(({ transform, draggingNodeRect }) => {
    const at = grab.current;
    if (!at || !draggingNodeRect) return transform;
    return { ...transform, x: transform.x + at.left - draggingNodeRect.left, y: transform.y + at.top - draggingNodeRect.top };
  }, []);
  const modifiers = useMemo(() => [holdGrabPoint], [holdGrabPoint]);

  useLayoutEffect(() => {
    const at = anchor.current;
    if (!at) return;
    anchor.current = null;
    const node = nodes.get(at.id);
    if (!node) return;
    const scroller = scrollerOf(node);
    if (room.current) {
      room.current.el.style.paddingTop = room.current.prev;
      room.current = null;
    }
    const shift = node.getBoundingClientRect().top - at.top;
    if (Math.abs(shift) < 1) return;
    if (scroller.scrollTop + shift >= 0) {
      scroller.scrollTop += shift;
      return;
    }
    // It went up further than the page can scroll back: room at the top brings it down the rest.
    const missing = -(scroller.scrollTop + shift);
    scroller.scrollTop = 0;
    room.current = { el: scroller, prev: scroller.style.paddingTop };
    scroller.style.paddingTop = `${missing}px`;
  }, [layoutTick, nodes]);

  // The card has settled into its place: the page may change back (onDropped), the item stays put.
  const settle = useCallback(
    (id) => {
      clearTimeout(settleTimer.current);
      settleTimer.current = 0;
      grab.current = null;
      const node = nodes.get(id);
      if (keepInPlace && node) anchor.current = { id, top: node.getBoundingClientRect().top };
      setLayoutTick((t) => t + 1);
      callbacks.current.onDropped?.();
    },
    [keepInPlace, nodes],
  );
  useEffect(
    () => () => {
      clearTimeout(settleTimer.current);
      if (room.current) room.current.el.style.paddingTop = room.current.prev;
    },
    [],
  );

  const handleDragStart = ({ active }) => {
    // Picked up again before the last one settled: that one settles now.
    if (settleTimer.current) settle(pendingSettle.current);
    const box = nodes.get(active.id)?.getBoundingClientRect();
    grab.current = box ? { top: box.top, left: box.left } : null;
    if (keepInPlace && box) {
      anchor.current = { id: active.id, top: box.top };
      setLayoutTick((t) => t + 1);
    }
    setActiveId(active.id);
    onDragStart?.(active.id);
  };
  const finish = (id) => {
    setActiveId(null);
    pendingSettle.current = id;
    settleTimer.current = setTimeout(() => settle(id), DROP_MS + 40);
  };
  const handleDragEnd = ({ active, over }) => {
    if (over && over.id !== active.id) {
      const from = ids.indexOf(active.id);
      const to = ids.indexOf(over.id);
      if (from >= 0 && to >= 0) onMove(active.id, over.id, to > from);
    }
    finish(active.id);
  };

  const name = (id) => labelOf?.(id) || 'Item';
  const accessibility = {
    announcements: {
      onDragStart: ({ active }) => `Picked up ${name(active.id)}.`,
      onDragOver: ({ active, over }) =>
        over ? `${name(active.id)} is at place ${ids.indexOf(over.id) + 1} of ${ids.length}.` : `${name(active.id)} is not over a place.`,
      onDragEnd: ({ active, over }) =>
        over ? `${name(active.id)} dropped at place ${ids.indexOf(over.id) + 1} of ${ids.length}.` : `${name(active.id)} dropped.`,
      onDragCancel: ({ active }) => `Moving ${name(active.id)} was cancelled.`,
    },
  };

  return (
    <NodesContext.Provider value={nodes}>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={modifiers}
        autoScroll={autoScroll}
        accessibility={accessibility}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={({ active }) => finish(active.id)}
      >
        <SortableContext items={ids} strategy={STRATEGIES[layout] || verticalListSortingStrategy}>
          {children}
        </SortableContext>
        <DragOverlay dropAnimation={dropAnimation} wrapperElement={overlayAs} className={overlayClassName}>
          {activeId != null ? renderOverlay(activeId) : null}
        </DragOverlay>
      </DndContext>
    </NodesContext.Provider>
  );
};
