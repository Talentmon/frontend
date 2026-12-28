import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import Unfold from 'components/ui/Unfold';
import { getSearchDemand, getTypedCount, num, shortDate } from '../adminApi';
import AdminLoadError from '../components/AdminLoadError';
import AdminTable from '../components/AdminTable';
import FoundCount from '../components/FoundCount';
import SearchesCard from '../components/SearchesCard';
import { CardHead, Empty, MoreFoot, Note, Segmented, Strip } from '../components/PageParts';
import { periodOf } from '../periods';

// Mirrors DEMAND_KINDS (search-demand.ts) on the backend.
const KINDS = [
  { id: 'skills', label: 'Skills', one: 'Skill' },
  { id: 'positions', label: 'Positions', one: 'Position' },
  { id: 'places', label: 'Places', one: 'Place' },
  { id: 'languages', label: 'Languages', one: 'Language' },
  { id: 'industries', label: 'Industries', one: 'Industry' },
  { id: 'certificates', label: 'Certificates', one: 'Certificate' },
];
const TYPE_LABEL = { city: 'City', country: 'Country', industry: 'Industry', subindustry: 'Subindustry' };
const FEW = 5; // as in the backend's admin-demand.service.ts
const FIRST = 8; // of the most wanted, before "Show more"

const columnsOf = (kind) => [
  { id: 'name', label: kind.one, width: '44%', sortBy: (w) => w.name, cell: (w) => <><b>{w.name}</b>{w.type && <span className="sub">{TYPE_LABEL[w.type]}</span>}</> },
  { id: 'companies', label: 'Companies', right: true, desc: true, sortBy: (w) => w.companies, cell: (w) => w.companies },
  { id: 'searches', label: 'Searches', right: true, desc: true, sortBy: (w) => w.searches, cell: (w) => w.searches },
  { id: 'inSearch', label: 'Candidates in Search', right: true, desc: true, sortBy: (w) => w.inSearch, cell: (w) => <FoundCount n={w.inSearch} /> },
];

/**
 * Supply & demand, the demand side: what companies put in Search's filters, against how many candidates they can
 * find with it now, and the searches themselves.
 */
const SearchDemand = ({ period, companiesTotal }) => {
  const [by, setBy] = useState('skills');
  const [allOf, setAllOf] = useState(null); // the kind that shows more than the first ones
  const [demand, setDemand] = useState(null); // the answer, with the period and the kind it is for
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [typed, setTyped] = useState(0);

  useEffect(() => {
    let current = true;
    getSearchDemand({ period, by })
      .then((data) => { if (current) { setDemand({ period, by, ...data }); setFailed(false); } })
      .catch(() => current && setFailed(true));
    return () => { current = false; };
  }, [period, by, attempt]);
  useEffect(() => {
    getTypedCount().then(setTyped).catch(() => {});
  }, []);

  // While another period or kind loads, the numbers on the screen stay, faded.
  const fading = `fading${demand && (demand.period !== period || demand.by !== by) ? ' refetching' : ''}`;
  const { label: when } = periodOf(demand?.period ?? period);
  const kind = KINDS.find((k) => k.id === (demand?.by ?? by));
  const items = demand?.wanted.items || [];
  const all = allOf === kind.id;
  const shareOf = (n) => (demand?.searches ? `${Math.round((n / demand.searches) * 100)}% of searches` : undefined);

  if (demand && !demand.since) {
    return (
      <section className="card">
        <Empty icon="Search">No company has searched with filters yet. From the first one on, this shows what they look for and how many candidates have it.</Empty>
      </section>
    );
  }

  return (
    <>
      {failed && <AdminLoadError text="What companies search for couldn’t be loaded." onRetry={() => setAttempt((n) => n + 1)} />}

      <Strip
        className={fading}
        cells={[
          { icon: 'Search', tone: 'blue', label: 'Searches', value: num(demand?.searches), hint: 'with filters' },
          { icon: 'Building2', label: 'Companies that searched', value: num(demand?.companies), hint: companiesTotal !== undefined && `of ${companiesTotal}` },
          { icon: 'X', tone: 'red', label: 'Found nobody', value: num(demand?.foundNobody), hint: shareOf(demand?.foundNobody), valueTone: demand?.foundNobody ? 'red' : '' },
          { icon: 'TriangleAlert', label: `Found fewer than ${FEW}`, value: num(demand?.foundFew), hint: shareOf(demand?.foundFew), valueTone: demand?.foundFew ? 'gold' : '' },
        ]}
      />

      {typed > 0 && (
        <Note tone="amber">
          {typed} {typed === 1 ? 'name' : 'names'} more than one candidate typed {typed === 1 ? 'isn’t' : 'aren’t'} in the skills or certificates companies pick from.{' '}
          <Link className="link" to="/admin/settings?tab=catalogs">Open Catalogs</Link>
        </Note>
      )}

      <section className="card">
        <CardHead
          icon="Search"
          title="What companies search for"
          tag={when}
          sub={`The most wanted first, by how many companies looked for it.${demand?.since ? ` Searches are kept since ${shortDate(demand.since)}.` : ''}`}
        >
          <div className="seg-scroll"><Segmented label="Kind of filter" options={KINDS} value={by} onChange={setBy} /></div>
        </CardHead>
        {demand && (
          <div className={fading}>
            <Unfold key={kind.id} when={all}>
              <AdminTable
                label="What companies search for"
                columns={columnsOf(kind)}
                rows={items}
                limit={all ? undefined : FIRST}
                rowKey={(w) => `${w.type}|${w.name}`}
                size="narrow"
                empty={demand.period === 'all' ? `Nobody has searched by ${kind.label.toLowerCase()} yet.` : `Nobody searched by ${kind.label.toLowerCase()} in this period.`}
              />
              {(all || items.length <= FIRST) && demand.wanted.total > items.length && <div className="showing">The {items.length} most wanted of {demand.wanted.total}.</div>}
            </Unfold>
          </div>
        )}
        <MoreFoot shown={all ? items.length : FIRST} total={items.length} onMore={() => setAllOf(kind.id)} />
      </section>

      <SearchesCard
        icon="History"
        title="The searches"
        sub="Newest first. The same filters again on the same day count once; who in the company searched isn’t kept."
        period={period}
        empty="No company searched with filters in this period."
      />
    </>
  );
};

export default SearchDemand;
