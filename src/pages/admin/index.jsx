import { useEffect, useState } from 'react';
import ContentSwap from 'components/ui/ContentSwap';
import { count, eur, getBurn, getOverview, getProfit, getPurchases, getSupplyDemand, getWaiting } from './adminApi';
import AdminLoadError from './components/AdminLoadError';
import { AdminPage, PageLoading } from './components/PageParts';
import BurnTab from './dashboard/BurnTab';
import CompaniesTab from './dashboard/CompaniesTab';
import OverviewTab from './dashboard/OverviewTab';
import OwnerHeader from './dashboard/OwnerHeader';
import ProfitTab from './dashboard/ProfitTab';
import PurchasesTab from './dashboard/PurchasesTab';
import SupplyTab from './dashboard/SupplyTab';
import { useAddress } from './listAddress';
import { periodOf } from './periods';
import './dashboard/dashboard.scss';

// `main` is the number under a tab's name, out of the Overview report or the one named in `from`: the same one its tab shows.
const TABS = [
  { id: 'overview', label: 'Overview', icon: 'LayoutDashboard', main: (o) => `${eur(o.revenueCents)} paid` },
  { id: 'profit', label: 'Revenue & profit', icon: 'TrendingUp', from: 'profit', main: (p) => `${eur(Math.abs(p.profitCents))} ${p.profitCents < 0 ? 'loss' : 'profit'}` },
  { id: 'purchases', label: 'Purchases', icon: 'ShoppingCart', main: (o) => count(o.purchaseCount, 'purchase') },
  { id: 'burn', label: 'Credit burn', icon: 'Flame', main: (o) => `${count(o.creditsSpent, 'credit')} spent` },
  { id: 'supply', label: 'Supply & demand', icon: 'Scale', main: (o) => count(o.candidatesInSearch, 'shows in Search', 'show in Search') },
  { id: 'companies', label: 'Companies', icon: 'Building2', main: (o) => count(o.companiesTotal, 'company', 'companies') },
];

// The dashboard's reports; one that fails leaves the others standing.
const REPORTS = { overview: getOverview, profit: getProfit, purchases: getPurchases, burn: getBurn, supply: getSupplyDemand, waiting: getWaiting };

const AdminPanel = () => {
  const [shown, show] = useAddress({ tab: 'overview', period: 'all', q: '', status: 'all', sort: '' });
  const tab = TABS.some((t) => t.id === shown.tab) ? shown.tab : 'overview';
  const period = periodOf(shown.period).id;

  const [reports, setReports] = useState({}); // the answers, with the period they are for
  const [failed, setFailed] = useState(false);
  // Counts up to load what's on the page again: after "Try again", and when an expense changed the profit.
  const [attempt, setAttempt] = useState(0);
  const reload = () => setAttempt((n) => n + 1);

  useEffect(() => {
    let current = true;
    const names = Object.keys(REPORTS);
    Promise.allSettled(names.map((name) => REPORTS[name](period))).then((results) => {
      if (!current) return;
      setReports({ period, ...Object.fromEntries(names.map((name, i) => [name, results[i].value ?? null])) });
      setFailed(results.some((r) => r.status === 'rejected'));
    });
    return () => { current = false; };
  }, [period, attempt]);

  // The period the numbers on the page are for; while another one loads they stay, faded.
  const { id: numbersFor, label: periodLabel, before } = periodOf(reports.period ?? period);
  const loading = numbersFor !== period;
  const common = { periodLabel, isAllTime: numbersFor === 'all' };
  const loaded = reports.period !== undefined;
  const numberOf = (t) => {
    const report = reports[t.from ?? 'overview'];
    return report ? t.main(report) : loaded ? '—' : undefined;
  };

  return (
    <AdminPage>
      <OwnerHeader
        tabs={TABS.map((t) => ({ ...t, sub: numberOf(t) }))}
        tab={tab}
        onTab={(next) => show({ tab: next })}
        period={period}
        onPeriod={(next) => show({ period: next })}
        loading={loading}
      />

      {failed && <AdminLoadError text="Some numbers couldn’t be loaded. They show as “—”, not as zero." onRetry={reload} />}

      <ContentSwap id={tab} fallback={<PageLoading kind="board" />}>
        {tab === 'companies' ? (
          <CompaniesTab shown={shown} show={show} />
        ) : loaded && (
          <div className={`stack fading${loading ? ' refetching' : ''}`} aria-busy={loading}>
            {tab === 'overview' && <OverviewTab overview={reports.overview} waiting={reports.waiting} before={before} {...common} />}
            {tab === 'profit' && <ProfitTab profit={reports.profit} period={period} onChanged={reload} {...common} />}
            {tab === 'purchases' && <PurchasesTab purchases={reports.purchases} {...common} />}
            {tab === 'burn' && <BurnTab burn={reports.burn} {...common} />}
            {tab === 'supply' && <SupplyTab supply={reports.supply} period={period} companiesTotal={reports.overview?.companiesTotal} {...common} />}
          </div>
        )}
      </ContentSwap>
    </AdminPage>
  );
};

export default AdminPanel;
