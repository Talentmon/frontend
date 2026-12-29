import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import LiveList from 'components/ui/LiveList';
import TextareaField from 'components/ui/TextareaField';
import { dateTime, deleteSupportRequest, errorText, getSupportRequests, shortDate, updateSupportRequest } from '../adminApi';
import { useAdminConfirm } from '../components/AdminDialog';
import { useAdminBar } from '../components/AdminLayout';
import { useAdminToast } from '../components/AdminToast';
import HeadCard from '../components/HeadCard';
import { AdminPage, Avatar, Badge, Empty, LoadFailed, PageLoading, Segmented } from '../components/PageParts';
import { useAddress } from '../listAddress';
import { requestStatus, requestType } from '../requests';
import useCanEdit from '../useCanEdit';
import './support.scss';

// Admin → Support: the requests sent from Help → Contact support by candidates and companies (a company's request
// also names the team member who sent it). The team answers each one once, which is final, or closes it without a
// reply (and can reopen it). The sender hears about either in the bell (a company: the whole team). The list and
// the sender are in the address.

const REPLY_MAX = 2000;

const TABS = [
  { id: 'OPEN', label: 'Open', icon: 'MessageSquare', hot: true },
  { id: 'ANSWERED', label: 'Answered', icon: 'Send' },
  { id: 'CLOSED', label: 'Closed', icon: 'CircleCheck' },
  { id: 'ALL', label: 'All requests', icon: 'Layers' },
];
const SENDERS = [
  { id: 'ALL', label: 'Everyone' },
  { id: 'CANDIDATE', label: 'Candidates' },
  { id: 'COMPANY', label: 'Companies' },
];
const inTab = (tab) => (r) => tab === 'ALL' || r.status === tab;
const isFrom = (sender) => (r) => sender === 'ALL' || r.side === sender;
const time = (r) => new Date(r.createdAt).getTime();

const Sender = ({ request: { side, company, candidate, member } }) => {
  const fromCompany = side === 'COMPANY';
  const sender = (fromCompany ? company : candidate) || { id: side, name: 'Unknown sender' };
  const sentBy = member ? `${member.name || member.email}${member.name && member.email ? ` (${member.email})` : ''}` : 'a former member';
  const name = sender.name || 'No name yet';
  return (
    <>
      <Avatar id={sender.id} name={name} size="m" />
      <div>
        {company || candidate ? <Link className="name-link" to={`/admin/${fromCompany ? 'companies' : 'candidates'}/${sender.id}`}>{name}</Link> : <b>{name}</b>}
        <span className="sub">
          {fromCompany ? `Company · sent by ${sentBy}` : `Candidate · ${sender.email || '—'}`}
          {sender.deletedAt && ' · deleted'}
        </span>
      </div>
    </>
  );
};

const RequestCard = ({ request, canEdit, confirm, onChanged, onDeleted }) => {
  const [replying, setReplying] = useState(false);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(null); // 'reply', 'delete', 'close' or 'reopen', while it's being done
  const toast = useAdminToast();
  const who = request.side === 'COMPANY' ? 'company' : 'candidate';
  const status = requestStatus(request.status);
  const open = request.status === 'OPEN';
  const closed = request.status === 'CLOSED';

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
  const change = async (dto) => onChanged({ ...request, ...(await updateSupportRequest(request.id, dto)) });

  const answer = async () => {
    const sure = await confirm({
      icon: 'Send',
      title: 'Send this reply?',
      text: 'It is final: the request is answered and can’t get a second reply.',
      confirmLabel: 'Send reply',
    });
    if (sure) run(() => change({ reply: reply.trim() }), `Sent — the ${who} has been notified.`, 'reply');
  };
  const remove = async () => {
    const sure = await confirm({
      icon: 'Trash2',
      danger: true,
      title: 'Delete this request?',
      text: `It’s gone for good, and the ${who} won’t see it any more.`,
      confirmLabel: 'Delete request',
    });
    if (!sure) return;
    run(async () => {
      await deleteSupportRequest(request.id);
      onDeleted(request.id);
    }, 'Request deleted.', 'delete');
  };

  return (
    <section className="card post">
      <div className="post-head"><Sender request={request} /><Badge dot tone={status.tone}>{status.label}</Badge></div>
      <div className="post-text">
        <div className="request-head">
          <span className="caps">#{request.number}</span>
          <span className="tag">{requestType(request.type)}</span>
          <span className="muted small" title={dateTime(request.createdAt)}>{shortDate(request.createdAt)}</span>
        </div>
        <p className="typed">{request.message}</p>
        {request.userAgent && <p className="request-browser" title="The sender’s browser">{request.userAgent}</p>}
        {request.status === 'ANSWERED' && <div className="reply"><b>Your reply · {shortDate(request.repliedAt)}</b><p className="typed">{request.reply}</p></div>}
      </div>

      <ContentSwap id={open && replying}>
        {open && replying ? (
          <div className="answer">
            <label>
              <span className="answer-label">Reply to the {who} <span>(once: it answers the request)</span></span>
              <TextareaField value={reply} onChange={(e) => setReply(e.target.value)} limit={REPLY_MAX} disabled={!!busy} autoFocus />
            </label>
            <div className="actions">
              <button type="button" className="btn" disabled={!!busy} onClick={() => setReplying(false)}>Cancel</button>
              <button type="button" className="btn primary" disabled={!!busy || !reply.trim()} onClick={answer}><Icon name="Send" size={17} />{busy ? 'Sending…' : 'Send reply'}</button>
            </div>
          </div>
        ) : (canEdit || closed) && (
          <div className="card-foot">
            {closed && <span className="muted">Closed {shortDate(request.closedAt)}</span>}
            {canEdit && (
              <div className="actions">
                <button type="button" className="btn compact quiet danger" disabled={!!busy} onClick={remove}><Icon name="Trash2" size={16} />{busy === 'delete' ? 'Deleting…' : 'Delete'}</button>
                {closed && <button type="button" className="btn compact" disabled={!!busy} onClick={() => run(() => change({ status: 'OPEN' }), 'Reopened.', 'reopen')}><Icon name="Undo2" size={16} />{busy === 'reopen' ? 'Saving…' : 'Reopen'}</button>}
                {open && (
                  <>
                    <button type="button" className="btn compact quiet" disabled={!!busy} onClick={() => run(() => change({ status: 'CLOSED' }), `Closed — the ${who} has been notified.`, 'close')}>{busy === 'close' ? 'Closing…' : 'Close without reply'}</button>
                    <button type="button" className="btn compact primary" disabled={!!busy} onClick={() => setReplying(true)}><Icon name="MessageSquare" size={16} />Reply</button>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </ContentSwap>
    </section>
  );
};

const AdminSupport = () => {
  const [shown, show] = useAddress({ show: 'OPEN', from: 'ALL' });
  const tab = TABS.some((t) => t.id === shown.show) ? shown.show : 'OPEN';
  const from = SENDERS.some((s) => s.id === shown.from) ? shown.from : 'ALL';
  const [items, setItems] = useState(null);
  const [failed, setFailed] = useState(false);
  const [dialog, confirm] = useAdminConfirm();
  const canEdit = useCanEdit();

  const load = () => {
    setFailed(false);
    getSupportRequests().then(setItems).catch(() => setFailed(true));
  };
  useEffect(load, []);

  // The open ones of each sender, for the switch; the bar counts them all.
  const openFrom = (sender) => items?.filter(isFrom(sender)).filter(inTab('OPEN')).length;
  useAdminBar({ openSupport: openFrom('ALL') });

  const ofSender = useMemo(() => items?.filter(isFrom(from)), [items, from]);
  // Open ones oldest first (the longest waiting on top); the rest newest first.
  const visible = useMemo(() => ofSender?.filter(inTab(tab)).sort((a, b) => (tab === 'OPEN' ? time(a) - time(b) : time(b) - time(a))), [ofSender, tab]);

  return (
    <AdminPage>
      {dialog}
      <HeadCard
        icon="LifeBuoy"
        title="Support"
        sub="Requests sent from Help → Contact support by candidates and companies. Answer each one once, or close it without a reply."
        label="Request lists"
        tabs={TABS.map((t) => ({ ...t, count: ofSender?.filter(inTab(t.id)).length }))}
        of={['request']}
        failed={failed}
        value={tab}
        onChange={(id) => show({ show: id })}
      >
        <Segmented
          label="Sender"
          options={SENDERS.map((s) => ({ ...s, count: openFrom(s.id), countTitle: `${openFrom(s.id)} open` }))}
          value={from}
          onChange={(id) => show({ from: id })}
        />
      </HeadCard>

      <ContentSwap id={failed ? 'failed' : `${from}|${tab}|${!visible?.length}`} className="lists" fallback={<PageLoading kind="posts" />}>
        {failed ? <LoadFailed onRetry={load}>The requests couldn’t be loaded.</LoadFailed> : items && (
          <>
            {!visible.length && (
              <section className="card">
                <Empty good icon="LifeBuoy">{tab === 'OPEN' ? 'Nothing waiting — every request is answered or closed.' : 'No requests here.'}</Empty>
              </section>
            )}
            <LiveList className="posts">
              {visible.map((r) => (
                <RequestCard
                  key={r.id}
                  request={r}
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

export default AdminSupport;
