import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import LiveList from 'components/ui/LiveList';
import { SortableList, useSortableItem } from 'components/ui/Sortable';
import Unfold from 'components/ui/Unfold';
import { catalogSkillName, skillSuggestions } from 'utils/skillMatch';
import { useCatalog } from 'utils/catalog';
import { LEVEL_NOTES } from 'utils/languages';
import useSlidingThumb from 'hooks/useSlidingThumb';
import SectionShell, { Grip } from './SectionShell';
import Segmented from './Segmented';
import Collapse from './Collapse';
import RichTextEditor from './RichTextEditor';
import TagEditor from './TagEditor';
import ComboField from './ComboField';
import Dropdown from './Dropdown';
import IconPicker from './IconPicker';
import ColorPicker from './ColorPicker';
import { I } from './icons';

const hasValue = (v) => (Array.isArray(v) ? v.length > 0 : !!(v && String(v).trim()));
const isEntryValid = (schema, entry) => schema.fields.every((fl) => !fl.required || hasValue(entry[fl.k]));
const isShown = (entry) => entry.visible !== false;

const skillKey = (name) => String(catalogSkillName(name) ?? name ?? '').trim().toLowerCase();

/** dismissedSkills without the ones that are now among the job's skills (adding one means it is a skill). */
const withoutTagged = (dismissed = [], tags = []) => {
  const tagged = new Set(tags.map(skillKey));
  return dismissed.filter((name) => !tagged.has(skillKey(name)));
};

/** Skills found in a job's description that aren't among its "Skills / tools" yet (none for other entries). */
const useSuggestions = (schema, entry) => {
  const suggestField = schema.fields.find((fl) => fl.suggestFrom);
  const text = suggestField ? entry[suggestField.suggestFrom] : '';
  const tags = suggestField ? entry[suggestField.k] : undefined;
  const catalog = useCatalog();
  return useMemo(
    () =>
      suggestField
        ? skillSuggestions({ description: text, tags: tags || [], dismissed: entry.dismissedSkills || [] })
        : { suggested: [], dismissed: [] },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- skillSuggestions reads the catalog
    [suggestField, text, tags, entry.dismissedSkills, catalog]
  );
};

// A summary's sub line ("Employer  ·  03/2022 – Present  ·  Belgrade") with light dots between.
const SubLine = ({ parts }) =>
  parts.map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <span className="dot"> · </span>}
      {part}
    </Fragment>
  ));
const subParts = (sm) => [sm.companyText, ...String(sm.sub || '').split('  ·  ')].filter(Boolean);

/**
 * Skills found in a job's description that aren't among its "Skills / tools" yet.
 * Adding one makes it a confirmed skill of the job. "Not a skill here" (e.g. Less
 * in "more-or-less") goes to the job's dismissedSkills, and the companies' search
 * stops reading that skill from this description; it can be suggested again.
 */
const SkillSuggestions = ({ suggested, dismissed, onAdd, onDismiss, onRestore }) => {
  if (!suggested.length && !dismissed.length) return null;
  return (
    <div className="skill-suggest">
      {suggested.length > 0 && (
        <>
          <div className="ss-head">
            <Icon name="Sparkles" size={14} />
            <span>
              <b>Found in your description.</b> Add them so companies find you by these skills.
            </span>
            {suggested.length > 1 && (
              <button type="button" className="ss-all" onClick={() => onAdd(suggested)}>
                Add all
              </button>
            )}
          </div>
          <div className="ss-list">
            {suggested.map((name) => (
              <span className="ss-chip" key={name}>
                <button type="button" className="ss-add" onClick={() => onAdd([name])} title={`Add ${name} to this job's skills`}>
                  <I name="plus" strokeWidth={2.4} />
                  {name}
                </button>
                <button
                  type="button"
                  className="ss-no"
                  onClick={() => onDismiss(name)}
                  aria-label={`${name} is not a skill here`}
                  title="Not a skill here"
                >
                  <I name="x" />
                </button>
              </span>
            ))}
          </div>
        </>
      )}
      {dismissed.length > 0 && (
        <div className="ss-dismissed">
          <span>Not skills here:</span>
          {dismissed.map((name) => (
            <button type="button" key={name} onClick={() => onRestore(name)} title="Suggest it again">
              {name}
              <Icon name="Undo2" size={12} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// Groups several long-text sub-fields (e.g. Projects' Short Description /
// Challenge / Solution / Impact) behind tabs instead of stacking them, so the
// form doesn't grow to 4x the height for fields that are rarely all long at
// once. Each tab still writes to its own entry key via `onChange`.
const TabbedTextGroup = ({ tabs, entry, activeKey, onTabChange, onChange }) => {
  const active = tabs.find((t) => t.k === activeKey) || tabs[0];
  const tabsRef = useSlidingThumb(active.k);
  return (
    <div className="tabbed-field">
      <div className="tf-tabs" ref={tabsRef}>
        {tabs.map((t) => (
          <button
            type="button"
            key={t.k}
            className={`tf-tab${t.k === active.k ? ' on' : ''}${hasValue(entry[t.k]) ? ' has-content' : ''}`}
            aria-pressed={t.k === active.k}
            onClick={() => onTabChange(t.k)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <ContentSwap id={active.k}>
        <RichTextEditor key={active.k} html={entry[active.k] || ''} placeholder={active.ph} onChange={(html) => onChange(active.k, html)} />
      </ContentSwap>
    </div>
  );
};

/**
 * An entry's form, from the moment it opens: its fields, then Cancel (the entry as it was when
 * the form opened; a new one goes away) and Done (only once every required field is filled in).
 * `attempted`: Done was pressed with a required field empty.
 */
const EntryEditor = ({ schema, entry, attempted, compact = false, onUpdateEntry, onDone, onCancel }) => {
  const firstFieldRef = useRef(null);
  // The entry as the form found it, for Cancel.
  const [snapshot] = useState(() => structuredClone(entry));
  const [activeTabByField, setActiveTabByField] = useState({});
  const isValid = isEntryValid(schema, entry);

  useEffect(() => {
    // Not scrolled to: the form is still shut; it comes into view once it has slid open.
    firstFieldRef.current?.focus({ preventScroll: true });
  }, []);

  const suggestField = schema.fields.find((fl) => fl.suggestFrom);
  const { suggested, dismissed } = useSuggestions(schema, entry);
  const addSkills = (names) =>
    onUpdateEntry(entry.id, (en) => {
      const have = new Set((en[suggestField.k] || []).map(skillKey));
      en[suggestField.k] = [...(en[suggestField.k] || []), ...names.filter((name) => !have.has(skillKey(name)))];
      en.dismissedSkills = withoutTagged(en.dismissedSkills, en[suggestField.k]);
    });
  const dismissSkill = (name) =>
    onUpdateEntry(entry.id, (en) => {
      en.dismissedSkills = [...(en.dismissedSkills || []), name];
    });
  const restoreSkill = (name) =>
    onUpdateEntry(entry.id, (en) => {
      en.dismissedSkills = (en.dismissedSkills || []).filter((d) => skillKey(d) !== skillKey(name));
    });

  return (
    <div className={`ee-form${compact ? ' compact' : ''}`}>
      <div className="fgrid">
        {schema.fields.map((fl, fi) => {
          const opts = typeof fl.opts === 'function' ? fl.opts(entry) : fl.opts;
          const isMissing = attempted && fl.required && !hasValue(entry[fl.k]);
          const isDisabled = !!fl.disabledWhen?.(entry);
          const applyChange = (k, value) =>
            onUpdateEntry(entry.id, (en) => {
              en[k] = value;
              fl.resets?.forEach((rk) => {
                en[rk] = '';
              });
              if (fl.autoFill) Object.assign(en, fl.autoFill(value, en));
            });
          return (
            <div className={`field${fl.full || compact ? ' full' : ''}${isMissing ? ' invalid' : ''}`} key={fl.k}>
              {fl.t !== 'checkbox' && fl.t !== 'tabs' && (
                <label>
                  {fl.label}
                  {fl.required && <span className="req"> *</span>}
                </label>
              )}
              {fl.t === 'textarea' && (
                <RichTextEditor html={entry[fl.k] || ''} placeholder={fl.ph} onChange={(html) => applyChange(fl.k, html)} />
              )}
              {fl.t === 'select' && (
                <Dropdown
                  ref={fi === 0 ? firstFieldRef : undefined}
                  value={entry[fl.k] || ''}
                  options={opts}
                  placeholder={fl.ph || 'Select…'}
                  disabledPlaceholder="Select industry first"
                  onChange={(v) => applyChange(fl.k, v)}
                />
              )}
              {fl.t === 'combobox' && (
                <ComboField
                  inputRef={fi === 0 ? firstFieldRef : undefined}
                  value={entry[fl.k] || ''}
                  options={opts || []}
                  placeholder={fl.ph}
                  onChange={(text) => applyChange(fl.k, text)}
                />
              )}
              {fl.t === 'checkbox' && (
                <label className={`field-checkbox${!fl.full ? ' align-input' : ''}`}>
                  <input type="checkbox" checked={!!entry[fl.k]} onChange={(e) => applyChange(fl.k, e.target.checked)} />
                  {fl.label}
                </label>
              )}
              {fl.t === 'tags' && (
                <TagEditor
                  tags={entry[fl.k]}
                  onChange={(tags) =>
                    fl.suggestFrom
                      ? onUpdateEntry(entry.id, (en) => {
                          en[fl.k] = tags;
                          en.dismissedSkills = withoutTagged(en.dismissedSkills, tags);
                        })
                      : applyChange(fl.k, tags)
                  }
                />
              )}
              {fl.t === 'tags' && fl.suggestFrom && (
                <SkillSuggestions
                  suggested={suggested}
                  dismissed={dismissed}
                  onAdd={addSkills}
                  onDismiss={dismissSkill}
                  onRestore={restoreSkill}
                />
              )}
              {fl.t === 'link' && (
                <div className="input-icon">
                  <span className="ii">
                    <I name="link" />
                  </span>
                  <input
                    ref={fi === 0 ? firstFieldRef : undefined}
                    type="url"
                    placeholder={fl.ph || ''}
                    value={entry[fl.k] || ''}
                    onChange={(e) => applyChange(fl.k, e.target.value)}
                  />
                </div>
              )}
              {fl.t === 'number' && (
                <input
                  ref={fi === 0 ? firstFieldRef : undefined}
                  type="number"
                  placeholder={fl.ph || ''}
                  value={entry[fl.k] ?? ''}
                  onChange={(e) => applyChange(fl.k, e.target.value)}
                />
              )}
              {fl.t === 'text' && (
                <input
                  ref={fi === 0 ? firstFieldRef : undefined}
                  type="text"
                  placeholder={fl.ph || ''}
                  value={fl.readOnly ? entry[fl.k] || '' : isDisabled ? '' : entry[fl.k] || ''}
                  disabled={isDisabled || fl.readOnly}
                  onChange={(e) => applyChange(fl.k, e.target.value)}
                />
              )}
              {fl.t === 'color' && (
                <ColorPicker value={entry[fl.k] || ''} options={fl.opts} ariaLabel={fl.label} onChange={(v) => applyChange(fl.k, v)} />
              )}
              {fl.t === 'icon' && (
                <IconPicker value={entry[fl.k] || ''} options={fl.opts} ariaLabel={fl.label} onChange={(v) => applyChange(fl.k, v)} />
              )}
              {fl.t === 'tabs' && (
                <TabbedTextGroup
                  tabs={fl.tabs}
                  entry={entry}
                  activeKey={activeTabByField[fl.k] || fl.tabs[0].k}
                  onTabChange={(k) => setActiveTabByField((prev) => ({ ...prev, [fl.k]: k }))}
                  onChange={(k, html) => applyChange(k, html)}
                />
              )}
              {isMissing && <p className="field-hint error">This field is required</p>}
            </div>
          );
        })}
      </div>
      {attempted && !isValid && <p className="field-hint error form-error">Fill in all required fields to save</p>}
      <div className="form-foot">
        <button type="button" className="ed-btn ed-cancel" onClick={() => onCancel(snapshot)}>
          Cancel
        </button>
        <button type="button" className="ed-btn ed-done" onClick={onDone}>
          <I name="check" strokeWidth={2.6} />
          Done
        </button>
      </div>
    </div>
  );
};

/** Done only once the required fields are filled in; `attempted` shows which are missing. */
const useEntryClose = (schema, entry, onClose, onCancelEntry) => {
  const [attempted, setAttempted] = useState(false);
  return {
    attempted,
    requestDone: () => {
      if (isEntryValid(schema, entry)) {
        setAttempted(false);
        onClose();
      } else setAttempted(true);
    },
    cancel: (snapshot) => {
      setAttempted(false);
      onCancelEntry(entry.id, snapshot);
    },
  };
};

/** Once a form has slid open, the page scrolls as little as it takes to show the whole card. */
const reveal = (el) => el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });

const EntryActions = ({ entry, editing, size, label, onToggleVisible, onEdit, onDeleteEntry }) => (
  <div className={`ee-acts${size === 'sm' ? ' sm' : ''}`}>
    <button
      type="button"
      className={`ee-ib${isShown(entry) ? '' : ' is-hidden'}`}
      aria-label={label ? `${isShown(entry) ? 'Hide' : 'Show'} ${label}` : isShown(entry) ? 'Hide from CV' : 'Show on CV'}
      title={isShown(entry) ? 'Hide from CV' : 'Show on CV'}
      onClick={() => onToggleVisible(entry.id)}
    >
      <I name={isShown(entry) ? 'eye' : 'eyeoff'} strokeWidth={1.9} />
    </button>
    {onEdit && (
      <button type="button" className={`ee-ib${editing ? ' on' : ''}`} aria-label={`Edit${label ? ` ${label}` : ''}`} title="Edit" onClick={onEdit}>
        <I name="pencilAlt" strokeWidth={1.9} />
      </button>
    )}
    <button type="button" className="ee-ib del" aria-label={`Delete${label ? ` ${label}` : ''}`} title="Delete" onClick={() => onDeleteEntry(entry)}>
      <I name="trashAlt" strokeWidth={1.9} />
    </button>
  </div>
);

/**
 * An entry in a SortableList (rows, skill cards, interest chips): `Item` with `sort`, what it
 * needs to be dragged. An open form doesn't stop it: while one is dragged, the forms fold.
 */
const SortableEntry = ({ Item, ...props }) => {
  const sort = useSortableItem(props.entry.id);
  return <Item {...props} sort={sort} />;
};

/** An entry's classes: hidden, being edited, the empty place while held, the lifted copy. */
const entryClass = (base, entry, editing, sort, overlay) =>
  [base, !isShown(entry) && 'hidden-item', editing && 'editing', sort?.isPlaceholder && 'is-placeholder', overlay && 'is-lifted']
    .filter(Boolean)
    .join(' ');

/** Its element's ref for the card's own use (`own`) and for the drag (`sort.ref`). */
const useCardRef = (sort) => {
  const own = useRef(null);
  const sortRef = sort?.ref;
  const ref = useCallback(
    (el) => {
      own.current = el;
      sortRef?.(el);
    },
    [sortRef],
  );
  return [own, ref];
};

/** An entry as a row: grip, title and its line, (a language's level), eye / edit / delete; the form under it. */
const EntryRow = ({ schema, entry, editing, levelPill, onEdit, onClose, onCancelEntry, onUpdateEntry, onToggleVisible, onDeleteEntry, onGripKeyDown, sort, overlay = false }) => {
  const sm = schema.summary(entry);
  const { attempted, requestDone, cancel } = useEntryClose(schema, entry, onClose, onCancelEntry);
  const { suggested } = useSuggestions(schema, entry);
  // A language: its note (the level's, as on the CV) under the name, the level in a pill.
  const parts = levelPill ? [entry.note || LEVEL_NOTES[entry.level]].filter(Boolean) : subParts(sm);
  const toggle = () => (editing ? requestDone() : onEdit());
  const [cardRef, ref] = useCardRef(sort);

  return (
    <li ref={ref} style={sort?.style} className={entryClass('ee-card', entry, editing, sort, overlay)} data-id={entry.id} aria-hidden={overlay || undefined}>
      <div className="ee-row">
        <button type="button" className="ee-grip" aria-label="Reorder — up/down arrows" {...sort?.handle} onKeyDown={onGripKeyDown}>
          <Grip />
        </button>
        <button type="button" className="ee-main" onClick={toggle}>
          <span className="ee-title">
            {sm.icon && (
              <span className="ee-icon" style={sm.iconColor ? { color: sm.iconColor } : undefined}>
                <Icon name={sm.icon} size={15} />
              </span>
            )}
            {sm.title}
          </span>
          {parts.length > 0 && (
            <span className="ee-sub">
              <SubLine parts={parts} />
            </span>
          )}
          {suggested.length > 0 && (
            // Slides away while the form is open (it lists them), back when it shuts.
            <span className={`ee-suggest-slide${editing ? '' : ' is-open'}`}>
              <span className="ee-suggest-clip">
                <span className="ee-suggest">
                  <I name="sparkle" strokeWidth={2} />
                  {suggested.length} {suggested.length === 1 ? 'skill' : 'skills'} found in the description
                </span>
              </span>
            </span>
          )}
        </button>
        {levelPill && entry.level && <span className="ee-pill">{entry.level}</span>}
        <EntryActions entry={entry} editing={editing} onToggleVisible={onToggleVisible} onEdit={toggle} onDeleteEntry={onDeleteEntry} />
      </div>
      <Collapse open={editing} onOpened={() => reveal(cardRef.current)}>
        <EntryEditor schema={schema} entry={entry} attempted={attempted} onUpdateEntry={onUpdateEntry} onDone={requestDone} onCancel={cancel} />
      </Collapse>
    </li>
  );
};

/** A skill as a small card (two columns); its name opens a form inside the card. */
const SkillCard = ({ schema, entry, editing, onEdit, onClose, onCancelEntry, onUpdateEntry, onToggleVisible, onDeleteEntry, onGripKeyDown, sort, overlay = false }) => {
  const sm = schema.summary(entry);
  const { attempted, requestDone, cancel } = useEntryClose(schema, entry, onClose, onCancelEntry);
  const toggle = () => (editing ? requestDone() : onEdit());
  const [cardRef, ref] = useCardRef(sort);
  return (
    <li ref={ref} style={sort?.style} className={entryClass('sk-card', entry, editing, sort, overlay)} data-id={entry.id} aria-hidden={overlay || undefined}>
      <div className="sk-row">
        <button type="button" className="ee-grip" aria-label="Reorder — up/down arrows" {...sort?.handle} onKeyDown={onGripKeyDown}>
          <Grip />
        </button>
        <button type="button" className="sk-name" onClick={toggle} title={sm.title}>
          {sm.title}
        </button>
        <EntryActions entry={entry} editing={editing} size="sm" label={sm.title} onToggleVisible={onToggleVisible} onEdit={toggle} onDeleteEntry={onDeleteEntry} />
      </div>
      <Collapse open={editing} onOpened={() => reveal(cardRef.current)}>
        <EntryEditor compact schema={schema} entry={entry} attempted={attempted} onUpdateEntry={onUpdateEntry} onDone={requestDone} onCancel={cancel} />
      </Collapse>
    </li>
  );
};

/** An interest as a chip: its icon in its colour and its name (opens the form under the chips), eye, remove. */
const InterestChip = ({ schema, entry, editing, onEdit, onToggleVisible, onDeleteEntry, onGripKeyDown, sort, overlay = false }) => {
  const sm = schema.summary(entry);
  return (
    <li ref={sort?.ref} style={sort?.style} className={entryClass('in-chip', entry, editing, sort, overlay)} data-id={entry.id} aria-hidden={overlay || undefined}>
      {/* Dragged by its name (a click without moving opens it); the up / down arrows move it, as an entry's grip does. */}
      <button type="button" className="in-main" {...sort?.handle} onClick={onEdit} onKeyDown={onGripKeyDown} title="Edit">
        {sm.icon && (
          <span className="in-icon" style={sm.iconColor ? { color: sm.iconColor } : undefined}>
            <Icon name={sm.icon} size={15} />
          </span>
        )}
        {sm.title}
      </button>
      <button
        type="button"
        className={`ee-ib xs${isShown(entry) ? '' : ' is-hidden'}`}
        aria-label={`${isShown(entry) ? 'Hide' : 'Show'} ${sm.title}`}
        title={isShown(entry) ? 'Hide from CV' : 'Show on CV'}
        onClick={() => onToggleVisible(entry.id)}
      >
        <I name={isShown(entry) ? 'eye' : 'eyeoff'} strokeWidth={1.9} />
      </button>
      <button type="button" className="ee-ib xs del" aria-label={`Remove ${sm.title}`} title="Remove" onClick={() => onDeleteEntry(entry)}>
        <I name="x" strokeWidth={2} />
      </button>
    </li>
  );
};

/**
 * A form in its own gold-edged box: a new entry ("New entry"), or the interest being edited
 * ("Edit “Hiking”"). It slides open when it turns up. Cancel slides it shut first, then puts the
 * entry back; so does Done with `exitOnDone`. Otherwise Done hands over at once: a new entry
 * becomes a row with its form still open, which then slides shut. `onExit`: it starts leaving.
 */
const EntryBox = ({ heading, icon, schema, entry, exitOnDone = false, onDone, onExit, onCancelEntry, onUpdateEntry }) => {
  // What to do once the box has slid shut: { done } or { snapshot } (Cancel).
  const [leaving, setLeaving] = useState(null);
  const leave = (action) => {
    onExit?.();
    setLeaving(action);
  };
  const { attempted, requestDone, cancel } = useEntryClose(
    schema,
    entry,
    () => (exitOnDone ? leave({ done: true }) : onDone()),
    (_id, snapshot) => leave({ snapshot })
  );
  return (
    <Collapse appear open={!leaving} onClosed={() => (leaving?.done ? onDone() : onCancelEntry(entry.id, leaving?.snapshot))}>
      <div className="ee-box">
        <div className="eb-head">
          <I name={icon} strokeWidth={2.2} />
          {heading}
        </div>
        <EntryEditor schema={schema} entry={entry} attempted={attempted} onUpdateEntry={onUpdateEntry} onDone={requestDone} onCancel={cancel} />
      </div>
    </Collapse>
  );
};

const NOUNS = { skill: ['skill', 'skills'], lang: ['language', 'languages'], interests: ['interest', 'interests'] };
// Entries as rows, as skill cards in two columns, or as interest chips.
const ITEMS = { rows: EntryRow, grid: SkillCard, chips: InterestChip };
const LIST_CLASS = { rows: '', grid: ' is-grid', chips: ' is-chips' };
// How a custom section's entries are shown.
const DISPLAY_AS = [{ value: 'list', label: 'Standard' }, { value: 'skill', label: 'Skills' }];

const ListSection = ({
  sec,
  schema,
  open,
  renaming,
  menu,
  editingId,
  freshEntryId,
  setEditingId,
  onFreshDone,
  onToggleOpen,
  onStartRename,
  onRenameCommit,
  onSetKind,
  onAddEntry,
  onUpdateEntry,
  onCancelEntry,
  onToggleVisible,
  onDeleteEntry,
  onReorderEntries,
  onMoveEntry,
  overlay = false,
}) => {
  // The new entry whose box is sliding shut: "Add …" slides back in meanwhile.
  const [leavingFreshId, setLeavingFreshId] = useState(null);
  // An entry is being dragged: an open form folds to its row, as the sections do (user,
  // 2026-12-21), and opens again just as it was once the entry has settled.
  const [entriesFolded, setEntriesFolded] = useState(false);

  const layout = sec.kind === 'skill' ? 'grid' : sec.schema === 'interests' ? 'chips' : 'rows';
  const [one, many] = NOUNS[sec.kind] || NOUNS[sec.schema] || ['entry', 'entries'];
  // The entry just added, while its form is open: shown in the "New …" box under the list.
  const fresh = sec.entries.find((e) => e.id === freshEntryId && e.id === editingId) || null;
  const listed = fresh ? sec.entries.filter((e) => e !== fresh) : sec.entries;
  const n = sec.entries.length;
  const hiddenN = sec.entries.filter((e) => !isShown(e)).length;
  const meta = n ? `${n} ${n === 1 ? one : many} · ${hiddenN ? `${hiddenN} hidden` : 'all visible'}` : `No ${many} yet`;
  // The delete popup names what goes with the section (SectionShell's DeleteConfirm).
  const sectionMenu = menu && {
    ...menu,
    deleteWhat: n ? `${n} ${n === 1 ? one : many}` : null,
    deleteItems: sec.entries.map((e) => (schema.summary(e).title || schema.noun || '').replace(/<[^>]+>/g, '')),
  };

  const Item = ITEMS[layout];
  const itemProps = (entry) => ({
    schema,
    entry,
    editing: editingId === entry.id,
    // A chip only opens its form; Done and Cancel close it.
    onEdit: layout === 'chips' ? () => setEditingId(entry.id) : () => setEditingId(editingId === entry.id ? null : entry.id),
    onClose: () => setEditingId(null),
    onCancelEntry,
    onUpdateEntry,
    onToggleVisible,
    onDeleteEntry,
    ...(sec.kind === 'lang' && { levelPill: true }),
    onGripKeyDown: (e) => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      onMoveEntry(entry.id, e.key === 'ArrowDown' ? 1 : -1);
    },
  });
  const entryNamed = (id) => {
    const entry = listed.find((e) => e.id === id);
    return entry && (schema.summary(entry).title || schema.noun || '').replace(/<[^>]+>/g, '');
  };
  // The lifted copy that follows the pointer.
  const liftedEntry = (id) => {
    const entry = listed.find((e) => e.id === id);
    return entry ? <Item {...itemProps(entry)} editing={false} overlay /> : null;
  };
  const editingInterest = layout === 'chips' ? listed.find((e) => e.id === editingId) : null;

  const entries = (
    <>
      <Unfold when={listed.length === 0 && !fresh}>
      {listed.length > 0 && (
        <SortableList
          ids={listed.map((e) => e.id)}
          layout={layout === 'rows' ? 'list' : 'grid'}
          onMove={onReorderEntries}
          renderOverlay={liftedEntry}
          overlayAs="ul"
          overlayClassName="sort-lift"
          labelOf={entryNamed}
          keepInPlace
          onDragStart={() => setEntriesFolded(true)}
          onDropped={() => setEntriesFolded(false)}
        >
          {/* A new entry's box gives way to its row at once, in the same place (EntryBox); a chip comes after it. */}
          <LiveList
            as="ul"
            set={layout === 'chips' ? null : fresh?.id}
            className={`entries${LIST_CLASS[layout]}${entriesFolded ? ' is-folded' : ''}`}
          >
            {listed.map((entry) => (
              <SortableEntry key={entry.id} Item={Item} {...itemProps(entry)} />
            ))}
          </LiveList>
        </SortableList>
      )}
      </Unfold>
      {editingInterest && (
        <EntryBox
          key={editingInterest.id}
          heading={`Edit “${schema.summary(editingInterest).title}”`}
          icon="pencilAlt"
          schema={schema}
          entry={editingInterest}
          exitOnDone
          onDone={() => setEditingId(null)}
          onCancelEntry={onCancelEntry}
          onUpdateEntry={onUpdateEntry}
        />
      )}

      {fresh && (
        <EntryBox
          key={fresh.id}
          heading={`New ${one}`}
          icon="plus"
          schema={schema}
          entry={fresh}
          // An interest turns into a chip, so its box slides shut first; the rest become a row.
          exitOnDone={layout === 'chips'}
          onDone={layout === 'chips' ? () => setEditingId(null) : () => onFreshDone(fresh.id)}
          onExit={() => setLeavingFreshId(fresh.id)}
          onCancelEntry={onCancelEntry}
          onUpdateEntry={onUpdateEntry}
        />
      )}
      <Collapse open={!fresh || leavingFreshId === fresh.id}>
        <button type="button" className="add-entry" onClick={onAddEntry}>
          <I name="plus" strokeWidth={2.4} />
          Add {one}
        </button>
      </Collapse>
    </>
  );

  return (
    <SectionShell
      sectionKey={sec.id}
      icon={sec.icon}
      title={sec.title}
      meta={meta}
      renamable
      movable
      hidden={!!sec.hidden}
      menu={sectionMenu}
      open={open}
      renaming={renaming}
      onToggleOpen={onToggleOpen}
      onStartRename={onStartRename}
      onRename={onRenameCommit}
      overlay={overlay}
    >
      {sec.type === 'custom' && (
        <div className="display-as">
          <span className="da-label">Display as</span>
          <Segmented aria-label="Display as" options={DISPLAY_AS} value={sec.kind === 'skill' ? 'skill' : 'list'} onChange={onSetKind} />
        </div>
      )}

      {sec.type === 'custom' ? <ContentSwap id={sec.kind} className="sec-swap">{entries}</ContentSwap> : entries}
    </SectionShell>
  );
};

export default ListSection;
