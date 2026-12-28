import { useCallback, useState } from 'react';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import Unfold from 'components/ui/Unfold';
import ResultsCount from '../../candidate-filters/ResultsCount';
import TeamFilterMenu from '../../candidate-filters/TeamFilterMenu';
import Popover from './Popover';
import styles from '../styles/bookmarked.module.scss';

const SORT_OPTIONS = [
  { value: 'bookmarked-date-desc', label: 'Recently saved' },
  { value: 'bookmarked-date-asc', label: 'Oldest saved' },
  // The menu words them as Search's Sort does ("… first"); the button shows `short`.
  { value: 'experience-desc', label: 'Most experience first', short: 'Most experience' },
  { value: 'experience-asc', label: 'Least experience first', short: 'Least experience' },
  { value: 'salary-desc', label: 'Highest salary first', short: 'Highest salary' },
  { value: 'salary-asc', label: 'Lowest salary first', short: 'Lowest salary' },
  { value: 'match-score-desc', label: 'Best match first', short: 'Best match' },
  { value: 'custom', label: 'Custom order' }
];
// What a member's saved Sort may be (the backend checks the same list: BOOKMARK_SORTS).
export const SORT_VALUES = SORT_OPTIONS.map((option) => option.value);

/**
 * "Showing 4 of 10 candidates" and how salaries are shown, with Saved by (a
 * team's), Sort, Reorder and Select multiple, right above the cards.
 * `compact` (beside an open CV): the tools take a row of their own, Reorder and
 * Select multiple as just their icons on the left, Saved by and Sort on the right.
 * Reordering (user, 2026-12-21) is a mode of its own: Saved by and Sort are locked (gone on
 * a phone), Cancel and Save order take Reorder's place, and `reorderHint` says what to do.
 */
const BookmarkedResultsBar = ({
  shown,
  total,
  sortBy,
  onSortChange,
  reorderMode,
  canSaveOrder,
  savingOrder,
  reorderHint,
  onStartReorder,
  onCancelReorder,
  onSaveOrder,
  selectionMode,
  onToggleSelectionMode,
  recruiters = [],
  savedBy = [],
  onSavedByChange,
  compact = false
}) => {
  const [sortOpen, setSortOpen] = useState(false);
  const closeSort = useCallback(() => setSortOpen(false), []);
  const picked = SORT_OPTIONS.find((option) => option.value === sortBy) || SORT_OPTIONS[0];
  const sortLabel = picked.short || picked.label;

  // Locked while reordering: the cards show the custom order, as picked when it started.
  const menus = (
    <div className={`${styles.resultsToolsGroup} ${reorderMode ? styles.toolsLocked : ''}`} inert={reorderMode || undefined}>
      <TeamFilterMenu
        id="bm-saved-by"
        label="Saved by"
        items={recruiters}
        picked={savedBy}
        onChange={onSavedByChange}
        compact={compact}
      />

      {/* Sorting is pinned to the drag order while reordering. */}
      <Popover
        id="bm-sort"
        label="Sort bookmarked candidates"
        role="listbox"
        open={sortOpen && !reorderMode}
        onToggle={() => setSortOpen((prev) => !prev)}
        onClose={closeSort}
        matchTrigger
        renderTrigger={(props) => (
          <button {...props} className={`${styles.toolBtn} ${sortOpen ? styles.toolBtnOpen : ''}`} disabled={reorderMode}>
            <span className={styles.toolBtnMuted}>Sort:</span>
            <span className={styles.toolBtnStrong}>{sortLabel}</span>
            <Icon name="ChevronDown" size={14} strokeWidth={2.2} className={styles.pillChevron} />
          </button>
        )}
      >
        {SORT_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            role="option"
            aria-selected={option.value === sortBy}
            className={`${styles.menuOption} ${option.value === sortBy ? styles.menuOptionSelected : ''}`}
            onClick={() => {
              onSortChange(option.value);
              closeSort();
              document.getElementById('bm-sort-trigger')?.focus();
            }}
          >
            {option.label}
          </button>
        ))}
      </Popover>
    </div>
  );

  const actions = (
    <ContentSwap id={reorderMode ? 'reorder' : selectionMode ? 'select' : 'none'} className={styles.resultsToolsGroup}>
      {reorderMode ? (
        // Both always there: Cancel puts the order back as it was, Save order once something moved.
        <>
          <button type="button" className={styles.toolBtn} onClick={onCancelReorder}>
            <Icon name="X" size={16} />
            <span>Cancel</span>
          </button>
          <button
            type="button"
            className={`${styles.toolBtn} ${styles.toolBtnOn}`}
            onClick={onSaveOrder}
            disabled={!canSaveOrder || savingOrder}
          >
            <Icon name="Check" size={16} />
            <span>{savingOrder ? 'Saving…' : 'Save order'}</span>
          </button>
        </>
      ) : (
        <>
          {!selectionMode && (
            <button
              type="button"
              className={styles.toolBtn}
              onClick={onStartReorder}
              title={compact ? 'Reorder' : undefined}
            >
              <Icon name="GripVertical" size={16} />
              <span className={compact ? styles.srOnly : undefined}>Reorder</span>
            </button>
          )}

          <button
            type="button"
            className={`${styles.toolBtn} ${selectionMode ? styles.toolBtnOn : ''}`}
            onClick={onToggleSelectionMode}
            title={compact ? (selectionMode ? 'Cancel selection' : 'Select multiple') : undefined}
          >
            <Icon name={selectionMode ? 'X' : 'CheckSquare'} size={16} />
            <span className={compact ? styles.srOnly : undefined}>{selectionMode ? 'Cancel selection' : 'Select multiple'}</span>
          </button>
        </>
      )}
    </ContentSwap>
  );

  return (
    <div className={styles.resultsBar}>
      <ResultsCount shown={shown} total={total} fill={compact} />

      <div className={`${styles.resultsTools} ${compact ? styles.resultsToolsRow : ''}`}>
        {compact ? (
          <>
            {actions}
            {!reorderMode && menus}
          </>
        ) : (
          <>
            {menus}
            {actions}
          </>
        )}
      </div>

      <Unfold when={reorderMode} className={styles.reorderRow}>
        {reorderMode && (
          <p className={styles.reorderHint} role="status">
            <Icon name="GripVertical" size={16} />
            <span>{reorderHint}</span>
          </p>
        )}
      </Unfold>
    </div>
  );
};

export default BookmarkedResultsBar;
