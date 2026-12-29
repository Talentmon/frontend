import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Icon from 'components/AppIcon';
import { scrollBehavior } from 'components/ui/appScroll';
import LiveList from 'components/ui/LiveList';
import { closing } from 'components/ui/closing';
import { SortableList, useSortableItem } from 'components/ui/Sortable';
import BookmarkedCandidateCard from './BookmarkedCandidateCard';
import styles from '../styles/bookmarked.module.scss';

// The CV's slide (drawer.module.scss), as on Search and Purchased: the cards beside it are in their places by then.
const LAYOUT_SETTLE_MS = 360;

// The six dots on a card's corner while reordering; the whole card is what you grab.
const ReorderTile = () => (
  <span ref={closing} className={styles.dragHandle} aria-hidden="true">
    <Icon name="GripVertical" size={20} />
  </span>
);

/**
 * A card's place in the grid. While reordering (user, 2026-12-21) the whole card is the handle
 * and its buttons are paused: it lifts and follows the pointer, the others slide apart, and its
 * place stays open as a dashed slot. The arrow keys move it one place.
 */
const CardSlot = ({ id, reorderMode, onMoveBy, slotRef, className, style, children, ...props }) => {
  const {
    ref: itemRef,
    style: sortStyle,
    isPlaceholder,
    handle: { ref: handleRef, ...listeners },
  } = useSortableItem(id, { disabled: !reorderMode });
  const ref = useCallback(
    (el) => {
      itemRef(el);
      handleRef(el);
      slotRef(el);
    },
    [itemRef, handleRef, slotRef],
  );
  const onKeyDown = (e) => {
    const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key];
    if (!step || e.target !== e.currentTarget) return;
    e.preventDefault();
    onMoveBy(id, step);
  };
  return (
    <div
      ref={ref}
      className={[className, isPlaceholder && styles.slotPlaceholder].filter(Boolean).join(' ')}
      style={reorderMode ? { ...style, ...sortStyle } : style}
      {...props}
      {...(reorderMode && { ...listeners, tabIndex: 0, onKeyDown, 'aria-roledescription': 'movable card' })}
    >
      {children}
    </div>
  );
};

const BookmarkedCandidatesGrid = ({
  candidates,
  selectedCandidates,
  onCandidateSelect,
  onRemoveBookmark,
  onUnlockProfile,
  onAddNote,
  onEditNote,
  onDeleteNote,
  onPreviewCandidate,
  activePreviewId = null,
  selectionMode = false,
  reorderMode = false,
  onMoveCandidate,
  onDragStart,
  onDropped
}) => {
  const [expandedNotesId, setExpandedNotesId] = useState(null);
  const [rowSiblingIds, setRowSiblingIds] = useState(() => new Set());
  const slotRefs = useRef(new Map());
  const slotRefFns = useRef(new Map());
  const unpinTimeoutRef = useRef(null);

  // One ref callback per card for the whole visit, so re-renders don't re-register it.
  const slotRefFor = (candidateId) => {
    let fn = slotRefFns.current.get(candidateId);
    if (!fn) {
      fn = (el) => {
        if (el) slotRefs.current.set(candidateId, el);
        else slotRefs.current.delete(candidateId);
      };
      slotRefFns.current.set(candidateId, fn);
    }
    return fn;
  };

  const ids = candidates.map((candidate) => candidate.id);
  // The arrow keys on a card while reordering: one place back or on.
  const moveBy = (candidateId, step) => {
    const index = ids.indexOf(candidateId);
    const target = ids[index + step];
    if (index >= 0 && target != null) onMoveCandidate?.(candidateId, target);
  };

  const handleCandidateSelection = (candidateId, checked) => {
    onCandidateSelect(candidateId, checked);
  };

  const handleToggleNotes = (candidateId) => {
    setExpandedNotesId((prev) => (prev === candidateId ? null : candidateId));
  };

  // Select and reorder take over the card (its buttons pause), so an open note editor closes.
  useEffect(() => {
    if (selectionMode || reorderMode) setExpandedNotesId(null);
  }, [selectionMode, reorderMode]);

  // The card whose CV opened stays in sight: beside a CV there is one column, so it is somewhere else.
  useEffect(() => {
    if (activePreviewId === null) return undefined;
    const timer = setTimeout(() => {
      slotRefs.current.get(activePreviewId)?.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
    }, LAYOUT_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [activePreviewId]);

  // In select mode the card itself is the checkbox: click or Space/Enter toggles it.
  const selectableSlotProps = (candidateId, label, isSelected) => ({
    role: 'checkbox',
    'aria-checked': isSelected,
    'aria-label': `Select ${label || 'candidate'}`,
    tabIndex: 0,
    onClick: () => handleCandidateSelection(candidateId, !isSelected),
    onKeyDown: (e) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      handleCandidateSelection(candidateId, !isSelected);
    },
  });

  // Only the cards sharing a grid row with the expanded card should stop
  // stretching to its height — every other row stays normally equal-height.
  const recomputeRowSiblings = useCallback(() => {
    if (unpinTimeoutRef.current) {
      clearTimeout(unpinTimeoutRef.current);
      unpinTimeoutRef.current = null;
    }

    if (!expandedNotesId) {
      // The closing card is still animating its height down (CSS transition).
      // Un-pin the siblings only once that's done, otherwise they'd briefly
      // re-stretch to the still-tall card and snap back a moment later.
      unpinTimeoutRef.current = setTimeout(() => {
        setRowSiblingIds(new Set());
      }, 340);
      return;
    }

    const expandedEl = slotRefs.current?.get(expandedNotesId);
    if (!expandedEl) return;

    const expandedTop = expandedEl.offsetTop;
    const siblings = new Set();
    slotRefs.current?.forEach((el, id) => {
      if (id !== expandedNotesId && Math.abs(el.offsetTop - expandedTop) < 2) {
        siblings.add(id);
      }
    });
    setRowSiblingIds(siblings);
  }, [expandedNotesId]);

  useLayoutEffect(() => {
    recomputeRowSiblings();
  }, [recomputeRowSiblings, candidates]);

  useLayoutEffect(() => {
    return () => clearTimeout(unpinTimeoutRef.current);
  }, []);

  useLayoutEffect(() => {
    window.addEventListener('resize', recomputeRowSiblings);
    return () => window.removeEventListener('resize', recomputeRowSiblings);
  }, [recomputeRowSiblings]);

  const cardProps = (candidate) => ({
    candidate,
    onRemoveBookmark,
    onUnlockProfile,
    onAddNote,
    onEditNote,
    onDeleteNote,
    onPreviewCandidate,
    reorderMode,
    selectionMode,
  });

  // The lifted copy that follows the pointer.
  const liftedCard = (candidateId) => {
    const candidate = candidates.find((c) => c?.id === candidateId);
    if (!candidate) return null;
    return (
      <div className={`${styles.cardSlot} ${styles.slotLifted}`} aria-hidden="true">
        <ReorderTile />
        <BookmarkedCandidateCard {...cardProps(candidate)} />
      </div>
    );
  };

  return (
    <SortableList
      ids={ids}
      layout="grid"
      onMove={(fromId, toId) => onMoveCandidate?.(fromId, toId)}
      renderOverlay={liftedCard}
      onDragStart={onDragStart}
      onDropped={onDropped}
      labelOf={(candidateId) => candidates.find((c) => c?.id === candidateId)?.position}
    >
      <LiveList className={styles.cgrid}>
        {candidates?.map((candidate) => {
          const isSelected = !!selectedCandidates?.includes(candidate?.id);
          const slotClass = [
            styles.cardSlot,
            reorderMode && styles.slotReorder,
            selectionMode && styles.slotSelect,
            selectionMode && isSelected && styles.slotSelected,
          ].filter(Boolean).join(' ');

          return (
            <CardSlot
              key={candidate?.id}
              id={candidate?.id}
              reorderMode={reorderMode}
              onMoveBy={moveBy}
              slotRef={slotRefFor(candidate?.id)}
              className={slotClass}
              style={rowSiblingIds?.has(candidate?.id) ? { alignSelf: 'start' } : undefined}
              {...(selectionMode ? selectableSlotProps(candidate?.id, candidate?.position, isSelected) : {})}
            >
              {/* Just the visual tick — the whole slot handles the click */}
              {selectionMode && (
                <span ref={closing} className={`${styles.selectBox} ${isSelected ? styles.selectBoxOn : ''}`} aria-hidden="true">
                  <input type="checkbox" checked={isSelected} readOnly tabIndex={-1} />
                </span>
              )}

              {reorderMode && <ReorderTile />}

              <BookmarkedCandidateCard
                {...cardProps(candidate)}
                isActive={activePreviewId === candidate?.id}
                isNotesOpen={expandedNotesId === candidate?.id}
                onToggleNotes={() => handleToggleNotes(candidate?.id)}
              />
            </CardSlot>
          );
        })}
      </LiveList>
    </SortableList>
  );
};

export default BookmarkedCandidatesGrid;
