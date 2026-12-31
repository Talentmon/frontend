import { Fragment } from 'react';
import { Link } from 'react-router';
import { barWidth, count, num, pct } from '../adminApi';
import { CardHead, IconTile, Note } from '../components/PageParts';
import SearchDemand from './SearchDemand';

const NOT_IN_SEARCH = [
  ['incomplete', 'unfinished CV', 'unfinished CVs'],
  ['notLooking', 'not interested', 'not interested'],
  ['hidden', 'hidden by choice', 'hidden by choice'],
  ['hiddenByUs', 'hidden by Talentmon', 'hidden by Talentmon'],
];

const ROUND = 2 * Math.PI * 52; // the ring's circumference

const PoolFreshness = ({ pool, freshness }) => {
  const active = freshness?.activelyLookingPercent ?? 0;
  const open = freshness?.openToOffersPercent ?? 0;
  const known = freshness && freshness.activelyLookingPercent !== null;
  const out = pool ? NOT_IN_SEARCH.filter(([state]) => pool.notInSearch[state] > 0) : [];
  const arc = (percent) => `${(ROUND * percent) / 100} ${ROUND}`;

  return (
    <section className="card">
      <CardHead icon="Users" title="Pool freshness" tag="Now" sub={`${num(pool?.inSearch)} of ${num(pool?.total)} candidates show in Search`} />
      <div className="card-body stack">
        <div className="pool">
          <div className="ring">
            <svg width="148" height="148" viewBox="0 0 124 124" fill="none" strokeWidth="11" aria-hidden="true">
              <circle cx="62" cy="62" r="52" stroke="#E1E5EA" />
              {active > 0 && <circle cx="62" cy="62" r="52" stroke="#2E9E63" strokeDasharray={arc(active)} />}
              {open > 0 && <circle cx="62" cy="62" r="52" stroke="#F0AE2E" strokeDasharray={arc(open)} strokeDashoffset={(-ROUND * active) / 100} />}
            </svg>
            <span>{known ? `${Math.round(100 - freshness.notInterestedPercent)}%` : '—'}<small>interested</small></span>
          </div>
          <div className="pool-parts">
            {[
              ['Actively looking', freshness?.activelyLookingPercent, '#2E9E63'],
              ['Open to offers', freshness?.openToOffersPercent, '#F0AE2E'],
              ['Not interested', freshness?.notInterestedPercent, '#C7CED6'],
              ['Avg profile strength', freshness?.avgProfileStrength, '#4C7BE0'],
            ].map(([label, value, color]) => (
              <div className="tile" key={label}>
                <span className="num-label"><i className="square" style={{ background: color }} />{label}</span>
                <span className="num-value">{pct(value)}</span>
              </div>
            ))}
          </div>
        </div>
        {out.length > 0 && (
          <Note tone="amber">
            {num(pool.total - pool.inSearch)} not in Search:{' '}
            {out.map(([state, one, many], i) => (
              <Fragment key={state}>{i > 0 && ', '}<Link className="link" to={`/admin/candidates?show=${state}`}>{count(pool.notInSearch[state], one, many)}</Link></Fragment>
            ))}.
          </Note>
        )}
      </div>
    </section>
  );
};

const signed = (n) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${num(Math.abs(n))}`;

const PoolGrowth = ({ flow, periodLabel }) => {
  const most = flow ? Math.max(flow.registered, flow.left) : 0;
  return (
    <section className="card">
      <CardHead icon="RefreshCw" title="Inflow vs outflow" tag={periodLabel} sub="Is the pool growing?" />
      <div className="card-body stack-s">
        {[
          { label: 'Signed up', icon: 'UserPlus', tone: 'green', n: flow?.registered, value: flow && signed(flow.registered) },
          { label: 'Deleted their account', icon: 'Minus', tone: 'red', n: flow?.left, value: flow && signed(-flow.left) },
        ].map(({ label, icon, tone, n, value }) => (
          <div className="tile" key={label}>
            <div className="stat bar-head big">
              <IconTile icon={icon} tone={tone} size="s" iconSize={18} />
              <span className="stat-label">{label}</span>
              <span className={`stat-value ${n ? tone : ''}`}>{num(value)}</span>
            </div>
            <div className="track"><i className={tone} style={{ width: barWidth(n, most) }} /></div>
          </div>
        ))}
        <div className="paid stat">
          <IconTile icon="Activity" size="s" iconSize={18} />
          <span className="stat-label">Net pool growth</span>
          <span className="stat-value">{flow ? signed(flow.netGrowth) : '—'}</span>
        </div>
      </div>
    </section>
  );
};

/** The candidates there are, and what companies search for. `supply` is for `periodLabel`; SearchDemand asks for `period` itself. */
const SupplyTab = ({ supply, periodLabel, period, companiesTotal }) => (
  <>
    <div className="cols two even">
      <PoolFreshness pool={supply?.pool} freshness={supply?.poolFreshness} />
      <PoolGrowth flow={supply?.inflowOutflow} periodLabel={periodLabel} />
    </div>
    <SearchDemand period={period} companiesTotal={companiesTotal} />
  </>
);

export default SupplyTab;
