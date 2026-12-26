import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  getOverview,
  getPurchases,
  getBurn,
  getSupplyDemand,
  getCompanies,
  eur,
  eurCents2,
  barWidth,
  companyVisual,
  COMPANY_STATUS as STATUS,
} from './adminApi';
import CartIcon from 'components/ui/CartIcon';
import AdminLoadError from './components/AdminLoadError';
import MonthBars from './components/MonthBars';
import './styles.scss';

const TABS = [
  {
    id: 'overview',
    label: 'Overview',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 13h6V4H4zM14 20h6v-9h-6zM14 4h6v3h-6zM4 17h6v3H4z" /></svg>
    ),
  },
  {
    id: 'purchases',
    label: 'Purchases',
    icon: (
      <CartIcon />
    ),
  },
  {
    id: 'burn',
    label: 'Credit burn',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2s5 4 5 9a5 5 0 0 1-10 0c0-2 1-3 1-3s1 2 3 2c0-3-2-5 1-9z" strokeLinejoin="round" /></svg>
    ),
  },
  {
    id: 'supply',
    label: 'Supply & demand',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="8" r="3.5" /><path d="M3 21a6 6 0 0 1 12 0M16 3.5a3.5 3.5 0 0 1 0 7" /></svg>
    ),
  },
  {
    id: 'companies',
    label: 'Companies',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18" /></svg>
    ),
  },
];

const StarIcon = ({ style }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" style={style}><path d="M12 2l3 6 6 .8-4.5 4.2 1.2 6L12 16l-5.7 3 1.2-6L3 8.8 9 8z" /></svg>
);

const CompanyLink = ({ company }) => {
  const visual = companyVisual(company.id, company.name);
  return (
    <div className="co-cell">
      <span className="co-logo" style={{ background: visual.color }}>{visual.initial}</span>
      <Link className="co-link" to={`/admin/companies/${company.id}`}>{company.name}</Link>
    </div>
  );
};

const PACKAGE_COLORS = ['var(--adp-slate)', 'var(--adp-slate-2)', 'var(--adp-gold)', 'var(--adp-blue)', 'var(--adp-purple)'];

const RUNWAY_LABEL = (months) => {
  if (months === null || months === undefined) return '—';
  return months < 1 ? '< 1 mo' : `~${months} mo`;
};

const PERIODS = [
  { value: 'month', label: 'This month', before: 'by this day last month' },
  { value: 'quarter', label: 'This quarter', before: 'by this point last quarter' },
  { value: 'year', label: 'This year', before: 'by this day last year' },
  { value: 'all', label: 'All time' },
];

const SALES_SERIES = [
  { key: 'netCents', label: 'Left to you', className: 'gold' },
  { key: 'deductedCents', label: 'VAT and Paddle’s fee', className: 'slate' },
  { key: 'unknownCents', label: 'Not known how much was left', className: 'mist' },
];
const BURN_SERIES = [{ key: 'credits', label: 'Credits spent', className: 'green' }];

const timeAgo = (date) => {
  if (!date) return '—';
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86400000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 14) return `${days} days ago`;
  return `${Math.floor(days / 7)} wk ago`;
};

// "—" until a number is there: a report still loading, or one that failed, must not read as zero.
const num = (value) => value ?? '—';
const pct = (value) => (value === null || value === undefined ? '—' : `${value}%`);
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const share = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

// The dashboard's reports; one that fails leaves the others standing.
const REPORTS = { overview: getOverview, purchases: getPurchases, burn: getBurn, supplyDemand: getSupplyDemand };
// "Revenue from the top 10" says nothing while ten companies or fewer have bought.
const TOP_BUYERS = 10;

const AdminPanel = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [period, setPeriod] = useState('all');

  const [reports, setReports] = useState({});
  const [reportsFailed, setReportsFailed] = useState(false);
  // Counts the "Try again" clicks: each one loads what's on the page again.
  const [attempt, setAttempt] = useState(0);
  const { overview, purchases, burn, supplyDemand } = reports;

  const [companiesData, setCompaniesData] = useState(null);
  const [companiesFailed, setCompaniesFailed] = useState(false);
  const [companySearch, setCompanySearch] = useState('');
  const [companySearchDebounced, setCompanySearchDebounced] = useState('');
  useEffect(() => {
    let stale = false;
    const names = Object.keys(REPORTS);
    Promise.allSettled(names.map((name) => REPORTS[name](period))).then((results) => {
      if (stale) return;
      setReports({ period, ...Object.fromEntries(names.map((name, i) => [name, results[i].value ?? null])) });
      setReportsFailed(results.some((r) => r.status === 'rejected'));
    });
    return () => { stale = true; };
  }, [period, attempt]);

  useEffect(() => {
    const timer = setTimeout(() => setCompanySearchDebounced(companySearch.trim()), 300);
    return () => clearTimeout(timer);
  }, [companySearch]);

  useEffect(() => {
    let stale = false;
    getCompanies({ search: companySearchDebounced || undefined, limit: 50 })
      .then((data) => { if (!stale) { setCompaniesData(data); setCompaniesFailed(false); } })
      .catch(() => { if (!stale) { setCompaniesData(null); setCompaniesFailed(true); } });
    return () => { stale = true; };
  }, [companySearchDebounced, attempt]);

  // The period the numbers on the page are for; while another one loads they stay, faded.
  const shownPeriod = PERIODS.find((p) => p.value === (reports.period ?? period));
  const periodTag = shownPeriod.label.toUpperCase();
  const loadingPeriod = !!reports.period && reports.period !== period;

  const revenueChange = overview?.revenueChange;
  const payout = overview?.payout;
  // Paddle's amounts aren't known for any purchase of the period: then neither is what was left.
  const netUnknown = !!payout?.unknownCount && payout.unknownCount === overview.purchaseCount;
  const salesByMonth = (overview?.salesByMonth || []).map((m) => ({ ...m, deductedCents: m.totalCents - m.netCents - m.unknownCents }));
  const needCredits = overview ? overview.health.companiesNearEmpty + overview.health.companiesOutOfCredits : 0;

  const funnel = purchases?.funnel;
  const behaviour = purchases?.behaviour;
  const checkouts = behaviour?.checkouts;
  const salesByPackage = purchases?.salesByPackage || [];
  const maxPackageRevenue = Math.max(...salesByPackage.map((p) => p.revenueCents), 1);
  const topPackage = salesByPackage[0];
  const topPackageSharePercent = topPackage ? share(topPackage.revenueCents, salesByPackage.reduce((a, p) => a + p.revenueCents, 0)) : 0;

  const manyBuyers = (purchases?.quality?.buyers ?? 0) > TOP_BUYERS;

  const runway = burn?.runwayDistribution;
  const maxRunway = runway ? Math.max(runway.lt1, runway.oneToThree, runway.threeToSix, runway.over6, 1) : 1;

  const pool = supplyDemand?.poolFreshness;
  const candidates = supplyDemand?.pool;
  const notInSearch = candidates
    ? [
      ['incomplete', 'unfinished CV', 'unfinished CVs'],
      ['notLooking', 'not interested'],
      ['hidden', 'hidden by choice'],
      ['hiddenByUs', 'hidden by Talentmon'],
    ].filter(([state]) => candidates.notInSearch[state] > 0)
    : [];
  const hasPool = !!pool && pool.activelyLookingPercent !== null;
  const donutAvailablePercent = hasPool ? Math.round(100 - pool.notInterestedPercent) : null;
  const donutSegments = hasPool
    ? [
      { color: 'var(--adp-green)', from: 0, to: pool.activelyLookingPercent },
      { color: 'var(--adp-gold)', from: pool.activelyLookingPercent, to: pool.activelyLookingPercent + pool.openToOffersPercent },
      { color: 'var(--adp-slate-2)', from: pool.activelyLookingPercent + pool.openToOffersPercent, to: 100 },
    ]
    : [];
  const donutCss = donutSegments.map((s) => `${s.color} ${s.from * 3.6}deg ${s.to * 3.6}deg`).join(', ');

  const companySummary = companiesData?.summary;
  const companyItems = companiesData?.items || [];
  const statusCounts = companySummary
    ? Object.keys(STATUS).filter((key) => companySummary.byStatus[key]).map((key) => `${companySummary.byStatus[key]} ${STATUS[key].label.toLowerCase()}`.replaceAll(' ', '\u00a0')).join(' · ')
    : '—';

  return (
    <div className="admin-panel">
      <main className="page">
        <div className="wrap">
          <div className="phead">
            <div>
              <h1>Owner panel</h1>
              <p>Your business as a loop: companies buy credits → burn them on unlocks → buy again.</p>
            </div>
            {/* The Companies tab is every company over all time, whatever the period. */}
            {activeTab !== 'companies' && (
              <select className="pselect" aria-label="Period" value={period} onChange={(e) => setPeriod(e.target.value)}>
                {PERIODS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            )}
          </div>

          <div className="tabs">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`tab${activeTab === tab.id ? ' on' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          {(reportsFailed || companiesFailed) && (
            <AdminLoadError
              text="Some numbers couldn’t be loaded. They show as “—”, not as zero."
              onRetry={() => setAttempt((n) => n + 1)}
            />
          )}

          <div className={loadingPeriod ? 'refetching' : undefined} aria-busy={loadingPeriod}>
          {/* ============ OVERVIEW ============ */}
          <section className={`panel${activeTab === 'overview' ? ' on' : ''}`}>
            <div className="kpis five">
              <div className="kpi hero">
                <div className="kl">Companies paid</div>
                <div className="kn">{eur(overview?.revenueCents)}</div>
                {revenueChange?.percent != null ? (
                  <div className={`kd ${revenueChange.percent > 0 ? 'up' : revenueChange.percent < 0 ? 'down' : ''}`}>
                    {`${revenueChange.percent < 0 ? '▼' : '▲'} ${Math.abs(revenueChange.percent)}% · ${eur(revenueChange.previousCents)} ${shownPeriod.before}`}
                  </div>
                ) : (
                  <div className="kd">
                    {!overview ? '—' : revenueChange ? `${eur(0)} ${shownPeriod.before}` : count(overview.purchaseCount, 'purchase')}
                  </div>
                )}
                {overview?.refunds?.cents > 0 && (
                  <div className="kd" title="Given back, by refund or dispute, of the purchases made in this period. Every amount here is already without it.">
                    after {eur(overview.refunds.cents)} refunded
                  </div>
                )}
              </div>
              <div className="kpi">
                <div className="kl">Left to you</div>
                <div className="kn">{netUnknown ? '—' : eur(payout?.netCents)}</div>
                {!netUnknown && <div className="kd">{payout ? `after ${eur(payout.vatCents)} VAT, ${eur(payout.feeCents)} Paddle fee` : '—'}</div>}
                {payout?.unknownCount > 0 && (
                  <div className="kd warn" title="Paddle’s fee isn’t recorded for these purchases, so what was left of them isn’t in this number.">
                    {`${netUnknown ? '' : 'without '}${count(payout.unknownCount, 'purchase')} (${eur(payout.unknownCents)}), fee not known`}
                  </div>
                )}
              </div>
              <div className="kpi">
                <div className="kl">Credits sold / spent</div>
                <div className="kn">{num(overview?.creditsSold)} / {num(overview?.creditsSpent)}</div>
                <div className="kd">{num(overview?.creditsHeld)} on companies’ balances now</div>
              </div>
              <div className="kpi">
                <div className="kl">Companies</div>
                <div className="kn">{num(overview?.companiesTotal)}</div>
                <div className="kd">{num(overview?.companiesPaying)} have bought</div>
                {overview && period !== 'all' && <div className={`kd ${overview.companiesNewInPeriod ? 'up' : ''}`}>{overview.companiesNewInPeriod} new</div>}
              </div>
              <div className="kpi">
                <div className="kl">Candidates</div>
                <div className="kn">{num(overview?.candidatesTotal)}</div>
                <div className="kd"><Link to="/admin/candidates?show=inSearch" title="Not deleted, interested, not hidden, and with the CV minimum. The rest can’t be found by any company.">{num(overview?.candidatesInSearch)} show in Search</Link></div>
                {overview && period !== 'all' && <div className={`kd ${overview.candidatesNewInPeriod ? 'up' : ''}`}>{overview.candidatesNewInPeriod} new</div>}
              </div>
            </div>

            <div className="card mb">
              <div className="card-h"><h3>The revenue loop</h3><span className="tag">ALL TIME</span></div>
              <div className="loop">
                <div className="loop-node buy">
                  <span className="li"><CartIcon /></span>
                  <h4>Buy</h4>
                  <div className="ln">{pct(overview?.loop?.buyRatePercent)}</div>
                  <div className="ll">of companies that signed up<br />have bought credits</div>
                </div>
                <div className="loop-arrow"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg></div>
                <div className="loop-node burn">
                  <span className="li"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V7a4 4 0 0 1 7.5-2" /></svg></span>
                  <h4>Burn</h4>
                  <div className="ln">{num(overview?.loop?.avgBurnPerActiveCompany)}</div>
                  <div className="ll">credits per company that<br />unlocked in the last 30 days</div>
                </div>
                <div className="loop-arrow"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg></div>
                <div className="loop-node rebuy">
                  <span className="li"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5" /></svg></span>
                  <h4>Rebuy</h4>
                  <div className="ln">{pct(overview?.loop?.rebuyRatePercent)}</div>
                  <div className="ll">of those that bought<br />have bought again</div>
                </div>
              </div>
            </div>

            <div className="grid2w mb">
              <div className="card">
                <div className="card-h"><h3>Credit sales</h3><span className="tag">LAST {salesByMonth.length || 12} MONTHS</span></div>
                <MonthBars months={salesByMonth} series={SALES_SERIES} format={eur} />
              </div>
              <div className="card">
                <h3>Health snapshot</h3><div className="csub">As of now, whatever the period above</div>
                <div className="mini">
                  <div className="mstat"><div className="mn gold">{eur(overview?.health?.arpaCents)}</div><div className="ml">Paid so far, per company that bought</div></div>
                  <div className="mstat"><div className="mn">{num(overview?.health?.creditsSpentLast30d)}</div><div className="ml">Credits spent in the last 30 days</div></div>
                  <div className="mstat"><div className={`mn${overview?.health?.companiesNearEmpty ? ' red' : ''}`}>{num(overview?.health?.companiesNearEmpty)}</div><div className="ml">Companies running low (1–5 credits)</div></div>
                  <div className="mstat"><div className={`mn${overview?.health?.companiesOutOfCredits ? ' red' : ''}`}>{num(overview?.health?.companiesOutOfCredits)}</div><div className="ml">Active companies out of credits</div></div>
                </div>
                {needCredits > 0 && (
                  <div className="note amber" style={{ marginTop: 14 }}><b>{count(needCredits, 'company', 'companies')}</b> could use more credits. The list is under Credit burn.</div>
                )}
              </div>
            </div>
          </section>

          {/* ============ PURCHASES ============ */}
          <section className={`panel${activeTab === 'purchases' ? ' on' : ''}`}>
            <div className="grid2 mb">
              <div className="card">
                <div className="card-h"><h3>Activation funnel</h3><span className="tag">{periodTag}</span></div><div className="csub">{shownPeriod.value === 'all' ? 'Every company that ever signed up, deleted ones too' : 'Companies that signed up in this period, and what they did since'}</div>
                <div className="funnel">
                  {[
                    { label: 'Signed up', value: funnel?.registered },
                    { label: 'Bought a first pack', value: funnel?.boughtFirstPack, of: funnel?.registered },
                    { label: 'Bought again', value: funnel?.boughtAgain, of: funnel?.boughtFirstPack },
                  ].map((step, i) => (
                    <div className="fstep" key={step.label}>
                      <span className="ffill" style={{ width: `${i === 0 ? 100 : share(step.value, funnel?.registered)}%` }} />
                      <span className="fl"><span className="fnum">{i + 1}</span>{step.label}</span>
                      <span className="fr">{num(step.value)} {step.of > 0 && <small>{share(step.value, step.of)}%</small>}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="card">
                <div className="card-h"><h3>Purchase behaviour</h3><span className="tag">{periodTag}</span></div><div className="csub">First and repeat purchases, and how they came about</div>
                <div className="ratios">
                  <div className="ratio"><span className="rl"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" strokeLinecap="round" /></svg>Avg days to first purchase</span><span className="rv">{num(behaviour?.avgDaysToFirstPurchase)}{behaviour?.avgDaysToFirstPurchase != null && <small> days</small>}</span></div>
                  <div className="ratio"><span className="rl"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12a9 9 0 1 0 3-6.7L3 8" strokeLinecap="round" strokeLinejoin="round" /></svg>Avg days to repurchase</span><span className="rv">{num(behaviour?.avgDaysToRepurchase)}{behaviour?.avgDaysToRepurchase != null && <small> days</small>}</span></div>
                  <div className="ratio"><span className="rl"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>Median balance at repurchase</span><span className="rv">{num(behaviour?.medianBalanceAtRepurchase)}{behaviour?.medianBalanceAtRepurchase != null && <small> credits left</small>}</span></div>
                  <div className="ratio"><span className="rl"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 17l6-6 4 4 7-7" /></svg>Package upgrade rate</span><span className="rv">{pct(behaviour?.packageUpgradeRatePercent)}{behaviour?.packageUpgradeRatePercent != null && <small> move up a tier</small>}</span></div>
                  <div className="ratio" title="Paddle’s checkout was opened, and no payment came within an hour."><span className="rl"><CartIcon />Checkouts opened, not paid</span><span className="rv">{num(checkouts?.unpaid)}{checkouts && <small> of {checkouts.paid + checkouts.unpaid}</small>}</span></div>
                </div>
              </div>
            </div>

            <div className="grid2">
              <div className="card">
                <div className="card-h"><h3>Sales by package</h3><span className="tag">{periodTag}</span></div>
                {purchases && !salesByPackage.length && <p className="csub">Nothing was bought in this period.</p>}
                <div className="hbars">
                  {salesByPackage.map((pkg, i) => (
                    <div className="hbar" key={pkg.packageId || i}>
                      <div className="ht">
                        <span className="lab"><span className="dot" style={{ background: PACKAGE_COLORS[i % PACKAGE_COLORS.length] }} />{pkg.name}{pkg.credits !== null && ` · ${pkg.credits}`}{pkg.popular && <b style={{ color: 'var(--adp-gold-deep)' }}><StarIcon style={{ width: 12, height: 12 }} /></b>}</span>
                        <span className="val">{pkg.units} · {eur(pkg.revenueCents)}</span>
                      </div>
                      <div className="track"><i style={{ width: `${barWidth(pkg.revenueCents, maxPackageRevenue)}%`, background: PACKAGE_COLORS[i % PACKAGE_COLORS.length] }} /></div>
                    </div>
                  ))}
                </div>
                {topPackage && (
                  <div className="note green" style={{ marginTop: 14 }}><b>{topPackage.name}</b> drives <b>{topPackageSharePercent}% of revenue</b> — your best-value anchor.</div>
                )}
              </div>
              <div className="card">
                <div className="card-h"><h3>Revenue quality</h3><span className="tag">{periodTag}</span></div><div className="csub">Price per credit, order size &amp; risk</div>
                <div className="mini">
                  <div className="mstat"><div className="mn">{purchases?.quality?.effectiveCentsPerCredit != null ? eurCents2(purchases.quality.effectiveCentsPerCredit) : '—'}</div><div className="ml">Paid per credit, on average</div></div>
                  <div className="mstat"><div className="mn gold">{eur(purchases?.quality?.highestSingleOrderCents)}</div><div className="ml">Highest single order</div></div>
                  <div className="mstat">
                    <div className={`mn${manyBuyers ? ' red' : ''}`}>{manyBuyers ? pct(purchases.quality.top10RevenueSharePercent) : '—'}</div>
                    <div className="ml">Revenue from top {TOP_BUYERS}{purchases && !manyBuyers ? ` (shown from ${TOP_BUYERS + 1} paying companies on)` : ''}</div>
                  </div>
                </div>
                {manyBuyers && (
                  <div className="note amber" style={{ marginTop: 14 }}><b>{purchases.quality.top10RevenueSharePercent}%</b> of your revenue rides on {TOP_BUYERS} accounts — <b>whale risk</b>. Watch their runway closely.</div>
                )}
              </div>
            </div>
          </section>

          {/* ============ BURN ============ */}
          <section className={`panel${activeTab === 'burn' ? ' on' : ''}`}>
            <div className="kpis mb">
              <div className="kpi"><div className="kl">Credits spent</div><div className="kn">{num(burn?.creditsSpent)}</div><div className="kd">{shownPeriod.label.toLowerCase()}</div></div>
              <div className="kpi"><div className="kl">Per company that unlocked</div><div className="kn">{num(burn?.avgPerSpendingCompany)}</div><div className="kd">{burn ? count(burn.companiesSpending, 'company', 'companies') : '—'} {shownPeriod.label.toLowerCase()}</div></div>
              <div className="kpi"><div className="kl">Credits per hire</div><div className="kn">{num(burn?.creditsPerHire)}</div><div className="kd">{burn ? count(burn.hires, 'hire') : '—'} from those unlocks</div></div>
              <div className="kpi"><div className="kl">Idle credits, now</div><div className="kn">{num(burn?.idleCredits)}</div><div className="kd">on dormant companies</div></div>
            </div>
            <div className="grid2 mb">
              <div className="card">
                <div className="card-h"><h3>Credits spent by month</h3><span className="tag">LAST {burn?.burnByMonth?.length || 12} MONTHS</span></div>
                <MonthBars months={burn?.burnByMonth || []} series={BURN_SERIES} format={num} />
              </div>
              <div className="card">
                <div className="card-h"><h3>Runway distribution</h3><span className="tag">NOW</span></div><div className="csub">Companies that unlocked in the last 30 days, by how long their credits last at that pace</div>
                <div className="hbars">
                  <div className="hbar"><div className="ht"><span className="lab"><span className="dot" style={{ background: 'var(--adp-red)' }} />&lt; 1 month — buy soon</span><span className="val">{num(runway?.lt1)}</span></div><div className="track"><i style={{ width: `${barWidth(runway?.lt1 || 0, maxRunway)}%`, background: 'var(--adp-red)' }} /></div></div>
                  <div className="hbar"><div className="ht"><span className="lab"><span className="dot" style={{ background: 'var(--adp-gold)' }} />1–3 months</span><span className="val">{num(runway?.oneToThree)}</span></div><div className="track"><i style={{ width: `${barWidth(runway?.oneToThree || 0, maxRunway)}%`, background: 'var(--adp-gold)' }} /></div></div>
                  <div className="hbar"><div className="ht"><span className="lab"><span className="dot" style={{ background: 'var(--adp-green)' }} />3–6 months</span><span className="val">{num(runway?.threeToSix)}</span></div><div className="track"><i style={{ width: `${barWidth(runway?.threeToSix || 0, maxRunway)}%`, background: 'var(--adp-green)' }} /></div></div>
                  <div className="hbar"><div className="ht"><span className="lab"><span className="dot" style={{ background: 'var(--adp-slate-2)' }} />Over-stocked (&gt;6mo)</span><span className="val">{num(runway?.over6)}</span></div><div className="track"><i style={{ width: `${barWidth(runway?.over6 || 0, maxRunway)}%`, background: 'var(--adp-slate-2)' }} /></div></div>
                </div>
                {runway?.lt1 > 0 && <div className="note red" style={{ marginTop: 12 }}><b>{count(runway.lt1, 'company', 'companies')}</b> will be out of credits within a month.</div>}
              </div>
            </div>
            <div className="card tbl-card">
              <div className="tbl-head">
                <div><h3>Companies to nudge</h3><div className="csub" style={{ margin: 0 }}>As of now: active companies out of credits, running low, or with less than 3 months left at their pace</div></div>
              </div>
              <div className="tbl-scroll">
                <table>
                  <thead><tr><th>Company</th><th className="num">Balance</th><th className="num">Spent, 30 days</th><th className="num">Runway</th><th className="num">Last active</th><th className="num">Action</th></tr></thead>
                  <tbody>
                    {burn?.companiesToNudge?.map((c) => (
                      <tr key={c.id}>
                        <td><CompanyLink company={c} /></td>
                        <td className="num mono">{c.balance}</td>
                        <td className="num mono">{c.burnPerMonth}</td>
                        <td className="num"><span className={`run ${c.runwayMonths === null ? '' : c.runwayMonths < 1 ? 's' : c.runwayMonths < 3 ? 'm' : 'l'}`}>{RUNWAY_LABEL(c.runwayMonths)}</span></td>
                        <td className="num">{timeAgo(c.lastActiveAt)}</td>
                        <td className="num">{c.balance === 0 || (c.runwayMonths !== null && c.runwayMonths < 1) ? <span className="pill low">Nudge</span> : <span className="pill watch">Watch</span>}</td>
                      </tr>
                    ))}
                    {burn && !burn.companiesToNudge.length && <tr><td colSpan={6} className="none">No company needs a nudge right now.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* ============ SUPPLY & DEMAND ============ */}
          <section className={`panel${activeTab === 'supply' ? ' on' : ''}`}>
            <div className="grid2 mb">
              <div className="card">
                <div className="card-h"><h3>Pool freshness</h3><span className="tag">NOW</span></div><div className="csub">{num(candidates?.inSearch)} of {num(candidates?.total)} candidates show in Search</div>
                <div className="donut-wrap">
                  <div className="donut" style={{ background: `conic-gradient(${donutCss})` }}><div className="dc"><b>{pct(donutAvailablePercent)}</b><span>interested</span></div></div>
                  <div className="legend">
                    <div className="lg"><span className="dot" style={{ background: 'var(--adp-green)' }} />Actively looking<span className="v">{pct(pool?.activelyLookingPercent)}</span></div>
                    <div className="lg"><span className="dot" style={{ background: 'var(--adp-gold)' }} />Open to offers<span className="v">{pct(pool?.openToOffersPercent)}</span></div>
                    <div className="lg"><span className="dot" style={{ background: 'var(--adp-slate-2)' }} />Not interested<span className="v">{pct(pool?.notInterestedPercent)}</span></div>
                    <div className="lg" style={{ borderTop: '1px solid var(--adp-line)', paddingTop: 9, marginTop: 2 }}><span className="dot" style={{ background: 'var(--adp-blue)' }} />Avg profile strength<span className="v">{pct(pool?.avgProfileStrength)}</span></div>
                  </div>
                </div>
                {notInSearch.length > 0 && (
                  <div className="note amber" style={{ marginTop: 14 }}>
                    <b>{candidates.total - candidates.inSearch} not in Search:</b>{' '}
                    {notInSearch.map(([state, one, many = one], i) => (
                      <Fragment key={state}>{i > 0 && ', '}<Link to={`/admin/candidates?show=${state}`}>{count(candidates.notInSearch[state], one, many)}</Link></Fragment>
                    ))}.
                  </div>
                )}
              </div>
              <div className="card">
                <div className="card-h"><h3>Inflow vs outflow</h3><span className="tag">{periodTag}</span></div><div className="csub">Is the pool growing?</div>
                <div className="mini mb">
                  <div className="mstat"><div className="mn green">{supplyDemand ? `+${supplyDemand.inflowOutflow.registered}` : '—'}</div><div className="ml">Signed up</div></div>
                  <div className="mstat"><div className={`mn${supplyDemand?.inflowOutflow?.left ? ' red' : ''}`}>{supplyDemand ? `${supplyDemand.inflowOutflow.left ? '−' : ''}${supplyDemand.inflowOutflow.left}` : '—'}</div><div className="ml">Deleted their account</div></div>
                  <div className="mstat"><div className="mn gold">{supplyDemand ? `${supplyDemand.inflowOutflow.netGrowth > 0 ? '+' : supplyDemand.inflowOutflow.netGrowth < 0 ? '−' : ''}${Math.abs(supplyDemand.inflowOutflow.netGrowth)}` : '—'}</div><div className="ml">Net pool growth</div></div>
                </div>
              </div>
            </div>
          </section>

          </div>

          {/* ============ COMPANIES ============ */}
          <section className={`panel${activeTab === 'companies' ? ' on' : ''}`}>
            <div className="kpis mb">
              <div className="kpi"><div className="kl">Total companies</div><div className="kn">{companySummary?.totalCompanies ?? '—'}</div><div className="kd">{statusCounts}</div></div>
              <div className="kpi"><div className="kl">HR seats (logins)</div><div className="kn">{companySummary?.hrSeatsTotal ?? '—'}</div><div className="kd">{companySummary?.avgSeatsPerCompany ?? '—'} avg / company</div></div>
              <div className="kpi"><div className="kl">Avg company rating</div><div className="kn">{companySummary?.avgRating ? `${companySummary.avgRating.toFixed(1)}★` : '—'}</div><div className="kd">from rated companies</div></div>
              <div className="kpi"><div className="kl">Companies rated</div><div className="kn">{pct(companySummary?.companiesRatedPercent)}</div><div className="kd up">have at least one review</div></div>
            </div>
            <div className="card tbl-card">
              <div className="tbl-head">
                <div><h3>All companies</h3><div className="csub" style={{ margin: 0 }}>Credits, seats, pace, runway and what each has paid over all time</div></div>
                <input
                  type="search"
                  placeholder="Search companies..."
                  value={companySearch}
                  onChange={(e) => setCompanySearch(e.target.value)}
                  style={{ padding: '.5em .8em', borderRadius: 8, border: '1px solid var(--adp-line)', fontSize: '.85rem', minWidth: 200 }}
                />
              </div>
              <div className="tbl-scroll">
                <table>
                  <thead><tr><th>Company</th><th className="num">Seats</th><th className="num">Balance</th><th className="num">Spent</th><th className="num">Bought</th><th className="num">Spent, 30 days</th><th className="num">Runway</th><th className="num">Rating</th><th className="num">Paid</th><th className="num">Status</th></tr></thead>
                  <tbody>
                    {companyItems.map((c) => (
                      <tr key={c.id}>
                        <td><CompanyLink company={c} /></td>
                        <td className="num mono">{c.seats}</td>
                        <td className="num mono">{c.balance}</td>
                        <td className="num mono">{c.spentCredits}</td>
                        <td className="num mono">{c.boughtCredits}</td>
                        <td className="num mono">{c.burnPerMonth}</td>
                        <td className="num"><span className={`run ${c.runwayMonths === null ? '' : c.runwayMonths < 1 ? 's' : c.runwayMonths < 3 ? 'm' : 'l'}`}>{RUNWAY_LABEL(c.runwayMonths)}</span></td>
                        <td className="num"><span className="rate">{c.rating ? (<><StarIcon />{c.rating.toFixed(1)}</>) : (<><StarIcon style={{ opacity: .4 }} />–</>)}</span></td>
                        <td className="num mono">{eur(c.ltvCents)}</td>
                        <td className="num"><span className={`pill ${c.status}`} title={STATUS[c.status].title}>{STATUS[c.status].label}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {companiesData && companiesData.total > companyItems.length && (
                <p className="csub" style={{ margin: '10px 0 0' }}>Showing {companyItems.length} of {companiesData.total} companies.</p>
              )}
            </div>
          </section>

        </div>
      </main>
    </div>
  );
};

export default AdminPanel;
