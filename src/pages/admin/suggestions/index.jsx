import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import LiveList from 'components/ui/LiveList';
import TextareaField from 'components/ui/TextareaField';
import { deleteSuggestionAdmin, errorText, getSuggestions, shortDate, updateSuggestionAdmin } from '../adminApi';
import { useAdminConfirm } from '../components/AdminDialog';
import { useAdminBar } from '../components/AdminLayout';
import { useAdminToast } from '../components/AdminToast';
import HeadCard from '../components/HeadCard';
import { AdminPage, Empty, IconTile, LoadFailed, Note, PageLoading, Segmented } from '../components/PageParts';
import { useAddress } from '../listAddress';
import useCanEdit from '../useCanEdit';
import { AREA_BY_VALUE, STATUSES } from '../../company/suggestions/suggestionsApi';
import './suggestions.scss';

// Admin → Suggestions: the ideas of the company board and the candidate board. An admin gives each one a status and
// may reply; the board, the list and the order are in the address.

// Companies and candidates each have their own board (user, 2026-12-22); the words that differ.
const BOARDS = {
  COMPANY: { label: 'Companies', who: 'company', everyone: 'companies' },
  CANDIDATE: { label: 'Candidates', who: 'candidate', everyone: 'candidates' },
};
const ORDERS = [
  { id: 'top', label: 'Most liked first' },
  { id: 'newest', label: 'Newest first' },
];
const AREA_ICON = {
  SEARCH: 'Search',
  BOOKMARKS: 'Bookmark',
  PURCHASED: 'LockOpen',
  CREDITS: 'Coins',
  TEAM: 'Users',
  PROFILE: 'Building2',
  MY_CV: 'Briefcase',
  COMPANIES: 'Building2',
  MY_RATINGS: 'Star',
  PRIVACY: 'ShieldCheck',
  NOTIFICATIONS: 'MessageSquare',
};
const STATUS_TONE = { NEW: 'amber', UNDER_REVIEW: 'blue', PLANNED: 'blue', IN_PROGRESS: 'blue', SHIPPED: 'green' };
const EMPTY = { new: 'Nothing new — every suggestion has a status.', all: 'No suggestions yet.', hidden: 'No hidden suggestions.' };
const REPLY_MAX = 1000;

const LISTS = {
  new: (s) => s.status === 'NEW' && !s.hidden,
  all: (s) => !s.hidden,
  hidden: (s) => s.hidden,
};
const score = (s) => s.likes - s.dislikes;
const newestFirst = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);
const bestFirst = (a, b) => score(b) - score(a) || b.likes - a.likes || newestFirst(a, b);

const saidWhen = ({ statusChangedAt, teamRepliedAt }) =>
  [statusChangedAt && `Status set ${shortDate(statusChangedAt)}`, teamRepliedAt && `replied ${shortDate(teamRepliedAt)}`].filter(Boolean).join(' · ') || 'No status set yet';

/** The status and the reply, on the card itself. */
const AnswerForm = ({ suggestion, board, onSave, onCancel }) => {
  const [status, setStatus] = useState(suggestion.status);
  const [reply, setReply] = useState(suggestion.teamReply || '');
  const [busy, setBusy] = useState(false);
  const text = reply.trim();
  const newReply = text !== (suggestion.teamReply || '');
  const newStatus = status !== suggestion.status;

  const save = async () => {
    setBusy(true);
    await onSave({ ...(newStatus && { status }), ...(newReply && { teamReply: text || null }) });
    setBusy(false);
  };

  return (
    <div className="answer">
      <div>
        <span className="answer-label">Status</span>
        <div className="choices" role="group" aria-label="Status">
          {Object.entries(STATUSES).map(([value, { label }]) => (
            <button key={value} type="button" className={status === value ? 'on' : undefined} aria-pressed={status === value} disabled={busy} onClick={() => setStatus(value)}>{label}</button>
          ))}
        </div>
      </div>
      <label>
        <span className="answer-label">Reply from the Talentmon team <span>(shown to every {board.who})</span></span>
        <TextareaField value={reply} onChange={(e) => setReply(e.target.value)} limit={REPLY_MAX} placeholder="Optional" disabled={busy} />
      </label>
      <div className="answer-foot">
        <span className="muted small">{saidWhen(suggestion)}</span>
        <div className="actions">
          <button type="button" className="btn" disabled={busy} onClick={onCancel}>Cancel</button>
          <button type="button" className="btn primary" disabled={busy || !(newStatus || newReply)} onClick={save}><Icon name="Save" size={17} />{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </div>
    </div>
  );
};

const SuggestionCard = ({ suggestion, board, canEdit, confirm, onChanged, onDeleted }) => {
  const [answering, setAnswering] = useState(false);
  const [busy, setBusy] = useState(null); // 'hide' or 'delete', while it's being done
  const toast = useAdminToast();
  // Who posted it: a company on the company board, a candidate on the candidate board.
  const { candidate, company, area, status } = suggestion;
  const author = candidate || company;

  const run = async (action, done, doing) => {
    setBusy(doing);
    try {
      await action();
      toast(done);
    } catch (err) {
      toast.failed(errorText(err, 'Could not save — please try again.'));
    } finally {
      setBusy(null);
    }
  };
  const change = async (dto) => onChanged({ ...suggestion, ...(await updateSuggestionAdmin(suggestion.id, dto)) });

  const save = (dto) => {
    // Mirrors SuggestionsService.adminUpdate: a new status (not New) or a new reply notifies the author.
    const notifies = !suggestion.hidden && ((dto.status && dto.status !== 'NEW') || !!dto.teamReply);
    return run(async () => {
      await change(dto);
      setAnswering(false);
    }, notifies ? `Saved — the ${board.who} has been notified.` : 'Saved.');
  };
  const toggleHidden = () => run(() => change({ hidden: !suggestion.hidden }), suggestion.hidden ? `Shown to ${board.everyone} again.` : 'Hidden from the board.', 'hide');
  const remove = async () => {
    const sure = await confirm({
      icon: 'Trash2',
      danger: true,
      title: 'Delete this suggestion?',
      text: 'It’s gone for good, and its votes go with it. To only take it off the board, hide it instead.',
      confirmLabel: 'Delete suggestion',
    });
    if (!sure) return;
    run(async () => {
      await deleteSuggestionAdmin(suggestion.id);
      onDeleted(suggestion.id);
    }, 'Suggestion deleted.', 'delete');
  };

  return (
    <section className="card post">
      <div className="post-head">
        <IconTile icon={AREA_ICON[area] || 'Layers'} />
        <div>
          <b>{AREA_BY_VALUE[area]?.label || area}</b>
          <span className="sub">
            {author
              ? <>by <Link className="name-link" to={`/admin/${candidate ? 'candidates' : 'companies'}/${author.id}`}>{author.name || 'No name yet'}</Link>{author.deletedAt ? ' · deleted' : ` · ${author.email}`}</>
              : 'by an unknown author'}
          </span>
        </div>
        <span className="suggestion-status">
          <span className={`dot ${STATUS_TONE[status] || ''}`} />
          {STATUSES[status].label}
          <span>{shortDate(suggestion.createdAt)}{suggestion.editedAt && ' · edited'}</span>
        </span>
      </div>
      <p className="post-text typed">{suggestion.text}</p>

      <ContentSwap id={answering}>
        {answering ? <AnswerForm suggestion={suggestion} board={board} onSave={save} onCancel={() => setAnswering(false)} /> : (
          <>
            {suggestion.teamReply && (
              <div className="post-reply">
                <div className="reply">
                  <div className="item-line"><b>Reply from the Talentmon team</b><span className="muted small">{shortDate(suggestion.teamRepliedAt)}</span></div>
                  <p className="typed">{suggestion.teamReply}</p>
                </div>
              </div>
            )}
            <div className="card-foot">
              <span className="votes" title="Thumbs up"><Icon name="ThumbsUp" size={17} aria-hidden="true" />{suggestion.likes}</span>
              <span className="votes" title="Thumbs down"><Icon name="ThumbsDown" size={17} aria-hidden="true" />{suggestion.dislikes}</span>
              <span className="muted small">{saidWhen(suggestion)}</span>
              {canEdit && (
                <div className="actions">
                  <button type="button" className="btn compact quiet danger" disabled={!!busy} onClick={remove}><Icon name="Trash2" size={16} />{busy === 'delete' ? 'Deleting…' : 'Delete'}</button>
                  <button type="button" className="btn compact quiet" disabled={!!busy} onClick={toggleHidden}>
                    <Icon name={suggestion.hidden ? 'Eye' : 'EyeOff'} size={16} />{busy === 'hide' ? 'Saving…' : suggestion.hidden ? `Show to ${board.everyone}` : 'Hide'}
                  </button>
                  <button type="button" className="btn compact" disabled={!!busy} onClick={() => setAnswering(true)}><Icon name="Pencil" size={16} />Status and reply</button>
                </div>
              )}
            </div>
          </>
        )}
      </ContentSwap>
    </section>
  );
};

const AdminSuggestions = () => {
  const [shown, show] = useAddress({ board: 'COMPANY', show: 'new', order: 'top' });
  const boardId = BOARDS[shown.board] ? shown.board : 'COMPANY';
  const board = BOARDS[boardId];
  const tab = LISTS[shown.show] ? shown.show : 'new';
  const [items, setItems] = useState(null);
  const [failed, setFailed] = useState(false);
  const [dialog, confirm] = useAdminConfirm();
  const canEdit = useCanEdit();

  const load = () => {
    setFailed(false);
    getSuggestions().then(setItems).catch(() => setFailed(true));
  };
  useEffect(load, []);

  // New ones per board, for the board switch; the bar shows both together.
  const newOn = (id) => items?.filter((s) => s.board === id && LISTS.new(s)).length;
  useAdminBar({ newSuggestions: items ? newOn('COMPANY') + newOn('CANDIDATE') : undefined });

  const ofBoard = useMemo(() => items?.filter((s) => s.board === boardId), [items, boardId]);
  const visible = useMemo(() => ofBoard?.filter(LISTS[tab]).sort(shown.order === 'newest' ? newestFirst : bestFirst), [ofBoard, tab, shown.order]);
  const inList = (id) => ofBoard?.filter(LISTS[id]).length;

  return (
    <AdminPage>
      {dialog}
      <HeadCard
        icon="Lightbulb"
        title="Suggestions"
        sub="Ideas posted on “Your suggestions”. Companies and candidates each have their own board and see the ideas anonymously; you see who wrote each one."
        label="Suggestion lists"
        tabs={[
          { id: 'new', label: 'New', icon: 'Lightbulb', count: inList('new'), hot: true },
          { id: 'all', label: 'All suggestions', icon: 'Layers', count: inList('all') },
          { id: 'hidden', label: 'Hidden', icon: 'EyeOff', count: inList('hidden') },
        ]}
        of={['suggestion']}
        failed={failed}
        value={tab}
        onChange={(id) => show({ show: id })}
      >
        <Segmented
          label="Board"
          options={Object.entries(BOARDS).map(([id, { label }]) => ({ id, label, count: newOn(id), countTitle: `${newOn(id)} new` }))}
          value={boardId}
          onChange={(id) => show({ board: id })}
        />
        <Segmented label="Order" options={ORDERS} value={shown.order === 'newest' ? 'newest' : 'top'} onChange={(order) => show({ order })} />
      </HeadCard>

      <ContentSwap id={failed ? 'failed' : `${boardId}|${tab}|${shown.order}|${!visible?.length}`} className="lists" fallback={<PageLoading kind="posts" />}>
        {failed ? <LoadFailed onRetry={load}>The suggestions couldn’t be loaded.</LoadFailed> : items && (
          <>
            {tab === 'new' && (
              <Note tone="plain">
                Setting a status other than New, or writing a reply, notifies the {board.who} that posted it and locks the suggestion against further edits.
              </Note>
            )}
            {!visible.length && <section className="card"><Empty icon="Lightbulb" good={tab === 'new'}>{EMPTY[tab]}</Empty></section>}
            <LiveList className="posts">
              {visible.map((s) => (
                <SuggestionCard
                  key={s.id}
                  suggestion={s}
                  board={board}
                  canEdit={canEdit}
                  confirm={confirm}
                  onChanged={(updated) => setItems((list) => list.map((x) => (x.id === updated.id ? updated : x)))}
                  onDeleted={(id) => setItems((list) => list.filter((x) => x.id !== id))}
                />
              ))}
            </LiveList>
          </>
        )}
      </ContentSwap>
    </AdminPage>
  );
};

export default AdminSuggestions;
