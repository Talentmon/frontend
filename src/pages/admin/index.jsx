import { useEffect, useState } from 'react';
import Select from 'components/ui/Select';
import { getBurn, getOverview, getPurchases, getSupplyDemand, getWaiting } from './adminApi';
import AdminLoadError from './components/AdminLoadError';
import { AdminPage, PageHead, Segmented, Tabs } from './components/PageParts';
import BurnTab from './dashboard/BurnTab';
import CompaniesTab from './dashboard/CompaniesTab';
import OverviewTab from './dashboard/OverviewTab';
import PurchasesTab from './dashboard/PurchasesTab';
import SupplyTab from './dashboard/SupplyTab';
import { useAddress } from './listAddress';
import { PERIODS, periodOf } from './periods';
import './dashboard/dashboard.scss';

const TABS = [
  { id: 'overview', label: 'Overview', icon: 'LayoutDashboard' },
  { id: 'purchases', label: 'Purchases', icon: 'ShoppingCart' },
  { id: 'burn', label: 'Credit burn', icon: 'Flame' },
  { id: 'supply', label: 'Supply & demand', icon: 'Scale' },
  { id: 'companies', label: 'Companies', icon: 'Building2' },
];

// The dashboard's reports; one that fails leaves the others standing.
const REPORTS = { overview: getOverview, purchases: getPurchases, burn: getBurn, supply: getSupplyDemand, waiting: getWaiting };

const AdminPanel = () => {
  const [shown, show] = useAddress({ tab: 'overview', period: 'all', q: '', status: 'all', sort: '' });
  const tab = TABS.some((t) => t.id === shown.tab) ? shown.tab : 'overview';
  const period = periodOf(shown.period).id;

  const [reports, setReports] = useState({}); // the answers, with the period they are for
  const [failed, setFailed] = useState(false);
  // Counts the "Try again" clicks: each one loads what's on the page again.
  const [attempt, setAttempt] = useState(0);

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

  return (
    <AdminPage>
      <PageHead title="Owner panel" sub="Your business as a loop: companies buy credits → burn them on unlocks → buy again.">
        {/* The Companies tab is every company over all time, whatever the period. */}
        {tab !== 'companies' && (
          <>
            <Segmented className="wide-only" label="Period" options={PERIODS} value={period} onChange={(next) => show({ period: next })} />
            <Select id="admin-period" className="phone-only" aria-label="Period" value={period} onChange={(next) => show({ period: next })} options={PERIODS.map((p) => ({ value: p.id, label: p.label }))} />
          </>
        )}
      </PageHead>

      {failed && <AdminLoadError text="Some numbers couldn’t be loaded. They show as “—”, not as zero." onRetry={() => setAttempt((n) => n + 1)} />}

      <Tabs label="Dashboard sections" tabs={TABS} value={tab} onChange={(next) => show({ tab: next })} />

      {tab === 'companies' ? (
        <div className="stack"><CompaniesTab shown={shown} show={show} /></div>
      ) : (
        <div className={`stack fading${loading ? ' refetching' : ''}`} aria-busy={loading}>
          {tab === 'overview' && <OverviewTab overview={reports.overview} waiting={reports.waiting} before={before} {...common} />}
          {tab === 'purchases' && <PurchasesTab purchases={reports.purchases} {...common} />}
          {tab === 'burn' && <BurnTab burn={reports.burn} {...common} />}
          {tab === 'supply' && <SupplyTab supply={reports.supply} period={period} companiesTotal={reports.overview?.companiesTotal} {...common} />}
        </div>
      )}
    </AdminPage>
  );
};

export default AdminPanel;
