import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { scrollToSection } from 'components/ui/appScroll';
import Icon from 'components/AppIcon';
import {
  checkPayment,
  COMPANY_STATUS,
  count,
  dateTime,
  DELETION_REASON_LABEL,
  errorText,
  eur,
  getCompanyPage,
  getCompanyTransactions,
  markCompanyChecked,
  removeLogo,
  restoreCompany,
  shortDate,
} from '../adminApi';
import { useAdminConfirm } from '../components/AdminDialog';
import AdminRecord from '../components/AdminRecord';
import AdminTable from '../components/AdminTable';
import { useAdminToast } from '../components/AdminToast';
import { AdminPage, Avatar, BackLink, Badge, CardHead, Empty, IconTile, LoadFailed, ManyUploads, MoreFoot, Note, PageLoading, Stars, Strip } from '../components/PageParts';
import RemovePictureDialog from '../components/RemovePictureDialog';
import SearchesCard from '../components/SearchesCard';
import SupportRequestsCard from '../components/SupportRequestsCard';
import { useWayBack } from '../listAddress';
import CopyId from '../payments/CopyId';
import { ADJUSTMENT, adjustmentState, creditsBack, paddleAnswer } from '../payments/words';
import useCanEdit from '../useCanEdit';
import CorrectBalanceDialog from './CorrectBalanceDialog';
import DeleteCompanyDialog from './DeleteCompanyDialog';
import { DoubtsText, PossiblyFake, registerOf } from './doubts';
import { fieldValue, PROFILE_FIELDS } from './profileFields';
import SuspendCompanyDialog from './SuspendCompanyDialog';
import { formatNumber } from 'utils/numbers';
import './companyPage.scss';

// Admin → Companies → one company: its credits and money, every payment and change of balance, the team, its
// support requests and its profile. A billing error is put right here: a balance corrected, or a payment that
// brought no credits checked with Paddle. Refunds are made in Paddle and show up by themselves. A company that breaks
// the Terms is suspended here, and let back in.

const SECTIONS = [
  { id: 'payments', label: 'Payments', icon: 'Wallet' },
  { id: 'history', label: 'Balance history', icon: 'Coins' },
  { id: 'searches', label: 'What it searches for', icon: 'Search' },
  { id: 'team', label: 'Team', icon: 'Users' },
  { id: 'support', label: 'Support requests', icon: 'LifeBuoy' },
  { id: 'profile', label: 'Company profile', icon: 'Building2' },
];

// ---- Payments ----
const CHECKOUT_OPEN_MS = 60 * 60_000;

/** A payment's state in a word. */
const paymentState = (payment) => {
  if (payment.status === 'REFUNDED') {
    const disputed = payment.adjustments.some((a) => a.action === 'chargeback' && a.status === 'approved');
    return disputed ? { label: 'Disputed', tone: 'red' } : { label: 'Refunded' };
  }
  if (payment.status === 'SUCCEEDED') return payment.refundedCents > 0 ? { label: 'Partly refunded', tone: 'amber' } : { label: 'Paid', tone: 'green' };
  if (payment.status === 'FAILED') return { label: 'Payment failed', tone: 'red' };
  return Date.now() - new Date(payment.at).getTime() < CHECKOUT_OPEN_MS ? { label: 'Checkout open', tone: 'blue' } : { label: 'Not paid' };
};
const isUnpaid = (payment) => payment.status === 'PENDING' || payment.status === 'FAILED';

/** Each payment, and under it a row for whatever was given back of it. */
const paymentRows = (payments) => payments.flatMap((payment) => {
  const { adjustments, creditsTakenBack, credits } = payment;
  const newestCounted = adjustments.find((a) => a.netCents !== null);
  return [
    { id: payment.id, payment },
    ...adjustments.map((adjustment) => ({
      id: adjustment.id,
      adjustment,
      note: [adjustment.reason, adjustment === newestCounted && creditsTakenBack !== null && credits !== null && creditsBack(payment)].filter(Boolean).join(' · '),
    })),
  ];
});

const back = (cents) => (cents === null ? '—' : <b className="red">{eur(-cents)}</b>);
const paymentColumns = ({ canEdit, checkingId, answers, onCheck }) => [
  { id: 'date', label: 'Date', cell: ({ payment, adjustment }) => <span className="nowrap">{payment ? dateTime(payment.at) : shortDate(adjustment.happenedAt)}</span> },
  {
    id: 'package',
    label: 'Package',
    cell: ({ payment, adjustment, note }) => (payment
      ? <><b>{payment.packageName || '—'}</b>{payment.credits !== null && <span className="sub">{count(payment.credits, 'credit')}</span>}</>
      : <>{ADJUSTMENT[adjustment.action]?.what || adjustment.action} of {eur(adjustment.amountCents)}{note && <span className="sub">{note}</span>}</>),
  },
  { id: 'by', label: 'By', cell: ({ payment }) => (payment ? payment.by || '—' : 'Paddle') },
  { id: 'amount', label: 'Amount', right: true, cell: ({ payment, adjustment }) => (payment ? <b>{eur(payment.amountCents)}</b> : back(adjustment.netCents === null ? null : adjustment.amountCents)) },
  {
    id: 'left',
    label: 'Left to you',
    right: true,
    cell: ({ payment, adjustment }) => {
      if (adjustment) return back(adjustment.netCents);
      if (isUnpaid(payment)) return '—';
      return payment.netCents === null ? <span className="muted" title="Paddle’s fee isn’t recorded for this payment.">not known</span> : eur(payment.netCents);
    },
  },
  {
    id: 'status',
    label: 'Status',
    cell: ({ payment, adjustment }) => {
      const { label, tone } = payment ? paymentState(payment) : adjustmentState(adjustment);
      const answer = payment && answers[payment.id];
      return (
        <div className="payment-state">
          <Badge dot tone={tone}>{label}</Badge>
          {payment && isUnpaid(payment) && canEdit && !answer && (
            <button type="button" className="btn compact" disabled={checkingId === payment.id} onClick={() => onCheck(payment)}>
              {checkingId === payment.id ? 'Checking…' : 'Check with Paddle'}
            </button>
          )}
          {answer && <span className="sub">{answer}</span>}
        </div>
      );
    },
  },
  { id: 'paddle', label: 'Paddle ID', cell: ({ payment }) => payment && <CopyId id={payment.paddleTransactionId} /> },
];

const Payments = ({ payments, canEdit, onPaid }) => {
  const [showUnpaid, setShowUnpaid] = useState(false);
  const [checkingId, setCheckingId] = useState(null);
  const [answers, setAnswers] = useState({}); // what Paddle said about a checkout, under its state
  const toast = useAdminToast();
  const unpaid = payments.filter(isUnpaid).length;
  const shown = showUnpaid ? payments : payments.filter((p) => !isUnpaid(p));

  const check = async (payment) => {
    setCheckingId(payment.id);
    try {
      const said = await checkPayment(payment.id);
      const answer = paddleAnswer(said);
      if (said.status === 'SUCCEEDED') await onPaid();
      setAnswers((prev) => ({ ...prev, [payment.id]: answer }));
      toast(answer);
    } catch (err) {
      toast.failed(errorText(err, 'Could not reach Paddle — please try again.'));
    } finally {
      setCheckingId(null);
    }
  };

  return (
    <section className="card" id="payments">
      <CardHead icon="Wallet" title="Payments" sub="Refunds are made in Paddle (search there by the ID) and show up here by themselves.">
        {unpaid > 0 && (
          <button type="button" className="btn compact" aria-expanded={showUnpaid} onClick={() => setShowUnpaid((on) => !on)}>
            {showUnpaid ? 'Hide' : 'Show'} {count(unpaid, 'unpaid checkout')}
          </button>
        )}
      </CardHead>
      <AdminTable
        label="Payments"
        columns={paymentColumns({ canEdit, checkingId, answers, onCheck: check })}
        rows={paymentRows(shown)}
        empty={unpaid ? 'No payment has gone through.' : 'No payments yet.'}
        emptyIcon="Wallet"
      />
    </section>
  );
};

// ---- Balance history ----
const CHANGE = {
  PURCHASE: (t) => <b>Bought {t.packageName ? `the ${t.packageName} package` : 'credits'}</b>,
  UNLOCK: (t) => {
    const name = t.candidateName || 'a profile';
    return <>Unlocked {t.candidateId ? <Link className="link" to={`/admin/candidates/${t.candidateId}`}>{name}</Link> : <b>{name}</b>}</>;
  },
  REFUND: (t) => <b>{t.paidCents > 0 ? 'Refund undone' : 'Refund'}</b>,
  ADJUSTMENT: () => <b>Correction</b>,
  GIFT: () => <b>Free Credit</b>,
};
const whoChanged = (t) => {
  if (t.by) return t.by;
  if (t.type === 'ADJUSTMENT' || t.type === 'GIFT') return t.admin ? `${t.admin} (admin)` : 'Talentmon';
  return t.type === 'REFUND' ? 'Paddle' : '—';
};

const HISTORY_COLUMNS = [
  { id: 'date', label: 'Date', cell: (t) => <span className="nowrap">{dateTime(t.createdAt)}</span> },
  { id: 'what', label: 'What', width: '34%', cell: (t) => <>{CHANGE[t.type](t)}{t.note && <span className="sub">{t.note}</span>}</> },
  { id: 'by', label: 'By', cell: whoChanged },
  { id: 'amount', label: 'Amount', right: true, cell: (t) => (t.paidCents ? eur(t.paidCents) : '—') },
  { id: 'credits', label: 'Credits', right: true, cell: (t) => <b className={t.amount < 0 ? 'red' : 'green'}>{t.amount < 0 ? '−' : '+'}{Math.abs(t.amount)}</b> },
  { id: 'balance', label: 'Balance', right: true, cell: (t) => <b>{formatNumber(t.balanceAfter)}</b> },
];

const BalanceHistory = ({ companyId, history, setHistory }) => {
  const [loading, setLoading] = useState(false);
  const toast = useAdminToast();

  const more = () => {
    setLoading(true);
    getCompanyTransactions(companyId, history.page + 1)
      .then((next) => setHistory((prev) => ({ ...next, items: [...prev.items, ...next.items.filter((t) => !prev.items.some((p) => p.id === t.id))] })))
      .catch(() => toast.failed('Could not load more of the history — please try again.'))
      .finally(() => setLoading(false));
  };

  return (
    <section className="card" id="history">
      <CardHead icon="Coins" title="Balance history" sub="Every change of the balance. The company sees the same in its own History, without the names of admins." />
      <AdminTable label="Balance history" columns={HISTORY_COLUMNS} rows={history.items} empty="Nothing has changed the balance yet." emptyIcon="Coins" />
      <MoreFoot shown={history.items.length} total={history.total} loading={loading} onMore={more} />
    </section>
  );
};

// ---- The team and the profile ----
const Team = ({ team }) => (
  <section className="card" id="team">
    <CardHead icon="Users" title="Team" tag={team.length} />
    <div className="card-body items">
      {!team.length && <p className="muted">Nobody is on the team.</p>}
      {team.map((m) => {
        const invited = m.status === 'PENDING';
        return (
          <div key={m.id} className="item">
            <Avatar id={m.id} name={m.name || m.email} />
            <div className="item-text">
              <b>{m.name || m.email}</b>
              {m.name && <span className="sub">{m.email}</span>}
              {invited
                ? <Badge dot tone="amber">Invited {shortDate(m.invitedAt)}</Badge>
                : <span className="sub">{m.lastSignInAt ? `Last sign-in ${shortDate(m.lastSignInAt)}` : 'No sign-in recorded'}</span>}
            </div>
            {m.role === 'OWNER' && <Badge tone="amber">Owner</Badge>}
          </div>
        );
      })}
    </div>
  </section>
);

const NOTHING = <span className="muted">—</span>;

const profileGroups = (company) => {
  const { reviews } = company;
  const said = (group) => PROFILE_FIELDS.filter((field) => field.group === group).map((field) => ({ label: field.label, icon: field.icon, value: fieldValue(field, company) }));
  return [
    {
      title: 'Company',
      facts: [
        ...said('company'),
        { label: 'Reviews', icon: 'Star', value: reviews.total ? `${reviews.averageRating.toFixed(1)} · ${count(reviews.total, 'review')}` : 'No reviews' },
        // As candidates see it on the public page
        { label: 'Salary minimum honored', icon: 'Wallet', value: reviews.total ? `${reviews.minWageRate}% · ${formatNumber(reviews.minWageCount)} of ${count(reviews.total, 'review')}` : NOTHING },
        { label: 'Registered', icon: 'Clock', value: shortDate(company.createdAt) },
      ],
    },
    { title: 'Contact', narrow: true, facts: said('contact') },
    { title: 'Address and billing', facts: [...said('address'), { label: 'Pays in', icon: 'Wallet', value: company.paymentCurrency || NOTHING }] },
    company.deletedAt && {
      title: 'Deleted account',
      facts: [
        { label: 'Deleted', icon: 'Trash2', value: [shortDate(company.deletedAt), DELETION_REASON_LABEL[company.deletionReason]].filter(Boolean).join(' · ') },
        { label: 'Comment when deleting', icon: 'MessageSquare', value: company.deletionComment || NOTHING },
      ],
    },
  ].filter(Boolean);
};

const ADMIN_ACTION = {
  SUSPENDED: { icon: 'Ban', what: 'Suspended the company' },
  RESTORED: { icon: 'CircleCheck', what: 'Let it back in' },
  DELETED: { icon: 'Trash2', what: 'Deleted the account' },
  LOGO_REMOVED: { icon: 'ImageOff', what: 'Removed the logo' },
  CHECKED: { icon: 'BadgeCheck', what: 'Checked that the company is real' },
};
const adminRows = (actions) => actions.map(({ id, action, note, by, createdAt }) => ({ key: id, by, at: createdAt, why: note, ...ADMIN_ACTION[action] }));

const Profile = ({ company, onRemoveLogo, onDelete }) => (
  <section className="card" id="profile">
    <CardHead icon="Building2" title="Company profile">
      {!company.deletedAt && !company.suspendedAt && (
        <a className="link with-icon" href={`/company-details/${company.id}`} target="_blank" rel="noreferrer">See it as candidates do<Icon name="ExternalLink" size={15} /></a>
      )}
    </CardHead>
    <div className="card-body items">
      <div className="profile-box">
        <span className="caps">About</span>
        <p className="typed">{company.description || NOTHING}</p>
      </div>
      {profileGroups(company).map(({ title, narrow, facts }) => (
        <div key={title} className="profile-box">
          <span className="caps">{title}</span>
          <dl className={`facts${narrow ? ' one' : ''}`}>
            {facts.map(({ label, icon, value }) => (
              <div key={label}><IconTile icon={icon} tone="white" size="xs" iconSize={16} /><div><dt>{label}</dt><dd>{value}</dd></div></div>
            ))}
          </dl>
        </div>
      ))}
      {(onRemoveLogo || onDelete) && (
        <div className="account-buttons">
          {onRemoveLogo && <button type="button" className="btn compact" onClick={onRemoveLogo}><Icon name="ImageOff" size={15} />Remove the logo</button>}
          {onDelete && <button type="button" className="btn compact danger" onClick={onDelete}><Icon name="Trash2" size={15} />Delete the account</button>}
        </div>
      )}
    </div>
  </section>
);

// ---- The page ----
const numbers = ({ credits, money, hires, unlocks }) => {
  const { netCents, vatCents, feeCents, unknownCount, unknownCents } = money.payout;
  const nothingKnown = unknownCount > 0 && unknownCount === money.purchaseCount;
  const unknown = unknownCount > 0 && `${nothingKnown ? '' : 'without '}${count(unknownCount, 'purchase')} (${eur(unknownCents)}), fee not known`;
  const taken = !nothingKnown && `after ${vatCents ? `${eur(vatCents)} VAT and ` : ''}${eur(feeCents)} Paddle fee`;
  const lasts = credits.runwayMonths < 1 ? 'under a month' : `about ${count(credits.runwayMonths, 'month')}`;
  return [
    {
      label: 'Balance',
      icon: 'Coins',
      main: true,
      value: credits.balance,
      valueTone: credits.bought > 0 && credits.balance <= 5 && 'red',
      hint: credits.runwayMonths === null ? 'nothing spent in 30 days' : `${formatNumber(credits.spentLast30d)} spent in 30 days, lasts ${lasts}`,
    },
    {
      label: 'Paid',
      icon: 'Wallet',
      tone: 'green',
      value: eur(money.paidCents),
      hint: `${count(money.purchaseCount, 'purchase')}${money.refundedCents > 0 ? `, after ${eur(money.refundedCents)} refunded` : ''}`,
    },
    { label: 'Left to you', icon: 'Percent', value: nothingKnown ? '—' : eur(netCents), hint: money.purchaseCount ? [taken, unknown].filter(Boolean).join(', ') : 'no purchases yet' },
    {
      label: 'Credits bought / spent',
      icon: 'Flame',
      tone: 'blue',
      value: `${formatNumber(credits.bought)} / ${formatNumber(credits.spent)}`,
      hint: credits.corrected ? `${credits.corrected > 0 ? '+' : '−'}${Math.abs(credits.corrected)} by corrections` : 'no corrections',
    },
    { label: 'Hired', icon: 'Award', tone: 'grey', value: hires, hint: `of ${count(unlocks, 'unlocked profile')}` },
  ];
};

const Head = ({ data, children }) => {
  const { company } = data;
  const { reviews } = company;
  const status = COMPANY_STATUS[data.status];
  const place = [company.location, company.country].filter(Boolean).join(', ');
  return (
    <section className="card">
      <div className="profile-head">
        <Avatar id={company.id} name={company.name} size="xl" logo={company.logoUrl} />
        <div className="profile-name">
          <div>
            <h1>{company.name}</h1>
            {company.suspendedAt && <Badge dot tone="red">Suspended</Badge>}
            {status && <Badge dot tone={status.tone} title={status.title}>{status.label}</Badge>}
            {company.deletedAt && <Badge dot>Deleted {[shortDate(company.deletedAt), DELETION_REASON_LABEL[company.deletionReason]].filter(Boolean).join(' · ')}</Badge>}
            {company.missingFields.length > 0 && <Badge tone="amber" title="Some of the company’s own details are missing">Profile incomplete</Badge>}
            {company.doubts.length > 0 && <PossiblyFake doubts={company.doubts} />}
            {!company.deletedAt && company.uploadFlagged && <ManyUploads />}
          </div>
          <div className="meta">
            <span><Icon name="Mail" size={16} aria-hidden="true" />{company.email}</span>
            {place && <span><Icon name="MapPin" size={16} aria-hidden="true" />{place}</span>}
            <span><Icon name="Clock" size={16} aria-hidden="true" />registered {shortDate(company.createdAt)}</span>
          </div>
        </div>
        {reviews.total > 0 && (
          <div className="score">
            <b>{reviews.averageRating.toFixed(1)}</b>
            <div>
              <Stars value={reviews.averageRating} />
              <Link className="name-link sub" to={`/admin/reviews?show=ALL&company=${company.id}`}>{count(reviews.total, 'review')}</Link>
            </div>
          </div>
        )}
        {children}
      </div>
      <Strip inset cells={numbers(data)} />
    </section>
  );
};

const OneCompany = ({ companyId }) => {
  const [data, setData] = useState(null);
  const [history, setHistory] = useState(null);
  const [failed, setFailed] = useState(null); // 'missing' | 'error'
  const [correcting, setCorrecting] = useState(false);
  const [suspending, setSuspending] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [removingLogo, setRemovingLogo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dialog, confirm] = useAdminConfirm();
  const canEdit = useCanEdit();
  const toast = useAdminToast();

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
  useEffect(() => { load(); }, [load]);

  const corrected = (amount, balance) => {
    setCorrecting(false);
    toast(`${count(Math.abs(amount), 'credit')} ${amount > 0 ? 'added' : 'taken off'}. The balance is ${formatNumber(balance)} now, and the company has been told.`);
    load();
  };

  const suspended = () => {
    setSuspending(false);
    toast(`${data.company.name} is suspended, and it has been told.`);
    load();
  };

  const logoRemoved = () => {
    setRemovingLogo(false);
    toast('The logo is removed, and the company has been told.');
    load();
  };

  const deleted = () => {
    setDeleting(false);
    toast(`${data.company.name}’s account is deleted.`);
    load();
  };

  const letBackIn = async () => {
    const sure = await confirm({
      icon: 'CircleCheck',
      title: `Let ${data.company.name} back in?`,
      text: 'Everything is as the company left it: its credits, the CVs it unlocked and its public profile. The company is told.',
      confirmLabel: 'Let it back in',
    });
    if (!sure) return;
    setBusy(true);
    try {
      await restoreCompany(companyId);
      await load();
      toast(`${data.company.name} is back in, and it has been told.`);
    } catch (err) {
      toast.failed(errorText(err, 'Could not let the company back in — please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const checked = async () => {
    const sure = await confirm({
      icon: 'BadgeCheck',
      title: `Is ${data.company.name} a real company?`,
      text: 'It isn’t marked as possibly fake any more, until its registration number, country, website or contact email changes. The company isn’t told.',
      confirmLabel: 'Yes, it’s real',
    });
    if (!sure) return;
    setBusy(true);
    try {
      await markCompanyChecked(companyId);
      await load();
      toast(`${data.company.name} is marked as a real company.`);
    } catch (err) {
      toast.failed(errorText(err, 'Could not save that — please try again.'));
    } finally {
      setBusy(false);
    }
  };

  if (failed === 'missing') return <section className="card"><Empty icon="Building2">There is no such company.</Empty></section>;
  if (failed === 'error') return <LoadFailed onRetry={load}>The company couldn’t be loaded.</LoadFailed>;
  if (!data) return <PageLoading kind="page" />;

  const { company, credits, support } = data;
  const mayEdit = canEdit && !company.deletedAt;
  const register = registerOf(company);
  return (
    <>
      {dialog}
      <Head data={data}>
        {mayEdit && (
          <div className="actions">
            <button type="button" className="btn primary" onClick={() => setCorrecting(true)}><Icon name="Scale" size={18} />Correct the balance</button>
            {company.suspendedAt
              ? <button type="button" className="btn" disabled={busy} onClick={letBackIn}><Icon name="CircleCheck" size={18} />{busy ? 'Saving…' : 'Let it back in'}</button>
              : <button type="button" className="btn" onClick={() => setSuspending(true)}><Icon name="Ban" size={18} />Suspend</button>}
            <Link className="btn" to="/admin/notifications" state={{ account: { kind: 'COMPANY', id: company.id, name: company.name, email: company.email } }}><Icon name="Megaphone" size={18} />Notify</Link>
          </div>
        )}
      </Head>
      {company.suspendedAt && (
        <Note tone="red" icon="Ban">
          {company.deletedAt ? 'It was suspended when the account was deleted, since' : 'Suspended on'} {shortDate(company.suspendedAt)}. The reason the company read: “{company.suspendedReason}”
        </Note>
      )}
      {company.doubts.length > 0 && (
        <Note tone="amber" action={mayEdit && <button type="button" className="btn compact" disabled={busy} onClick={checked}><Icon name="BadgeCheck" size={16} />It’s a real company</button>}>
          <b>Possibly fake.</b> <DoubtsText doubts={company.doubts} />{' '}
          {register
            ? <>Look it up in <a className="link" href={register.href} target="_blank" rel="noreferrer">{register.name}</a>.</>
            : `Look it up in the business register${company.country ? ` of ${company.country}` : ''}.`}
        </Note>
      )}
      {support.open > 0 && (
        <Note tone="amber" icon="LifeBuoy">
          {support.open === 1 ? '1 support request waits' : `${support.open} support requests wait`} for an answer.{' '}
          <Link className="link" to="/admin/support?from=COMPANY">Open Support</Link>
        </Note>
      )}
      <nav className="tabs jump" aria-label="Sections on this page">
        {SECTIONS.map(({ id, label, icon }) => (
          <button key={id} type="button" className="tab" onClick={() => scrollToSection(document.getElementById(id))}><Icon name={icon} size={17} />{label}</button>
        ))}
      </nav>
      <div className="cols wide company-sections">
        <div className="stack">
          <Payments payments={data.payments} canEdit={mayEdit} onPaid={load} />
          <BalanceHistory companyId={companyId} history={history} setHistory={setHistory} />
          <SearchesCard
            id="searches"
            icon="History"
            title="What it searches for"
            sub="Its searches with filters, newest first. The same filters again on the same day count once."
            companyId={companyId}
            empty="It hasn’t searched with filters yet."
          />
        </div>
        <div className="stack">
          <Team team={data.team} />
          <SupportRequestsCard id="support" support={support} from="COMPANY" empty="It hasn’t written to support." />
          <Profile company={company} onRemoveLogo={mayEdit && company.logoUrl && (() => setRemovingLogo(true))} onDelete={mayEdit && (() => setDeleting(true))} />
          <AdminRecord rows={adminRows(data.adminActions)} empty="No admin has changed anything on the account." />
        </div>
      </div>
      {deleting && <DeleteCompanyDialog data={data} onClose={() => setDeleting(false)} onDone={deleted} />}
      {removingLogo && (
        <RemovePictureDialog what="logo" whose={company.name} reader="the company" remove={(reason) => removeLogo(companyId, reason)} onClose={() => setRemovingLogo(false)} onDone={logoRemoved} />
      )}
      {suspending && <SuspendCompanyDialog data={data} onClose={() => setSuspending(false)} onDone={suspended} />}
      {correcting && (
        <CorrectBalanceDialog company={company} balance={credits.balance} onClose={() => setCorrecting(false)} onStale={load} onDone={corrected} />
      )}
    </>
  );
};

const CompanyPage = () => {
  const { companyId } = useParams();
  return (
    <AdminPage>
      <BackLink to={useWayBack('/admin/companies')}>Companies</BackLink>
      <OneCompany key={companyId} companyId={companyId} />
    </AdminPage>
  );
};

export default CompanyPage;
