import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import Select from 'components/ui/Select';
import { barWidth, closeCountry, count, errorText, getCountries, shortDate } from '../adminApi';
import { useAdminConfirm } from '../components/AdminDialog';
import AdminTable from '../components/AdminTable';
import { useAdminToast } from '../components/AdminToast';
import HeadCard from '../components/HeadCard';
import { AdminPage, Badge, FilterBar, LoadFailed, Note, PageLoading, SearchField, Strip } from '../components/PageParts';
import { parseSort, sortText, useAddress, useTypedSearch } from '../listAddress';
import { useIsOwner } from '../useCanEdit';
import GoalDialog from './GoalDialog';
import OpenSearchDialog from './OpenSearchDialog';
import { goalPace, number, percentOf, reached } from './numbers';
import './countries.scss';

// Admin → Countries: how each country fills up with CVs, how many companies wait to hire there, and opening Search in
// it. Once Talentmon is live only the numbers are left. What the page shows is in the address.

const SHOWN = {
  all: ['All countries', () => true],
  open: ['Open', (c) => !!c.openedAt],
  reached: ['Goal reached, not open', (c) => reached(c) && !c.openedAt],
  waiting: ['Companies waiting', (c) => c.waiting > 0],
  still: ['No new CVs', (c) => c.newCvs === 0],
};
const LIVE_SHOWN = ['all', 'still'];

const share = (c) => c.cvs / c.goal;
/** Closest to its goal first, then the one with more CVs, then the one more companies wait for. */
const closestFirst = (a, b) => share(b) - share(a) || b.cvs - a.cvs || b.waiting - a.waiting || a.country.localeCompare(b.country);

const columnsFor = ({ prelaunch, mayOpen, isOwner, busy, onGoal, onOpen, onClose }) => [
  { id: 'country', label: 'Country', width: '17%', sortBy: (c) => c.country, cell: (c) => <b>{c.country}</b> },
  { id: 'cvs', label: 'CVs', right: true, desc: true, sortBy: (c) => c.cvs, cell: (c) => <b>{number(c.cvs)}</b> },
  {
    id: 'goal',
    label: 'Goal',
    width: '27%',
    desc: true,
    sortBy: share,
    cell: (c) => (
      <div className="country-goal">
        <div>
          <div className="track"><i className={reached(c) ? 'green' : undefined} style={{ width: barWidth(Math.min(c.cvs, c.goal), c.goal) }} /></div>
          <span className="sub">{percentOf(c)} of {number(c.goal)} · <span className={goalPace(c).tone}>{goalPace(c).text}</span></span>
        </div>
        {prelaunch && isOwner && (
          <button type="button" className="btn compact quiet" aria-label={`Change the goal for ${c.country}`} title="Change the goal" onClick={() => onGoal(c)}>
            <Icon name="Pencil" size={15} />
          </button>
        )}
      </div>
    ),
  },
  { id: 'new', label: 'New, 30 days', right: true, desc: true, sortBy: (c) => c.newCvs, cell: (c) => (c.newCvs ? `+${number(c.newCvs)}` : '0') },
  { id: 'companies', label: 'Companies', right: true, desc: true, sortBy: (c) => c.companies, cell: (c) => <span title="Hire there, with a finished profile">{number(c.companies)}</span> },
  ...(prelaunch ? [
    { id: 'waiting', label: 'Waiting', right: true, desc: true, sortBy: (c) => c.waiting, cell: (c) => <span title="Not decided on yet: for Search and the free Credit">{number(c.waiting)}</span> },
    {
      id: 'status',
      label: 'Search',
      desc: true,
      sortBy: (c) => (c.openedAt ? 2 : reached(c) ? 1 : 0),
      cell: (c) => (c.openedAt
        ? <Badge dot tone="green" title={`Opened on ${shortDate(c.openedAt)}${c.openedBy ? ` by ${c.openedBy}` : ''}`}>Open</Badge>
        : reached(c) ? <Badge dot tone="amber">Ready to open</Badge> : <Badge dot>Collecting</Badge>),
    },
  ] : []),
  ...(prelaunch && isOwner ? [{
    id: 'actions',
    right: true,
    cell: (c) => (
      <div className="country-actions">
        {c.openedAt ? (
          <>
            {c.waiting > 0 && <button type="button" className="btn compact primary" onClick={() => onOpen(c)}>Check {count(c.waiting, 'company', 'companies')}</button>}
            <button type="button" className="btn compact quiet" disabled={busy} onClick={() => onClose(c)} aria-label={`Close ${c.country} again`}>Close again</button>
          </>
        ) : (
          <button type="button" className={`btn compact${reached(c) && mayOpen ? ' primary' : ''}`} disabled={!mayOpen} onClick={() => onOpen(c)} aria-label={`Open ${c.country}`}>Open</button>
        )}
      </div>
    ),
  }] : []),
];

const CountryList = ({ data, prelaunch, shown, show, ...rest }) => {
  const [typed, setTyped] = useTypedSearch(shown.q, (q) => show({ q }));
  const { countries, mayOpen } = data;
  const words = shown.q.trim().toLowerCase();
  const kinds = prelaunch ? Object.keys(SHOWN) : LIVE_SHOWN;
  const kind = kinds.includes(shown.show) ? shown.show : 'all';
  const rows = countries.filter((c) => SHOWN[kind][1](c) && c.country.toLowerCase().includes(words)).sort(closestFirst);

  return (
    <>
      <FilterBar>
        <SearchField label="Search countries…" value={typed} onChange={(e) => setTyped(e.target.value)} />
        <Select
          className="pick"
          aria-label="Which countries"
          value={kind}
          onChange={(next) => show({ show: next })}
          options={kinds.map((id) => ({ value: id, label: `${SHOWN[id][0]} (${countries.filter(SHOWN[id][1]).length})` }))}
        />
      </FilterBar>
      <div className="showing"><span>Showing {number(rows.length)} of {count(countries.length, 'country', 'countries')} with a CV or a company</span></div>
      <AdminTable
        label="Countries"
        size="wide"
        columns={columnsFor({ prelaunch, mayOpen, ...rest })}
        rows={rows}
        rowKey={(c) => c.country}
        sort={parseSort(shown.sort)}
        onSort={(sort) => show({ sort: sortText(sort) })}
        empty={countries.length ? 'No countries found.' : 'No CVs and no companies yet.'}
        emptyIcon="Globe"
      />
    </>
  );
};

const numbersOf = (data, prelaunch) => {
  const { cvs, goal, newCvs, countries, companies, waiting, opensFrom, mayOpen } = data;
  const pace = goalPace(data);
  return [
    { label: 'CVs in Search', icon: 'FileText', value: number(cvs), hint: `${percentOf(data)} of ${number(goal)}, the goal worldwide`, main: true },
    { label: 'New CVs, 30 days', icon: 'TrendingUp', tone: 'green', value: newCvs ? `+${number(newCvs)}` : '0', hint: pace.text },
    prelaunch
      ? { label: 'Countries open', icon: 'Globe', tone: 'blue', value: number(countries.filter((c) => c.openedAt).length), hint: opensFrom && !mayOpen ? `the first not before ${shortDate(opensFrom)}` : `of ${countries.length} with a CV or a company` }
      : { label: 'Search', icon: 'Globe', tone: 'blue', value: 'Open', hint: 'in every country' },
    prelaunch
      ? { label: 'Companies waiting', icon: 'Building2', tone: 'violet', value: number(waiting), hint: `of ${number(companies)} with a finished profile` }
      : { label: 'Companies', icon: 'Building2', tone: 'violet', value: number(companies), hint: 'with a finished profile' },
  ];
};

const AdminCountries = () => {
  const [shown, show] = useAddress({ q: '', show: 'all', sort: '' });
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [goalFor, setGoalFor] = useState(null); // a country's row
  const [opening, setOpening] = useState(null); // a country's row, or {} for everywhere
  const [busy, setBusy] = useState(false);
  const [dialog, confirm] = useAdminConfirm();
  const isOwner = useIsOwner();
  const toast = useAdminToast();

  useEffect(() => {
    let current = true;
    setFailed(false);
    getCountries().then((next) => current && setData(next)).catch(() => current && setFailed(true));
    return () => { current = false; };
  }, [attempt]);

  const prelaunch = data?.mode === 'PRELAUNCH';

  const close = async ({ country }) => {
    const sure = await confirm({
      icon: 'Lock',
      danger: true,
      title: `Close Search in ${country} again?`,
      text: [
        `The companies that hire in ${country}, and in no other open country, lose Search, Bookmarked, Purchased and buying Credits until it opens again.`,
        'Nothing they have is deleted, and the free Credits they got stay theirs.',
      ],
      confirmLabel: `Close ${country}`,
    });
    if (!sure) return;
    setBusy(true);
    try {
      setData(await closeCountry(country));
      toast(`${country} is closed again.`);
    } catch (err) {
      toast.failed(errorText(err, 'Could not close it. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const opened = ({ given, leftOut: _leftOut, ...next }) => {
    const { country, openedAt } = opening;
    const gifts = given > 0 ? `${count(given, 'company', 'companies')} got 1 free Credit.` : 'Nobody got a free Credit.';
    setOpening(null);
    setData(next);
    toast(openedAt ? gifts : `Search is open ${country ? `in ${country}` : 'everywhere'}. ${gifts}`);
  };

  return (
    <AdminPage>
      {dialog}
      {goalFor && <GoalDialog country={goalFor} onClose={() => setGoalFor(null)} onDone={(next) => { setGoalFor(null); setData(next); toast(`The goal for ${goalFor.country} is saved.`); }} />}
      {opening && <OpenSearchDialog country={opening.country} alreadyOpen={!!opening.openedAt} numbers={opening.country ? opening : data} onClose={() => setOpening(null)} onDone={opened} />}
      <HeadCard icon="Globe" title="Countries" sub="Where CVs come in well and where they don’t, which countries companies wait for, and where Search is open.">
        {prelaunch && isOwner && (
          <button type="button" className="btn" disabled={!data.mayOpen} onClick={() => setOpening({})}><Icon name="Rocket" size={17} />Open everywhere</button>
        )}
      </HeadCard>

      <ContentSwap id={failed ? 'failed' : 'countries'} className="lists" fallback={<PageLoading kind="board" />}>
        {failed ? (
          <LoadFailed onRetry={() => setAttempt((n) => n + 1)}>The countries couldn’t be loaded.</LoadFailed>
        ) : data && (
          <div className="lists">
            <Strip cells={numbersOf(data, prelaunch)} />
            {prelaunch && !data.mayOpen && (
              <Note icon="CalendarClock">
                Nothing opens before {shortDate(data.opensFrom)}. {isOwner ? <>You can change that day in <Link className="link" to="/admin/settings?tab=launch">Settings → Launch</Link>.</> : 'Only the Owner can change that day.'}
              </Note>
            )}
            {!prelaunch && <Note tone="green">Talentmon is live: Search is open to every company, in every country.</Note>}
            <CountryList data={data} prelaunch={prelaunch} shown={shown} show={show} isOwner={isOwner} busy={busy} onGoal={setGoalFor} onOpen={setOpening} onClose={close} />
          </div>
        )}
      </ContentSwap>
    </AdminPage>
  );
};

export default AdminCountries;
