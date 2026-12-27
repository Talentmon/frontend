import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useConfirmDialog } from 'components/ui/ConfirmDialog';
import TextareaField from 'components/ui/TextareaField';
import { useAdminBar } from '../components/AdminLayout';
import { AdminPage, Empty, Flash, PageHead, Segmented, Tabs } from '../components/PageParts';
import { companyVisual, dateTime, deleteSupportRequest, errorText, getSupportRequests, shortDate, updateSupportRequest } from '../adminApi';
import { REQUEST_STATUSES, REQUEST_TYPE_BY_VALUE } from '../../candidate/candidate-help/supportApi';
import '../suggestions/suggestions.scss';
import './support.scss';

// Admin → Support: the requests sent from Help → Contact support by candidates and
// companies (a company's request also names the team member who sent it). The team
// answers each one once, which is final, or closes it without a reply (and can reopen
// it). The sender hears about either in the bell (a company: the whole team).

const REPLY_MAX = 2000;

const RequestAdminCard = ({ request, onChanged, onDeleted }) => {
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);
  const [confirmDialog, askConfirm] = useConfirmDialog();
  // A candidate, or a company with the member who sent it.
  const fromCompany = request.side === 'COMPANY';
  const sender = (fromCompany ? request.company : request.candidate) || { id: request.id, name: 'Unknown sender' };
  const visual = companyVisual(sender.id, sender.name);
  const who = fromCompany ? 'company' : 'candidate';
  const type = REQUEST_TYPE_BY_VALUE[request.type] || REQUEST_TYPE_BY_VALUE.OTHER;
  const status = REQUEST_STATUSES[request.status] || REQUEST_STATUSES.OPEN;

  const run = async (action, okText) => {
    setBusy(true);
    setNote(null);
    try {
      const updated = await action();
      if (updated) onChanged({ ...request, ...updated });
      if (okText) setNote({ kind: 'ok', text: okText });
    } catch (err) {
      setNote({ kind: 'err', text: errorText(err, 'Could not save — please try again.') });
    } finally {
      setBusy(false);
    }
  };

  const answer = async () => {
    const text = reply.trim();
    if (!text) return;
    const ok = await askConfirm({
      title: 'Send this reply?',
      message: 'It is final: the request is answered and can’t get a second reply.',
      confirmLabel: 'Send reply',
    });
    if (!ok) return;
    run(() => updateSupportRequest(request.id, { reply: text }), `Sent — the ${who} has been notified.`);
  };
  const close = () => run(() => updateSupportRequest(request.id, { status: 'CLOSED' }), `Closed — the ${who} has been notified.`);
  const reopen = () => run(() => updateSupportRequest(request.id, { status: 'OPEN' }), 'Reopened.');
  const remove = async () => {
    const ok = await askConfirm({
      title: 'Delete this request?',
      message: `It’s gone for good, and the ${who} won’t see it any more.`,
      confirmLabel: 'Delete request',
      tone: 'danger',
    });
    if (!ok) return;
    run(async () => {
      await deleteSupportRequest(request.id);
      onDeleted(request.id);
    });
  };

  return (
    <div className="card sg-card">
      {confirmDialog}
      <div className="sg-head">
        <div className="co-cell">
          <span className="co-logo" style={{ background: visual.color }}>{visual.initial}</span>
          <div>
            {fromCompany && request.company
              ? <Link className="co-link" to={`/admin/companies/${sender.id}`} title="Open the company: balance, payments, team">{sender.name}</Link>
              : request.candidate
                ? <Link className="co-link" to={`/admin/candidates/${sender.id}`} title="Open the candidate: whether companies find them, the CV">{sender.name}</Link>
                : <b>{sender.name}</b>}
            {sender.deletedAt && <span className="pill red">Deleted</span>}
            <span className="co-sub">
              {fromCompany
                ? `Company · sent by ${request.member?.name || request.member?.email || 'a former member'}${request.member?.name && request.member?.email ? ` (${request.member.email})` : ''}`
                : `Candidate · ${sender.email || '—'}`}
            </span>
          </div>
        </div>
        <div className="sg-meta">
          <span className="sp-no">#{request.number}</span>
          <span className="pill">{type.short}</span>
          <span className={`pill ${status.tone}`}>{status.label}</span>
          <span className="muted" title={dateTime(request.createdAt)}>{shortDate(request.createdAt)}</span>
        </div>
      </div>

      <p className="sg-text">{request.message}</p>
      {request.userAgent && <p className="sp-agent" title="The sender's browser">{request.userAgent}</p>}

      {request.status === 'ANSWERED' && (
        <div className="sp-reply">
          <span>Your reply · {shortDate(request.repliedAt)}</span>
          <p>{request.reply}</p>
        </div>
      )}

      {request.status === 'OPEN' && (
        <label className="sg-field">
          <span>Reply to the {who} <em>(once: it answers the request)</em></span>
          <TextareaField
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            limit={REPLY_MAX}
            placeholder="Write your answer…"
            disabled={busy}
          />
        </label>
      )}

      <div className="card-foot">
        <span>{request.status === 'CLOSED' && request.closedAt ? `Closed ${shortDate(request.closedAt)}` : ''}</span>
        <div className="btns">
          <button type="button" className="btn-del" disabled={busy} onClick={remove}>Delete</button>
          {request.status === 'OPEN' && (
            <>
              <button type="button" className="btn-no" disabled={busy} onClick={close}>Close without reply</button>
              <button type="button" className="btn-yes" disabled={busy || !reply.trim()} onClick={answer}>Send reply</button>
            </>
          )}
          {request.status === 'CLOSED' && (
            <button type="button" className="btn-no" disabled={busy} onClick={reopen}>Reopen</button>
          )}
        </div>
      </div>
      {note && <Flash kind={note.kind}>{note.text}</Flash>}
    </div>
  );
};

const TABS = [
  { id: 'OPEN', label: 'Open', icon: 'Inbox' },
  { id: 'ANSWERED', label: 'Answered', icon: 'Reply' },
  { id: 'CLOSED', label: 'Closed', icon: 'Archive' },
  { id: 'ALL', label: 'All requests', icon: 'List' },
];

const SENDERS = [
  { id: 'ALL', label: 'Everyone' },
  { id: 'CANDIDATE', label: 'Candidates' },
  { id: 'COMPANY', label: 'Companies' },
];

const AdminSupport = () => {
  const [items, setItems] = useState(null);
  const [tab, setTab] = useState('OPEN');
  const [from, setFrom] = useState('ALL');
  const [error, setError] = useState('');

  useEffect(() => {
    getSupportRequests()
      .then(setItems)
      .catch(() => setError('Could not load the requests — please refresh.'));
  }, []);

  const mine = useMemo(() => (items || []).filter((r) => from === 'ALL' || r.side === from), [items, from]);
  const counts = useMemo(
    () => Object.fromEntries(TABS.map((t) => [t.id, t.id === 'ALL' ? mine.length : mine.filter((r) => r.status === t.id).length])),
    [mine],
  );
  // Open ones per sender, for the switch; the bar counts them all.
  const openBySender = useMemo(() => Object.fromEntries(SENDERS.map((sd) => [
    sd.id, (items || []).filter((r) => r.status === 'OPEN' && (sd.id === 'ALL' || r.side === sd.id)).length,
  ])), [items]);

  useAdminBar({ openSupport: items ? openBySender.ALL : undefined });

  // Open ones oldest first (the longest waiting on top); the rest newest first.
  const visible = useMemo(() => {
    const list = mine.filter((r) => tab === 'ALL' || r.status === tab);
    const age = (r) => new Date(r.createdAt).getTime();
    return list.sort(tab === 'OPEN' ? (a, b) => age(a) - age(b) : (a, b) => age(b) - age(a));
  }, [mine, tab]);

  const changed = (updated) => setItems((list) => list.map((r) => (r.id === updated.id ? updated : r)));
  const deleted = (id) => setItems((list) => list.filter((r) => r.id !== id));

  return (
    <AdminPage narrow>
      <PageHead title="Support" sub="Requests sent from Help → Contact support by candidates and companies. Answer each one once, or close it without a reply.">
        <Segmented
          label="Sender"
          options={SENDERS.map((sd) => ({ ...sd, count: openBySender[sd.id], countTitle: `${openBySender[sd.id]} open` }))}
          value={from}
          onChange={setFrom}
        />
      </PageHead>

      <Tabs
        label="Which requests"
        tabs={TABS.map((t) => ({ ...t, count: items ? counts[t.id] : undefined, hot: t.id === 'OPEN' && counts.OPEN > 0 }))}
        value={tab}
        onChange={setTab}
      />

      {error && <Flash kind="err">{error}</Flash>}
      {items === null && !error && <p className="loading">Loading…</p>}
      {items && visible.length === 0 && (
        <div className="card">
          <Empty icon="Inbox">{tab === 'OPEN' ? 'Nothing waiting — every request is answered or closed.' : 'No requests here.'}</Empty>
        </div>
      )}

      {visible.map((r) => (
        <RequestAdminCard key={r.id} request={r} onChanged={changed} onDeleted={deleted} />
      ))}
    </AdminPage>
  );
};

export default AdminSupport;
