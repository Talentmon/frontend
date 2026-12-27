import Icon from 'components/AppIcon';
import Select from 'components/ui/Select';
import { cn } from 'utils/cn';
import '../styles.scss';

// What the admin pages are put together from, in the look of the company and candidate side (../styles.scss).

/** The page under the admin bar. `narrow` is the column of the pages made of text cards. */
export const AdminPage = ({ narrow, children }) => (
  <div className="admin-panel">
    <main className="page">
      <div className={cn('wrap', narrow && 'narrow')}>{children}</div>
    </main>
  </div>
);

/** Title and what the page is for; `children` (a button, a switch) at the right. */
export const PageHead = ({ title, sub, children }) => (
  <div className="phead">
    <div className="phead-text">
      <h1>{title}</h1>
      <p>{sub}</p>
    </div>
    {children && <div className="phead-end">{children}</div>}
  </div>
);

/**
 * The page's tabs, on phones one dropdown showing the current one (as on Credits).
 * tabs: [{ id, label, icon, count, hot }]; a `hot` count waits for something to be done.
 */
export const Tabs = ({ label, tabs, value, onChange }) => {
  const count = (tab) => tab?.count !== undefined && <span className={cn('adp-count', tab.hot && 'hot')}>{tab.count}</span>;
  return (
    <>
      <div className="tab-picker">
        <Select
          id="admin-tab"
          aria-label={label}
          options={tabs.map((tab) => ({ ...tab, value: tab.id }))}
          value={value}
          onChange={onChange}
          renderLabel={(tab) => <span className="adp-tab-option"><Icon name={tab?.icon} size={18} />{tab?.label}{count(tab)}</span>}
        />
      </div>
      <div className="tabs">
        {tabs.map((tab) => (
          <button key={tab.id} type="button" className={cn('tab', value === tab.id && 'on')} aria-current={value === tab.id ? 'page' : undefined} onClick={() => onChange(tab.id)}>
            <Icon name={tab.icon} size={18} />
            {tab.label}
            {count(tab)}
          </button>
        ))}
      </div>
    </>
  );
};

/** A switch between a few things. options: [{ id, label, count, countTitle }], the count shown when there is any. */
export const Segmented = ({ label, options, value, onChange }) => (
  <div className={cn('seg', options.length > 4 && 'many')} role="group" aria-label={label}>
    {options.map((option) => (
      <button key={option.id} type="button" className={value === option.id ? 'on' : undefined} aria-pressed={value === option.id} onClick={() => onChange(option.id)}>
        {option.label}
        {option.count > 0 && <span className="adp-count hot" title={option.countTitle}>{option.count}</span>}
      </button>
    ))}
  </div>
);

/** A card's head: icon tile, title with a word on what it covers (`tag`), a line under it; `children` at the right. */
export const CardHead = ({ icon, title, tag, sub, children }) => (
  <div className="card-h">
    <span className="card-i" aria-hidden="true"><Icon name={icon} size={20} /></span>
    <div className="card-t">
      <div className="card-n"><h2>{title}</h2>{tag && <span className="tag">{tag}</span>}</div>
      {sub && <p className="csub">{sub}</p>}
    </div>
    {children}
  </div>
);

/** One number in a row of its own, in <ul className="stats">. */
export const Stat = ({ icon, tone, label, value, unit, valueTone, title }) => (
  <li className="stat" title={title}>
    <span className={`stat-i t-${tone}`} aria-hidden="true"><Icon name={icon} size={18} /></span>
    <span className="stat-l">{label}</span>
    <span className={cn('mn', valueTone)}>{value}{unit && <small> {unit}</small>}</span>
  </li>
);

const NOTE_ICON = { amber: 'TriangleAlert', red: 'CircleAlert', green: 'TrendingUp', plain: 'Info' };

/** Something worth knowing. tone: amber, red, green or plain; `action` is a button at its right. */
export const Note = ({ tone, className, action, children }) => (
  <div className={cn('note', tone, className)}>
    <Icon name={NOTE_ICON[tone]} size={18} aria-hidden="true" />
    <div className="note-text">{children}</div>
    {action}
  </div>
);

/** The answer to what was just done: kind 'ok' or 'err'. */
export const Flash = ({ kind, children }) => (
  <div className={`flash ${kind}`} role={kind === 'err' ? 'alert' : 'status'}>
    <Icon name={kind === 'err' ? 'CircleAlert' : 'CircleCheck'} size={20} aria-hidden="true" />
    <span>{children}</span>
  </div>
);

/** Nothing to show, and why. */
export const Empty = ({ icon, children }) => (
  <div className="empty">
    <span className="empty-i" aria-hidden="true"><Icon name={icon} size={24} /></span>
    <p>{children}</p>
  </div>
);

export const SearchField = ({ label, ...props }) => (
  <div className="search">
    <Icon name="Search" size={16} aria-hidden="true" />
    <input type="search" aria-label={label} {...props} />
  </div>
);

/** A list's foot: how much of it is on screen, and the rest a page at a time. */
export const MoreFoot = ({ shown, total, loading, onMore }) => (
  <div className="tbl-foot">
    <span>{shown} of {total}</span>
    <button type="button" className="more" disabled={loading} onClick={onMore}>{loading ? 'Loading…' : 'Show more'}</button>
  </div>
);
