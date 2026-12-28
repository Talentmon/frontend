import { cn } from 'utils/cn';
import { count } from '../adminApi';
import { IconTile, TabPicker } from './PageParts';

/** What stands under a tab's name: its own words, or how many there are; on a `hot` tab, how many wait for something to be done. */
const under = ({ sub, count: n, hot }, of) => {
  if (sub !== undefined) return sub;
  if (n === undefined) return '—';
  if (hot) return n > 0 ? `${n} waiting` : 'Nothing waiting';
  return count(n, ...of);
};

// In characters of a name: the room a tab's icon and padding take, and the least its second line needs.
const AROUND = 10;
const SHORTEST = 11;
const sum = (numbers) => numbers.reduce((a, b) => a + b, 0);

/**
 * A page's head in one card: its icon, title and a line on what it is for, `children` (switches) at the right, and its
 * tabs, on phones one dropdown. tabs: [{ id, label, icon, count, hot, sub }], `of` what they count: ['company', 'companies'].
 * `byName`: each tab as wide as its name needs, for many tabs of uneven names; equal without it. While other numbers
 * are `loading` these stay, faded.
 */
const HeadCard = ({ icon, title, sub, children, label, tabs, value, onChange, of, byName, loading }) => {
  const widths = tabs.map((tab) => (byName ? Math.max(tab.label.length, SHORTEST) + AROUND : 1));
  const picked = tabs.findIndex((tab) => tab.id === value);
  const percent = (part) => `${(100 * part) / sum(widths)}%`;

  return (
    <section className={cn('card head-card', tabs.length <= 4 && 'few', tabs.length > 6 && 'crowded')}>
      <div className="head-top">
        <IconTile icon={icon} size="l" iconSize={24} />
        <div className="head-title">
          <h1>{title}</h1>
          <p>{sub}</p>
        </div>
        {children && <div className="head-side">{children}</div>}
      </div>

      <div
        className="head-tabs"
        role="group"
        aria-label={label}
        style={{ gridTemplateColumns: widths.map((width) => `minmax(0, ${width}fr)`).join(' '), '--tab-from': percent(sum(widths.slice(0, picked))), '--tab-width': percent(widths[picked]) }}
      >
        {tabs.map((tab) => (
          <button key={tab.id} type="button" className={cn('head-tab', tab.id === value && 'on')} aria-pressed={tab.id === value} onClick={() => onChange(tab.id)}>
            <IconTile icon={tab.icon} tone="white" size="s" iconSize={18} />
            <span className="head-tab-text">
              <span className="head-tab-name">{tab.label}</span>
              <span className={cn('head-tab-sub fading', tab.hot && tab.count > 0 && 'hot', loading && 'refetching')}>{under(tab, of)}</span>
            </span>
          </button>
        ))}
      </div>
      <TabPicker label={label} tabs={tabs} value={value} onChange={onChange} />
    </section>
  );
};

export default HeadCard;
