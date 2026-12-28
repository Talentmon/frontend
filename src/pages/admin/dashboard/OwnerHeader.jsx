import { useEffect, useState } from 'react';
import Icon from 'components/AppIcon';
import Select from 'components/ui/Select';
import { cn } from 'utils/cn';
import { getMe } from '../adminApi';
import { IconTile, Segmented, TabPicker } from '../components/PageParts';
import { DEFAULT_TIME_ZONE, periodDates, PERIODS } from '../periods';

/** The period the numbers are for, and the days it covers so far (once `timeZone` is known). */
const PeriodPicker = ({ period, onChange, timeZone }) => (
  <div className="owner-period">
    <Segmented label="Period" options={PERIODS} value={period} onChange={onChange} />
    <Select id="admin-period" className="owner-period-select" aria-label="Period" value={period} onChange={onChange} options={PERIODS.map((p) => ({ value: p.id, label: p.label }))} />
    <span className="owner-dates">{timeZone && <><Icon name="Calendar" size={15} aria-hidden="true" />{periodDates(period, timeZone)}</>}</span>
  </div>
);

/**
 * The Owner panel's head: what the page is, the period, and its tabs, each with its main number (on phones one dropdown
 * without them). tabs: [{ id, label, icon, sub }]. While another period loads the numbers stay, faded.
 */
const OwnerHeader = ({ tabs, tab, onTab, period, onPeriod, loading }) => {
  // The backend counts the periods in the admin's time zone, so the dates follow it too.
  const [timeZone, setTimeZone] = useState(null);
  useEffect(() => {
    getMe().then((me) => setTimeZone(me.timezone || DEFAULT_TIME_ZONE)).catch(() => setTimeZone(DEFAULT_TIME_ZONE));
  }, []);

  return (
    <section className="card owner-head">
      <div className="owner-top">
        <IconTile icon="LayoutDashboard" size="l" iconSize={24} />
        <div className="owner-title">
          <h1>Owner panel</h1>
          <p>Your business as a loop: companies buy credits → burn them on unlocks → buy again.</p>
        </div>
        {/* The Companies tab is every company over all time, whatever the period. */}
        {tab !== 'companies' && <PeriodPicker period={period} onChange={onPeriod} timeZone={timeZone} />}
      </div>

      <div className="owner-tabs" role="group" aria-label="Dashboard sections" style={{ '--n': tabs.length, '--i': tabs.findIndex((t) => t.id === tab) }}>
        {tabs.map(({ id, label, icon, sub }) => (
          <button key={id} type="button" className={cn('owner-tab', id === tab && 'on')} aria-pressed={id === tab} onClick={() => onTab(id)}>
            <IconTile icon={icon} tone="white" size="s" iconSize={18} />
            <span className="owner-tab-text">
              <span className="owner-tab-name">{label}</span>
              <span className={cn('owner-tab-sub fading', loading && 'refetching')}>{sub}</span>
            </span>
          </button>
        ))}
      </div>
      <TabPicker label="Dashboard sections" tabs={tabs} value={tab} onChange={onTab} />
    </section>
  );
};

export default OwnerHeader;
