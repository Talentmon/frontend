import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import LiveList from 'components/ui/LiveList';
import { noteTime } from 'utils/formatDate';
import useNotesFold from 'hooks/useNotesFold';

// The newest notes show; "Show all notes" brings back the older ones.
const VISIBLE_NOTES = 2;
// A demo: enough notes to show the list, "Show all notes" and the count.
const MAX_NOTES = 3;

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
  el.setSelectionRange(el.value.length, el.value.length);
};

// The notes button's page with lines and a pencil (as on the company cards).
export const NotesSheetIcon = () => (
  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="tc-sheet-icon">
    <g transform="translate(1.75 0)">
      <path d="M9.5 21.5H6a2.5 2.5 0 0 1-2.5-2.5V5A2.5 2.5 0 0 1 6 2.5h8.5A2.5 2.5 0 0 1 17 5v6" />
      <path d="M7 7.5h6.5M7 11h6.5M7 14.5h4" />
      <path d="M12.2 21.6L13 18.4L19.8 11.6A1.7 1.7 0 0 1 22.2 14L15.4 20.8Z" />
      <path d="M18 13.4l2.4 2.4" />
    </g>
  </svg>
);

const EmptySheetIcon = () => (
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="tc-n-empty-icon">
    <path d="M9.5 21.5H6a2.5 2.5 0 0 1-2.5-2.5V5A2.5 2.5 0 0 1 6 2.5h8.5A2.5 2.5 0 0 1 17 5v6" />
    <path d="M7 7.5h6.5M7 11h6.5M7 14.5h4" />
  </svg>
);

const NoteEditor = ({ draft, setDraft, onSave, onCancel }) => {
  const ref = useRef(null);
  useAutoGrow(ref, draft);
  useEffect(() => focusAtEnd(ref.current), []);

  const handleKeys = (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      onSave();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onCancel();
    }
  };

  return (
    <>
      <textarea
        ref={ref}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={handleKeys}
        className="tc-n-edit-input"
        aria-label="Edit note"
        maxLength={2000}
        rows={3}
      />
      <div className="tc-n-edit-btns">
        <button type="button" className="tc-n-ghost" onClick={onCancel}>Cancel</button>
        <button type="button" className="tc-n-save" onClick={onSave} disabled={!draft.trim()}>
          <Icon name="Check" size={14} strokeWidth={2.4} />
          Save
        </button>
      </div>
    </>
  );
};

/**
 * The demo card's notes: the company cards' notes (CardNotes in
 * candidate-search-dashboard/components/CandidateNotes.jsx) in the landing's
 * dark palette, kept in the page's state. "Notes" with a count, the 2 newest
 * notes and "Show all notes", "You · just now", edit in place (Esc cancels,
 * Ctrl+Enter saves), delete after asking, and a field that grows with the text
 * from 3 rows to 10 (Enter adds, Shift+Enter starts a new line, Escape calls
 * `onClose`). Opening puts the cursor in the field. "Show all notes" and
 * "Show less" ease the list open and closed (useNotesFold, as in the app).
 * Up to MAX_NOTES notes: then the field says to delete one first.
 * notes: [{ id, text, createdAt, editedAt }].
 */
const DemoNotes = ({ notes, setNotes, isOpen, onClose }) => {
  const [draft, setDraft] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState('');
  const [confirmingId, setConfirmingId] = useState(null);
  const fieldRef = useRef(null);
  const listRef = useRef(null);
  const { showAll, expanded, toggle, reset } = useNotesFold({ listRef, count: notes.length, visible: VISIBLE_NOTES });
  const full = notes.length >= MAX_NOTES;

  useAutoGrow(fieldRef, draft);

  useEffect(() => {
    if (isOpen) {
      fieldRef.current?.focus({ preventScroll: true });
      return;
    }
    setEditingId(null);
    setConfirmingId(null);
    reset();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the notes open or close; reset is new every render
  }, [isOpen]);

  const handleAdd = () => {
    const text = draft.trim();
    if (!text || full) return;
    setNotes((list) => [...list, { id: Date.now(), text, createdAt: new Date(), editedAt: null }]);
    setDraft('');
  };

  const handleFieldKeys = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent?.isComposing && !isTouchKeyboard()) {
      e.preventDefault();
      handleAdd();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setDraft('');
      onClose();
    }
  };

  const closeNote = () => {
    setEditingId(null);
    setConfirmingId(null);
  };

  const startEdit = (note) => {
    setConfirmingId(null);
    setEditingId(note.id);
    setEditDraft(note.text);
  };

  const saveEdit = (note) => {
    const text = editDraft.trim();
    if (!text) return;
    if (text !== note.text) {
      setNotes((list) => list.map((n) => (n.id === note.id ? { ...n, text, editedAt: new Date() } : n)));
    }
    setEditingId(null);
  };

  const deleteNote = (note) => {
    setConfirmingId(null);
    setNotes((list) => list.filter((n) => n.id !== note.id));
  };

  const shown = showAll ? notes : notes.slice(-VISIBLE_NOTES);

  return (
    <>
      <div className="tc-n-head">
        <h4 className="tc-n-title">
          Notes
          {notes.length > 0 && <span className="tc-n-count">{notes.length}</span>}
        </h4>
        {notes.length > VISIBLE_NOTES && (
          <button type="button" className="tc-n-older" onClick={toggle} aria-expanded={expanded}>
            {expanded ? 'Show less' : 'Show all notes'}
            <Icon name="ChevronDown" size={13} strokeWidth={2.4} className={`tc-n-older-chevron${expanded ? ' up' : ''}`} />
          </button>
        )}
      </div>

      <ContentSwap id={notes.length > 0 ? 'notes' : 'none'}>
      {notes.length > 0 ? (
        <LiveList as="ul" boxRef={listRef} set={showAll} className="tc-n-list" aria-label="Notes">
          {shown.map((note) => {
            const isEditing = editingId === note.id;
            const isConfirming = !isEditing && confirmingId === note.id;
            const isViewing = !isEditing && !isConfirming;
            return (
              <li key={note.id} className={`tc-n-note${isEditing ? ' editing' : ''}${isConfirming ? ' confirming' : ''}`}>
                <ContentSwap id={isEditing ? 'edit' : isConfirming ? 'delete' : 'view'} className="tc-n-body">
                  {isViewing && <span className="tc-n-text">{note.text}</span>}
                  <div className={`tc-n-foot${isViewing ? ' ruled' : ''}`}>
                    <span className="tc-n-meta">
                      <strong>You</strong> · {noteTime(note.editedAt || note.createdAt)}{note.editedAt && ' · edited'}
                    </span>
                    {isViewing && (
                      <span className="tc-n-actions">
                        <button type="button" className="tc-n-action" onClick={() => startEdit(note)} aria-label="Edit note">
                          <Icon name="Pencil" size={14} />
                        </button>
                        <button type="button" className="tc-n-action del" onClick={() => { setEditingId(null); setConfirmingId(note.id); }} aria-label="Delete note">
                          <Icon name="Trash2" size={14} />
                        </button>
                      </span>
                    )}
                  </div>
                  {isEditing && (
                    <NoteEditor draft={editDraft} setDraft={setEditDraft} onSave={() => saveEdit(note)} onCancel={closeNote} />
                  )}
                  {isConfirming && (
                    <div className="tc-n-confirm">
                      <span className="tc-n-confirm-text">
                        <span className="tc-n-confirm-title">Delete this note?</span>
                        <span className="tc-n-confirm-preview">{note.text}</span>
                      </span>
                      <span className="tc-n-confirm-btns">
                        <button type="button" className="tc-n-ghost" onClick={closeNote}>Cancel</button>
                        <button type="button" className="tc-n-delete" onClick={() => deleteNote(note)}>Delete</button>
                      </span>
                    </div>
                  )}
                </ContentSwap>
              </li>
            );
          })}
        </LiveList>
      ) : (
        <p className="tc-n-empty">
          <EmptySheetIcon />
          No notes yet. Write the first one below.
        </p>
      )}
      </ContentSwap>

      <div className={`tc-n-composer${full ? ' full' : ''}`}>
        <label htmlFor="lpNote" className="tc-n-sr">Add a note</label>
        <textarea
          ref={fieldRef}
          id="lpNote"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleFieldKeys}
          placeholder={full ? `This demo keeps up to ${MAX_NOTES} notes. Delete one to write another.` : 'Add a note about this candidate…'}
          className="tc-n-input"
          disabled={full}
          maxLength={2000}
          rows={3}
        />
        <div className="tc-n-composer-foot">
          {!full && (
            <span className="tc-n-hint">
              <kbd>Enter</kbd>to add
              <span aria-hidden="true" className="tc-n-hint-dot">·</span>
              <kbd>Shift + Enter</kbd>new line
            </span>
          )}
          <button type="button" className="tc-n-add" onClick={handleAdd} disabled={full || !draft.trim()}>
            <Icon name="Plus" size={14} strokeWidth={2.4} />
            Add note
          </button>
        </div>
      </div>
    </>
  );
};

export default DemoNotes;
