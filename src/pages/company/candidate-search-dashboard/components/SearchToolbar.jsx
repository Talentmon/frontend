import React, { useEffect, useRef, useState } from 'react';
import Icon from 'components/AppIcon';
import { closing } from 'components/ui/closing';
import SalaryViewMenu from './SalaryViewMenu';
import ViewToggle from './ViewToggle';
import { formatNumber } from 'utils/numbers';
import styles from '../styles/dashboard.module.scss';

// Best match first by default (Filter settings → Match). The same Match, and everyone when a search has nothing
// Match counts, comes in a random order: none of these goes by when a candidate joined.
// `group` puts a line between kinds; `short` is what the closed button shows.
export const SORT_OPTIONS = [
  { value: 'match', label: 'Best match first', short: 'Best match', icon: 'Target', group: 0 },
  { value: 'experience', label: 'Most experience first', short: 'Most experience', icon: 'Briefcase', group: 1 },
  { value: 'experience_asc', label: 'Least experience first', short: 'Least experience', icon: 'Briefcase', group: 1 },
  { value: 'salary', label: 'Highest salary first', short: 'Highest salary', icon: 'Coins', group: 2 },
  { value: 'salary_asc', label: 'Lowest salary first', short: 'Lowest salary', icon: 'Coins', group: 2 }
];

// List rows need room: below 1000px only the cards are offered (viewToggleListBtn).
const VIEW_OPTIONS = [
  { value: 'grid', label: 'Card view', icon: 'LayoutGrid' },
  { value: 'list', label: 'List view', icon: 'List', className: styles.viewToggleListBtn }
];

/** Closes a menu on a press anywhere outside `rootRef` while `open`. */
const useCloseOutside = (open, rootRef, close) => {
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!rootRef.current?.contains(e.target)) close();
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open, rootRef, close]);
};

/** "Sort by Best match ▾": a listbox; arrows, Home / End and Enter work from the button. */
const SortMenu = ({ value, onChange, disabled }) => {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const close = useRef(() => setOpen(false)).current;
  useCloseOutside(open, rootRef, close);

  const current = Math.max(0, SORT_OPTIONS.findIndex((o) => o.value === value));
  const openMenu = () => {
    setActive(current);
    setOpen(true);
  };
  const pick = (next) => {
    setOpen(false);
    buttonRef.current?.focus();
    if (next !== value) onChange(next);
  };

  const handleKeyDown = (e) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    const at = active >= 0 ? active : current;
    const last = SORT_OPTIONS.length - 1;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(Math.min(last, at + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(0, at - 1)); }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
    else if (e.key === 'End') { e.preventDefault(); setActive(last); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(SORT_OPTIONS[at].value); }
    else if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
    else if (e.key === 'Tab') setOpen(false);
  };

  return (
    <div className={styles.menuRoot} ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        id="sort-btn"
        className={styles.sortTrigger}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="sort-list"
        aria-activedescendant={open && active >= 0 ? `sort-opt-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleKeyDown}
      >
        <Icon name="ArrowUpDown" size={16} aria-hidden="true" />
        <span className={styles.barMuted}>Sort by</span>
        <span className={styles.sortValue}>{SORT_OPTIONS[current].short}</span>
        <Icon name="ChevronDown" size={15} strokeWidth={2.4} className={styles.barChevron} aria-hidden="true" />
      </button>
      {/* Phones: the dimmed page behind the sheet; a tap on it only closes the list. */}
      {open && <div ref={closing} className={styles.menuScrim} onClick={close} aria-hidden="true" />}
      {open && (
        <div ref={closing} id="sort-list" role="listbox" aria-label="Sort candidates" className={styles.sortList}>
          {SORT_OPTIONS.map((option, i) => (
            <React.Fragment key={option.value}>
              {i > 0 && SORT_OPTIONS[i - 1].group !== option.group && <div role="presentation" className={styles.sortSep} />}
              <button
                type="button"
                id={`sort-opt-${i}`}
                role="option"
                tabIndex={-1}
                aria-selected={option.value === value}
                className={`${styles.sortOption} ${i === active ? styles.sortOptionActive : ''}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(option.value)}
              >
                <span className={styles.sortOptionIcon} aria-hidden="true">
                  <Icon name={option.icon} size={16} />
                </span>
                <span className={styles.sortOptionLabel}>{option.label}</span>
                <span className={styles.sortOptionCheck} aria-hidden="true">
                  <Icon name="Check" size={16} strokeWidth={2.6} />
                </span>
              </button>
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
};

/**
 * Above the results: the Filters button, "9 candidates found" (counted once per
 * search) and how salaries are shown, then sort, and cards / list. Everything
 * else is in the filters. The Filters button is the filters' title made small:
 * it shows while they're hidden on a computer, and opens them where they slide
 * in over the page (phones). `idle`: nothing was searched yet, or can be (prelaunch),
 * so there is nothing to count or sort.
 */
const SearchToolbar = ({
  idle = false,
  sortBy = 'match',
  onSortChange = () => {},
  viewMode = 'grid',
  onViewModeChange = () => {},
  resultsCount = 0,
  // false while a search runs or after one failed: no count then ("Searching…" while it runs).
  countKnown = true,
  searching = false,
  isFilterCollapsed = false,
  activeFiltersCount = 0,
  onToggleFilters = () => {}
}) => (
  <div className={styles.toolbar}>
    <div className={styles.toolbarRow}>
      <div className={styles.toolbarLead}>
        <button
          type="button"
          onClick={onToggleFilters}
          className={`${styles.filtersToggleBtn} ${isFilterCollapsed ? styles.filtersToggleShown : ''}`}
          aria-expanded={!isFilterCollapsed}
          aria-label={`${isFilterCollapsed ? 'Show filters' : 'Hide filters'}${activeFiltersCount > 0 ? ` (${activeFiltersCount} on)` : ''}`}
        >
          {/* Same as the open filters' title (FilterSidebar). */}
          <span className={styles.filtersHeadTitle}>
            <Icon name="Filter" size={18} />
            <span>Filters</span>
            {activeFiltersCount > 0 && (
              <span className={styles.filtersHeadBadge} aria-hidden="true">{activeFiltersCount}</span>
            )}
          </span>
          <span className={styles.filtersChevron}>
            <Icon name="ChevronRight" size={18} strokeWidth={2.2} />
          </span>
        </button>

        <div className={styles.resultsInfo}>
          <p role="status" className={styles.resultsCount}>
            {idle ? (
              <span className={styles.resultsCountPending}>No search yet</span>
            ) : countKnown ? (
              <>
                <strong>{formatNumber(resultsCount)}</strong>
                {resultsCount === 1 ? 'candidate found' : 'candidates found'}
              </>
            ) : searching ? (
              <span className={styles.resultsCountPending}>Searching…</span>
            ) : null}
          </p>
          <span className={styles.resultsDivider} aria-hidden="true" />
          <SalaryViewMenu />
        </div>
      </div>

      <div className={styles.toolbarControls}>
        <SortMenu value={sortBy} onChange={onSortChange} disabled={idle} />

        <ViewToggle value={viewMode} onChange={onViewModeChange} options={VIEW_OPTIONS} disabled={idle} />
      </div>
    </div>
  </div>
);

export default SearchToolbar;
