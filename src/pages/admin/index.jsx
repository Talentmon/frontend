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
  COMPANY_STATUS as STATUS,
} from './adminApi';
import Icon from 'components/AppIcon';
import Select from 'components/ui/Select';
import CompanyLink from './components/CompanyLink';
import MonthBars from './components/MonthBars';
import SearchDemand from './components/SearchDemand';
import AdminLoadError from './components/AdminLoadError';
import { AdminPage, CardHead, Note, PageHead, SearchField, Stat, Tabs } from './components/PageParts';

const TABS = [
  { id: 'overview', label: 'Overview', icon: 'LayoutDashboard' },
  { id: 'purchases', label: 'Purchases', icon: 'ShoppingCart' },
  { id: 'burn', label: 'Credit burn', icon: 'Flame' },
  { id: 'supply', label: 'Supply & demand', icon: 'Users' },
  { id: 'companies', label: 'Companies', icon: 'Building2' },
];

const LOOP = [
  { icon: 'ShoppingCart', tone: 'blue', name: 'Buy', what: 'of companies that signed up have bought credits' },
  { icon: 'LockOpen', tone: 'amber', name: 'Burn', what: 'credits per company that unlocked in the last 30 days' },
  { icon: 'RotateCcw', tone: 'green', name: 'Rebuy', what: 'of those that bought have bought again' },
];

const RUNWAY = [
  { key: 'lt1', label: '< 1 month: buy soon', color: 'var(--adp-red)' },
  { key: 'oneToThree', label: '1–3 months', color: 'var(--adp-gold)' },
  { key: 'threeToSix', label: '3–6 months', color: 'var(--adp-green)' },
  { key: 'over6', label: 'Over 6 months: overstocked', color: 'var(--adp-slate-2)' },
];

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
  const periodTag = shownPeriod.label;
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

  const runwayTone = (months) => (months === null ? '' : months < 1 ? 's' : months < 3 ? 'm' : 'l');
  const loopValues = [pct(overview?.loop?.buyRatePercent), num(overview?.loop?.avgBurnPerActiveCompany), pct(overview?.loop?.rebuyRatePercent)];
  const flow = supplyDemand?.inflowOutflow;

  return (
    <AdminPage>
      <PageHead title="Owner panel" sub="Your business as a loop: companies buy credits → burn them on unlocks → buy again.">
        {/* The Companies tab is every company over all time, whatever the period. */}
        {activeTab !== 'companies' && <Select id="admin-period" className="pick" aria-label="Period" value={period} onChange={setPeriod} options={PERIODS} />}
      </PageHead>

      <Tabs label="Dashboard section" tabs={TABS} value={activeTab} onChange={setActiveTab} />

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
            <CardHead icon="RefreshCw" title="The revenue loop" tag="All time" />
            <div className="loop">
              {LOOP.map(({ icon, tone, name, what }, i) => (
                <Fragment key={name}>
                  {i > 0 && <div className="loop-arrow"><Icon name="ArrowRight" size={20} /></div>}
                  <div className="loop-node">
                    <span className={`stat-i t-${tone}`}><Icon name={icon} size={20} /></span>
                    <h3>{name}</h3>
                    <div className="ln">{loopValues[i]}</div>
                    <div className="ll">{what}</div>
                  </div>
                </Fragment>
              ))}
            </div>
          </div>

          <div className="grid2w">
            <div className="card">
              <CardHead icon="ChartColumn" title="Credit sales" tag={`Last ${salesByMonth.length || 12} months`} />
              <MonthBars months={salesByMonth} series={SALES_SERIES} format={eur} />
            </div>
            <div className="card">
              <CardHead icon="Activity" title="Health snapshot" sub="As of now, whatever the period above" />
              <ul className="stats">
                <Stat icon="Wallet" tone="amber" label="Paid so far, per company that bought" value={eur(overview?.health?.arpaCents)} />
                <Stat icon="Flame" tone="blue" label="Credits spent in the last 30 days" value={num(overview?.health?.creditsSpentLast30d)} />
                <Stat icon="BatteryLow" tone="indigo" label="Companies running low (1–5 credits)" value={num(overview?.health?.companiesNearEmpty)} valueTone={overview?.health?.companiesNearEmpty ? 'red' : ''} />
                <Stat icon="TriangleAlert" tone="red" label="Active companies out of credits" value={num(overview?.health?.companiesOutOfCredits)} valueTone={overview?.health?.companiesOutOfCredits ? 'red' : ''} />
              </ul>
              {needCredits > 0 && (
                <Note tone="amber"><b>{count(needCredits, 'company', 'companies')}</b> could use more credits. The list is under Credit burn.</Note>
              )}
            </div>
          </div>
        </section>

        {/* ============ PURCHASES ============ */}
        <section className={`panel${activeTab === 'purchases' ? ' on' : ''}`}>
          <div className="grid2 mb">
            <div className="card">
              <CardHead icon="Funnel" title="Activation funnel" tag={periodTag} sub={shownPeriod.value === 'all' ? 'Every company that ever signed up, deleted ones too' : 'Companies that signed up in this period, and what they did since'} />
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
              <CardHead icon="Repeat" title="Purchase behaviour" tag={periodTag} sub="First and repeat purchases, and how they came about" />
              <ul className="stats">
                <Stat icon="Clock" tone="blue" label="Avg days to first purchase" value={num(behaviour?.avgDaysToFirstPurchase)} unit={behaviour?.avgDaysToFirstPurchase != null && 'days'} />
                <Stat icon="RotateCcw" tone="green" label="Avg days to repurchase" value={num(behaviour?.avgDaysToRepurchase)} unit={behaviour?.avgDaysToRepurchase != null && 'days'} />
                <Stat icon="Coins" tone="amber" label="Median balance at repurchase" value={num(behaviour?.medianBalanceAtRepurchase)} unit={behaviour?.medianBalanceAtRepurchase != null && 'credits left'} />
                <Stat icon="TrendingUp" tone="indigo" label="Package upgrade rate" value={pct(behaviour?.packageUpgradeRatePercent)} unit={behaviour?.packageUpgradeRatePercent != null && 'move up a tier'} />
                <Stat icon="ShoppingCart" tone="red" label="Checkouts opened, not paid" value={num(checkouts?.unpaid)} unit={checkouts && `of ${checkouts.paid + checkouts.unpaid}`} title="Paddle’s checkout was opened, and no payment came within an hour." />
              </ul>
            </div>
          </div>

          <div className="grid2">
            <div className="card">
              <CardHead icon="Package" title="Sales by package" tag={periodTag} />
              {purchases && !salesByPackage.length && <p className="csub">Nothing was bought in this period.</p>}
              <div className="hbars">
                {salesByPackage.map((pkg, i) => (
                  <div key={pkg.packageId || i}>
                    <div className="ht">
                      <span className="lab"><span className="dot" style={{ background: PACKAGE_COLORS[i % PACKAGE_COLORS.length] }} />{pkg.name}{pkg.credits !== null && ` · ${pkg.credits}`}{pkg.popular && <Icon name="Star" size={13} fill="currentColor" />}</span>
                      <span className="val">{pkg.units} · {eur(pkg.revenueCents)}</span>
                    </div>
                    <div className="track"><i style={{ width: `${barWidth(pkg.revenueCents, maxPackageRevenue)}%`, background: PACKAGE_COLORS[i % PACKAGE_COLORS.length] }} /></div>
                  </div>
                ))}
              </div>
              {topPackage && <Note tone="green"><b>{topPackage.name}</b> drives <b>{topPackageSharePercent}% of revenue</b> — your best-value anchor.</Note>}
            </div>
            <div className="card">
              <CardHead icon="BadgeEuro" title="Revenue quality" tag={periodTag} sub="Price per credit, order size & risk" />
              <ul className="stats">
                <Stat icon="Coins" tone="amber" label="Paid per credit, on average" value={purchases?.quality?.effectiveCentsPerCredit != null ? eurCents2(purchases.quality.effectiveCentsPerCredit) : '—'} />
                <Stat icon="Trophy" tone="green" label="Highest single order" value={eur(purchases?.quality?.highestSingleOrderCents)} />
                <Stat
                  icon="ChartPie"
                  tone="blue"
                  label={`Revenue from top ${TOP_BUYERS}${purchases && !manyBuyers ? ` (shown from ${TOP_BUYERS + 1} paying companies on)` : ''}`}
                  value={manyBuyers ? pct(purchases.quality.top10RevenueSharePercent) : '—'}
                  valueTone={manyBuyers ? 'red' : ''}
                />
              </ul>
              {manyBuyers && (
                <Note tone="amber"><b>{purchases.quality.top10RevenueSharePercent}%</b> of your revenue rides on {TOP_BUYERS} accounts — <b>whale risk</b>. Watch their runway closely.</Note>
              )}
            </div>
          </div>
        </section>

        {/* ============ BURN ============ */}
        <section className={`panel${activeTab === 'burn' ? ' on' : ''}`}>
          <div className="kpis">
            <div className="kpi"><div className="kl">Credits spent</div><div className="kn">{num(burn?.creditsSpent)}</div><div className="kd">{shownPeriod.label.toLowerCase()}</div></div>
            <div className="kpi"><div className="kl">Per company that unlocked</div><div className="kn">{num(burn?.avgPerSpendingCompany)}</div><div className="kd">{burn ? count(burn.companiesSpending, 'company', 'companies') : '—'} {shownPeriod.label.toLowerCase()}</div></div>
            <div className="kpi"><div className="kl">Credits per hire</div><div className="kn">{num(burn?.creditsPerHire)}</div><div className="kd">{burn ? count(burn.hires, 'hire') : '—'} from those unlocks</div></div>
            <div className="kpi"><div className="kl">Idle credits, now</div><div className="kn">{num(burn?.idleCredits)}</div><div className="kd">on dormant companies</div></div>
          </div>
          <div className="grid2 mb">
            <div className="card">
              <CardHead icon="ChartColumn" title="Credits spent by month" tag={`Last ${burn?.burnByMonth?.length || 12} months`} />
              <MonthBars months={burn?.burnByMonth || []} series={BURN_SERIES} format={num} />
            </div>
            <div className="card">
              <CardHead icon="Hourglass" title="Runway distribution" tag="Now" sub="Companies that unlocked in the last 30 days, by how long their credits last at that pace" />
              <div className="hbars">
                {RUNWAY.map(({ key, label, color }) => (
                  <div key={key}>
                    <div className="ht"><span className="lab"><span className="dot" style={{ background: color }} />{label}</span><span className="val">{num(runway?.[key])}</span></div>
                    <div className="track"><i style={{ width: `${barWidth(runway?.[key] || 0, maxRunway)}%`, background: color }} /></div>
                  </div>
                ))}
              </div>
              {runway?.lt1 > 0 && <Note tone="red"><b>{count(runway.lt1, 'company', 'companies')}</b> will be out of credits within a month.</Note>}
            </div>
          </div>
          <div className="card tbl-card">
            <CardHead icon="BellRing" title="Companies to nudge" sub="As of now: active companies out of credits, running low, or with less than 3 months left at their pace" />
            <div className="tbl-scroll">
              <table>
                <thead><tr><th>Company</th><th className="num">Balance</th><th className="num">Spent, 30 days</th><th className="num">Runway</th><th className="num">Last active</th><th className="num">Action</th></tr></thead>
                <tbody>
                  {burn?.companiesToNudge?.map((c) => (
                    <tr key={c.id}>
                      <td><CompanyLink company={c} /></td>
                      <td className="num">{c.balance}</td>
                      <td className="num">{c.burnPerMonth}</td>
                      <td className="num"><span className={`run ${runwayTone(c.runwayMonths)}`}>{RUNWAY_LABEL(c.runwayMonths)}</span></td>
                      <td className="num">{timeAgo(c.lastActiveAt)}</td>
                      <td className="num">{c.balance === 0 || (c.runwayMonths !== null && c.runwayMonths < 1) ? <span className="pill red">Nudge</span> : <span className="pill amber">Watch</span>}</td>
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
              <CardHead icon="Users" title="Pool freshness" tag="Now" sub={`${num(candidates?.inSearch)} of ${num(candidates?.total)} candidates show in Search`} />
              <div className="donut-wrap">
                <div className="donut" style={{ background: `conic-gradient(${donutCss})` }}><div className="dc"><b>{pct(donutAvailablePercent)}</b><span>interested</span></div></div>
                <div className="legend">
                  <div className="lg"><span className="dot" style={{ background: 'var(--adp-green)' }} />Actively looking<span className="v">{pct(pool?.activelyLookingPercent)}</span></div>
                  <div className="lg"><span className="dot" style={{ background: 'var(--adp-gold)' }} />Open to offers<span className="v">{pct(pool?.openToOffersPercent)}</span></div>
                  <div className="lg"><span className="dot" style={{ background: 'var(--adp-slate-2)' }} />Not interested<span className="v">{pct(pool?.notInterestedPercent)}</span></div>
                  <div className="lg lg-sum"><span className="dot" style={{ background: 'var(--adp-blue)' }} />Avg profile strength<span className="v">{pct(pool?.avgProfileStrength)}</span></div>
                </div>
              </div>
              {notInSearch.length > 0 && (
                <Note tone="amber">
                  <b>{candidates.total - candidates.inSearch} not in Search:</b>{' '}
                  {notInSearch.map(([state, one, many = one], i) => (
                    <Fragment key={state}>{i > 0 && ', '}<Link to={`/admin/candidates?show=${state}`}>{count(candidates.notInSearch[state], one, many)}</Link></Fragment>
                  ))}.
                </Note>
              )}
            </div>
            <div className="card">
              <CardHead icon="ArrowLeftRight" title="Inflow vs outflow" tag={periodTag} sub="Is the pool growing?" />
              <ul className="stats">
                <Stat icon="UserPlus" tone="green" label="Signed up" value={flow ? `+${flow.registered}` : '—'} valueTone="green" />
                <Stat icon="UserX" tone="red" label="Deleted their account" value={flow ? `${flow.left ? '−' : ''}${flow.left}` : '—'} valueTone={flow?.left ? 'red' : ''} />
                <Stat icon="TrendingUp" tone="amber" label="Net pool growth" value={flow ? `${flow.netGrowth > 0 ? '+' : flow.netGrowth < 0 ? '−' : ''}${Math.abs(flow.netGrowth)}` : '—'} />
              </ul>
            </div>
          </div>
          {/* Loaded when the tab is opened: it counts candidates for everything on its list. */}
          {activeTab === 'supply' && <SearchDemand period={period} periodLabel={PERIODS.find((p) => p.value === period).label} />}
        </section>
      </div>

      {/* ============ COMPANIES ============ */}
      <section className={`panel${activeTab === 'companies' ? ' on' : ''}`}>
        <div className="kpis">
          <div className="kpi"><div className="kl">Total companies</div><div className="kn">{companySummary?.totalCompanies ?? '—'}</div><div className="kd">{statusCounts}</div></div>
          <div className="kpi"><div className="kl">HR seats (logins)</div><div className="kn">{companySummary?.hrSeatsTotal ?? '—'}</div><div className="kd">{companySummary?.avgSeatsPerCompany ?? '—'} avg / company</div></div>
          <div className="kpi"><div className="kl">Avg company rating</div><div className="kn">{companySummary?.avgRating ? `${companySummary.avgRating.toFixed(1)}★` : '—'}</div><div className="kd">from rated companies</div></div>
          <div className="kpi"><div className="kl">Companies rated</div><div className="kn">{pct(companySummary?.companiesRatedPercent)}</div><div className="kd">have at least one review</div></div>
        </div>
        <div className="card tbl-card">
          <CardHead icon="Building2" title="All companies" sub="Credits, seats, pace, runway and what each has paid over all time">
            <SearchField label="Search companies" placeholder="Search companies…" value={companySearch} onChange={(e) => setCompanySearch(e.target.value)} />
          </CardHead>
          <div className="tbl-scroll">
            <table>
              <thead><tr><th>Company</th><th className="num">Seats</th><th className="num">Balance</th><th className="num">Spent</th><th className="num">Bought</th><th className="num">Spent, 30 days</th><th className="num">Runway</th><th className="num">Rating</th><th className="num">Paid</th><th className="num">Status</th></tr></thead>
              <tbody>
                {companyItems.map((c) => (
                  <tr key={c.id}>
                    <td><CompanyLink company={c} /></td>
                    <td className="num">{c.seats}</td>
                    <td className="num">{c.balance}</td>
                    <td className="num">{c.spentCredits}</td>
                    <td className="num">{c.boughtCredits}</td>
                    <td className="num">{c.burnPerMonth}</td>
                    <td className="num"><span className={`run ${runwayTone(c.runwayMonths)}`}>{RUNWAY_LABEL(c.runwayMonths)}</span></td>
                    <td className="num">{c.rating ? <span className="rate"><Icon name="Star" size={13} fill="currentColor" />{c.rating.toFixed(1)}</span> : <span className="muted">–</span>}</td>
                    <td className="num">{eur(c.ltvCents)}</td>
                    <td className="num"><span className={`pill ${STATUS[c.status].tone}`} title={STATUS[c.status].title}>{STATUS[c.status].label}</span></td>
                  </tr>
                ))}
                {companiesData && !companyItems.length && <tr><td colSpan={10} className="none">No companies found.</td></tr>}
              </tbody>
            </table>
          </div>
          {companiesData && companiesData.total > companyItems.length && (
            <div className="tbl-foot">Showing {companyItems.length} of {companiesData.total} companies. Search to find the others.</div>
          )}
        </div>
      </section>
    </AdminPage>
  );
};

export default AdminPanel;
