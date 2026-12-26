import { Fragment, useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import Icon from 'components/AppIcon';
import { REQUEST_STATUSES, REQUEST_TYPE_BY_VALUE } from '../../candidate/candidate-help/supportApi';
import {
  checkPayment,
  companyVisual,
  COMPANY_STATUS,
  dateTime,
  DELETION_REASON_LABEL,
  errorText,
  eur,
  getCompanyPage,
  getCompanyTransactions,
  getMe,
  shortDate,
} from '../adminApi';
import AdminLoadError from '../components/AdminLoadError';
import CorrectBalanceDialog from './CorrectBalanceDialog';
import { fieldValue, PROFILE_FIELDS } from './profileFields';
import '../styles.scss';
import './companies.scss';
import '../support/support.scss';
import './companyPage.scss';

// Admin → Companies → one company: its credits and money, every payment and change of balance, the team, its
// support requests and its profile. A billing error is put right here: a balance corrected, or a payment that
// brought no credits checked with Paddle. Refunds are made in Paddle and show up by themselves.

const CHECKOUT_OPEN_MS = 60 * 60_000;

const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** A payment's state in a word, in the tone of the status pills. */
const paymentState = (payment) => {
  if (payment.status === 'REFUNDED') {
    const disputed = payment.adjustments.some((a) => a.action === 'chargeback' && a.status === 'approved');
    return disputed ? { label: 'Disputed', tone: 'empty' } : { label: 'Refunded', tone: 'dormant' };
  }
  if (payment.status === 'SUCCEEDED') return payment.refundedCents > 0 ? { label: 'Partly refunded', tone: 'watch' } : { label: 'Paid', tone: 'active' };
  if (payment.status === 'FAILED') return { label: 'Payment failed', tone: 'empty' };
  return Date.now() - new Date(payment.at).getTime() < CHECKOUT_OPEN_MS ? { label: 'Checkout open', tone: 'never' } : { label: 'Not paid', tone: 'dormant' };
};
const isUnpaid = (payment) => payment.status === 'PENDING' || payment.status === 'FAILED';

// Paddle's words for money going back, in ours.
const ADJUSTMENT_LABEL = {
  refund: 'Refund',
  credit: 'Refund',
  chargeback: 'Dispute',
  chargeback_warning: 'Warning of a dispute',
  chargeback_reverse: 'Dispute won',
  chargeback_warning_reverse: 'Warning withdrawn',
  credit_reverse: 'Refund undone',
};
const ADJUSTMENT_STATUS = {
  pending_approval: 'waiting for Paddle to approve it',
  rejected: 'refused by Paddle',
  reversed: 'undone',
};

const CopyId = ({ id }) => {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <button
      type="button"
      className="cp-id mono"
      title="Copy the ID, then search for it in Paddle → Transactions"
      aria-label={`Copy Paddle ID ${id}`}
      onClick={() => navigator.clipboard?.writeText(id).then(() => setCopied(true), () => {})}
    >
      {copied ? 'Copied' : `${id.slice(0, 8)}…${id.slice(-4)}`}
      <Icon name={copied ? 'Check' : 'Copy'} size={13} />
    </button>
  );
};

const Payments = ({ payments, canEdit, checkingId, onCheck }) => {
  const [showUnpaid, setShowUnpaid] = useState(false);
  const unpaid = payments.filter(isUnpaid).length;
  const shown = showUnpaid ? payments : payments.filter((p) => !isUnpaid(p));

  return (
    <div className="card tbl-card mb">
      <div className="tbl-head">
        <div>
          <h3>Payments</h3>
          <div className="csub" style={{ margin: 0 }}>Refunds are made in Paddle (search there by the ID) and show up here by themselves.</div>
        </div>
        {unpaid > 0 && (
          <button type="button" className="btn-no" aria-pressed={showUnpaid} onClick={() => setShowUnpaid((on) => !on)}>
            {showUnpaid ? 'Hide' : 'Show'} {count(unpaid, 'unpaid checkout')}
          </button>
        )}
      </div>
      {!shown.length ? (
        <p className="dir-empty">{unpaid ? 'No payment has gone through.' : 'No payments yet.'}</p>
      ) : (
        <div className="tbl-scroll">
          <table className="cp-table">
            <thead>
              <tr>
                <th>Date</th><th>Package</th><th>By</th><th className="num">Amount</th><th className="num">Left to you</th><th>Status</th><th>Paddle ID</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => {
                const state = paymentState(p);
                return (
                  <Fragment key={p.id}>
                    <tr className={p.adjustments.length ? 'has-more' : undefined}>
                      <td title={dateTime(p.at)}>{shortDate(p.at)}</td>
                      <td>{p.packageName || '—'}{p.credits !== null && <span className="co-sub">{count(p.credits, 'credit')}</span>}</td>
                      <td>{p.by || '—'}</td>
                      <td className="num mono">{eur(p.amountCents)}</td>
                      <td className="num mono">{isUnpaid(p) ? '—' : p.netCents === null ? <span className="muted" title="Paddle’s fee isn’t recorded for this payment.">not known</span> : eur(p.netCents)}</td>
                      <td>
                        <span className={`pill ${state.tone}`}>{state.label}</span>
                        {isUnpaid(p) && canEdit && (
                          <button type="button" className="cp-check" disabled={checkingId === p.id} onClick={() => onCheck(p)}>
                            {checkingId === p.id ? 'Checking…' : 'Check with Paddle'}
                          </button>
                        )}
                      </td>
                      <td><CopyId id={p.paddleTransactionId} /></td>
                    </tr>
                    {p.adjustments.length > 0 && (
                      <tr className="cp-more">
                        <td colSpan={7}>
                          {p.adjustments.map((a) => (
                            <span key={a.id}>
                              <b>{ADJUSTMENT_LABEL[a.action] || a.action} of {eur(a.amountCents)}</b>
                              {[shortDate(a.happenedAt), ADJUSTMENT_STATUS[a.status], a.reason].filter(Boolean).map((part) => ` · ${part}`)}
                            </span>
                          ))}
                          {p.creditsTakenBack !== null && p.credits !== null && (
                            <span>
                              {p.creditsTakenBack === p.credits
                                ? `Its ${count(p.credits, 'credit')} came off the balance.`
                                : `${p.creditsTakenBack} of its ${count(p.credits, 'credit')} came off the balance: the rest was already spent.`}
                            </span>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

const TX_LABEL = {
  PURCHASE: (t) => `Bought ${t.packageName ? `the ${t.packageName} package` : 'credits'}`,
  UNLOCK: (t) => `Unlocked ${t.candidateName || 'a profile'}`,
  REFUND: (t) => (t.paidCents > 0 ? 'Refund undone' : 'Refund'),
  ADJUSTMENT: () => 'Correction',
};

const History = ({ history, loadingMore, onMore }) => (
  <div className="card tbl-card mb">
    <div className="tbl-head">
      <div><h3>Balance history</h3><div className="csub" style={{ margin: 0 }}>Every change of the balance. The company sees the same in its own History, without the names of admins.</div></div>
    </div>
    {!history ? <p className="dir-empty">Loading…</p> : !history.items.length ? <p className="dir-empty">Nothing has changed the balance yet.</p> : (
      <>
        <div className="tbl-scroll">
          <table className="cp-table">
            <thead><tr><th>Date</th><th>What</th><th>By</th><th className="num">Amount</th><th className="num">Credits</th><th className="num">Balance</th></tr></thead>
            <tbody>
              {history.items.map((t) => (
                <tr key={t.id}>
                  <td className="cp-when">{dateTime(t.createdAt)}</td>
                  <td>{TX_LABEL[t.type](t)}{t.note && <span className="co-sub">{t.note}</span>}</td>
                  <td>{t.by || (t.type === 'ADJUSTMENT' ? (t.admin ? `${t.admin} (admin)` : 'Talentmon') : t.type === 'REFUND' ? 'Paddle' : '—')}</td>
                  <td className="num mono">{t.paidCents ? eur(t.paidCents) : '—'}</td>
                  <td className={`num mono ${t.amount > 0 ? 'cp-in' : t.amount < 0 ? 'cp-out' : ''}`}>{t.amount > 0 && '+'}{t.amount < 0 && '−'}{Math.abs(t.amount)}</td>
                  <td className="num mono">{t.balanceAfter}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {history.items.length < history.total && (
          <div className="cp-foot">
            <span className="muted">{history.items.length} of {history.total}</span>
            <button type="button" className="btn-no" disabled={loadingMore} onClick={onMore}>{loadingMore ? 'Loading…' : 'Show more'}</button>
          </div>
        )}
      </>
    )}
  </div>
);

const Team = ({ team }) => (
  <div className="card">
    <div className="card-h"><h3>Team</h3><span className="tag">{team.length || ''}</span></div>
    {!team.length && <p className="csub" style={{ margin: 0 }}>Nobody is on the team.</p>}
    <ul className="cp-list">
      {team.map((m) => (
        <li key={m.id}>
          <div><b>{m.name || m.email}</b>{m.name && <span className="co-sub">{m.email}</span>}</div>
          <div className="cp-right">
            {m.status === 'PENDING' ? <span className="pill watch">Invited {shortDate(m.invitedAt)}</span> : m.role === 'OWNER' && <span className="pill dormant">Owner</span>}
            {m.status !== 'PENDING' && <span className="co-sub">{m.lastSignInAt ? `Last sign-in ${shortDate(m.lastSignInAt)}` : 'No sign-in recorded'}</span>}
          </div>
        </li>
      ))}
    </ul>
  </div>
);

const Requests = ({ support }) => (
  <div className="card">
    <div className="card-h">
      <h3>Support requests</h3>
      {support.total > 0 && <Link className="cp-link" to="/admin/support">Open Support</Link>}
    </div>
    {!support.total && <p className="csub" style={{ margin: 0 }}>It hasn’t written to support.</p>}
    <ul className="cp-list">
      {support.items.map((r) => {
        const status = REQUEST_STATUSES[r.status] || REQUEST_STATUSES.OPEN;
        return (
          <li key={r.id}>
            <div className="cp-text">
              <b>#{r.number} · {(REQUEST_TYPE_BY_VALUE[r.type] || REQUEST_TYPE_BY_VALUE.OTHER).short}</b>
              <span className="co-sub">{r.message}</span>
            </div>
            <div className="cp-right"><span className={`sp-status ${status.tone}`}>{status.label}</span><span className="co-sub">{shortDate(r.createdAt)}</span></div>
          </li>
        );
      })}
    </ul>
    {support.total > support.items.length && <p className="csub cp-rest">And {support.total - support.items.length} older.</p>}
  </div>
);

const Profile = ({ company }) => (
  <div className="card">
    <div className="card-h">
      <h3>Company profile</h3>
      {!company.deletedAt && <a className="cp-link" href={`/company-details/${company.id}`} target="_blank" rel="noreferrer">See it as candidates do</a>}
    </div>
    <dl className="dir-grid">
      {PROFILE_FIELDS.map((field) => (
        <div key={field.key}><dt>{field.label}</dt><dd>{fieldValue(field, company)}</dd></div>
      ))}
      <div><dt>Pays in</dt><dd>{company.paymentCurrency || <span className="muted">—</span>}</dd></div>
      <div><dt>Reviews</dt><dd>{company.reviews.total ? `${company.reviews.averageRating.toFixed(1)}★ · ${company.reviews.total}` : <span className="muted">—</span>}</dd></div>
      {company.description && <div className="wide"><dt>About</dt><dd className="cp-about">{company.description}</dd></div>}
      {company.deletionComment && <div className="wide"><dt>Comment when deleting</dt><dd className="cp-about">{company.deletionComment}</dd></div>}
    </dl>
  </div>
);

const CompanyPage = () => {
  const { companyId } = useParams();
  const [data, setData] = useState(null);
  const [history, setHistory] = useState(null);
  const [failed, setFailed] = useState(null); // 'missing' | 'error'
  const [loadingMore, setLoadingMore] = useState(false);
  const [canEdit, setCanEdit] = useState(false);
  const [correcting, setCorrecting] = useState(false);
  const [checkingId, setCheckingId] = useState(null);
  const [flash, setFlash] = useState(null);

  const load = useCallback(
    () =>
      Promise.all([getCompanyPage(companyId), getCompanyTransactions(companyId, 1)])
        .then(([page, transactions]) => {
          setData(page);
          setHistory(transactions);
          setFailed(null);
        })
        .catch((err) => setFailed([400, 404].includes(err?.response?.status) ? 'missing' : 'error')),
    [companyId],
  );

  useEffect(() => {
    setData(null);
    setHistory(null);
    setFlash(null);
    load();
  }, [load]);

  // An analyst reads; owners and admins also put things right.
  useEffect(() => {
    getMe().then((me) => setCanEdit(me.role !== 'ANALYST')).catch(() => {});
  }, []);

  const more = () => {
    setLoadingMore(true);
    getCompanyTransactions(companyId, history.page + 1)
      .then((next) => setHistory((prev) => ({ ...next, items: [...prev.items, ...next.items.filter((t) => !prev.items.some((p) => p.id === t.id))] })))
      .catch(() => setFlash({ kind: 'err', text: 'Could not load more of the history — please try again.' }))
      .finally(() => setLoadingMore(false));
  };

  const check = async (payment) => {
    setCheckingId(payment.id);
    setFlash(null);
    try {
      const { status } = await checkPayment(payment.id);
      if (status === 'SUCCEEDED') {
        await load();
        setFlash({ kind: 'ok', text: 'Paddle has it paid, so its credits are on the balance now.' });
      } else {
        setFlash({ kind: 'ok', text: 'Paddle says this checkout was never paid, so there is nothing to add.' });
      }
    } catch (err) {
      setFlash({ kind: 'err', text: errorText(err, 'Could not reach Paddle — please try again.') });
    } finally {
      setCheckingId(null);
    }
  };

  const corrected = (amount, balance) => {
    setCorrecting(false);
    setFlash({ kind: 'ok', text: `${count(Math.abs(amount), 'credit')} ${amount > 0 ? 'added' : 'taken off'}. The balance is ${balance} now, and the company has been told.` });
    load();
  };

  const company = data?.company;
  const visual = company && companyVisual(company.id, company.name);
  const status = data?.status && COMPANY_STATUS[data.status];
  const { credits, money } = data || {};
  const netUnknown = money && money.payout.unknownCount > 0 && money.payout.unknownCount === money.purchaseCount;

  return (
    <div className="admin-panel">
      <main className="page">
        <div className="wrap">
          <Link className="cp-back" to="/admin/companies"><Icon name="ArrowLeft" size={16} />Companies</Link>

          {failed === 'missing' && <div className="card"><p className="dir-empty" style={{ padding: 0 }}>There is no such company.</p></div>}
          {failed === 'error' && <AdminLoadError text="The company couldn’t be loaded." onRetry={load} />}
          {!data && !failed && <p className="dir-empty">Loading…</p>}

          {data && (
            <>
              <div className="phead">
                <div className="cp-who">
                  <span className="co-logo" style={{ background: visual.color }}>{visual.initial}</span>
                  <div>
                    <h1>{company.name}</h1>
                    <p>
                      {[company.email, [company.location, company.country].filter(Boolean).join(', '), `registered ${shortDate(company.createdAt)}`].filter(Boolean).join(' · ')}
                    </p>
                    <div className="cp-pills">
                      {status && <span className={`pill ${data.status}`} title={status.title}>{status.label}</span>}
                      {company.deletedAt && <span className="pill deleted">Deleted {shortDate(company.deletedAt)}{company.deletionReason && ` · ${DELETION_REASON_LABEL[company.deletionReason]}`}</span>}
                      {company.missingFields.length > 0 && <span className="pill incomplete">Profile incomplete</span>}
                    </div>
                  </div>
                </div>
                {canEdit && !company.deletedAt && (
                  <button type="button" className="btn-yes" onClick={() => setCorrecting(true)}>Correct the balance</button>
                )}
              </div>

              {flash && <div className={`flash ${flash.kind}`} role="status">{flash.text}</div>}
              {data.support.open > 0 && (
                <div className="note amber mb">
                  <b>{count(data.support.open, 'support request')}</b> {data.support.open === 1 ? 'waits' : 'wait'} for an answer. <Link className="cp-link" to="/admin/support">Open Support</Link>
                </div>
              )}

              <div className="kpis five">
                <div className="kpi hero">
                  <div className="kl">Balance</div>
                  <div className="kn">{credits.balance}</div>
                  <div className="kd">{credits.runwayMonths === null ? 'nothing spent in 30 days' : `${credits.spentLast30d} spent in 30 days, lasts ${credits.runwayMonths < 1 ? 'under a month' : `~${credits.runwayMonths} mo`}`}</div>
                </div>
                <div className="kpi">
                  <div className="kl">Paid</div>
                  <div className="kn">{eur(money.paidCents)}</div>
                  <div className="kd">{count(money.purchaseCount, 'purchase')}</div>
                  {money.refundedCents > 0 && <div className="kd warn">after {eur(money.refundedCents)} refunded</div>}
                </div>
                <div className="kpi">
                  <div className="kl">Left to you</div>
                  <div className="kn">{netUnknown ? '—' : eur(money.payout.netCents)}</div>
                  {!netUnknown && <div className="kd">after {eur(money.payout.vatCents)} VAT, {eur(money.payout.feeCents)} Paddle fee</div>}
                  {money.payout.unknownCount > 0 && <div className="kd warn">{!netUnknown && 'without '}{count(money.payout.unknownCount, 'purchase')} ({eur(money.payout.unknownCents)}), fee not known</div>}
                </div>
                <div className="kpi">
                  <div className="kl">Credits bought / spent</div>
                  <div className="kn">{credits.bought} / {credits.spent}</div>
                  {credits.corrected !== 0 && <div className="kd">{credits.corrected > 0 ? '+' : '−'}{Math.abs(credits.corrected)} by corrections</div>}
                </div>
                <div className="kpi">
                  <div className="kl">Hired</div>
                  <div className="kn">{data.hires}</div>
                  <div className="kd">of {count(data.unlocks, 'unlocked profile')}</div>
                </div>
              </div>

              <Payments payments={data.payments} canEdit={canEdit && !company.deletedAt} checkingId={checkingId} onCheck={check} />
              <History history={history} loadingMore={loadingMore} onMore={more} />
              <div className="grid2 mb cp-pair">
                <Team team={data.team} />
                <Requests support={data.support} />
              </div>
              <Profile company={company} />

              {correcting && (
                <CorrectBalanceDialog company={company} balance={credits.balance} onClose={() => setCorrecting(false)} onStale={load} onDone={corrected} />
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default CompanyPage;
