import { useEffect, useState } from 'react';
import Icon from 'components/AppIcon';
import Select from 'components/ui/Select';
import { cn } from 'utils/cn';
import { getMe } from '../adminApi';
import HeadCard from '../components/HeadCard';
import { Segmented } from '../components/PageParts';
import { DEFAULT_TIME_ZONE, periodDates, PERIODS } from '../periods';

/** The period the numbers are for, and the days it covers so far (once `timeZone` is known). `away` fades it out. */
const PeriodPicker = ({ period, onChange, timeZone, away }) => (
  <div className={cn('owner-period', away && 'away')} inert={away}>
    <Segmented label="Period" options={PERIODS} value={period} onChange={onChange} />
    <Select id="admin-period" className="owner-period-select" aria-label="Period" value={period} onChange={onChange} options={PERIODS.map((p) => ({ value: p.id, label: p.label }))} />
    <span className="owner-dates">{timeZone && <><Icon name="Calendar" size={15} aria-hidden="true" />{periodDates(period, timeZone)}</>}</span>
  </div>
);

/** The Owner panel's head: the period, and tabs that each carry their main number (`sub`). */
const OwnerHeader = ({ tabs, tab, onTab, period, onPeriod, loading }) => {
  // The backend counts the periods in the admin's time zone, so the dates follow it too.
  const [timeZone, setTimeZone] = useState(null);
  useEffect(() => {
    getMe().then((me) => setTimeZone(me.timezone || DEFAULT_TIME_ZONE)).catch(() => setTimeZone(DEFAULT_TIME_ZONE));
  }, []);

  return (
    <HeadCard
      icon="LayoutDashboard"
      title="Owner panel"
      sub="Your business as a loop: companies buy credits → burn them on unlocks → buy again."
      label="Dashboard sections"
      tabs={tabs}
      value={tab}
      onChange={onTab}
      loading={loading}
    >
      {/* The Companies tab is every company over all time, whatever the period. */}
      <PeriodPicker period={period} onChange={onPeriod} timeZone={timeZone} away={tab === 'companies'} />
    </HeadCard>
  );
};

export default OwnerHeader;
