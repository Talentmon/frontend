import { Link } from 'react-router';
import { count, eur, num, pct } from '../adminApi';
import MonthBars from '../components/MonthBars';
import { CardHead, IconTile, Note, Stat } from '../components/PageParts';
import Steps from './Steps';
import WaitingCard from './WaitingCard';

const SALES = [
  { key: 'netCents', label: 'Left to you', className: 'net' },
  { key: 'deductedCents', label: 'VAT and Paddle’s fee', className: 'fee' },
  { key: 'unknownCents', label: 'Not known how much was left', className: 'unknown' },
];

const share1 = (part, whole) => `${Math.round((1000 * part) / whole) / 10}%`;

/** What companies paid in the period, and how it splits between us, VAT and Paddle. */
const PaidBox = ({ overview, before }) => {
  const paid = overview?.revenueCents;
  const payout = overview?.payout;
  const change = overview?.revenueChange;
  // Paddle's amounts aren't known for any purchase of the period: then neither is what was left.
  const netUnknown = !!payout?.unknownCount && payout.unknownCount === overview.purchaseCount;
  const deducted = payout ? payout.vatCents + payout.feeCents : 0;

  return (
    <div className="paid">
      <div className="paid-sums">
        <div>
          <span className="num-label">Companies paid</span>
          <span className="num-value">{eur(paid)}</span>
          <span className="num-hint">{overview ? count(overview.purchaseCount, 'purchase') : '—'}</span>
          {change && (
            <span className="num-hint">
              {change.percent === null ? '' : `${change.percent < 0 ? '▼' : '▲'} ${Math.abs(change.percent)}% · `}{eur(change.previousCents)} {before}
            </span>
          )}
          {overview?.refunds.cents > 0 && (
            <span className="num-hint" title="Given back, by refund or dispute, of the purchases made in this period. Every amount here is already without it.">
              after {eur(overview.refunds.cents)} refunded
            </span>
          )}
        </div>
        <div>
          <span className="num-label">Left to you</span>
          <span className="num-value">{netUnknown ? '—' : eur(payout?.netCents)}</span>
          {!netUnknown && <span className="num-hint">{payout ? `after ${eur(payout.vatCents)} VAT, ${eur(payout.feeCents)} Paddle fee` : '—'}</span>}
          {payout?.unknownCount > 0 && (
            <span className="num-hint strong" title="Paddle’s fee isn’t recorded for these purchases, so what was left of them isn’t in this number.">
              {`${netUnknown ? '' : 'without '}${count(payout.unknownCount, 'purchase')} (${eur(payout.unknownCents)}), fee not known`}
            </span>
          )}
        </div>
      </div>
      {paid > 0 && !netUnknown && (
        <>
          <div className="paid-split" aria-hidden="true">
            <i className="net" style={{ width: share1(payout.netCents, paid) }} />
            <i className="fee" style={{ width: share1(deducted, paid) }} />
            {payout.unknownCents > 0 && <i className="unknown" style={{ width: share1(payout.unknownCents, paid) }} />}
          </div>
          <div className="legend">
            <span><i className="square net" />{share1(payout.netCents, paid)} left to you</span>
            <span><i className="square fee" />{share1(deducted, paid)} VAT and Paddle’s fee</span>
          </div>
        </>
      )}
    </div>
  );
};

const NumberTile = ({ icon, tone, label, value, children }) => (
  <div className="tile">
    <IconTile icon={icon} tone={tone} size="s" iconSize={18} />
    <span className="num-label">{label}</span>
    <span className="num-value">{value}</span>
    {children}
  </div>
);

/** `isAllTime` leaves out what is new in the period; `before` says what the period is compared with. */
const OverviewTab = ({ overview, waiting, isAllTime, before }) => {
  const health = overview?.health;
  const loop = overview?.loop;
  const sales = (overview?.salesByMonth || []).map((m) => ({ ...m, deductedCents: m.totalCents - m.netCents - m.unknownCents }));
  const needCredits = health ? health.companiesNearEmpty + health.companiesOutOfCredits : 0;
  const newInPeriod = (n) => overview && !isAllTime && <span className={`num-hint strong ${n ? 'green' : ''}`}>{n} new</span>;

  return (
    <>
      <WaitingCard waiting={waiting} />

      <section className="card money">
        <PaidBox overview={overview} before={before} />
        <NumberTile icon="Coins" tone="blue" label="Credits sold / spent" value={`${num(overview?.creditsSold)} / ${num(overview?.creditsSpent)}`}>
          <span className="num-hint">{num(overview?.creditsHeld)} on companies’ balances now</span>
        </NumberTile>
        <NumberTile icon="Building2" label="Companies" value={num(overview?.companiesTotal)}>
          <span className="num-hint">{num(overview?.companiesPaying)} have bought</span>
          {newInPeriod(overview?.companiesNewInPeriod)}
        </NumberTile>
        <NumberTile icon="Users" tone="green" label="Candidates" value={num(overview?.candidatesTotal)}>
          <Link className="link" to="/admin/candidates?show=inSearch" title="Not deleted, interested, not hidden, and with the CV minimum. The rest can’t be found by any company.">
            {num(overview?.candidatesInSearch)} show in Search
          </Link>
          {newInPeriod(overview?.candidatesNewInPeriod)}
        </NumberTile>
      </section>

      <section className="card">
        <CardHead icon="RefreshCw" title="The revenue loop" tag="All time" />
        <Steps
          steps={[
            { name: 'Buy', tone: 'blue', value: pct(loop?.buyRatePercent), text: 'of companies that signed up have bought credits' },
            { name: 'Burn', tone: 'amber', value: num(loop?.avgBurnPerActiveCompany), text: 'credits per company that unlocked in the last 30 days' },
            { name: 'Rebuy', tone: 'green', value: pct(loop?.rebuyRatePercent), text: 'of those that bought have bought again' },
          ]}
        />
      </section>

      <div className="cols wide even">
        <section className="card">
          <CardHead icon="ChartColumn" title="Credit sales" tag="Last 12 months" />
          <div className="card-body"><MonthBars months={sales} series={SALES} format={eur} details={(cents) => `${eur(cents)} paid`} /></div>
        </section>
        <section className="card">
          <CardHead icon="Activity" title="Health snapshot" sub="As of now, whatever the period above" />
          <div className="card-body stack-s">
            <Stat icon="Wallet" label="Paid so far, per company that bought" value={eur(health?.arpaCents)} />
            <Stat icon="Flame" label="Credits spent in the last 30 days" value={num(health?.creditsSpentLast30d)} />
            <Stat icon="TriangleAlert" tone={health?.companiesNearEmpty ? 'red' : 'white'} label="Companies running low (1–5 credits)" value={num(health?.companiesNearEmpty)} valueTone={health?.companiesNearEmpty ? 'red' : ''} />
            <Stat icon="X" tone={health?.companiesOutOfCredits ? 'red' : 'white'} label="Active companies out of credits" value={num(health?.companiesOutOfCredits)} valueTone={health?.companiesOutOfCredits ? 'red' : ''} />
            {needCredits > 0 && (
              <Note tone="amber">{count(needCredits, 'company', 'companies')} could use more credits. The list is under <Link className="link" to="/admin?tab=burn">Credit burn</Link>.</Note>
            )}
          </div>
        </section>
      </div>
    </>
  );
};

export default OverviewTab;
