import { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import { useSortableItem } from 'components/ui/Sortable';
import { closing } from 'components/ui/closing';
import { SecIcon, I } from './icons';
import Collapse from './Collapse';

/**
 * True while a section is being dragged: every card shows only its header, so the list is short
 * and the place is easy to pick; afterwards they open again as they were (user, 2026-12-20).
 */
export const SectionsFoldedContext = createContext(false);

// The six-dot handle of the 2026-12-17 CandEditProfile design (sections and entries).
export const Grip = () => (
  <svg className="grip-dots" width="10" height="16" viewBox="0 0 10 16" aria-hidden="true">
    <g fill="currentColor">
      <circle cx="2.5" cy="3" r="1.4" />
      <circle cx="7.5" cy="3" r="1.4" />
      <circle cx="2.5" cy="8" r="1.4" />
      <circle cx="7.5" cy="8" r="1.4" />
      <circle cx="2.5" cy="13" r="1.4" />
      <circle cx="7.5" cy="13" r="1.4" />
    </g>
  </svg>
);

// Entries named in the delete popup; past that, the first ones and "and N more".
const DELETE_LIST_MAX = 4;

/**
 * Delete section asks first, in place of the menu under the ⋯ (2026-12-21 CandDeleteSection
 * design): what goes with the section, its entries by name, and Hide it instead (not for a
 * section that's hidden already). Cancel has the focus, so Enter doesn't delete by accident.
 */
const DeleteConfirm = ({ menu, onCancel, onDelete, onHide }) => {
  const cancelRef = useRef(null);
  const titleId = useId();
  const textId = useId();
  useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  const items = menu.deleteItems || [];
  const listed = items.length > DELETE_LIST_MAX ? items.slice(0, DELETE_LIST_MAX - 1) : items;
  const more = items.length - listed.length;

  return (
    <div ref={closing} className="sec-confirm" role="alertdialog" aria-labelledby={titleId} aria-describedby={textId}>
      <div className="dc-head">
        <span className="dc-ic">
          <I name="trashAlt" strokeWidth={2} />
        </span>
        <span id={titleId} className="dc-title">
          Delete {menu.deleteTitle}?
        </span>
      </div>
      {/* Under the icon and the title, from the left edge (user 2026-12-21). */}
      <p id={textId} className="dc-text">
        The section
        {menu.deleteWhat && (
          <>
            {' '}
            and its <strong>{menu.deleteWhat}</strong>
          </>
        )}{' '}
        will be removed.
      </p>
      {listed.length > 0 && (
        <ul className="dc-list">
          {/* Keyed by place: names can repeat, and the list doesn't change while it's open. */}
          {listed.map((name, i) => (
            <li key={i}>
              <span className="dc-li-txt">{name}</span>
            </li>
          ))}
          {more > 0 && (
            <li className="dc-more">
              <span className="dc-li-txt">and {more} more</span>
            </li>
          )}
        </ul>
      )}
      <div className="dc-btns">
        <button ref={cancelRef} type="button" className="dc-cancel" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="dc-delete" onClick={onDelete}>
          <I name="trashAlt" strokeWidth={2} />
          Delete
        </button>
      </div>
      {onHide && (
        <div className="dc-hide">
          <I name="eyeoffAlt" strokeWidth={1.9} />
          <span>
            Just off your CV?{' '}
            <button type="button" onClick={onHide}>
              Hide it instead
            </button>
          </span>
        </div>
      )}
    </div>
  );
};

/**
 * The section menu (⋯): Rename section, Hide / Show section, Move up, Move down, Delete section.
 * Delete asks first (DeleteConfirm). Move up / down leave it open, so a section can go several
 * places. `menu`: { hidden, onToggleHidden, onMoveUp, onMoveDown, onDelete, deleteTitle, deleteWhat,
 * deleteItems }: `deleteWhat` what goes with the section ("3 entries", "text"; none = nothing),
 * `deleteItems` its entries' names. No onMoveUp / onMoveDown keys = a section that doesn't move
 * (the summary), null = can't go further.
 * `onRename`: the name can be changed (user 2026-12-17: in the menu, not a pencil by the name).
 */
const SectionMenu = ({ menu, onRename }) => {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const shut = () => {
      setOpen(false);
      setConfirming(false);
    };
    const onDown = (e) => {
      if (!wrapRef.current?.contains(e.target)) shut();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') shut();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    setConfirming(false);
  };
  const movable = 'onMoveUp' in menu;

  return (
    <div className="sec-menu-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`sec-ib sec-more${open ? ' on' : ''}`}
        aria-label="Section options"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          if (open) close();
          else setOpen(true);
        }}
      >
        <I name="more" strokeWidth={1.9} />
      </button>
      {open && confirming && (
        <DeleteConfirm
          menu={menu}
          onCancel={close}
          onDelete={() => {
            close();
            menu.onDelete();
          }}
          onHide={
            menu.hidden
              ? null
              : () => {
                  close();
                  menu.onToggleHidden();
                }
          }
        />
      )}
      {open && !confirming && (
        <div ref={closing} className="sec-menu" role="menu">
          {onRename && (
            <button
              type="button"
              role="menuitem"
              className="mi"
              onClick={() => {
                close();
                onRename();
              }}
            >
              <I name="pencilAlt" strokeWidth={1.9} />
              Rename section
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            className="mi"
            onClick={() => {
              close();
              menu.onToggleHidden();
            }}
          >
            <I name={menu.hidden ? 'eye' : 'eyeoff'} strokeWidth={1.9} />
            {menu.hidden ? 'Show section' : 'Hide section'}
          </button>
          {movable && (
            <>
              <button type="button" role="menuitem" className="mi" disabled={!menu.onMoveUp} onClick={() => menu.onMoveUp?.()}>
                <I name="arrowUp" strokeWidth={1.9} />
                Move up
              </button>
              <button type="button" role="menuitem" className="mi" disabled={!menu.onMoveDown} onClick={() => menu.onMoveDown?.()}>
                <I name="arrowDown" strokeWidth={1.9} />
                Move down
              </button>
            </>
          )}
          <span className="mi-sep" />
          <button type="button" role="menuitem" className="mi del" onClick={() => setConfirming(true)}>
            <I name="trash" strokeWidth={1.9} />
            Delete section
          </button>
        </div>
      )}
    </div>
  );
};

/**
 * One section card of the CV editor (2026-12-17 CandEditProfile design): the header opens and
 * closes it (the whole header, the arrow lights up), the body slides open and shut. A hidden
 * section is greyed with a dashed edge and a Show button; companies don't get it (on Save).
 * A `movable` one is dragged by its six dots (the SortableList in index.jsx), and the arrow keys
 * on them move it a place up or down (the menu's Move up / Move down). `overlay`: the lifted copy
 * that follows the pointer, its header only.
 */
const SectionShell = (props) => (props.movable && !props.overlay ? <MovableSection {...props} /> : <SectionCard {...props} />);

const MovableSection = (props) => {
  const sort = useSortableItem(props.sectionKey);
  return <SectionCard {...props} sort={sort} />;
};

const SectionCard = ({
  sectionKey,
  icon,
  title,
  meta,
  renamable,
  movable,
  hidden = false,
  menu,
  open,
  renaming: renamingProp,
  onToggleOpen,
  onStartRename,
  onRename,
  overlay = false,
  sort,
  children,
  className = '',
}) => {
  const inputRef = useRef(null);
  const [draft, setDraft] = useState(title);
  const folded = useContext(SectionsFoldedContext);
  const renaming = renamingProp && !overlay;
  const shown = open && !folded && !overlay;

  useEffect(() => {
    if (renaming) {
      setDraft(title);
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [renaming, title]);

  const commit = () => onRename(draft.trim());
  const cancel = () => onRename(null);
  const onGripKeyDown = (e) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    (e.key === 'ArrowUp' ? menu?.onMoveUp : menu?.onMoveDown)?.();
  };

  const classes = [
    'sec',
    shown && 'open',
    hidden && 'is-hidden',
    folded && 'is-folded',
    sort?.isPlaceholder && 'is-placeholder',
    overlay && 'is-lifted',
    className,
  ];

  return (
    <section
      ref={sort?.ref}
      style={sort?.style}
      className={classes.filter(Boolean).join(' ')}
      data-sid={sectionKey}
      aria-hidden={overlay || undefined}
    >
      <div className="sec-head">
        {movable ? (
          <button
            type="button"
            className="sec-grip"
            aria-label="Move section — up/down arrows"
            title="Drag to reorder"
            {...sort?.handle}
            onKeyDown={onGripKeyDown}
          >
            <Grip />
          </button>
        ) : (
          <span className="sec-grip-space" />
        )}

        {renaming ? (
          <div className="sec-rename">
            <span className="sec-ic">
              <SecIcon kind={icon} strokeWidth={1.9} />
            </span>
            <input
              ref={inputRef}
              className="title-input"
              aria-label="Section name"
              // The backend keeps 80 characters of a section's name (Candidate.sectionLayout).
              maxLength={80}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commit();
                } else if (e.key === 'Escape') {
                  cancel();
                }
              }}
              onBlur={cancel}
            />
            <button type="button" className="rn-save" aria-label="Save name" title="Save name" onMouseDown={(e) => e.preventDefault()} onClick={commit}>
              <I name="check" strokeWidth={2.6} />
            </button>
            <button type="button" className="rn-cancel" aria-label="Cancel rename" title="Cancel" onMouseDown={(e) => e.preventDefault()} onClick={cancel}>
              <I name="x" strokeWidth={2.2} />
            </button>
          </div>
        ) : (
          <>
            <button type="button" className="sec-toggle" aria-expanded={shown} onClick={onToggleOpen}>
              <span className="sec-ic">
                <SecIcon kind={icon} strokeWidth={1.9} />
              </span>
              <span className="sec-txt">
                <span className="sec-title">{title}</span>
                <span className="sec-meta">{hidden ? 'Hidden from CV' : meta}</span>
              </span>
            </button>
            <span className="sec-fill" />
            {hidden && menu && (
              <button type="button" className="sec-show" onClick={menu.onToggleHidden}>
                <I name="eye" strokeWidth={1.9} />
                Show
              </button>
            )}
            {menu && <SectionMenu menu={menu} onRename={renamable ? onStartRename : null} />}
            {/* Clicks on the arrow reach the header-wide toggle (.sec-toggle::before) under it. */}
            <span className="sec-chev" aria-hidden="true">
              <I name="chev" strokeWidth={1.9} />
            </span>
          </>
        )}
      </div>
      {/* Built the first time the card opens and kept, so it can slide shut (Collapse). Folded for
          a drag, it's only out of sight (styles.scss), so it opens again just as it was. */}
      {!overlay && (
        <Collapse open={open} keepMounted className="sec-collapse">
          <div className="sec-body">{children}</div>
        </Collapse>
      )}
    </section>
  );
};

export default SectionShell;
