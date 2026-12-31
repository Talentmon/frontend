import { barWidth, count, num, runwayLabel } from '../adminApi';
import AdminTable from '../components/AdminTable';
import CompanyLink from '../components/CompanyLink';
import MonthBars from '../components/MonthBars';
import { Badge, CardHead, Note, Strip } from '../components/PageParts';

const RUNWAY = [
  { key: 'lt1', label: '< 1 month: buy soon', tone: 'red' },
  { key: 'oneToThree', label: '1–3 months', tone: 'amber' },
  { key: 'threeToSix', label: '3–6 months', tone: 'green' },
  { key: 'over6', label: 'Over 6 months: overstocked', tone: 'grey' },
];
const TEXT_TONE = { red: 'red', amber: 'gold', green: 'green' };
const SPENT = [{ key: 'credits', label: 'Credits spent', className: 'net' }];

const DAY = 86_400_000;
const timeAgo = (date) => {
  if (!date) return '—';
  const days = Math.floor((Date.now() - new Date(date).getTime()) / DAY);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return days < 14 ? `${days} days ago` : `${Math.floor(days / 7)} wk ago`;
};

// Out already, or within a month at its pace.
const urgent = (c) => c.balance <= 0 || (c.runwayMonths !== null && c.runwayMonths < 1);

const NUDGE_COLUMNS = [
  { id: 'name', label: 'Company', width: '30%', sortBy: (c) => c.name, cell: (c) => <CompanyLink company={c} /> },
  { id: 'balance', label: 'Balance', right: true, desc: true, sortBy: (c) => c.balance, cell: (c) => <b className={c.balance ? undefined : 'red'}>{num(c.balance)}</b> },
  { id: 'burn', label: 'Spent, 30 days', right: true, desc: true, sortBy: (c) => c.burnPerMonth, cell: (c) => num(c.burnPerMonth) },
  { id: 'runway', label: 'Runway', right: true, desc: true, sortBy: (c) => c.runwayMonths, cell: (c) => runwayLabel(c.runwayMonths) },
  { id: 'active', label: 'Last active', desc: true, sortBy: (c) => (c.lastActiveAt ? +new Date(c.lastActiveAt) : null), cell: (c) => timeAgo(c.lastActiveAt) },
  {
    id: 'action',
    label: 'Action',
    sortBy: (c) => (urgent(c) ? 0 : 1),
    cell: (c) => (urgent(c)
      ? <Badge dot tone="red" title="Out of credits, or will be within a month">Nudge</Badge>
      : <Badge dot tone="amber" title="Running low, or out of credits within three months">Watch</Badge>),
  },
];

const BurnTab = ({ burn, periodLabel }) => {
  const runway = burn?.runwayDistribution;
  const spending = runway ? RUNWAY.reduce((sum, { key }) => sum + runway[key], 0) : 0;

  return (
    <>
      <Strip
        cells={[
          { main: true, icon: 'Flame', label: 'Credits spent', value: num(burn?.creditsSpent), hint: periodLabel.toLowerCase() },
          { icon: 'Building2', tone: 'blue', label: 'Per company that unlocked', value: num(burn?.avgPerSpendingCompany), hint: burn ? `${count(burn.companiesSpending, 'company', 'companies')} unlocked` : '—' },
          { icon: 'Award', tone: 'green', label: 'Credits per hire', value: num(burn?.creditsPerHire), hint: burn ? `${count(burn.hires, 'hire')} from those unlocks` : '—' },
          { icon: 'Clock', tone: 'grey', label: 'Idle credits, now', value: num(burn?.idleCredits), hint: 'on dormant companies' },
        ]}
      />

      <div className="cols wide even">
        <section className="card">
          <CardHead icon="ChartColumn" title="Credits spent by month" tag="Last 12 months" />
          <div className="card-body"><MonthBars months={burn?.burnByMonth || []} series={SPENT} format={num} details={(n) => `${count(n, 'credit')} spent`} /></div>
        </section>
        <section className="card">
          <CardHead icon="Clock" title="Runway distribution" tag="Now" sub="Companies that unlocked in the last 30 days, by how long their credits last at that pace" />
          <div className="card-body stack-s">
            {RUNWAY.map(({ key, label, tone }) => (
              <div className="tile" key={key}>
                <div className="bar-head">
                  <span><i className={`dot ${tone}`} /><b>{label}</b></span>
                  <b className={runway?.[key] ? TEXT_TONE[tone] : 'muted'}>{num(runway?.[key])}</b>
                </div>
                <div className="track"><i className={tone} style={{ width: barWidth(runway?.[key], spending) }} /></div>
              </div>
            ))}
            {runway?.lt1 > 0 && <Note tone="red">{count(runway.lt1, 'company', 'companies')} will be out of credits within a month.</Note>}
          </div>
        </section>
      </div>

      <section className="card">
        <CardHead icon="MessageSquare" title="Companies to nudge" tag="Now" sub="Active companies out of credits, running low, or with less than 3 months left at their pace" />
        {burn && (
          <AdminTable
            label="Companies to nudge"
            columns={NUDGE_COLUMNS}
            rows={burn.companiesToNudge}
            opens={(c) => `/admin/companies/${c.id}`}
            empty="No company needs a nudge right now."
            emptyIcon="CircleCheck"
          />
        )}
      </section>
    </>
  );
};

export default BurnTab;
