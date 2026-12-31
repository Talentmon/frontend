import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import LiveList from 'components/ui/LiveList';
import TextareaField from 'components/ui/TextareaField';
import Unfold from 'components/ui/Unfold';
import { cn } from 'utils/cn';
import { count, dateTime, errorText, getAnnouncements, num, sendAnnouncement, shortDate, withdrawAnnouncement } from '../adminApi';
import { useAdminConfirm } from '../components/AdminDialog';
import { useAdminToast } from '../components/AdminToast';
import HeadCard from '../components/HeadCard';
import { AdminPage, Badge, CardHead, Empty, IconTile, LoadFailed, PageLoading } from '../components/PageParts';
import useCanEdit from '../useCanEdit';
import AccountPicker from './AccountPicker';
import './notifications.scss';

// Admin → Notifications: writes to the bell of everyone at once (maintenance, news), or of one account, and takes back
// what was sent. Opened from the menu under the admin's name, or from a company's or a candidate's page.

// Mirrors announcement.dto.ts on the backend.
const MIN = 3;
const TITLE_MAX = 80;
const TEXT_MAX = 500;

const companies = (n) => count(n, 'company', 'companies');
const candidates = (n) => count(n, 'candidate');
const TO = [
  { id: 'EVERYONE', label: 'Everyone', icon: 'Megaphone', who: (r) => `${companies(r.companies)} and ${candidates(r.candidates)}`, n: (r) => r.companies + r.candidates },
  { id: 'COMPANIES', label: 'All companies', icon: 'Building2', who: (r) => companies(r.companies), n: (r) => r.companies },
  { id: 'CANDIDATES', label: 'All candidates', icon: 'Users', who: (r) => candidates(r.candidates), n: (r) => r.candidates },
  { id: 'ONE', label: 'One account', icon: 'CircleUser', who: () => 'A company or a candidate' },
];
const BLANK = { title: '', text: '' };

/** As it looks in the bell. */
const Preview = ({ title, text }) => (
  <div className="bell-preview" aria-label="How it looks in the bell" role="img">
    <div><span className="bell-icon"><Icon name="Megaphone" size={18} /></span><b>{title.trim() || 'Title'}</b></div>
    <p>{text.trim() || 'What you write shows here.'} · <span className="muted">Just now</span></p>
  </div>
);

const Write = ({ receivers, startAccount, onSent }) => {
  const [to, setTo] = useState(startAccount ? 'ONE' : 'EVERYONE');
  const [account, setAccount] = useState(startAccount ?? null);
  const [{ title, text }, setWords] = useState(BLANK);
  const [busy, setBusy] = useState(false);
  const [dialog, confirm] = useAdminConfirm();
  const toast = useAdminToast();

  const one = to === 'ONE';
  const picked = TO.find((t) => t.id === to);
  const who = one ? account?.name : picked.who(receivers);
  const ready = title.trim().length >= MIN && text.trim().length >= MIN && (one ? !!account : picked.n(receivers) > 0);

  const send = async (e) => {
    e.preventDefault();
    if (!ready || busy) return;
    const sure = await confirm({
      icon: 'Megaphone',
      title: `Send it to ${who}?`,
      text: [`“${title.trim()}”`, `It is in ${one ? 'the account’s bell' : 'their bells'} at once${one && account.kind === 'CANDIDATE' ? '' : ', a company’s for its whole team'}. You can withdraw it later.`],
      confirmLabel: 'Send it',
    });
    if (!sure) return;
    setBusy(true);
    try {
      const { recipients } = await sendAnnouncement({ audience: one ? account.kind : to, accountId: one ? account.id : undefined, title: title.trim(), text: text.trim() });
      toast(one ? `Sent to ${account.name}.` : `Sent to ${count(recipients, 'account')}.`);
      setWords(BLANK);
      onSent();
    } catch (err) {
      toast.failed(errorText(err, 'Could not send it. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    // The dialog is a form too: inside this one, its answer would send this one again.
    <>
      {dialog}
      <form className="card" onSubmit={send}>
        <CardHead icon="Megaphone" title="New notification" sub="It shows in the bell. No email is sent." />
        <div className="card-body write">
          <fieldset className="to">
            <legend>To</legend>
            {TO.map(({ id, label, icon, who: whom }) => (
              <label key={id} className={cn('to-one', to === id && 'on')}>
                <input type="radio" name="to" checked={to === id} disabled={busy} onChange={() => setTo(id)} />
                <Icon name={icon} size={18} aria-hidden="true" />
                <span><b>{label}</b><span className="sub">{whom(receivers)}</span></span>
              </label>
            ))}
          </fieldset>
          <Unfold when={one}>{one && <AccountPicker account={account} onPick={setAccount} disabled={busy} />}</Unfold>
          <div>
            <label className="write-label" htmlFor="notification-title">Title</label>
            <input id="notification-title" className="field" value={title} maxLength={TITLE_MAX} disabled={busy} autoComplete="off" placeholder="Maintenance on Sunday, 22:00–23:00" onChange={(e) => setWords({ title: e.target.value, text })} />
          </div>
          <div>
            <label className="write-label" htmlFor="notification-text">Text</label>
            <TextareaField id="notification-text" value={text} limit={TEXT_MAX} disabled={busy} placeholder="Talentmon won’t be available for about an hour. Nothing you saved is affected." onChange={(e) => setWords({ title, text: e.target.value })} />
          </div>
          <div>
            <span className="write-label">In the bell</span>
            <Preview title={title} text={text} />
          </div>
          <button type="submit" className="btn primary" disabled={!ready || busy}><Icon name="Send" size={17} />{busy ? 'Sending…' : who ? `Send to ${who}` : 'Send'}</button>
        </div>
      </form>
    </>
  );
};

const sentTo = ({ audience, account }) => {
  if (!account) return TO.find((t) => t.id === audience).label;
  const place = account.kind === 'COMPANY' ? 'companies' : 'candidates';
  return <Link className="name-link" to={`/admin/${place}/${account.id}`}>{account.name}</Link>;
};

const Sent = ({ notification: n, onWithdraw, busy }) => (
  <div className={cn('item sent', n.withdrawnAt && 'done')}>
    <IconTile icon={n.account ? 'CircleUser' : TO.find((t) => t.id === n.audience).icon} tone={n.withdrawnAt ? 'grey' : undefined} size="s" iconSize={18} />
    <div className="item-text">
      <div className="item-line"><b>{n.title}</b>{n.withdrawnAt && <Badge dot>Withdrawn {shortDate(n.withdrawnAt)}</Badge>}</div>
      <p className="typed">{n.text}</p>
      <span className="sub">To {sentTo(n)}{!n.account && ` · ${count(n.recipients, 'account')}`}{!n.withdrawnAt && ` · ${n.read === 0 ? 'nobody has read it yet' : n.account ? 'read' : `${num(n.read)} read it`}`}</span>
      <span className="sub">{dateTime(n.sentAt)}{n.sentBy && ` · ${n.sentBy}`}</span>
      {onWithdraw && !n.withdrawnAt && <button type="button" className="btn compact" disabled={busy} onClick={onWithdraw}><Icon name="Undo2" size={15} />{busy ? 'Withdrawing…' : 'Withdraw'}</button>}
    </div>
  </div>
);

const AdminNotifications = () => {
  const { state } = useLocation();
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [dialog, confirm] = useAdminConfirm();
  const canEdit = useCanEdit();
  const toast = useAdminToast();

  const load = useCallback(() => {
    setFailed(false);
    return getAnnouncements().then(setData).catch(() => setFailed(true));
  }, []);
  useEffect(() => { load(); }, [load]);

  const withdraw = async (n) => {
    const sure = await confirm({
      icon: 'Undo2',
      title: 'Withdraw this notification?',
      text: [`“${n.title}”`, `It disappears from ${n.account ? 'the account’s bell' : 'every bell'}${n.read > 0 ? ', though it has been read' : ''}. Nobody is told that it was withdrawn.`],
      confirmLabel: 'Withdraw it',
    });
    if (!sure) return;
    setBusyId(n.id);
    try {
      await withdrawAnnouncement(n.id);
      toast('The notification is withdrawn.');
    } catch (err) {
      toast.failed(errorText(err, 'Could not withdraw it. Please try again.'));
    }
    await load();
    setBusyId(null);
  };

  return (
    <AdminPage>
      <HeadCard icon="Megaphone" title="Notifications" sub="Write to everyone at once, about maintenance or news, or to one account." />
      {dialog}
      <ContentSwap id={failed ? 'failed' : 'notifications'} fallback={<PageLoading kind="posts" />}>
      {failed ? (
        <LoadFailed onRetry={load}>The notifications couldn’t be loaded.</LoadFailed>
      ) : data && (
        <div className={cn('notifications', !canEdit && 'reading')}>
          {canEdit && <Write receivers={data.receivers} startAccount={state?.account} onSent={load} />}
          <section className="card">
            <CardHead icon="Clock" title="Sent" sub="The last 50, the newest first" />
            <ContentSwap id={!data.sent.length}>
              {data.sent.length
                ? <LiveList className="card-body items">{data.sent.map((n) => <Sent key={n.id} notification={n} busy={busyId === n.id} onWithdraw={canEdit && (() => withdraw(n))} />)}</LiveList>
                : <Empty icon="Megaphone">Nothing sent yet.</Empty>}
            </ContentSwap>
          </section>
        </div>
      )}
      </ContentSwap>
    </AdminPage>
  );
};

export default AdminNotifications;
