import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import LiveList from 'components/ui/LiveList';
import Skeleton, { Bone, BoneLines, BoneValue } from 'components/ui/Skeleton';
import TextareaField from 'components/ui/TextareaField';
import { relativeTime } from 'utils/formatDate';
import { formatNumber } from 'utils/numbers';
import {
  AREAS_BY_BOARD,
  AREA_BY_VALUE,
  CLOSED_STATUSES,
  MAX_LENGTH,
  MIN_LENGTH,
  STATUSES,
  createSuggestion,
  deleteSuggestion,
  errorMessage,
  listSuggestions,
  updateSuggestion,
  voteSuggestion,
} from './suggestionsApi';
import styles from './styles/suggestions.module.scss';
import shell from 'styles/pageShell.module.scss';

// "Your suggestions" in the profile menu: companies post ideas for the app,
// anonymously, and vote on each other's (one vote per company). The Talentmon
// team answers from the admin panel with a status and an optional reply.
// Candidates have a board of their own with the same page (user, 2026-12-22):
// `board="CANDIDATE"` gives their areas and words; the backend keeps the two apart.

// What differs between the two boards' pages.
const BOARD_COPY = {
  COMPANY: {
    lead: <>Tell us what would make Talentmon work better for <em>your</em> hiring.</>,
    text: 'Every company can read the ideas posted here and vote on them. The ones most companies need move up our list, and our team marks each one as planned, in progress or shipped.',
    anonymous: 'Other companies never see who wrote a suggestion.',
    oneVote: 'One company, one vote',
    composerSub: 'What would make Talentmon work better for your hiring?',
    placeholder: 'e.g. Let me save a search and get a notification when a new candidate matches it.',
    postedAnon: 'Posted anonymously. Other companies won’t see who wrote it.',
    yoursTitle: "Only your company sees this — other companies don't know who wrote it",
  },
  CANDIDATE: {
    lead: <>Tell us what would make Talentmon work better for <em>your</em> job search.</>,
    text: 'Every candidate can read the ideas posted here and vote on them. The ones most candidates need move up our list, and our team marks each one as planned, in progress or shipped.',
    anonymous: 'Other candidates never see who wrote a suggestion.',
    oneVote: 'One person, one vote',
    composerSub: 'What would make Talentmon work better for your job search?',
    placeholder: 'e.g. Remind me to update my CV when it hasn’t changed for a few months.',
    postedAnon: 'Posted anonymously. Other candidates won’t see who wrote it.',
    yoursTitle: "Only you see this — other candidates don't know who wrote it",
  },
};

const VIEWS = [
  { id: 'all', label: 'All ideas', icon: 'Lightbulb', match: () => true },
  { id: 'open', label: 'Open', icon: 'Hourglass', match: (s) => s.status === 'NEW' || s.status === 'UNDER_REVIEW' },
  { id: 'planned', label: 'Planned', icon: 'CalendarCheck', match: (s) => s.status === 'PLANNED' },
  { id: 'progress', label: 'In progress', icon: 'Hammer', match: (s) => s.status === 'IN_PROGRESS' },
  { id: 'shipped', label: 'Shipped', icon: 'Rocket', match: (s) => s.status === 'SHIPPED' },
];

// The list's two switches; the widths are the design's, the white thumb slides between them.
const SHOWS = [
  { id: 'all', label: 'All', width: 54 },
  { id: 'mine', label: 'Yours', width: 90 },
];
const SORTS = [
  { id: 'top', label: 'Top', width: 58 },
  { id: 'new', label: 'Newest', width: 82 },
];

const score = (s) => s.likes - s.dislikes;
const byNewest = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);
const byTop = (a, b) => score(b) - score(a) || b.likes - a.likes || byNewest(a, b);

// ----- Building blocks -----

// One icon per area, used by the chips, the Areas list and the suggestion rows.
const AREA_PATHS = {
  SEARCH: <><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4-4" /></>,
  BOOKMARKS: <path d="M6 4h12v17l-6-4-6 4z" />,
  PURCHASED: <><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,
  CREDITS: (
    <>
      <circle cx="9.5" cy="14.5" r="6.5" />
      <circle cx="9.5" cy="14.5" r="2.6" />
      <path d="M8.1 8.1A6.5 6.5 0 1 1 15.9 15.9" />
    </>
  ),
  TEAM: <><circle cx="9" cy="9" r="3.5" /><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" /><path d="M16 5.5a3.5 3.5 0 0 1 0 7M21 20c0-2.6-1.6-4.5-4-5.2" /></>,
  PROFILE: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M9 7h2M13 7h2M9 11h2M13 11h2M10 21v-4h4v4" /></>,
  OTHER: <><circle cx="6" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="18" cy="12" r="1.6" /></>,
  // The candidate board's areas
  MY_CV: <><path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></>,
  COMPANIES: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M9 7h2M13 7h2M9 11h2M13 11h2M10 21v-4h4v4" /></>,
  MY_RATINGS: <path d="M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9z" />,
  PRIVACY: <><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z" /><path d="M9.5 12l2 2 3.5-4" /></>,
  NOTIFICATIONS: <><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></>,
};

const AreaIcon = ({ area, size = 14, strokeWidth = 2 }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    {AREA_PATHS[area] || AREA_PATHS.OTHER}
  </svg>
);

// `allowDeselect`: clicking the picked chip again clears it (the composer
// starts with no area picked; an edit always keeps one).
const AreaPicker = ({ areas, value, onChange, disabled, allowDeselect = false }) => (
  <div className={styles.areaPicker}>
    {areas.map((area) => {
      const on = value === area.value;
      return (
        <button
          key={area.value}
          type="button"
          aria-pressed={on}
          disabled={disabled}
          className={styles.areaChip}
          onClick={() => onChange(on && allowDeselect ? null : area.value)}
        >
          <AreaIcon area={area.value} />
          {area.label}
        </button>
      );
    })}
  </div>
);

// The idea cards' own icons, from the design.
const THUMB = <><path d="M7 10v11" /><path d="M7 10l4-7a2.4 2.4 0 0 1 2.4 2.9L12.7 9H18a2.2 2.2 0 0 1 2.2 2.7l-1.6 7A2.8 2.8 0 0 1 15.9 21H5a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 5 10z" /></>;
const GLYPHS = {
  idea: <><path d="M9 18h6" /><path d="M10 21h4" /><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2V16h5v-.2c.1-.8.5-1.5 1.1-2A6 6 0 0 0 12 3z" /></>,
  up: THUMB,
  down: <g transform="rotate(180 12 12)">{THUMB}</g>,
  person: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></>,
  edit: <path d="M4 20h4L19 9l-4-4L4 16z" />,
  trash: <><path d="M4 7h16" /><path d="M10 11v6M14 11v6" /><path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" /><path d="M9 7V4h6v3" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
};

const Glyph = ({ name, size = 15, strokeWidth = 2 }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    {GLYPHS[name]}
  </svg>
);

// "All | Yours" and "Top | Newest": the white thumb slides to the picked one.
const Segment = ({ label, options, value, onChange, counts = {} }) => {
  const index = Math.max(0, options.findIndex((o) => o.id === value));
  const left = options.slice(0, index).reduce((sum, o) => sum + o.width, 0);
  return (
    <div className={styles.segment} role="group" aria-label={label}>
      <span
        aria-hidden="true"
        className={styles.segmentThumb}
        style={{ width: options[index].width, transform: `translateX(${left}px)` }}
      />
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={o.id === value} style={{ width: o.width }} onClick={() => onChange(o.id)}>
          {o.label}
          {counts[o.id] !== undefined && <span className={styles.segmentCount}>{formatNumber(counts[o.id])}</span>}
        </button>
      ))}
    </div>
  );
};

const StatusBadge = ({ status }) => {
  const meta = STATUSES[status] || STATUSES.NEW;
  return <span className={`${styles.status} ${styles[meta.tone]}`}>{meta.label}</span>;
};

// Status legend in the side column: the five steps an idea moves through,
// joined by a line, then "or" and Declined.
const svgProps = { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' };
const LEGEND_ICONS = {
  NEW: (
    <svg {...svgProps} strokeWidth="2.1"><path d="M4 13l2.5-7h11L20 13v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" /><path d="M4 13h4l1.5 2h5L16 13h4" /></svg>
  ),
  UNDER_REVIEW: (
    <svg {...svgProps} strokeWidth="2.2"><circle cx="11" cy="11" r="6" /><path d="M20 20l-4.5-4.5" /></svg>
  ),
  PLANNED: (
    <svg {...svgProps} strokeWidth="2.1"><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></svg>
  ),
  IN_PROGRESS: (
    <svg {...svgProps} strokeWidth="2.2"><path d="M20 12a8 8 0 1 1-3-6.2" /><path d="M20 4v4.5h-4.5" /></svg>
  ),
  SHIPPED: (
    <svg {...svgProps} strokeWidth="2.6"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
  ),
  DECLINED: (
    <svg {...svgProps} width={14} height={14} strokeWidth="2.6"><path d="M6 6l12 12M18 6L6 18" /></svg>
  ),
};
const LEGEND_FLOW = ['NEW', 'UNDER_REVIEW', 'PLANNED', 'IN_PROGRESS', 'SHIPPED'];

const LegendStep = ({ status, as: Tag = 'li' }) => {
  const meta = STATUSES[status];
  return (
    <Tag className={`${styles.legendStep} ${styles[`lg${meta.tone.slice(2)}`]}`}>
      <span className={styles.legendDot} aria-hidden="true">{LEGEND_ICONS[status]}</span>
      <div className={styles.legendText}>
        <p className={styles.legendName}>{meta.label}</p>
        <p className={styles.legendDesc}>{meta.text}</p>
      </div>
    </Tag>
  );
};

const StatusLegend = () => (
  <section className={`${styles.sideCard} ${styles.legend}`} aria-labelledby="legend-title">
    <h2 id="legend-title" className={styles.legendTitle}>
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="8.5" /><path d="M12 11v5" /><path d="M12 8h.01" />
      </svg>
      What each status means
    </h2>
    <p className={styles.legendSub}>How an idea moves from your post to the product.</p>
    <ol className={styles.legendFlow}>
      {LEGEND_FLOW.map((status) => <LegendStep key={status} status={status} />)}
    </ol>
    <div role="separator" aria-hidden="true" className={styles.legendOr}>
      <span />
      or
      <span />
    </div>
    <LegendStep status="DECLINED" as="div" />
  </section>
);

const VoteButtons = ({ suggestion, busy, onVote }) => {
  const closed = CLOSED_STATUSES.includes(suggestion.status);
  const locked = suggestion.mine || closed;
  const why = suggestion.mine ? "You can't vote on your own suggestion" : closed ? 'Voting is closed' : null;
  const button = (value, glyph, count, label) => {
    const on = suggestion.myVote === value;
    return (
      <button
        type="button"
        className={`${styles.vote} ${value > 0 ? styles.voteUp : styles.voteDown} ${locked ? styles.voteLocked : ''}`}
        disabled={locked || busy}
        aria-pressed={on}
        aria-label={`${label} (${formatNumber(count)})`}
        title={why || (on ? 'Take your vote back' : label)}
        onClick={() => onVote(suggestion, on ? 0 : value)}
      >
        <Glyph name={glyph} size={17} strokeWidth={1.9} />
        {formatNumber(count)}
      </button>
    );
  };
  return (
    <>
      {button(1, 'up', suggestion.likes, 'I need this too')}
      {button(-1, 'down', suggestion.dislikes, "I don't need this")}
    </>
  );
};

const SuggestionCard = ({ suggestion, areas, yoursTitle, highlighted, voting, onVote, onSaved, onDeleted }) => {
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [text, setText] = useState(suggestion.text);
  const [area, setArea] = useState(suggestion.area);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const editRef = useRef(null);
  const areaLabel = (AREA_BY_VALUE[suggestion.area] || AREA_BY_VALUE.OTHER).label;
  const tooShort = text.trim().length < MIN_LENGTH;
  const canSave = !busy && !tooShort && text.length <= MAX_LENGTH;

  // Edit opens with the cursor after the last word, not before the first (user, 2026-12-24).
  useEffect(() => {
    const field = editRef.current;
    if (!editing || !field) return;
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
  }, [editing]);

  const startEdit = () => {
    setText(suggestion.text);
    setArea(suggestion.area);
    setError('');
    setConfirmDelete(false);
    setEditing(true);
  };

  const save = async () => {
    if (!canSave) return;
    setBusy(true);
    setError('');
    try {
      onSaved(await updateSuggestion(suggestion.id, { text: text.trim(), area }));
      setEditing(false);
    } catch (err) {
      setError(errorMessage(err, 'Could not save your changes — please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const cancelEdit = () => {
    setEditing(false);
    setError('');
  };

  const onEditKey = (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); save(); }
    if (e.key === 'Escape' && !busy) cancelEdit();
  };

  const remove = async () => {
    setBusy(true);
    setError('');
    try {
      await deleteSuggestion(suggestion.id);
      onDeleted(suggestion.id);
    } catch (err) {
      setError(errorMessage(err, 'Could not delete the suggestion — please try again.'));
      setBusy(false);
    }
  };

  return (
    <article id={`s-${suggestion.id}`} className={`${styles.item} ${highlighted ? styles.itemFlash : ''}`}>
      <ContentSwap id={editing} className={styles.itemBody}>
        <div className={styles.itemTop}>
          <span className={styles.itemIcon} aria-hidden="true">
            <AreaIcon area={suggestion.area} size={17} strokeWidth={1.9} />
          </span>
          <div className={styles.itemHead}>
            <div className={styles.itemWho}>
              <span className={styles.itemArea}>{areaLabel}</span>
              {suggestion.mine && (
                <span className={styles.yours} title={yoursTitle}>
                  <Glyph name="person" size={13} strokeWidth={2.2} />
                  Yours
                </span>
              )}
            </div>
            <div className={styles.itemWhen}>
              <StatusBadge status={suggestion.status} />
              <span className={styles.itemSep} aria-hidden="true" />
              <span>
                {relativeTime(suggestion.createdAt)}
                {suggestion.editedAt && ' · edited'}
              </span>
            </div>
          </div>
        </div>

        {editing ? (
          <>
            <TextareaField
              ref={editRef}
              className={styles.editField}
              aria-label="Edit suggestion"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={onEditKey}
              limit={MAX_LENGTH}
              strict={false}
              disabled={busy}
            />
            <AreaPicker areas={areas} value={area} onChange={setArea} disabled={busy} />
          </>
        ) : (
          <p className={styles.itemText}>{suggestion.text}</p>
        )}

        {suggestion.teamReply && (
          <div className={styles.reply}>
            <span className={styles.replyMark}>
              <img src="/assets/images/talentmon.png" alt="" />
            </span>
            <div>
              <div className={styles.replyHead}>
                <b>Talentmon team</b>
                {suggestion.teamRepliedAt && <span>{relativeTime(suggestion.teamRepliedAt)}</span>}
              </div>
              <p>{suggestion.teamReply}</p>
            </div>
          </div>
        )}

        {error && <div role="alert" className={styles.itemError}>{error}</div>}
      </ContentSwap>

      <ContentSwap id={confirmDelete ? 'delete' : editing ? 'edit' : 'view'}>
        {confirmDelete ? (
          <div role="alert" className={`${styles.itemFoot} ${styles.itemConfirm}`}>
            <span className={styles.confirmText}>Delete this suggestion? Votes on it will be lost.</span>
            <button type="button" className={styles.btnLine} onClick={() => { setConfirmDelete(false); setError(''); }} disabled={busy}>
              Cancel
            </button>
            <button type="button" className={styles.btnRed} onClick={remove} disabled={busy}>
              {busy ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        ) : (
          <div className={styles.itemFoot}>
            <VoteButtons suggestion={suggestion} busy={voting} onVote={onVote} />
            <span className={styles.footSpace} />
            {editing && (
              <>
                <button type="button" className={`${styles.btnLine} ${styles.btnWide}`} onClick={cancelEdit} disabled={busy}>
                  Cancel
                </button>
                <button
                  type="button"
                  className={styles.btnSave}
                  onClick={save}
                  disabled={!canSave}
                  title={tooShort ? `At least ${MIN_LENGTH} characters` : 'Ctrl + Enter'}
                >
                  <Glyph name="check" strokeWidth={2.4} />
                  {busy ? 'Saving…' : 'Save'}
                </button>
              </>
            )}
            {!editing && suggestion.canEdit && (
              <>
                <button type="button" className={styles.btnAct} onClick={startEdit}>
                  <Glyph name="edit" />
                  Edit
                </button>
                <button
                  type="button"
                  className={`${styles.btnAct} ${styles.btnActDelete}`}
                  onClick={() => { setConfirmDelete(true); setError(''); }}
                >
                  <Glyph name="trash" />
                  Delete
                </button>
              </>
            )}
            {suggestion.mine && !suggestion.canEdit && (
              <span className={styles.itemLocked}>
                <Icon name="Lock" size={13} />
                Picked up by our team, so it can no longer be changed
              </span>
            )}
          </div>
        )}
      </ContentSwap>
    </article>
  );
};

const SuggestionsLoading = () => (
  <Skeleton label="Loading suggestions…" className={styles.items}>
    {[['94%', '52%'], ['88%', '34%'], ['96%', '61%']].map((widths, i) => (
      <div key={i} className={`${styles.item} ${styles.itemLoading}`}>
        <BoneLines widths={['26%', ...widths]} />
        <Bone w="58%" h={34} r={10} />
      </div>
    ))}
  </Skeleton>
);

// ----- Page -----

const Suggestions = ({ board = 'COMPANY' }) => {
  const location = useLocation();
  const areas = AREAS_BY_BOARD[board];
  const copy = BOARD_COPY[board];
  const [items, setItems] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [view, setView] = useState('all');
  const [areaFilter, setAreaFilter] = useState('ALL');
  const [onlyMine, setOnlyMine] = useState(false);
  const [sort, setSort] = useState('top');
  const [highlightId, setHighlightId] = useState(null);
  const [votingId, setVotingId] = useState(null);
  const [listError, setListError] = useState('');

  // Composer
  const [text, setText] = useState('');
  const [area, setArea] = useState(null);
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState('');
  const [posted, setPosted] = useState(false);
  const textRef = useRef(null);

  useEffect(() => {
    listSuggestions()
      .then(setItems)
      .catch(() => setLoadError('Could not load suggestions — please refresh the page.'));
  }, []);

  // Deep links from the bell: /suggestions#s-<id> (candidates: /candidate-suggestions#s-<id>). Clear the filters so the
  // suggestion is on screen, scroll to it and flash it.
  useEffect(() => {
    const hash = location.hash?.slice(1);
    if (!hash?.startsWith('s-') || !items) return undefined;
    const id = hash.slice(2);
    if (!items.some((s) => s.id === id)) return undefined;
    setView('all');
    setAreaFilter('ALL');
    setOnlyMine(false);
    setHighlightId(id);
    const scroll = setTimeout(() => {
      document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 300); // once the list is as tall as without the filters (ContentSwap)
    const unflash = setTimeout(() => setHighlightId(null), 2600);
    return () => { clearTimeout(scroll); clearTimeout(unflash); };
  }, [location.hash, items]);

  const counts = useMemo(() => {
    const list = items || [];
    const byView = Object.fromEntries(VIEWS.map((v) => [v.id, list.filter(v.match).length]));
    const byArea = Object.fromEntries(areas.map((a) => [a.value, list.filter((s) => s.area === a.value).length]));
    return { byView, byArea, total: list.length, mine: list.filter((s) => s.mine).length };
  }, [items, areas]);

  const visible = useMemo(() => {
    const match = VIEWS.find((v) => v.id === view)?.match || (() => true);
    return (items || [])
      .filter(match)
      .filter((s) => areaFilter === 'ALL' || s.area === areaFilter)
      .filter((s) => !onlyMine || s.mine)
      .sort(sort === 'top' ? byTop : byNewest);
  }, [items, view, areaFilter, onlyMine, sort]);

  const trimmedLength = text.trim().length;
  const tooLong = text.length > MAX_LENGTH;
  const canPost = trimmedLength >= MIN_LENGTH && !!area && !tooLong && !posting;
  // What's still missing, shown beside the button once something is typed.
  let hint = '';
  if (trimmedLength && !canPost && !posting) {
    if (!area) hint = 'Pick an area to post';
    else if (trimmedLength < MIN_LENGTH) hint = 'Add a few more words';
    else if (tooLong) hint = 'Too long, shorten it a little';
  }

  const post = async () => {
    if (!canPost) return;
    setPosting(true);
    setPostError('');
    setPosted(false);
    try {
      const created = await createSuggestion({ text: text.trim(), area });
      setItems((prev) => [created, ...(prev || [])]);
      setText('');
      setArea(null);
      setPosted(true);
      // Show it where it lands: newest first, nothing filtered away.
      setView('all');
      setAreaFilter('ALL');
      setOnlyMine(false);
      setSort('new');
      setHighlightId(created.id);
      setTimeout(() => setHighlightId(null), 2600);
      setTimeout(() => setPosted(false), 3200);
    } catch (err) {
      setPostError(errorMessage(err, 'Could not post your suggestion — please try again.'));
    } finally {
      setPosting(false);
    }
  };

  const vote = async (suggestion, value) => {
    const before = items;
    const delta = (v) => ({ likes: v === 1 ? 1 : 0, dislikes: v === -1 ? 1 : 0 });
    const prev = delta(suggestion.myVote);
    const next = delta(value);
    setVotingId(suggestion.id);
    setListError('');
    setItems((list) => list.map((s) => (s.id === suggestion.id
      ? { ...s, myVote: value, likes: s.likes - prev.likes + next.likes, dislikes: s.dislikes - prev.dislikes + next.dislikes }
      : s)));
    try {
      const result = await voteSuggestion(suggestion.id, value);
      setItems((list) => list.map((s) => (s.id === result.id ? { ...s, ...result } : s)));
    } catch (err) {
      setItems(before);
      setListError(errorMessage(err, 'Could not save your vote — please try again.'));
    } finally {
      setVotingId(null);
    }
  };

  const replaceItem = (updated) => setItems((list) => list.map((s) => (s.id === updated.id ? updated : s)));
  const removeItem = (id) => setItems((list) => list.filter((s) => s.id !== id));

  const areaLabel = areaFilter === 'ALL' ? null : AREA_BY_VALUE[areaFilter]?.label;
  const viewLabel = VIEWS.find((v) => v.id === view)?.label;
  const filtered = view !== 'all' || areaFilter !== 'ALL' || onlyMine;

  return (
    <div className={styles.page}>
      <main className={shell.narrow} style={{ paddingBottom: '80px' }}>
        {/* ===== Hero ===== */}
        <section className={styles.hero}>
          <span className={styles.heroEyebrow}>
            <Icon name="Lightbulb" size={14} />
            Your suggestions
          </span>
          <h1>Help shape Talentmon</h1>
          <p className={styles.heroLead}>{copy.lead}</p>
          <p className={styles.heroText}>{copy.text}</p>

          <div className={styles.pillars}>
            <div className={styles.pillar}>
              <span className={styles.pillarIcon}><Icon name="EyeOff" size={20} /></span>
              <b>Anonymous</b>
              <span>{copy.anonymous}</span>
            </div>
            <div className={styles.pillar}>
              <span className={styles.pillarIcon}><Icon name="ThumbsUp" size={20} /></span>
              <b>{copy.oneVote}</b>
              <span>Thumbs up what you need too, thumbs down what you don&apos;t.</span>
            </div>
            <div className={styles.pillar}>
              <span className={styles.pillarIcon}><Icon name="MessageSquareReply" size={20} /></span>
              <b>We answer</b>
              <span>Each idea gets a status from our team, often with a short reply.</span>
            </div>
          </div>
        </section>

        {/* ===== Status views (also the filter) ===== */}
        <nav className={styles.views} aria-label="Filter by status">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={view === v.id}
              className={`${styles.viewBtn} ${view === v.id ? styles.viewOn : ''}`}
              onClick={() => setView(v.id)}
            >
              <span className={styles.viewIcon}><Icon name={v.icon} size={18} /></span>
              <span className={styles.viewText}>
                <BoneValue as="b" ready={items || loadError} w={20}>{items ? formatNumber(counts.byView[v.id] || 0) : '–'}</BoneValue>
                <span>{v.label}</span>
              </span>
            </button>
          ))}
        </nav>

        <div className={styles.layout}>
          {/* ===== Areas + status guide ===== */}
          <aside className={styles.side}>
            <div className={styles.sideCard}>
              <div className={styles.sideTitle}>Areas</div>
              <ul className={styles.areaList}>
                <li>
                  <button
                    type="button"
                    className={areaFilter === 'ALL' ? styles.areaOn : ''}
                    onClick={() => setAreaFilter('ALL')}
                  >
                    <span className={styles.areaIcon}><Icon name="LayoutGrid" size={14} /></span>
                    <span className={styles.areaName}>All areas</span>
                    <BoneValue ready={items || loadError} w={14} className={styles.areaCount}>{items ? formatNumber(counts.total) : '–'}</BoneValue>
                  </button>
                </li>
                {areas.map((a) => (
                  <li key={a.value}>
                    <button
                      type="button"
                      className={areaFilter === a.value ? styles.areaOn : ''}
                      onClick={() => setAreaFilter(a.value)}
                    >
                      <span className={styles.areaIcon}><AreaIcon area={a.value} /></span>
                      <span className={styles.areaName}>{a.label}</span>
                      <BoneValue ready={items || loadError} w={14} className={styles.areaCount}>
                        {items ? formatNumber(counts.byArea[a.value] || 0) : '–'}
                      </BoneValue>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <StatusLegend />
          </aside>

          <div className={styles.content}>
            {/* ===== Composer ===== */}
            <section className={styles.composer} aria-labelledby="composer-title">
              <div className={styles.composerHead}>
                <span className={styles.composerIcon} aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 18h6" /><path d="M10 21h4" />
                    <path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2V16h5v-.2c.1-.8.5-1.5 1.1-2A6 6 0 0 0 12 3z" />
                  </svg>
                </span>
                <div>
                  <h2 id="composer-title" className={styles.composerTitle}>Share a suggestion</h2>
                  <p className={styles.composerSub}>{copy.composerSub}</p>
                </div>
              </div>

              <div className={styles.composerBody}>
                <div>
                  <label htmlFor="idea-text" className={styles.srOnly}>Your suggestion</label>
                  {/* Not strict: a pasted text over the limit stays, the count turns red and the hint says why. */}
                  <TextareaField
                    id="idea-text"
                    ref={textRef}
                    value={text}
                    onChange={(e) => { setText(e.target.value); if (postError) setPostError(''); }}
                    onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); post(); } }}
                    limit={MAX_LENGTH}
                    strict={false}
                    placeholder={copy.placeholder}
                    disabled={posting}
                  />
                </div>

                <div role="group" aria-labelledby="area-label" className={styles.areaGroup}>
                  <span id="area-label" className={styles.areaQuestion}>Which part of Talentmon is it about?</span>
                  <AreaPicker areas={areas} value={area} onChange={setArea} disabled={posting} allowDeselect />
                </div>
              </div>

              <div className={styles.composerFoot}>
                <p className={styles.anon}>
                  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
                  </svg>
                  {copy.postedAnon}
                </p>
                {postError && <span role="alert" className={styles.footError}>{postError}</span>}
                {!postError && hint && <span className={styles.footHint}>{hint}</span>}
                {posted && (
                  <span role="status" className={styles.footOk}>
                    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                    Thanks, it&rsquo;s posted
                  </span>
                )}
                <button type="button" className={styles.postBtn} onClick={post} disabled={!canPost} title="Ctrl + Enter">
                  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 3L10 14" /><path d="M21 3l-7 18-4-7-7-4z" />
                  </svg>
                  {posting ? 'Posting…' : 'Post suggestion'}
                </button>
              </div>
            </section>

            {/* ===== List ===== */}
            <section className={styles.listCard} aria-labelledby="list-title">
              <header className={styles.listHead}>
                <div className={styles.listTitleWrap}>
                  <span className={styles.listIcon} aria-hidden="true"><Glyph name="idea" size={21} strokeWidth={1.9} /></span>
                  <div>
                    <h2 id="list-title" className={styles.listTitle}>
                      {viewLabel}
                      {areaLabel && <span className={styles.listScope}> · {areaLabel}</span>}
                    </h2>
                    <p className={styles.listSub}>
                      <BoneValue ready={items || loadError} w={92} aria-live="polite">
                        {items && `${formatNumber(visible.length)} ${visible.length === 1 ? 'suggestion' : 'suggestions'}`}
                      </BoneValue>
                      {filtered && (
                        <button
                          type="button"
                          className={styles.clearLink}
                          onClick={() => { setView('all'); setAreaFilter('ALL'); setOnlyMine(false); }}
                        >
                          Clear filters
                        </button>
                      )}
                    </p>
                  </div>
                </div>
                <div className={styles.listTools}>
                  <Segment
                    label="Show"
                    options={SHOWS}
                    value={onlyMine ? 'mine' : 'all'}
                    onChange={(id) => setOnlyMine(id === 'mine')}
                    counts={{ mine: items ? counts.mine : undefined }}
                  />
                  <Segment label="Sort" options={SORTS} value={sort} onChange={setSort} />
                </div>
              </header>

              <ContentSwap id={`${view}|${areaFilter}|${onlyMine}|${sort}`} fallback={<SuggestionsLoading />}>
                {(items || loadError) && <LiveList className={styles.items}>
                  {listError && <div role="alert" className={styles.itemError}>{listError}</div>}
                  {loadError && <div role="alert" className={styles.itemError}>{loadError}</div>}

                  {items && visible.length === 0 && (
                    <p className={styles.empty}>
                      {counts.total === 0
                        ? 'No suggestions yet. Be the first to tell us what you need.'
                        : onlyMine && counts.mine === 0
                          ? 'You haven’t posted any suggestions yet.'
                          : 'No suggestions match these filters.'}
                    </p>
                  )}

                  {visible.map((s) => (
                    <SuggestionCard
                      key={s.id}
                      suggestion={s}
                      areas={areas}
                      yoursTitle={copy.yoursTitle}
                      highlighted={highlightId === s.id}
                      voting={votingId === s.id}
                      onVote={vote}
                      onSaved={replaceItem}
                      onDeleted={removeItem}
                    />
                  ))}
                </LiveList>}
              </ContentSwap>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Suggestions;
