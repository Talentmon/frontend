import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import LiveList from 'components/ui/LiveList';
import { checkPayment, count, dateTime, errorText, eur, getPaymentsToSee, markSeen, shortDate } from '../adminApi';
import { useAdminToast } from '../components/AdminToast';
import HeadCard from '../components/HeadCard';
import { AdminPage, Avatar, BackLink, Badge, CardHead, Empty, LoadFailed, PageLoading } from '../components/PageParts';
import { useAddress } from '../listAddress';
import useCanEdit from '../useCanEdit';
import CopyId from './CopyId';
import { ADJUSTMENT, adjustmentState, creditsBack, paddleAnswer } from './words';
import './payments.scss';

// Admin → Dashboard → Payments and disputes: payments Talentmon couldn't finish by asking Paddle itself, and payments
// a company's bank disputed. Opened from "Waiting for you"; whatever is marked as seen leaves it.

const STUCK = {
  paid: { label: 'Paddle hasn’t finished it', tone: 'amber', text: 'Paddle took the money, but a day later it still hasn’t finished the payment.' },
  unreachable: { label: 'Paddle didn’t answer', tone: 'amber', text: 'Paddle couldn’t be asked whether this one was paid.' },
  completed: { label: 'Paid, no credits', tone: 'red', text: 'Paddle has it paid, but the credits couldn’t be added. Correct the balance on the company’s page.' },
};

/** A company and its payment, what is the matter with it, and what can be done. */
const Row = ({ company, payment, badge, children, seen, actions }) => (
  <div className="item money-row">
    <Avatar id={company.id} name={company.name} size="m" />
    <div className="item-text">
      <div className="item-line">
        <Link className="name-link" to={`/admin/companies/${company.id}`}>{company.name}</Link>
        <Badge dot tone={badge.tone}>{badge.label}</Badge>
      </div>
      {children}
      <span className="sub">
        {[payment.packageName && `${payment.packageName} · ${count(payment.credits, 'credit')}`, `bought ${dateTime(payment.at)}`, payment.by && `by ${payment.by}`].filter(Boolean).join(' · ')}
      </span>
      <div className="money-actions">
        <CopyId id={payment.paddleTransactionId} />
        {seen.seenAt ? <span className="muted small">Seen {shortDate(seen.seenAt)}{seen.seenBy && ` by ${seen.seenBy}`}</span> : actions}
      </div>
    </div>
  </div>
);

const PaymentsToSee = () => {
  const [shown, show] = useAddress({ show: 'OPEN' });
  const tab = shown.show === 'SEEN' ? 'SEEN' : 'OPEN';
  const [lists, setLists] = useState(null); // { OPEN, SEEN }
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(null); // { id, doing: 'check' | 'seen' }
  const toast = useAdminToast();
  const canEdit = useCanEdit();

  const load = useCallback(() => {
    setFailed(false);
    return Promise.all([getPaymentsToSee('OPEN'), getPaymentsToSee('SEEN')])
      .then(([OPEN, SEEN]) => setLists({ OPEN, SEEN }))
      .catch(() => setFailed(true));
  }, []);
  useEffect(() => { load(); }, [load]);

  const act = async (id, doing, action, failure) => {
    setBusy({ id, doing });
    try {
      toast(await action());
      await load();
    } catch (err) {
      toast.failed(errorText(err, failure));
    } finally {
      setBusy(null);
    }
  };
  const check = (payment) => act(payment.id, 'check', () => checkPayment(payment.id).then(paddleAnswer), 'Could not reach Paddle — please try again.');
  const seen = (kind, id) => act(id, 'seen', () => markSeen(kind, id).then(() => 'Marked as seen.'), 'Could not mark it — please try again.');
  const doing = (id) => busy?.id === id && busy.doing;
  const seenButton = (kind, id) => (
    <button type="button" className="btn compact" disabled={!!doing(id)} onClick={() => seen(kind, id)}><Icon name="Check" size={15} />{doing(id) === 'seen' ? 'Saving…' : 'Mark as seen'}</button>
  );

  const total = (list) => list && list.payments.length + list.disputes.length;
  const list = lists?.[tab];
  return (
    <AdminPage>
      <BackLink to="/admin">Dashboard</BackLink>
      <HeadCard
        icon="Wallet"
        title="Payments and disputes"
        sub="Talentmon asks Paddle by itself about every checkout left unpaid. Only what that couldn’t settle is here, and payments a bank disputed."
        label="Payment lists"
        tabs={[
          { id: 'OPEN', label: 'To look at', icon: 'Clock', count: total(lists?.OPEN), hot: true },
          { id: 'SEEN', label: 'Seen (last 50)', icon: 'CircleCheck', count: total(lists?.SEEN) },
        ]}
        of={['payment']}
        failed={failed}
        value={tab}
        onChange={(id) => show({ show: id })}
      />

      <ContentSwap id={failed ? 'failed' : tab} className="lists" fallback={<PageLoading kind="posts" />}>
        {failed ? (
          <LoadFailed onRetry={load}>The payments couldn’t be loaded.</LoadFailed>
        ) : list && (
          <div className="money-lists">
            <section className="card">
              <CardHead icon="Wallet" title="Payments without credits" sub="Check them with Paddle once more. A company that paid and still has no credits gets them on its page, with a correction." />
              <ContentSwap id={!list.payments.length}>
              {!list.payments.length && <Empty icon="CircleCheck" good={tab === 'OPEN'}>{tab === 'OPEN' ? 'Every payment is settled.' : 'None marked as seen.'}</Empty>}
              {list.payments.length > 0 && (
                <LiveList className="card-body items">
                  {list.payments.map((payment) => {
                    const state = STUCK[payment.paddleStatus] || STUCK.unreachable;
                    return (
                      <Row
                        key={payment.id}
                        company={payment.company}
                        payment={payment}
                        badge={state}
                        seen={payment}
                        actions={canEdit && (
                          <>
                            <button type="button" className="btn compact" disabled={!!doing(payment.id)} onClick={() => check(payment)}>{doing(payment.id) === 'check' ? 'Checking…' : 'Check with Paddle'}</button>
                            {seenButton('payments', payment.id)}
                          </>
                        )}
                      >
                        <p><b>{eur(payment.amountCents)}</b> · {state.text}</p>
                      </Row>
                    );
                  })}
                </LiveList>
              )}
              </ContentSwap>
            </section>

            <section className="card">
              <CardHead icon="Scale" title="Disputes" sub="A company’s bank asked for the money back. The credits come off the balance by themselves; answer the dispute in Paddle." />
              <ContentSwap id={!list.disputes.length}>
              {!list.disputes.length && <Empty icon="CircleCheck" good={tab === 'OPEN'}>{tab === 'OPEN' ? 'No dispute to look at.' : 'None marked as seen.'}</Empty>}
              {list.disputes.length > 0 && (
                <LiveList className="card-body items">
                  {list.disputes.map((dispute) => {
                    const { payment } = dispute;
                    return (
                      <Row key={dispute.id} company={payment.company} payment={payment} badge={adjustmentState(dispute)} seen={dispute} actions={canEdit && seenButton('disputes', dispute.id)}>
                        <p><b>{ADJUSTMENT[dispute.action]?.what || dispute.action} of {eur(dispute.amountCents)}</b> on {shortDate(dispute.happenedAt)}{dispute.reason && ` · ${dispute.reason}`}</p>
                        {dispute.action === 'chargeback' && payment.creditsTakenBack !== null && payment.credits !== null && <p>{creditsBack(payment)}</p>}
                      </Row>
                    );
                  })}
                </LiveList>
              )}
              </ContentSwap>
            </section>
          </div>
        )}
      </ContentSwap>
    </AdminPage>
  );
};

export default PaymentsToSee;
