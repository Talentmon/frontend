import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useConfirmDialog } from 'components/ui/ConfirmDialog';
import { useAdminBar } from '../components/AdminLayout';
import {
  getSuggestions,
  updateSuggestionAdmin,
  deleteSuggestionAdmin,
  companyVisual,
  shortDate,
} from '../adminApi';
import { AREA_BY_VALUE, STATUSES } from '../../company/suggestions/suggestionsApi';
import '../styles.scss';
import '../companies/companies.scss';
import './suggestions.scss';

const STATUS_OPTIONS = Object.entries(STATUSES).map(([value, meta]) => ({ value, label: meta.label }));

// Companies and candidates each have their own board (user, 2026-12-22); the words that differ.
const BOARDS = {
  COMPANY: { label: 'Companies', who: 'company', everyone: 'every company', showTo: 'Show to companies' },
  CANDIDATE: { label: 'Candidates', who: 'candidate', everyone: 'every candidate', showTo: 'Show to candidates' },
};
const REPLY_MAX = 1000;

const score = (s) => s.likes - s.dislikes;
const isNew = (s) => s.status === 'NEW' && !s.hidden;

const errorText = (err, fallback) => {
  const message = err?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

const SuggestionAdminCard = ({ suggestion, onChanged, onDeleted }) => {
  const [status, setStatus] = useState(suggestion.status);
  const [reply, setReply] = useState(suggestion.teamReply || '');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);
  const [confirmDialog, askConfirm] = useConfirmDialog();
  const board = BOARDS[suggestion.board] || BOARDS.COMPANY;
  // The author: the company on the company board, the candidate on the candidate board.
  const author = suggestion.candidate || suggestion.company || { id: suggestion.id, name: 'Unknown' };
  const visual = companyVisual(author.id, author.name);
  const authorPage = suggestion.candidate ? `/admin/candidates/${author.id}` : suggestion.company ? `/admin/companies/${author.id}` : null;
  const area = AREA_BY_VALUE[suggestion.area];
  // Back in step with the saved row after a save.
  useEffect(() => {
    setStatus(suggestion.status);
    setReply(suggestion.teamReply || '');
  }, [suggestion.status, suggestion.teamReply]);

  const dirty = status !== suggestion.status || reply.trim() !== (suggestion.teamReply || '');

  const run = async (action, okText) => {
    setBusy(true);
    setNote(null);
    try {
      await action();
      if (okText) setNote({ kind: 'ok', text: okText });
    } catch (err) {
      setNote({ kind: 'err', text: errorText(err, 'Could not save — please try again.') });
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    const dto = {};
    if (status !== suggestion.status) dto.status = status;
    if (reply.trim() !== (suggestion.teamReply || '')) dto.teamReply = reply.trim() || null;
    // Mirrors SuggestionsService.adminUpdate: a new status (not New) or a new reply notifies the author.
    const notifies = !suggestion.hidden && ((dto.status && dto.status !== 'NEW') || !!dto.teamReply);
    return run(async () => {
      const updated = await updateSuggestionAdmin(suggestion.id, dto);
      onChanged({ ...suggestion, ...updated });
    }, notifies ? `Saved — the ${board.who} has been notified.` : 'Saved.');
  };

  const toggleHidden = () =>
    run(async () => {
      const updated = await updateSuggestionAdmin(suggestion.id, { hidden: !suggestion.hidden });
      onChanged({ ...suggestion, ...updated });
    });

  const remove = async () => {
    const ok = await askConfirm({
      title: 'Delete this suggestion?',
      message: 'It’s gone for good, and its votes go with it. To only take it off the board, hide it instead.',
      confirmLabel: 'Delete suggestion',
      tone: 'danger',
    });
    if (!ok) return;
    run(async () => {
      await deleteSuggestionAdmin(suggestion.id);
      onDeleted(suggestion.id);
    });
  };

  return (
    <div className={`card sg-card${suggestion.hidden ? ' sg-hidden' : ''}`}>
      {confirmDialog}
      <div className="sg-head">
        <div className="co-cell">
          <span className="co-logo" style={{ background: visual.color }}>{visual.initial}</span>
          <div>
            {authorPage ? <Link className="co-link" to={authorPage}>{author.name}</Link> : <b>{author.name}</b>}
            {author.deletedAt && <span className="pill deleted" style={{ marginLeft: 6 }}>Deleted</span>}
            <span className="co-sub">{author.email}</span>
          </div>
        </div>
        <div className="sg-meta">
          <span className="sg-area">{area?.label || suggestion.area}</span>
          <span className="sg-votes" title="Thumbs up / thumbs down">
            <span className="up">▲ {suggestion.likes}</span>
            <span className="down">▼ {suggestion.dislikes}</span>
          </span>
          <span className="muted">{shortDate(suggestion.createdAt)}{suggestion.editedAt ? ' · edited' : ''}</span>
          {suggestion.hidden && <span className="pill dormant">Hidden</span>}
        </div>
      </div>

      <p className="sg-text">{suggestion.text}</p>

      <div className="sg-form">
        <label className="sg-field">
          <span>Status</span>
          <select className="pselect" value={status} onChange={(e) => setStatus(e.target.value)} disabled={busy}>
            {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label className="sg-field sg-reply">
          <span>Reply from the Talentmon team <em>(shown to {board.everyone})</em></span>
          <textarea
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            maxLength={REPLY_MAX}
            rows={2}
            placeholder="Optional — e.g. “Good idea, it’s coming in December.”"
            disabled={busy}
          />
        </label>
      </div>

      <div className="match-actions">
        <span className="muted" style={{ fontSize: '.8rem' }}>
          {suggestion.statusChangedAt ? `Status set ${shortDate(suggestion.statusChangedAt)}` : 'No status set yet'}
          {suggestion.teamRepliedAt ? ` · replied ${shortDate(suggestion.teamRepliedAt)}` : ''}
        </span>
        <div className="match-btns">
          <button type="button" className="btn-del" disabled={busy} onClick={remove}>Delete</button>
          <button type="button" className="btn-no" disabled={busy} onClick={toggleHidden}>
            {suggestion.hidden ? board.showTo : 'Hide'}
          </button>
          <button type="button" className="btn-yes" disabled={busy || !dirty} onClick={save}>Save</button>
        </div>
      </div>
      {note && <div className={`flash ${note.kind}`} style={{ margin: '12px 0 0' }}>{note.text}</div>}
    </div>
  );
};

const AdminSuggestions = () => {
  const [items, setItems] = useState(null);
  const [board, setBoard] = useState('COMPANY');
  const [tab, setTab] = useState('new');
  const [sort, setSort] = useState('top');
  const [error, setError] = useState('');

  useEffect(() => {
    getSuggestions()
      .then(setItems)
      .catch(() => setError('Could not load suggestions — please refresh.'));
  }, []);

  const counts = useMemo(() => {
    const list = (items || []).filter((s) => s.board === board);
    return {
      new: list.filter(isNew).length,
      all: list.filter((s) => !s.hidden).length,
      hidden: list.filter((s) => s.hidden).length,
    };
  }, [items, board]);
  // New ones per board, for the board switch; the bar shows both together.
  const newByBoard = useMemo(() => Object.fromEntries(
    Object.keys(BOARDS).map((b) => [b, (items || []).filter((s) => s.board === b && isNew(s)).length]),
  ), [items]);

  useAdminBar({ newSuggestions: items ? newByBoard.COMPANY + newByBoard.CANDIDATE : undefined });

  const visible = useMemo(() => {
    const list = (items || []).filter((s) => s.board === board).filter((s) => {
      if (tab === 'hidden') return s.hidden;
      if (tab === 'new') return s.status === 'NEW' && !s.hidden;
      return !s.hidden;
    });
    const newest = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);
    return list.sort(sort === 'top' ? (a, b) => score(b) - score(a) || b.likes - a.likes || newest(a, b) : newest);
  }, [items, board, tab, sort]);

  const changed = (updated) => setItems((list) => list.map((s) => (s.id === updated.id ? updated : s)));
  const deleted = (id) => setItems((list) => list.filter((s) => s.id !== id));

  const tabs = [
    { id: 'new', label: 'New', count: counts.new, highlight: counts.new > 0 },
    { id: 'all', label: 'All suggestions', count: counts.all },
    { id: 'hidden', label: 'Hidden', count: counts.hidden },
  ];

  return (
    <div className="admin-panel">
      <main className="page">
        <div className="wrap">
          <div className="phead">
            <div>
              <h1>Suggestions</h1>
              <p>
                Ideas posted on “Your suggestions”. Companies and candidates each have their own board and see the ideas
                anonymously; you see who wrote each one.
              </p>
            </div>
            <div className="sg-tools">
              <div className="sg-boards" role="group" aria-label="Board">
                {Object.entries(BOARDS).map(([id, b]) => (
                  <button key={id} type="button" aria-pressed={board === id} className={board === id ? 'on' : ''} onClick={() => setBoard(id)}>
                    {b.label}
                    {newByBoard[id] > 0 && <span className="sg-board-new" title={`${newByBoard[id]} new`}>{newByBoard[id]}</span>}
                  </button>
                ))}
              </div>
              <select className="pselect" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
                <option value="top">Most liked first</option>
                <option value="new">Newest first</option>
              </select>
            </div>
          </div>

          <div className="tabs">
            {tabs.map((t) => (
              <button key={t.id} type="button" className={`tab${tab === t.id ? ' on' : ''}`} onClick={() => setTab(t.id)}>
                {t.label}
                {items && <span className={`tcount${t.highlight ? ' hot' : ''}`}>{t.count}</span>}
              </button>
            ))}
          </div>

          {error && <div className="flash err">{error}</div>}
          {items === null && !error && <p className="dir-empty">Loading…</p>}
          {items && visible.length === 0 && (
            <div className="card">
              <p className="dir-empty" style={{ padding: 0 }}>
                {tab === 'new' ? 'Nothing new — every suggestion has a status.' : tab === 'hidden' ? 'No hidden suggestions.' : 'No suggestions yet.'}
              </p>
            </div>
          )}

          {tab === 'new' && visible.length > 0 && (
            <p className="csub" style={{ marginBottom: 14 }}>
              Setting a status other than New, or writing a reply, notifies the {BOARDS[board].who} that posted it and
              locks the suggestion against further edits.
            </p>
          )}

          {visible.map((s) => (
            <SuggestionAdminCard key={s.id} suggestion={s} onChanged={changed} onDeleted={deleted} />
          ))}
        </div>
      </main>
    </div>
  );
};

export default AdminSuggestions;
