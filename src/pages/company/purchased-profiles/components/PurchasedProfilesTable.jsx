import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from 'components/AppIcon';
import { useClosing } from 'components/ui/closing';
import Image from 'components/AppImage';
import LiveList from 'components/ui/LiveList';
import Select from 'components/ui/Select';
import CandidateNotes, { NotesButton } from '../../candidate-search-dashboard/components/CandidateNotes';
import { formatSalaryAmount, salaryForView, useSalaryView } from 'lib/salaryView';
import { daysAgo, shortDate } from 'utils/formatDate';
import HiringForField from './HiringForField';
import { COLUMN_FIRST_DIR, parseSort } from '../purchasedFilters';
import styles from '../styles/purchased.module.scss';

const STATUS_OPTIONS = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'interviewed', label: 'Interviewed' },
  { value: 'hired', label: 'Hired' },
  { value: 'rejected', label: 'Rejected' }
];

// The hire steps under the stage pill (Rejected isn't one of them).
const STEPS = ['new', 'contacted', 'interviewed', 'hired'];

// Each status's tone (bg / text / dot), the same as Hire tracking on the cards.
const TONE = {
  new: 'toneNew',
  contacted: 'toneContacted',
  interviewed: 'toneInterviewed',
  hired: 'toneHired',
  rejected: 'toneRejected'
};

const PAGE_SIZES = [10, 25, 50];
const COPIED_MS = 1600;
const MENU_HEIGHT = 196;

const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
const hasPhoto = (avatar) => !!avatar && !avatar.includes('no_image');

// A sortable column: the sorted one is dark with a gold arrow; the others show
// a faint arrow (the way a click sorts them) on hover.
const SortHeader = ({ id, label, sort, onSort, className = '' }) => {
  const active = sort.key === id;
  const dir = active ? sort.dir : COLUMN_FIRST_DIR[id];
  return (
    <div
      role="columnheader"
      aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
      className={`${styles.tHead} ${className}`}
    >
      <button type="button" className={`${styles.tSort} ${active ? styles.on : ''}`} onClick={() => onSort(id)}>
        {label}
        <svg aria-hidden="true" width="9" height="9" viewBox="0 0 10 10" className={styles.tSortIcon}>
          <path d={dir === 'asc' ? 'M5 1.5L8.2 5.5H1.8z' : 'M5 8.5L1.8 4.5h6.4z'} />
        </svg>
      </button>
    </div>
  );
};

/**
 * The stage pill and its menu. The menu is portalled to <body> with a fixed
 * position, so the list's own horizontal scroll can't clip it, and follows
 * the pill on scroll; it closes on a click outside or Escape, and opens
 * upwards near the bottom of the window.
 */
const StatusCell = ({ profile, onStatusChange }) => {
  const [menuPos, setMenuPos] = useState(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const menu = useClosing(menuRef);
  const isOpen = !!menuPos;
  const current = STATUS_OPTIONS.find((option) => option.value === profile?.recruitmentStatus) || STATUS_OPTIONS[0];

  const placement = () => {
    const rect = buttonRef.current.getBoundingClientRect();
    const below = rect.bottom + 4;
    const top = below + MENU_HEIGHT > window.innerHeight ? Math.max(8, rect.top - MENU_HEIGHT - 4) : below;
    return { left: rect.left - 4, top };
  };

  useEffect(() => {
    if (!isOpen) return undefined;
    const close = () => setMenuPos(null);
    const follow = () => {
      if (buttonRef.current) setMenuPos(placement());
    };
    const onDown = (e) => {
      if (!menuRef.current?.contains(e.target) && !buttonRef.current?.contains(e.target)) close();
    };
    // Escape is the menu's (the CV drawer behind it stays open).
    const onKey = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      e.preventDefault();
      close();
      buttonRef.current?.focus();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('scroll', follow, true);
    window.addEventListener('resize', follow);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('scroll', follow, true);
      window.removeEventListener('resize', follow);
    };
  }, [isOpen]);

  const toggle = () => {
    if (isOpen) {
      setMenuPos(null);
      return;
    }
    setMenuPos(placement());
  };

  const pick = (value) => {
    setMenuPos(null);
    buttonRef.current?.focus();
    if (value !== current.value) onStatusChange(profile?.id, value);
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`${styles.tStatus} ${styles[TONE[current.value]]}`}
        onClick={toggle}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={`Stage for ${profile?.name}: ${current.label}`}
      >
        <span className={styles.tDot} aria-hidden="true" />
        {current.label}
        <Icon name="ChevronDown" size={12} strokeWidth={2.4} className={`${styles.tStatusChevron} ${isOpen ? styles.up : ''}`} />
      </button>

      {isOpen && createPortal(
        <div ref={menu} role="listbox" aria-label="Hire stage" className={styles.tMenu} style={{ left: menuPos.left, top: menuPos.top }}>
          {STATUS_OPTIONS.map((option) => {
            const selected = option.value === current.value;
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={selected}
                className={`${styles.tMenuItem} ${selected ? styles.on : ''}`}
                onClick={() => pick(option.value)}
              >
                <span className={`${styles.tDot} ${styles[TONE[option.value]]}`} aria-hidden="true" />
                <span className={styles.tMenuLabel}>{option.label}</span>
                <Icon name="Check" size={14} strokeWidth={2.6} className={styles.tMenuCheck} />
              </button>
            );
          })}
        </div>,
        document.body
      )}
    </>
  );
};

/**
 * Four bars under the stage pill: how far along the hire is ("2/4"). A
 * rejected candidate shows, in red, the step they were rejected at.
 */
const StageSteps = ({ status, statusBeforeReject }) => {
  const rejected = status === 'rejected';
  const reached = Math.max(0, STEPS.indexOf(rejected ? statusBeforeReject : status));
  const step = `${reached + 1}/${STEPS.length}`;
  const label = rejected
    ? `Rejected at step ${reached + 1} of ${STEPS.length}`
    : `Step ${reached + 1} of ${STEPS.length}`;
  return (
    <span role="img" aria-label={label} className={`${styles.tSteps} ${styles[TONE[status] || TONE.new]}`}>
      <span className={styles.tStepBars}>
        {STEPS.map((value, i) => (
          <span key={value} className={`${styles.tStepBar} ${i <= reached ? styles.on : ''}`} />
        ))}
      </span>
      {step}
    </span>
  );
};

/**
 * Purchased in list mode (the 2026-11-30 "Unlocked candidates list" design):
 * a card per candidate on a grey board, the column labels above them (the
 * sortable ones sort), and the notes opening inside the candidate's card. In a
 * narrow window the board scrolls sideways; the pagination under it stays put.
 * `profiles` come sorted by the page's `sortBy`, the same one as the cards'
 * Sort menu; a column label picks that column (or flips its direction).
 */
const PurchasedProfilesTable = ({
  profiles,
  sortBy,
  onSortChange,
  positionSuggestions = [],
  onSaveHiringFor,
  onStatusChange,
  onCvDownload,
  makingPdf = [],
  onViewDetails,
  onAddNote,
  onEditNote,
  onDeleteNote,
  activePreviewId = null
}) => {
  const sort = parseSort(sortBy);
  const [pageSize, setPageSize] = useState(10);
  // Net or gross, per month or per year: the view picked in the Salary filter.
  const [salaryView] = useSalaryView();
  const [currentPage, setCurrentPage] = useState(1);
  const [notesOpenId, setNotesOpenId] = useState(null);
  const [copied, setCopied] = useState(null);
  const copiedTimer = useRef(null);
  const notesBtnRefs = useRef({});

  useEffect(() => () => clearTimeout(copiedTimer.current), []);

  const handleSort = (key) => {
    const dir = sort.key === key ? (sort.dir === 'asc' ? 'desc' : 'asc') : COLUMN_FIRST_DIR[key];
    onSortChange(`${key}-${dir}`);
  };

  const totalItems = profiles.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [totalPages, currentPage]);

  const pageProfiles = profiles.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const rangeStart = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const rangeEnd = Math.min(currentPage * pageSize, totalItems);

  const handleCopy = (key, text) => {
    navigator.clipboard?.writeText(text)?.catch(() => {});
    setCopied(key);
    clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied(null), COPIED_MS);
  };

  // Escape in the notes field closes them and hands focus back to the button.
  const closeNotes = (id) => {
    setNotesOpenId(null);
    notesBtnRefs.current[id]?.focus();
  };

  // One contact line: icon, mailto/tel link and copy (a check mark for a moment), or "Not provided".
  const contactLine = (profile, kind) => {
    const value = profile?.[kind];
    const key = `${profile?.id}:${kind}`;
    const isEmail = kind === 'email';
    const label = isEmail ? 'email' : 'phone number';
    const isCopied = copied === key;
    return (
      <div className={styles.tContactLine}>
        <Icon name={isEmail ? 'Mail' : 'Phone'} size={14} strokeWidth={2} className={styles.tContactIcon} />
        {value ? (
          <>
            <a
              href={isEmail ? `mailto:${value}` : `tel:${value.replace(/[^\d+]/g, '')}`}
              className={styles.tContactLink}
              title={value}
            >
              {value}
            </a>
            <button
              type="button"
              className={`${styles.tCopy} ${isCopied ? styles.copied : ''}`}
              onClick={() => handleCopy(key, value)}
              aria-label={isCopied ? `${isEmail ? 'Email' : 'Phone number'} copied` : `Copy ${label} of ${profile?.name}`}
            >
              <Icon name={isCopied ? 'Check' : 'Copy'} size={13} strokeWidth={isCopied ? 2.6 : 2} />
            </button>
          </>
        ) : (
          <span className={styles.tContactMissing}>Not provided</span>
        )}
      </div>
    );
  };

  // The page's own empty state covers "no candidates" and "no results".
  if (totalItems === 0) return null;

  return (
    <div className={styles.ptable}>
      <div className={styles.tScroll}>
        <LiveList role="table" aria-label="Unlocked candidates" aria-rowcount={totalItems} className={styles.tGrid}>
          <div role="rowgroup">
            <div role="row" className={`${styles.tRow} ${styles.tHeadRow}`}>
              <SortHeader id="name" label="Candidate" sort={sort} onSort={handleSort} />
              <SortHeader id="experience" label="Experience" sort={sort} onSort={handleSort} />
              <SortHeader id="salary" label="Salary" sort={sort} onSort={handleSort} className={styles.tSalaryHead} />
              <SortHeader id="unlocked" label="Unlocked" sort={sort} onSort={handleSort} />
              <div role="columnheader" className={styles.tHead}>Stage</div>
              <div role="columnheader" className={styles.tHead}>Contact</div>
              <div role="columnheader" className={`${styles.tHead} ${styles.tEnd}`}>Actions</div>
            </div>
          </div>

          {pageProfiles.map((profile) => {
            const id = profile?.id;
            const notes = profile?.notes || [];
            const isNotesOpen = notesOpenId === id;
            const isPreviewed = activePreviewId === id;
            const salary = salaryForView(profile?.expectedSalary, salaryView);
            const experience = profile?.experience || 0;
            const notesId = `table-notes-${id}`;
            let notesLabel = isNotesOpen ? `Hide notes for ${profile?.name}` : `Show notes for ${profile?.name}`;
            if (notes.length) notesLabel += `, ${notes.length} saved`;

            return (
              <div
                key={id}
                role="rowgroup"
                className={`${styles.tCard} ${isNotesOpen ? styles.open : ''} ${isPreviewed ? styles.viewing : ''}`}
              >
                <div role="row" className={`${styles.tRow} ${styles.tBodyRow}`}>
                  <div role="cell" className={styles.tCandidate}>
                    <span className={styles.tAvatar} aria-hidden="true">
                      {hasPhoto(profile?.avatar) ? <Image src={profile.avatar} alt="" /> : initials(profile?.name)}
                    </span>
                    <span className={styles.tWho}>
                      <span className={styles.tName} title={profile?.name}>{profile?.name}</span>
                      <span className={styles.tRoleLine}>
                        {profile?.position && <span className={styles.tRole} title={profile.position}>{profile.position}</span>}
                        <HiringForField
                          id={`table-hiring-for-${id}`}
                          size="chip"
                          value={profile?.hiringFor}
                          suggestions={positionSuggestions}
                          onSave={(text) => onSaveHiringFor(id, text)}
                        />
                      </span>
                    </span>
                  </div>
                  <div role="cell" className={styles.tExp}>{experience} {experience === 1 ? 'year' : 'years'}</div>
                  <div role="cell" className={styles.tSalary}>
                    {/* Bare amount, like the cards: the results line says net/gross and month/year once. */}
                    {salary ? formatSalaryAmount(salary) : '—'}
                  </div>
                  <div role="cell" className={styles.tUnlocked}>
                    <span className={styles.tDate}>{shortDate(profile?.unlockedDate)}</span>
                    <span className={styles.tAgo}>{daysAgo(profile?.unlockedDate)}</span>
                    {/* "by Mirko", only when the company works as a team. */}
                    {profile?.unlockedBy && <span className={styles.tAgo} title={`Unlocked by ${profile.unlockedBy}`}>by {profile.unlockedBy}</span>}
                  </div>
                  <div role="cell" className={styles.tStage}>
                    <StatusCell profile={profile} onStatusChange={onStatusChange} />
                    <StageSteps status={profile?.recruitmentStatus} statusBeforeReject={profile?.statusBeforeReject} />
                  </div>
                  <div role="cell" className={styles.tContact}>
                    {contactLine(profile, 'email')}
                    {contactLine(profile, 'phone')}
                  </div>
                  <div role="cell" className={styles.tActions}>
                    <button
                      type="button"
                      className={styles.tOpenCv}
                      onClick={() => onViewDetails(id)}
                      aria-pressed={isPreviewed}
                      aria-label={`Open CV of ${profile?.name}`}
                    >
                      <Icon name="FileText" size={15} strokeWidth={2.1} />
                      Open CV
                    </button>
                    <button
                      type="button"
                      className={styles.tIconBtn}
                      onClick={() => onCvDownload(id)}
                      title="Download PDF"
                      aria-label={`Download PDF of ${profile?.name}'s CV`}
                      aria-busy={makingPdf.includes(id)}
                    >
                      <Icon
                        name={makingPdf.includes(id) ? 'Loader2' : 'Download'}
                        size={17}
                        strokeWidth={1.9}
                        className={makingPdf.includes(id) ? styles.spin : ''}
                      />
                    </button>
                    <NotesButton
                      ref={(el) => { notesBtnRefs.current[id] = el; }}
                      variant="inline"
                      count={notes.length}
                      isOpen={isNotesOpen}
                      onClick={() => setNotesOpenId(isNotesOpen ? null : id)}
                      className={`${styles.tNotesBtn} ${notes.length ? styles.filled : ''} ${isNotesOpen ? styles.open : ''}`}
                      label={notesLabel}
                      controls={notesId}
                    />
                  </div>
                </div>

                {/* Notes: the new note on the left, the saved ones on the right */}
                <div role="row" id={notesId} className={`${styles.tNotesWrap} ${isNotesOpen ? styles.open : ''}`}>
                  <div role="cell" aria-label="Notes" className={styles.tNotesInner}>
                    <div className={styles.tNotesPanel}>
                      <CandidateNotes
                        layout="columns"
                        candidateName={profile?.name}
                        notes={notes}
                        fieldId={`table-note-${id}`}
                        isOpen={isNotesOpen}
                        onAdd={(text) => onAddNote(id, text)}
                        onEdit={(noteId, text) => onEditNote(id, noteId, text)}
                        onDelete={(noteId) => onDeleteNote(id, noteId)}
                        onClose={() => closeNotes(id)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </LiveList>
      </div>

      <div className={styles.pagBar}>
        <p role="status" className={styles.pagInfo}>
          Showing <strong>{rangeStart}–{rangeEnd}</strong> of <strong>{totalItems}</strong> candidates
        </p>
        <div className={styles.pagControls}>
          <div className={styles.pagSize}>
            <label htmlFor="purchased-rows-per-page" className={styles.pagSizeLabel}>Rows per page</label>
            <Select
              id="purchased-rows-per-page"
              className={styles.pagSizeSelect}
              value={pageSize}
              onChange={(value) => {
                setPageSize(value);
                setCurrentPage(1);
              }}
              options={PAGE_SIZES.map((size) => ({ value: size, label: String(size) }))}
            />
          </div>
          <nav aria-label="Pagination" className={styles.pagNav}>
            <button
              type="button"
              className={styles.pagArrow}
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              aria-label="Previous page"
            >
              <Icon name="ChevronLeft" size={14} strokeWidth={2.4} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                type="button"
                className={`${styles.pagBtn} ${page === currentPage ? styles.on : ''}`}
                onClick={() => setCurrentPage(page)}
                aria-label={`Page ${page}`}
                aria-current={page === currentPage ? 'page' : undefined}
              >
                {page}
              </button>
            ))}
            <button
              type="button"
              className={styles.pagArrow}
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
              aria-label="Next page"
            >
              <Icon name="ChevronRight" size={14} strokeWidth={2.4} />
            </button>
          </nav>
        </div>
      </div>
    </div>
  );
};

export default PurchasedProfilesTable;
