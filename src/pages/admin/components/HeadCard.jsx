import Icon from 'components/AppIcon';
import Select from 'components/ui/Select';
import { BoneValue } from 'components/ui/Skeleton';
import { cn } from 'utils/cn';
import { count, num } from '../adminApi';
import { IconTile } from './PageParts';

/** The tabs as one dropdown showing the current one, where a row of them doesn't fit. */
const TabPicker = ({ label, tabs, value, onChange }) => (
  <div className="tab-picker">
    <Select
      id="admin-tab"
      aria-label={label}
      options={tabs.map((tab) => ({ ...tab, value: tab.id }))}
      value={value}
      onChange={onChange}
      renderLabel={(tab) => (
        <span className="adp-tab-option">
          <Icon name={tab?.icon} size={18} />{tab?.label}
          {tab?.count !== undefined && <span className={cn('adp-count', tab.hot && tab.count > 0 && 'hot')}>{num(tab.count)}</span>}
        </span>
      )}
    />
  </div>
);

/** What stands under a tab's name: its own words, or how many there are; on a `hot` tab, how many wait for something to be done. */
const under = ({ sub, count: n, hot }, of) => {
  if (sub !== undefined) return sub;
  if (n === undefined) return '—';
  if (hot) return n > 0 ? `${num(n)} waiting` : 'Nothing waiting';
  return count(n, ...of);
};

// In characters of a name: the room a tab's icon and padding take, and the least its second line needs.
const AROUND = 10;
const SHORTEST = 11;
const sum = (numbers) => numbers.reduce((a, b) => a + b, 0);

/**
 * The tabs, each with a second line. tabs: [{ id, label, icon, count, hot, sub }], `of` what they count: ['company', 'companies'].
 * `byName`: each as wide as its name needs, for many tabs of uneven names; equal without it. While other numbers are
 * `loading` these stay, faded. The first ones are grey shapes until they're here, or "—" if they `failed`.
 */
const HeadTabs = ({ label, tabs, value, onChange, of, byName, loading, failed }) => {
  const widths = tabs.map((tab) => (byName ? Math.max(tab.label.length, SHORTEST) + AROUND : 1));
  const picked = tabs.findIndex((tab) => tab.id === value);
  const percent = (part) => `${(100 * part) / sum(widths)}%`;

  return (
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
            <BoneValue ready={failed || tab.sub !== undefined || tab.count !== undefined} w={76} className={cn('head-tab-sub fading', tab.hot && tab.count > 0 && 'hot', loading && 'refetching')}>
              {under(tab, of)}
            </BoneValue>
          </span>
        </button>
      ))}
    </div>
  );
};

/**
 * A page's head in one card: its icon, title and a line on what it is for, `children` (switches) at the right, and its
 * `tabs` if it has any (HeadTabs says what the rest is), on phones one dropdown.
 */
const HeadCard = ({ icon, title, sub, children, tabs, ...rest }) => (
  <section className={cn('card head-card', tabs?.length <= 4 && 'few', tabs?.length > 6 && 'crowded')}>
    <div className="head-top">
      <IconTile icon={icon} size="l" iconSize={24} />
      <div className="head-title">
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      {children && <div className="head-side">{children}</div>}
    </div>
    {tabs && (
      <>
        <HeadTabs tabs={tabs} {...rest} />
        <TabPicker tabs={tabs} label={rest.label} value={rest.value} onChange={rest.onChange} />
      </>
    )}
  </section>
);

export default HeadCard;
