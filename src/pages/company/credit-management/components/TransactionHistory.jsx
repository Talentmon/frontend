import { useEffect, useState } from 'react';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import Skeleton, { BoneRows, BoneValue } from 'components/ui/Skeleton';
import Unfold from 'components/ui/Unfold';
import Select from 'components/ui/Select';
import useSlidingThumb from 'hooks/useSlidingThumb';
import { creditWord } from 'utils/formatCredits';
import { formatPrice, getTransactions, transactionToFrontend } from '../creditsApi';
import { formatNumber } from 'utils/numbers';
import styles from '../styles/credits.module.scss';

const TYPE_TO_BACKEND = { purchase: 'PURCHASE', unlock: 'UNLOCK' };
const PAGE_SIZE = 20;
// Badge and icon per type (see transactionToFrontend).
const TYPE_LOOK = {
  purchase: { badge: 'Purchase', icon: 'Plus' },
  unlock: { badge: 'Unlock', icon: 'Unlock' },
  adjustment: { badge: 'Adjustment', icon: 'SlidersHorizontal' },
  gift: { badge: 'Free', icon: 'Gift' },
  refund: { badge: 'Refund', icon: 'Undo2' },
  // A dispute that didn't stand: the money and the Credits came back in.
  refundUndone: { badge: 'Refund undone', icon: 'Redo2' },
};
const lookOf = (t) => TYPE_LOOK[t.type === 'refund' && t.cost > 0 ? 'refundUndone' : t.type] || TYPE_LOOK.adjustment;
// The backend's max page size — the CSV export walks every page at this size.
const EXPORT_PAGE_SIZE = 100;

const filterOptions = [
  { value: 'all', label: 'All' },
  { value: 'purchase', label: 'Purchases' },
  { value: 'unlock', label: 'Unlocks' }
];

const sortOptions = [
  { value: 'date-desc', label: 'Newest first' },
  { value: 'date-asc', label: 'Oldest first' },
  { value: 'amount-desc', label: 'Highest amount' },
  { value: 'amount-asc', label: 'Lowest amount' }
];

const dayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const timeFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });

const actorLabel = (actor) => actor && `by ${actor.name}${actor.removed ? ' (former member)' : ''}`;

/** Consecutive rows from the same day under one date heading — the list is already sorted by date. */
const groupByDay = (items) =>
  items.reduce((groups, t) => {
    const day = dayFormat.format(t.date);
    const last = groups[groups.length - 1];
    if (last?.day === day) last.items.push(t);
    else groups.push({ day, items: [t] });
    return groups;
  }, []);

/** €99, −€99, or €20,50: cents only when there are any. */
const paidLabel = (t) => `${t.cost < 0 ? '−' : ''}${formatPrice(Math.abs(t.cost), t.currency, { cents: !Number.isInteger(t.cost) })}`;

const csvCell = (value) => {
  const text = value == null ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const pad = (n) => String(n).padStart(2, '0');
const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const downloadCsv = (rows) => {
  const header = ['Date', 'Time', 'Type', 'Description', 'Credits', 'Amount', 'Currency', 'Balance', 'By'];
  const lines = rows.map((t) => [
    isoDay(t.date),
    timeFormat.format(t.date),
    lookOf(t).badge,
    t.note ? `${t.description}: ${t.note}` : t.description,
    t.amount,
    t.cost ?? '',
    t.cost ? t.currency : '',
    t.balanceAfter,
    t.actor?.name ?? ''
  ]);
  // BOM so Excel opens it as UTF-8 (names with č, ć, š…).
  const csv = '﻿' + [header, ...lines].map((line) => line.map(csvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `talentmon-transactions-${isoDay(new Date())}.csv`;
  link.click();
  URL.revokeObjectURL(url);
};

const HistoryLoading = () => (
  <Skeleton label="Loading your transactions…" className={styles.histLoading}>
    <BoneRows rows={5} icon={42} h={69} />
  </Skeleton>
);

const TransactionHistory = ({ balance, balanceLoaded = true, balanceFailed }) => {
  const [filterType, setFilterType] = useState('all');
  const [sortBy, setSortBy] = useState('date-desc');
  const [transactions, setTransactions] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [summary, setSummary] = useState(null);
  // Which list is on the page: while another is on its way, the old one stays, faded.
  const [loadedList, setLoadedList] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [exporting, setExporting] = useState(false);

  const query = { type: TYPE_TO_BACKEND[filterType], sort: sortBy };
  const list = `${filterType}|${sortBy}`;
  const loading = loadedList !== list;
  const filterRef = useSlidingThumb(filterType);

  useEffect(() => {
    let stale = false;
    setLoadedList(null);
    getTransactions({ ...query, page: 1, limit: PAGE_SIZE })
      .then((data) => {
        if (stale) return;
        setTransactions(data.items.map(transactionToFrontend));
        setTotal(data.total);
        setPage(1);
        setSummary(data.summary);
        setLoadError(false);
      })
      .catch(() => { if (!stale) setLoadError(true); })
      .finally(() => { if (!stale) setLoadedList(list); });
    return () => { stale = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- query is built from filterType and sortBy
  }, [filterType, sortBy, reloadKey]);

  const loadMore = () => {
    setLoadingMore(true);
    getTransactions({ ...query, page: page + 1, limit: PAGE_SIZE })
      .then((data) => {
        setTransactions((prev) => [...prev, ...data.items.map(transactionToFrontend)]);
        setPage(page + 1);
      })
      .catch(() => {})
      .finally(() => setLoadingMore(false));
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      const rows = [];
      for (let p = 1, totalPages = 1; p <= totalPages; p++) {
        const data = await getTransactions({ ...query, page: p, limit: EXPORT_PAGE_SIZE });
        rows.push(...data.items.map(transactionToFrontend));
        totalPages = data.totalPages;
      }
      downloadCsv(rows);
    } catch {
      // Nothing downloaded — the button is ready to try again.
    } finally {
      setExporting(false);
    }
  };

  // Amount sorts mix days, so the date moves from a group heading into each row.
  const byDate = sortBy.startsWith('date');
  const groups = byDate ? groupByDay(transactions) : [{ day: null, items: transactions }];

  const renderRow = (t) => {
    const look = lookOf(t);
    // Credits in (purchase, refund, adjustment up) green, a package gold; Credits out red.
    const sign = t.amount > 0 || (t.amount === 0 && t.cost > 0) ? styles.buy : styles.spend;
    const tone = t.bundle ? styles.gold : sign;
    const when = byDate ? timeFormat.format(t.date) : `${dayFormat.format(t.date)}, ${timeFormat.format(t.date)}`;

    return (
      <tr key={t.id} className={styles.htRow}>
        <td className={styles.htMainCell}>
          <div className={styles.htMain}>
            <span className={`${styles.hi} ${tone}`} aria-hidden="true">
              <Icon name={look.icon} size={18} />
            </span>
            <span className={styles.htText}>
              <span className={styles.htName}>
                <b>{t.description}</b>
                <span className={`${styles.htBadge} ${sign}`}>{look.badge}</span>
              </span>
              <span className={styles.htMeta}>
                {[when, actorLabel(t.actor), t.note && `Talentmon: ${t.note}`].filter(Boolean).join(' · ')}
              </span>
            </span>
          </div>
        </td>
        <td className={`${styles.htNum} ${styles.htCredits} ${sign}`}>
          {t.amount > 0 && '+'}{t.amount < 0 && '−'}{formatNumber(Math.abs(t.amount))}
        </td>
        <td className={`${styles.htNum} ${styles.htAmount} ${t.cost ? '' : styles.htNoAmount}`}>
          {t.cost ? paidLabel(t) : '—'}
        </td>
        <td className={`${styles.htNum} ${styles.htBalance}`}>
          <span className={styles.htMobileLabel}>Balance </span>{formatNumber(t.balanceAfter)}
        </td>
      </tr>
    );
  };

  return (
    <div>
      <div className={styles.histTitle}>
        <h2>Transaction history</h2>
        <p>Overview of all Credit purchases and unlocks</p>
      </div>

      <div className={styles.histStats}>
        <div className={`${styles.histStat} ${styles.histStatDark}`}>
          <span className={styles.histStatLabel}>Current balance</span>
          <BoneValue dark ready={balanceLoaded || balanceFailed} className={styles.histStatValue}>
            {balanceLoaded ? formatNumber(balance ?? 0) : '—'}
            <span className={styles.histStatUnit}>{creditWord(balanceLoaded ? balance ?? 0 : 2)}</span>
          </BoneValue>
        </div>
        <div className={styles.histStat}>
          <span className={styles.histStatLabel}>Credits purchased</span>
          <BoneValue ready={summary || loadError} w={64} className={styles.histStatValue}>
            {summary ? formatNumber(summary.purchasedCredits) : '—'}
            {summary && (
              <span className={styles.histStatUnit}>
                in {formatNumber(summary.purchaseCount)} {summary.purchaseCount === 1 ? 'purchase' : 'purchases'}
              </span>
            )}
          </BoneValue>
        </div>
        <div className={styles.histStat}>
          <span className={styles.histStatLabel}>Total spent</span>
          <BoneValue ready={summary || loadError} w={84} className={styles.histStatValue}>
            {summary ? formatPrice(summary.spentCents / 100, summary.currency, { cents: summary.spentCents % 100 !== 0 }) : '—'}
          </BoneValue>
        </div>
      </div>

      <Unfold when={summary?.byMember?.length > 0}>{summary?.byMember?.length > 0 && (
        <section className={`${styles.memberCard} ${styles.histMembers}`} aria-labelledby="purchases-by-member-title">
          <h3 className={styles.memberCardTitle} id="purchases-by-member-title">Purchases by member</h3>
          <p className={styles.memberCardSub}>Who on your team bought Credits, and what they paid</p>
          <div className={styles.memberTableWrap}>
            <table className={styles.memberTable}>
              <thead>
                <tr>
                  <th scope="col">Member</th>
                  <th scope="col" className={styles.memberNum}>Purchases</th>
                  <th scope="col" className={styles.memberNum}>Credits</th>
                  <th scope="col" className={styles.memberNum}>Paid</th>
                </tr>
              </thead>
              <tbody>
                {summary.byMember.map((member) => (
                  <tr key={member.id ?? 'not-recorded'}>
                    <td>
                      {member.name}
                      {member.removed && <span className={styles.memberFormer}> (former member)</span>}
                    </td>
                    <td className={styles.memberNum} data-label="Purchases">{formatNumber(member.purchases)}</td>
                    <td className={styles.memberNum} data-label="Credits">{formatNumber(member.credits)}</td>
                    <td className={styles.memberNum} data-label="Paid">{formatPrice(member.paidCents / 100, summary.currency, { cents: member.paidCents % 100 !== 0 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}</Unfold>

      <div className={styles.histCard}>
        <div className={styles.histHead}>
          <div className={styles.histSeg} role="group" aria-label="Show" ref={filterRef}>
            {filterOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`${styles.histSegBtn} ${filterType === option.value ? styles.on : ''}`}
                aria-pressed={filterType === option.value}
                onClick={() => setFilterType(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className={styles.histSort}>
            <label htmlFor="history-sort">Sort</label>
            <Select id="history-sort" className={styles.histSortSelect} value={sortBy} onChange={setSortBy} options={sortOptions} />
          </div>
        </div>

        <ContentSwap id={loadError ? 'failed' : list} fallback={<HistoryLoading />}>
          {loading ? (
            null
          ) : loadError ? (
            <div className={styles.histEmpty}>
              <div className={styles.lbaLoadError} role="alert">
                <Icon name="CloudOff" size={20} />
                <span>Couldn’t load your transactions.</span>
                <button type="button" className={styles.btnGhost} onClick={() => setReloadKey((k) => k + 1)}>Try again</button>
              </div>
            </div>
          ) : transactions.length === 0 ? (
            <div className={styles.histEmpty}>
              <Icon name="Receipt" size={48} />
              <p>No transactions to display</p>
            </div>
          ) : (
            <Unfold key={list} when={page}>
              <table className={styles.htTable}>
                <thead>
                  <tr className={styles.htCols}>
                    <th scope="col">Transaction</th>
                    <th scope="col" className={styles.htNum}>Credits</th>
                    <th scope="col" className={styles.htNum}>Amount</th>
                    <th scope="col" className={styles.htNum}>Balance</th>
                  </tr>
                </thead>
                {groups.map((group) => (
                  <tbody key={group.day ?? 'all'} className={styles.htGroup}>
                    {group.day && (
                      <tr className={styles.htDay}>
                        <th scope="rowgroup" colSpan={4}>{group.day}</th>
                      </tr>
                    )}
                    {group.items.map(renderRow)}
                  </tbody>
                ))}
              </table>
              <div className={styles.histFoot}>
                <span className={styles.histFootCount}>
                  Showing {formatNumber(transactions.length)} of {formatNumber(total)} {total === 1 ? 'transaction' : 'transactions'}
                  {transactions.length < total && (
                    <button type="button" className={styles.histMore} onClick={loadMore} disabled={loadingMore}>
                      {loadingMore ? 'Loading…' : 'Load more'}
                    </button>
                  )}
                </span>
                <button type="button" className={styles.histExport} onClick={exportCsv} disabled={exporting}>
                  <Icon name="Download" size={16} />
                  {exporting ? 'Exporting…' : 'Export CSV'}
                </button>
              </div>
            </Unfold>
          )}
        </ContentSwap>
      </div>
    </div>
  );
};

export default TransactionHistory;
