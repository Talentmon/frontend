import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getSearchDemand, getTypedCount, shortDate } from '../adminApi';
import AdminLoadError from './AdminLoadError';
import SearchesCard from './SearchesCard';
import './searchDemand.scss';

// Mirrors DEMAND_KINDS (search-demand.ts) on the backend.
const KINDS = [
  { id: 'skills', label: 'Skills', one: 'skill' },
  { id: 'positions', label: 'Positions', one: 'position' },
  { id: 'places', label: 'Places', one: 'city or country' },
  { id: 'languages', label: 'Languages', one: 'language' },
  { id: 'industries', label: 'Industries', one: 'industry' },
  { id: 'certificates', label: 'Certificates', one: 'certificate' },
];
const TYPE_LABEL = { city: 'City', country: 'Country', industry: 'Industry', subindustry: 'Subindustry' };
const FEW = 5; // as in the backend's admin-demand.service.ts

/**
 * Supply & demand, the demand side: what companies put in Search's filters, against how many candidates they can
 * find with it now, and the searches themselves. `period` and its words come from the dashboard's period picker.
 */
const SearchDemand = ({ period, periodLabel }) => {
  const [by, setBy] = useState('skills');
  const [demand, setDemand] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [typed, setTyped] = useState(0);

  const key = `${period}|${by}`;
  useEffect(() => {
    let current = true;
    getSearchDemand({ period, by })
      .then((data) => { if (current) { setDemand({ key, when: periodLabel.toLowerCase(), ...data }); setFailed(false); } })
      .catch(() => current && setFailed(true));
    return () => { current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the period's words change with it
  }, [period, by, key, attempt]);
  useEffect(() => {
    getTypedCount().then(setTyped).catch(() => {});
  }, []);

  // The numbers on the screen are for this period; while another one loads they stay, faded.
  const when = demand?.when ?? periodLabel.toLowerCase();
  const loading = !!demand && demand.key !== key;
  const kind = KINDS.find((k) => k.id === by);
  const wanted = demand?.wanted;
  const shownKind = KINDS.find((k) => k.id === wanted?.by) || kind;
  const shareOf = (n) => (demand?.searches ? `${Math.round((n / demand.searches) * 100)}% of searches` : when);

  if (demand && !demand.since) {
    return (
      <div className="card">
        <h3>What companies search for</h3>
        <p className="csub" style={{ margin: 0 }}>No company has searched with filters yet. From the first one on, this shows what they look for and how many candidates have it.</p>
      </div>
    );
  }

  return (
    <>
      {failed && <AdminLoadError text="What companies search for couldn’t be loaded." onRetry={() => setAttempt((n) => n + 1)} />}

      <div className={`kpis${loading ? ' refetching' : ''}`}>
        <div className="kpi"><div className="kl">Searches</div><div className="kn">{demand?.searches ?? '—'}</div><div className="kd">{when}, with filters</div></div>
        <div className="kpi"><div className="kl">Companies that searched</div><div className="kn">{demand?.companies ?? '—'}</div><div className="kd">{when}</div></div>
        <div className="kpi"><div className="kl">Found nobody</div><div className="kn">{demand?.foundNobody ?? '—'}</div><div className={`kd${demand?.foundNobody ? ' down' : ''}`}>{demand ? shareOf(demand.foundNobody) : '—'}</div></div>
        <div className="kpi"><div className="kl">Found fewer than {FEW}</div><div className="kn">{demand?.foundFew ?? '—'}</div><div className={`kd${demand?.foundFew ? ' warn' : ''}`}>{demand ? shareOf(demand.foundFew) : '—'}</div></div>
      </div>

      <div className="card tbl-card mb">
        <div className="tbl-head">
          <div className="sd-head">
            <div className="card-h sd-title"><h3>What companies search for</h3><span className="tag">{when.toUpperCase()}</span></div>
            <div className="csub" style={{ margin: 0 }}>
              The most wanted first, by how many companies looked for it.{demand?.since && ` Searches are kept since ${shortDate(demand.since)}.`}
            </div>
          </div>
          <div className="sd-by" role="group" aria-label="Show">
            {KINDS.map((k) => (
              <button key={k.id} type="button" className={by === k.id ? 'on' : undefined} aria-pressed={by === k.id} onClick={() => setBy(k.id)}>{k.label}</button>
            ))}
          </div>
        </div>
        {!demand && !failed && <p className="dir-empty">Loading…</p>}
        {demand && (
          <div className={`tbl-scroll${loading ? ' refetching' : ''}`}>
            <table className="sd-wanted">
              <thead><tr><th>{shownKind.label}</th><th className="num">Companies</th><th className="num">Searches</th><th className="num">Candidates in Search</th></tr></thead>
              <tbody>
                {wanted.items.map((item) => (
                  <tr key={`${item.type}|${item.name}`}>
                    <td><b>{item.name}</b>{item.type && <span className="co-sub">{TYPE_LABEL[item.type]}</span>}</td>
                    <td className="num mono">{item.companies}</td>
                    <td className="num mono">{item.searches}</td>
                    <td className="num"><span className={`run ${item.inSearch === 0 ? 's' : item.inSearch < FEW ? 'm' : ''}`}>{item.inSearch === 0 ? 'Nobody' : item.inSearch}</span></td>
                  </tr>
                ))}
                {!wanted.items.length && <tr><td colSpan={4} className="none">No company searched by {shownKind.one} {when === 'all time' ? 'yet' : when}.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
        {wanted?.total > wanted?.items.length && <div className="cp-foot"><span className="muted">The {wanted.items.length} most wanted of {wanted.total}.</span></div>}
      </div>

      {typed > 0 && (
        <div className="note amber mb">
          <b>{typed} {typed === 1 ? 'name' : 'names'} more than one candidate typed</b> {typed === 1 ? 'isn’t' : 'aren’t'} in the skills or certificates companies pick from. <Link to="/admin/settings?tab=catalogs">Open Catalogs</Link>
        </div>
      )}

      <SearchesCard
        title="The searches"
        sub="Newest first. The same filters again on the same day count once; who in the company searched isn’t kept."
        period={period}
        empty={`No company searched with filters ${when === 'all time' ? 'yet' : when}.`}
      />
    </>
  );
};

export default SearchDemand;
