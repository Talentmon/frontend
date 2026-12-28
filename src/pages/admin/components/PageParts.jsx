import { Link } from 'react-router';
import Icon from 'components/AppIcon';
import Select from 'components/ui/Select';
import { cn } from 'utils/cn';
import { companyVisual } from '../adminApi';
import '../styles.scss';

// What the admin pages are put together from, per the Admin mockup (../styles.scss).

/** The page under the admin bar. */
export const AdminPage = ({ children }) => (
  <div className="admin-panel">
    <main className="wrap">{children}</main>
  </div>
);

/** Title and what the page is for; `children` (a switch) at the right. */
export const PageHead = ({ title, sub, children }) => (
  <div className="phead">
    <div className="phead-text">
      <h1>{title}</h1>
      <p>{sub}</p>
    </div>
    {children}
  </div>
);

/** The way back to the list a company or a candidate was opened from. */
export const BackLink = ({ to, state, children }) => (
  <Link className="back" to={to} state={state}><Icon name="ArrowLeft" size={16} />{children}</Link>
);

const tabCount = (tab) => tab?.count !== undefined && <span className={cn('adp-count', tab.hot && tab.count > 0 && 'hot')}>{tab.count}</span>;

/** A page's tabs as one dropdown showing the current one; only phones see it. */
export const TabPicker = ({ label, tabs, value, onChange }) => (
  <div className="tab-picker">
    <Select
      id="admin-tab"
      aria-label={label}
      options={tabs.map((tab) => ({ ...tab, value: tab.id }))}
      value={value}
      onChange={onChange}
      renderLabel={(tab) => <span className="adp-tab-option"><Icon name={tab?.icon} size={18} />{tab?.label}{tabCount(tab)}</span>}
    />
  </div>
);

/**
 * The page's tabs, on phones a TabPicker.
 * tabs: [{ id, label, icon, count, hot }]; a `hot` count waits for something to be done.
 */
export const Tabs = ({ label, tabs, value, onChange }) => (
  <>
    <TabPicker label={label} tabs={tabs} value={value} onChange={onChange} />
    <div className="tabs" role="group" aria-label={label}>
      {tabs.map((tab) => (
        <button key={tab.id} type="button" className={cn('tab', value === tab.id && 'on')} aria-pressed={value === tab.id} onClick={() => onChange(tab.id)}>
          <Icon name={tab.icon} size={18} />
          {tab.label}
          {tabCount(tab)}
        </button>
      ))}
    </div>
  </>
);

/** A switch between a few things. options: [{ id, label, count, countTitle }]; a count waits for something to be done. */
export const Segmented = ({ label, options, value, onChange, className }) => (
  <div
    className={cn('seg', className)}
    role="group"
    aria-label={label}
    style={{ '--n': options.length, '--i': Math.max(0, options.findIndex((option) => option.id === value)) }}
  >
    {options.map((option) => (
      <button key={option.id} type="button" className={value === option.id ? 'on' : undefined} aria-pressed={value === option.id} onClick={() => onChange(option.id)}>
        {option.label}
        {option.count !== undefined && <span className={cn('adp-count', option.count > 0 && 'hot')} title={option.countTitle}>{option.count}</span>}
      </button>
    ))}
  </div>
);

/** tone: green, blue, violet, red, grey or white; gold without one. size: 'l', 's' or 'xs'. */
export const IconTile = ({ icon, tone, size, iconSize = 20 }) => (
  <span className={cn('itile', tone, size)} aria-hidden="true"><Icon name={icon} size={iconSize} /></span>
);

/** A card's head: icon tile, title with a word on what it covers (`tag`), a line under it; `children` at the right. */
export const CardHead = ({ icon, title, tag, sub, children }) => (
  <div className="card-head">
    <IconTile icon={icon} iconSize={21} />
    <div className="card-title">
      <div><h2>{title}</h2>{tag !== undefined && <span className="tag">{tag}</span>}</div>
      {sub && <p>{sub}</p>}
    </div>
    {children}
  </div>
);

/** A row of numbers. cells: [{ label, value, hint, icon, tone, valueTone, title, main }], `main` for the one that matters most. */
export const Strip = ({ cells, inset, className }) => (
  <div className={cn('strip', { 4: 'four', 5: 'five' }[cells.length], inset && 'inset', className)}>
    {cells.map((cell) => (
      <div key={cell.label} className={cn('strip-cell', cell.main && 'key')} title={cell.title}>
        <IconTile icon={cell.icon} tone={cell.tone} />
        <div>
          <span className="num-label">{cell.label}</span>
          <span className={cn('num-value', cell.valueTone)}>{cell.value}</span>
          {cell.hint && <span className="num-hint">{cell.hint}</span>}
        </div>
      </div>
    ))}
  </div>
);

/** One number in a box of its own, its name at the left. */
export const Stat = ({ icon, tone = 'white', label, value, unit, valueTone, title }) => (
  <div className="tile stat" title={title}>
    <IconTile icon={icon} tone={tone} size="s" iconSize={17} />
    <span className="stat-label">{label}</span>
    <span className={cn('stat-value', valueTone)}>{value}{unit && <small> {unit}</small>}</span>
  </div>
);

const NOTE_ICON = { amber: 'TriangleAlert', red: 'TriangleAlert', green: 'CircleCheck', plain: 'Info' };

/** Something worth knowing. tone: amber, red, green or plain; `action` is a button at its right. */
export const Note = ({ tone, icon, action, children, ...props }) => (
  <div className={cn('note', tone, action && 'has-action')} {...props}>
    <Icon name={icon || NOTE_ICON[tone]} size={18} aria-hidden="true" />
    <div>{children}</div>
    {action}
  </div>
);

/** tone: green, amber, red or blue; grey without one. `dot` for a state, none for a plain word. */
export const Badge = ({ tone, dot, title, children }) => (
  <span className={cn('badge', tone, dot && 'dotted')} title={title}>{children}</span>
);

/** The letter tile of a company or a candidate, in the colour it has everywhere in the app. size: 'm' or 'xl'. */
export const Avatar = ({ id, name, size, logo }) => {
  const visual = companyVisual(id, name);
  return (
    <span className={cn('avatar', size)} style={{ background: visual.color }} aria-hidden="true">
      {visual.initial}
      {/* Over the letter, which shows again if the picture is gone */}
      {logo && <img key={logo} src={logo} alt="" onError={(e) => { e.currentTarget.hidden = true; }} />}
    </span>
  );
};

/** Pictures sent more often than people change them (upload-guard.service.ts on the backend). */
export const ManyUploads = () => <Badge tone="red" title="Sends files unusually often">Many uploads</Badge>;

/** Five stars, filled to `value`. */
export const Stars = ({ value, small }) => (
  <span className={cn('stars', small && 's')} aria-hidden="true"><i style={{ width: `${(100 * value) / 5}%` }} /></span>
);

/** How full a CV is, as a ring with the number in it. */
export const StrengthRing = ({ percent, size = 46 }) => (
  <span className="ring">
    <svg width={size} height={size} viewBox="0 0 44 44" fill="none" strokeWidth="4" aria-hidden="true">
      <circle cx="22" cy="22" r="19" stroke="#EADFC9" />
      {percent > 0 && <circle cx="22" cy="22" r="19" stroke={percent < 100 ? '#E0A02E' : '#2E9E63'} strokeLinecap="round" strokeDasharray={`${(119.4 * percent) / 100} 119.4`} />}
    </svg>
    <span style={{ fontSize: size > 46 ? 13 : 11 }}>{percent}%</span>
  </span>
);

/** Nothing to show, and why. `good`: that is how it should be (nothing waiting). */
export const Empty = ({ icon, good, children, action }) => (
  <div className="empty">
    <IconTile icon={icon} tone={good ? 'green' : 'grey'} iconSize={24} />
    <p>{children}</p>
    {action}
  </div>
);

export const SearchField = ({ label, ...props }) => (
  <div className="search">
    <Icon name="Search" size={18} aria-hidden="true" />
    <input className="field" type="search" aria-label={label} placeholder={label} {...props} />
  </div>
);

/** The white bar above a list: its search, and its other filters as `children`. */
export const FilterBar = ({ children }) => (
  <section className="card filter-bar">
    <Icon name="Funnel" size={20} aria-hidden="true" />
    {children}
  </section>
);

/** A list's foot: how much of it is on screen, and the rest a page at a time. */
export const MoreFoot = ({ shown, total, loading, onMore }) => (
  <div className="showing">
    <span>{shown} of {total}</span>
    <button type="button" className="btn compact" disabled={loading} onClick={onMore}>{loading ? 'Loading…' : 'Show more'}</button>
  </div>
);

export const Check = ({ checked, onChange, children }) => (
  <label className="check"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />{children}</label>
);

/** The page while its first answer is on the way. */
export const PageLoading = () => (
  <div className="stack" role="status" aria-label="Loading">
    <div className="bones">{[1, 2, 3, 4].map((i) => <div key={i} className="bone" />)}</div>
    <div className="bone tall" />
  </div>
);

/** What couldn't be loaded, in the place of empty or zero values, and a way to ask for it again. */
export const LoadFailed = ({ onRetry, children }) => (
  <section className="card" role="alert">
    <div className="empty">
      <IconTile icon="TriangleAlert" tone="red" iconSize={24} />
      <p>{children}</p>
      <button type="button" className="btn" onClick={onRetry}><Icon name="RefreshCw" size={17} />Try again</button>
    </div>
  </section>
);
