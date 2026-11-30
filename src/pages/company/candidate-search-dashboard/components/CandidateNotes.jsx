import React, { forwardRef, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Icon from 'components/AppIcon';
import { noteTime } from 'utils/formatDate';
import dashboardStyles from '../styles/dashboard.module.scss';
import styles from '../styles/candidateNotes.module.scss';

// The cards show the newest notes; "Show all notes" brings back the older ones.
const VISIBLE_NOTES = 2;
// The Purchased list's "Show all notes": a window as tall as this many notes, scrolling.
const SCROLL_NOTES = 3;
// How long that window takes to open and close.
const LIST_MS = 380;

// cubic-bezier(x1, y1, x2, y2) as a function of time (0..1), like the CSS one.
const cubicBezier = (x1, y1, x2, y2) => {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  return (t) => {
    let s = t;
    for (let i = 0; i < 8; i += 1) {
      const err = ((ax * s + bx) * s + cx) * s - t;
      const slope = (3 * ax * s + 2 * bx) * s + cx;
      if (Math.abs(err) < 1e-5 || Math.abs(slope) < 1e-6) break;
      s = Math.min(1, Math.max(0, s - err / slope));
    }
    return ((ay * s + by) * s + cy) * s;
  };
};
// The notes panel's own easing ($ease in the stylesheets).
const ease = cubicBezier(0.2, 0.7, 0.2, 1);
const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

// From the top of a list's `count`-th last note to the bottom of its last one.
const lastNotesHeight = (el, count) => {
  const items = el.children;
  const first = items[Math.max(0, items.length - count)];
  const last = items[items.length - 1];
  return last.offsetTop + last.offsetHeight - first.offsetTop;
};

// Who wrote the note, or last edited it (`you` marks the current member).
const noteAuthor = (note) => {
  const by = note?.editedAt ? note?.editedBy : note?.author;
  return by && (by.you ? 'You' : by.name);
};

// Ctrl/Cmd+Enter saves, Escape cancels (when there's something to cancel).
const noteKeys = (onSave, onCancel) => (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    onSave();
  } else if (e.key === 'Escape' && onCancel) {
    e.preventDefault();
    onCancel();
  }
};

// Touch keyboards have no Shift+Enter, so there Enter is a new line and the button adds.
const isTouchKeyboard = () => window.matchMedia?.('(pointer: coarse)')?.matches;

// Grows a textarea with its text: 3 rows at least (rows={3}), up to its CSS
// max-height (10 rows), after which it scrolls.
const useAutoGrow = (ref, value) => {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }, [ref, value]);
};

// Puts the cursor at the end of a field's text.
const focusAtEnd = (el) => {
  if (!el) return;
  el.focus({ preventScroll: true });
  const end = el.value.length;
  el.setSelectionRange(end, end);
};

// A page with lines and a pencil on it (the 2026-11-30 "Saved candidate card 3" design).
const NotesSheetIcon = ({ size = 24 }) => (
  <svg
    aria-hidden="true"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={styles.notesSheetIcon}
  >
    <g transform="translate(1.75 0)">
      <path d="M9.5 21.5H6a2.5 2.5 0 0 1-2.5-2.5V5A2.5 2.5 0 0 1 6 2.5h8.5A2.5 2.5 0 0 1 17 5v6" />
      <path d="M7 7.5h6.5M7 11h6.5M7 14.5h4" />
      <path d="M12.2 21.6L13 18.4L19.8 11.6A1.7 1.7 0 0 1 22.2 14L15.4 20.8Z" />
      <path d="M18 13.4l2.4 2.4" />
    </g>
  </svg>
);

// The same page without the pencil, for "No notes yet".
const EmptySheetIcon = () => (
  <svg
    aria-hidden="true"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={styles.cnEmptyIcon}
  >
    <path d="M9.5 21.5H6a2.5 2.5 0 0 1-2.5-2.5V5A2.5 2.5 0 0 1 6 2.5h8.5A2.5 2.5 0 0 1 17 5v6" />
    <path d="M7 7.5h6.5M7 11h6.5M7 14.5h4" />
  </svg>
);

/**
 * The notes button on the Bookmarked and Purchased cards and the Purchased
 * list. Turns gold once there are notes; open with none yet, it keeps its
 * hover look. The caller sizes it through `className`.
 * variant "sheet" (cards): the notes sheet, the count in a dark badge on the
 * button's top-right corner.
 * variant "inline" (Purchased list): a smaller sheet with the count beside it.
 */
export const NotesButton = forwardRef(({
  count = 0,
  isOpen = false,
  onClick,
  className = '',
  tabIndex,
  label = 'Notes',
  controls,
  variant = 'sheet'
}, ref) => {
  const inline = variant === 'inline';
  return (
    <button
      ref={ref}
      onClick={onClick}
      tabIndex={tabIndex}
      className={`${dashboardStyles.scIconBtn} ${dashboardStyles.scSaveBtn} ${count ? dashboardStyles.on : isOpen ? styles.notesOpen : ''} ${inline ? styles.notesInlineBtn : styles.notesSheetBtn} ${className}`}
      title="Notes"
      aria-label={label}
      aria-expanded={isOpen}
      aria-controls={controls}
    >
      {inline ? (
        <>
          <NotesSheetIcon size={18} />
          {count > 0 && <span aria-hidden="true">{count}</span>}
        </>
      ) : (
        <>
          <NotesSheetIcon />
          {count > 0 && <span aria-hidden="true" className={styles.notesBadge}>{count}</span>}
        </>
      )}
    </button>
  );
});

NotesButton.displayName = 'NotesButton';

// "You · 53 min ago", "Mirko · yesterday · edited": after an edit, the editor and the edit time.
const CardNoteMeta = ({ note }) => {
  const who = noteAuthor(note);
  const when = noteTime(note?.editedAt || note?.createdAt);
  return (
    <span className={styles.cnMeta}>
      {who ? <><strong>{who}</strong> · {when}</> : when.charAt(0).toUpperCase() + when.slice(1)}
      {note?.editedAt && ' · edited'}
    </span>
  );
};

// Editing a note in place: the field grows with the text.
const NoteEditor = ({ note, draft, setDraft, saving, onSave, onCancel, tabIndex }) => {
  const ref = useRef(null);
  useAutoGrow(ref, draft);
  useEffect(() => focusAtEnd(ref.current), []);

  return (
    <>
      <textarea
        ref={ref}
        value={draft}
        onChange={(e) => setDraft(e?.target?.value)}
        onKeyDown={noteKeys(() => onSave(note), onCancel)}
        className={styles.cnEditInput}
        aria-label="Edit note"
        maxLength={2000}
        rows={3}
        tabIndex={tabIndex}
      />
      <div className={styles.cnEditBtns}>
        <button type="button" className={styles.cnGhost} onClick={onCancel} tabIndex={tabIndex}>
          Cancel
        </button>
        <button
          type="button"
          className={styles.cnSave}
          onClick={() => onSave(note)}
          disabled={!draft.trim() || saving}
          tabIndex={tabIndex}
        >
          <Icon name="Check" size={14} strokeWidth={2.4} />
          Save
        </button>
      </div>
    </>
  );
};

/**
 * The team's notes on a candidate, on the Bookmarked and Purchased cards (the
 * 2026-11-30 "Saved candidate card 3" / "Unlocked candidate with note" designs):
 * the newest notes (all of them behind "Show all notes"), each with who wrote
 * or last edited it and when, edit and delete (asks first) for anyone on the
 * team, and a field for a new one. The caller supplies the panel around it.
 * `columns` (the Purchased list, the 2026-11-30 "Unlocked candidates list"
 * design): the new note for `candidateName` on the left, the saved notes on
 * the right; otherwise the field sits under the notes.
 * `onAdd(text)` and `onEdit(noteId, text)` resolve to whether the save worked,
 * so the field knows to clear. Escape in the field calls `onClose`.
 */
const CardNotes = ({
  notes = [],
  fieldId,
  isOpen,
  onAdd,
  onEdit,
  onDelete,
  onClose,
  tabIndex,
  columns = false,
  candidateName = ''
}) => {
  const [draft, setDraft] = useState('');
  const [savingDraft, setSavingDraft] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmingId, setConfirmingId] = useState(null);
  const [showAllNotes, setShowAllNotes] = useState(false);
  // The list's window is closing (it folds back to two notes once that's done).
  const [collapsing, setCollapsing] = useState(false);
  const fieldRef = useRef(null);
  const listRef = useRef(null);
  const shownCount = useRef(notes.length);
  const wasAllShown = useRef(false);
  const openFrom = useRef(0);
  const collapsingRef = useRef(false);
  const frameRef = useRef(0);

  useAutoGrow(fieldRef, draft);

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  // Opening puts the cursor in the field; closing drops a half-done edit or
  // delete and folds the older notes again.
  useEffect(() => {
    if (isOpen) {
      fieldRef.current?.focus({ preventScroll: true });
      return;
    }
    setEditingId(null);
    setConfirmingId(null);
    setShowAllNotes(false);
    setCollapsing(false);
    collapsingRef.current = false;
  }, [isOpen]);

  const handleAdd = async () => {
    const text = draft.trim();
    if (!text || savingDraft) return;
    setSavingDraft(true);
    if (await onAdd(text)) setDraft('');
    setSavingDraft(false);
  };

  const handleFieldKeys = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent?.isComposing && !isTouchKeyboard()) {
      e.preventDefault();
      handleAdd();
    } else if (e.key === 'Escape' && onClose) {
      e.preventDefault();
      setDraft('');
      onClose();
    }
  };

  const startEdit = (note) => {
    setConfirmingId(null);
    setEditingId(note?.id);
    setEditDraft(note?.text);
  };

  const askDelete = (note) => {
    setEditingId(null);
    setConfirmingId(note?.id);
  };

  const closeNote = () => {
    setEditingId(null);
    setConfirmingId(null);
  };

  const handleSaveEdit = async (note) => {
    const text = editDraft.trim();
    if (!text || savingEdit) return;
    if (text === note?.text) {
      setEditingId(null);
      return;
    }
    setSavingEdit(true);
    if (await onEdit(note?.id, text)) setEditingId(null);
    setSavingEdit(false);
  };

  const handleDelete = (note) => {
    setConfirmingId(null);
    onDelete(note?.id);
  };

  const hasOlder = notes.length > VISIBLE_NOTES;
  const shownNotes = showAllNotes ? notes : notes.slice(-VISIBLE_NOTES);
  // "Show all notes" opens the list down from the two newest notes and "Show
  // less" closes it back up to them, smoothly, the newest note staying at the
  // bottom. On the cards the list opens to all the notes. In the Purchased list
  // (columns) it opens to a window as tall as the newest three that scrolls,
  // kept on the newest: a new note scrolls into view, a deleted one doesn't
  // move it.
  const allShown = showAllNotes && hasOlder;
  const windowed = columns && allShown;
  const expanded = showAllNotes && !collapsing;

  // Eases the list's height to `toHeight`. `toNewest` brings the newest note to
  // the bottom edge along the way (from wherever it was: already there, it stays
  // put). `clip` hides what's outside meanwhile (no scrollbar while it moves);
  // whoever asks for it takes it off again (`onDone`, or the fold to two notes).
  const tweenList = (toHeight, { toNewest = false, clip = false, onDone } = {}) => {
    const el = listRef.current;
    if (!el) return;
    cancelAnimationFrame(frameRef.current);
    if (clip) el.style.overflow = 'hidden';
    const fromHeight = el.getBoundingClientRect().height;
    const fromGap = el.scrollHeight - el.clientHeight - el.scrollTop;
    const duration = prefersReducedMotion() ? 0 : LIST_MS;
    const start = performance.now();
    const step = (now) => {
      const t = duration ? Math.min(1, (now - start) / duration) : 1;
      const k = ease(t);
      el.style.height = `${fromHeight + (toHeight - fromHeight) * k}px`;
      if (toNewest) el.scrollTop = el.scrollHeight - el.clientHeight - fromGap * (1 - k);
      if (t < 1) {
        frameRef.current = requestAnimationFrame(step);
        return;
      }
      onDone?.();
    };
    frameRef.current = requestAnimationFrame(step);
  };

  // Open: to the window (list) or to every note, after which the card's list
  // goes back to its own height.
  const openList = (el) => {
    const unclip = () => {
      el.style.overflow = '';
    };
    if (columns) {
      tweenList(lastNotesHeight(el, SCROLL_NOTES), { toNewest: true, clip: true, onDone: unclip });
      return;
    }
    tweenList(el.scrollHeight, {
      toNewest: true,
      clip: true,
      onDone: () => {
        el.style.height = '';
        unclip();
      }
    });
  };

  useLayoutEffect(() => {
    const el = listRef.current;
    const grew = notes.length > shownCount.current;
    shownCount.current = notes.length;
    if (!el || !allShown) {
      cancelAnimationFrame(frameRef.current);
      if (el) {
        el.style.height = '';
        el.style.overflow = '';
        openFrom.current = el.getBoundingClientRect().height;
      }
      wasAllShown.current = false;
      return;
    }
    if (collapsingRef.current) return;
    if (wasAllShown.current) {
      // A note added or deleted: the window follows (a card's list just grows).
      if (columns) tweenList(lastNotesHeight(el, SCROLL_NOTES), { toNewest: grew });
      return;
    }
    // Just opened: start at the two newest notes' height, the newest at the bottom.
    wasAllShown.current = true;
    el.style.height = `${openFrom.current}px`;
    el.style.overflow = 'hidden';
    el.scrollTop = el.scrollHeight;
    openList(el);
  }, [allShown, notes.length]);

  const toggleAllNotes = () => {
    const el = listRef.current;
    if (!el) {
      setShowAllNotes((prev) => !prev);
      return;
    }
    if (!showAllNotes) {
      openFrom.current = el.getBoundingClientRect().height;
      setShowAllNotes(true);
      return;
    }
    // Opened again halfway through closing.
    if (collapsingRef.current) {
      collapsingRef.current = false;
      setCollapsing(false);
      openList(el);
      return;
    }
    collapsingRef.current = true;
    setCollapsing(true);
    tweenList(lastNotesHeight(el, VISIBLE_NOTES), {
      toNewest: true,
      clip: true,
      onDone: () => {
        collapsingRef.current = false;
        setCollapsing(false);
        setShowAllNotes(false);
      }
    });
  };

  const noteItem = (note) => {
    const isEditing = editingId === note?.id;
    const isConfirming = !isEditing && confirmingId === note?.id;
    const isViewing = !isEditing && !isConfirming;
    return (
      <li
        key={note?.id}
        className={`${styles.cnNote} ${isEditing ? styles.editing : ''} ${isConfirming ? styles.confirming : ''}`}
      >
        {isViewing && <span className={styles.cnText}>{note?.text}</span>}
        <div className={`${styles.cnFoot} ${isViewing ? styles.ruled : ''}`}>
          <CardNoteMeta note={note} />
          {isViewing && (
            <span className={styles.cnActions}>
              <button
                type="button"
                className={styles.cnAction}
                onClick={() => startEdit(note)}
                aria-label="Edit note"
                tabIndex={tabIndex}
              >
                <Icon name="Pencil" size={14} />
              </button>
              <button
                type="button"
                className={`${styles.cnAction} ${styles.del}`}
                onClick={() => askDelete(note)}
                aria-label="Delete note"
                tabIndex={tabIndex}
              >
                <Icon name="Trash2" size={14} />
              </button>
            </span>
          )}
        </div>
        {isEditing && (
          <NoteEditor
            note={note}
            draft={editDraft}
            setDraft={setEditDraft}
            saving={savingEdit}
            onSave={handleSaveEdit}
            onCancel={closeNote}
            tabIndex={tabIndex}
          />
        )}
        {isConfirming && (
          <div className={styles.cnConfirm}>
            <span className={styles.cnConfirmText}>
              <span className={styles.cnConfirmTitle}>Delete this note?</span>
              <span className={styles.cnConfirmPreview}>{note?.text}</span>
            </span>
            <span className={styles.cnConfirmBtns}>
              <button type="button" className={styles.cnGhost} onClick={closeNote} tabIndex={tabIndex}>
                Cancel
              </button>
              <button type="button" className={styles.cnDelete} onClick={() => handleDelete(note)} tabIndex={tabIndex}>
                Delete
              </button>
            </span>
          </div>
        )}
      </li>
    );
  };

  const firstName = candidateName.split(' ')[0];

  const head = (title) => (
    <div className={styles.cnHead}>
      <h3 className={styles.cnTitle}>
        {title}
        {notes.length > 0 && <span className={styles.cnCount}>{notes.length}</span>}
      </h3>
      {hasOlder && (
        <button
          type="button"
          className={styles.cnOlder}
          onClick={toggleAllNotes}
          aria-expanded={expanded}
          tabIndex={tabIndex}
        >
          {expanded ? 'Show less' : 'Show all notes'}
          <Icon
            name="ChevronDown"
            size={13}
            strokeWidth={2.4}
            className={`${styles.cnOlderChevron} ${expanded ? styles.up : ''}`}
          />
        </button>
      )}
    </div>
  );

  const list = notes.length > 0 ? (
    <ul
      ref={listRef}
      aria-label={columns ? 'Saved notes' : 'Notes'}
      className={`${styles.cnList} ${windowed ? styles.cnListScroll : ''}`}
      tabIndex={windowed && notes.length > SCROLL_NOTES ? (tabIndex ?? 0) : undefined}
    >
      {shownNotes.map(noteItem)}
    </ul>
  ) : (
    <p className={styles.cnEmpty}>
      <EmptySheetIcon />
      {columns ? 'No notes yet. Write the first one on the left.' : 'No notes yet. Write the first one below.'}
    </p>
  );

  const composer = (
    <div className={styles.cnComposer}>
      <label htmlFor={fieldId} className={styles.srOnly}>
        {columns && candidateName ? `New note for ${candidateName}` : 'Add a note'}
      </label>
      <textarea
        ref={fieldRef}
        id={fieldId}
        value={draft}
        onChange={(e) => setDraft(e?.target?.value)}
        onKeyDown={handleFieldKeys}
        placeholder={columns && firstName ? `Add a note about ${firstName}…` : 'Add a note about this candidate…'}
        className={styles.cnInput}
        maxLength={2000}
        rows={3}
        tabIndex={tabIndex}
      />
      <div className={styles.cnComposerFoot}>
        <span className={styles.cnHint}>
          <kbd className={styles.cnKbd}>Enter</kbd>to add
          <span aria-hidden="true" className={styles.cnHintDot}>·</span>
          <kbd className={styles.cnKbd}>Shift + Enter</kbd>new line
        </span>
        <button
          type="button"
          className={styles.cnAdd}
          onClick={handleAdd}
          disabled={!draft.trim() || savingDraft}
          tabIndex={tabIndex}
        >
          <Icon name="Plus" size={14} strokeWidth={2.4} />
          Add note
        </button>
      </div>
    </div>
  );

  if (columns) {
    return (
      <div className={styles.cnColumns}>
        <div className={styles.cnColumn}>
          <div className={styles.cnHead}>
            <h3 className={styles.cnTitle}>
              <span>New note {candidateName && <span className={styles.cnTitleFor}>for {candidateName}</span>}</span>
            </h3>
          </div>
          {composer}
        </div>
        <div className={styles.cnColumn}>
          {head('Saved notes')}
          {list}
        </div>
      </div>
    );
  }

  return (
    <>
      {head('Notes')}
      {list}
      {composer}
    </>
  );
};

/**
 * layout "stack" (cards): the field under the notes. layout "columns"
 * (Purchased list): the new note on the left, the saved notes on the right.
 */
const CandidateNotes = ({ layout = 'stack', ...props }) => <CardNotes columns={layout === 'columns'} {...props} />;

export default CandidateNotes;
