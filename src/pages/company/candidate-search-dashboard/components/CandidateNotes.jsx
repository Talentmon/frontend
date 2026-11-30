import React, { forwardRef, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Icon from 'components/AppIcon';
import { noteTime, relativeTime } from 'utils/formatDate';
import dashboardStyles from '../styles/dashboard.module.scss';
import styles from '../styles/candidateNotes.module.scss';

// The cards show the newest notes; "Show all notes" brings back the older ones.
const VISIBLE_NOTES = 2;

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
const NotesSheetIcon = () => (
  <svg
    aria-hidden="true"
    width="24"
    height="24"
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
 * The notes button on the Bookmarked and Purchased cards (and the Purchased
 * table). Turns gold once there are notes; open with none yet, it keeps its
 * hover look. The caller sizes it through `className`.
 * variant "pencil" (Purchased table): a pencil with the count beside it.
 * variant "sheet" (cards): the notes sheet, the count in a dark badge on the
 * button's top-right corner.
 */
export const NotesButton = forwardRef(({
  count = 0,
  isOpen = false,
  onClick,
  className = '',
  tabIndex,
  iconSize = 18,
  label = 'Notes',
  controls,
  variant = 'pencil'
}, ref) => {
  const sheet = variant === 'sheet';
  return (
    <button
      ref={ref}
      onClick={onClick}
      tabIndex={tabIndex}
      className={`${dashboardStyles.scIconBtn} ${dashboardStyles.scSaveBtn} ${count ? dashboardStyles.on : isOpen ? styles.notesOpen : ''} ${sheet ? styles.notesSheetBtn : ''} ${className}`}
      title="Notes"
      aria-label={label}
      aria-expanded={isOpen}
      aria-controls={controls}
    >
      {sheet ? (
        <>
          <NotesSheetIcon />
          {count > 0 && <span aria-hidden="true" className={styles.notesBadge}>{count}</span>}
        </>
      ) : (
        <span className={styles.notesBtnInner}>
          <Icon name="Pencil" size={iconSize} />
          {count > 0 && <span className={styles.notesCount}>{count}</span>}
        </span>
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
  tabIndex
}) => {
  const [draft, setDraft] = useState('');
  const [savingDraft, setSavingDraft] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmingId, setConfirmingId] = useState(null);
  const [showAllNotes, setShowAllNotes] = useState(false);
  const fieldRef = useRef(null);

  useAutoGrow(fieldRef, draft);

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

  return (
    <>
      <div className={styles.cnHead}>
        <h3 className={styles.cnTitle}>
          Notes
          {notes.length > 0 && <span className={styles.cnCount}>{notes.length}</span>}
        </h3>
        {hasOlder && (
          <button
            type="button"
            className={styles.cnOlder}
            onClick={() => setShowAllNotes((prev) => !prev)}
            aria-expanded={showAllNotes}
            tabIndex={tabIndex}
          >
            {showAllNotes ? 'Show less' : 'Show all notes'}
            <Icon
              name="ChevronDown"
              size={13}
              strokeWidth={2.4}
              className={`${styles.cnOlderChevron} ${showAllNotes ? styles.up : ''}`}
            />
          </button>
        )}
      </div>

      {notes.length > 0 ? (
        <ul aria-label="Notes" className={styles.cnList}>
          {shownNotes.map(noteItem)}
        </ul>
      ) : (
        <p className={styles.cnEmpty}>
          <EmptySheetIcon />
          No notes yet. Write the first one below.
        </p>
      )}

      <div className={styles.cnComposer}>
        <label htmlFor={fieldId} className={styles.srOnly}>Add a note</label>
        <textarea
          ref={fieldRef}
          id={fieldId}
          value={draft}
          onChange={(e) => setDraft(e?.target?.value)}
          onKeyDown={handleFieldKeys}
          placeholder="Add a note about this candidate…"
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
    </>
  );
};

// "You, just now" / "Mirko, 2 days ago · edited" (the table's notes).
const tableNoteMeta = (note) => {
  const who = noteAuthor(note);
  const when = relativeTime(note?.editedAt || note?.createdAt);
  const meta = who ? `${who}, ${when}` : when.charAt(0).toUpperCase() + when.slice(1);
  return note?.editedAt ? `${meta} · edited` : meta;
};

/**
 * The Purchased table's notes row: the new note on the left for
 * `candidateName`, every saved note in a scrolling list on the right, and
 * Cancel (`onCancel`) closes the panel. Same callbacks as the cards.
 */
const TableNotes = ({
  notes = [],
  fieldId,
  isOpen,
  onAdd,
  onEdit,
  onDelete,
  onCancel,
  tabIndex,
  candidateName = ''
}) => {
  const [draft, setDraft] = useState('');
  const [savingDraft, setSavingDraft] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const fieldRef = useRef(null);
  const listRef = useRef(null);

  // Closing the panel drops a half-done edit; opening puts the cursor in the field.
  useEffect(() => {
    if (isOpen) fieldRef.current?.focus({ preventScroll: true });
    else setEditingId(null);
  }, [isOpen]);

  // The list keeps its newest note in view.
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [isOpen, notes.length]);

  const handleSaveDraft = async () => {
    const text = draft.trim();
    if (!text || savingDraft) return;
    setSavingDraft(true);
    if (await onAdd(text)) setDraft('');
    setSavingDraft(false);
  };

  const handleCancel = onCancel && (() => {
    setDraft('');
    onCancel();
  });

  const startEdit = (note) => {
    setEditingId(note?.id);
    setEditDraft(note?.text);
  };

  const cancelEdit = () => setEditingId(null);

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

  const noteItem = (note) => (
    <li key={note?.id} className={styles.note}>
      {editingId === note?.id ? (
        <>
          <textarea
            value={editDraft}
            onChange={(e) => setEditDraft(e?.target?.value)}
            onKeyDown={noteKeys(() => handleSaveEdit(note), cancelEdit)}
            className={`${styles.noteInput} ${styles.noteInputEdit}`}
            aria-label="Edit note"
            maxLength={2000}
            rows={3}
            autoFocus
            tabIndex={tabIndex}
          />
          <div className={styles.noteFormFoot}>
            <button type="button" className={`${styles.noteCancel} ${styles.small}`} onClick={cancelEdit} tabIndex={tabIndex}>
              Cancel
            </button>
            <button
              type="button"
              className={`${styles.noteSave} ${styles.small}`}
              onClick={() => handleSaveEdit(note)}
              disabled={!editDraft.trim() || savingEdit}
              tabIndex={tabIndex}
            >
              <Icon name="Check" size={15} strokeWidth={2.2} />
              Save
            </button>
          </div>
        </>
      ) : (
        <>
          <span className={styles.noteText}>{note?.text}</span>
          <div className={styles.noteFoot}>
            <span className={styles.noteMeta}>{tableNoteMeta(note)}</span>
            <span className={styles.noteActions}>
              <button
                type="button"
                className={`${styles.noteAction} ${styles.tooltip}`}
                onClick={() => startEdit(note)}
                data-tooltip="Edit note"
                aria-label="Edit note"
                tabIndex={tabIndex}
              >
                <Icon name="Pencil" size={14} />
              </button>
              <button
                type="button"
                className={`${styles.noteAction} ${styles.noteDelete} ${styles.tooltip} ${styles.tooltipEnd}`}
                onClick={() => onDelete(note?.id)}
                data-tooltip="Delete note"
                aria-label="Delete note"
                tabIndex={tabIndex}
              >
                <Icon name="Trash2" size={14} />
              </button>
            </span>
          </div>
        </>
      )}
    </li>
  );

  const firstName = candidateName.split(' ')[0];

  return (
    <div className={styles.columns}>
      <div className={styles.column}>
        <label htmlFor={fieldId} className={styles.noteLabel}>
          New note {candidateName && <span className={styles.noteLabelFor}>for {candidateName}</span>}
        </label>
        <textarea
          ref={fieldRef}
          id={fieldId}
          value={draft}
          onChange={(e) => setDraft(e?.target?.value)}
          onKeyDown={noteKeys(handleSaveDraft, handleCancel)}
          placeholder={firstName ? `Add a note about ${firstName}…` : 'Add a note about this candidate…'}
          className={styles.noteInput}
          maxLength={2000}
          rows={3}
          tabIndex={tabIndex}
        />
        <div className={styles.noteFormFoot}>
          {handleCancel && (
            <button type="button" className={styles.noteCancel} onClick={handleCancel} tabIndex={tabIndex}>
              Cancel
            </button>
          )}
          <button
            type="button"
            className={styles.noteSave}
            onClick={handleSaveDraft}
            disabled={!draft.trim() || savingDraft}
            tabIndex={tabIndex}
          >
            <Icon name="Check" size={16} strokeWidth={2.2} />
            Save note
          </button>
        </div>
      </div>
      <div className={styles.column}>
        <span className={styles.noteLabel}>
          Saved notes <span className={styles.noteLabelFor}>({notes.length})</span>
        </span>
        {notes.length > 0 ? (
          <ul ref={listRef} aria-label="Saved notes" className={`${styles.noteList} ${styles.noteListScroll}`}>
            {notes.map(noteItem)}
          </ul>
        ) : (
          <p className={styles.notesEmpty}>No notes yet. What you write on the left will show up here.</p>
        )}
      </div>
    </div>
  );
};

/**
 * layout "stack" (cards): CardNotes. layout "columns" (Purchased table):
 * TableNotes, which keeps the table's own look.
 */
const CandidateNotes = ({ layout = 'stack', ...props }) =>
  layout === 'columns' ? <TableNotes {...props} /> : <CardNotes {...props} />;

export default CandidateNotes;
