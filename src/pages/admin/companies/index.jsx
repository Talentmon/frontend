import { useEffect, useState } from 'react';
import ContentSwap from 'components/ui/ContentSwap';
import LiveList from 'components/ui/LiveList';
import Select from 'components/ui/Select';
import {
  COMPANY_SIZE_LABEL,
  COMPANY_STATUS,
  DELETION_REASON_LABEL,
  confirmCompanyMatch,
  count,
  errorText,
  getCompanyDirectory,
  getCompanyMatches,
  num,
  rejectCompanyMatch,
  shortDate,
} from '../adminApi';
import { useAdminConfirm } from '../components/AdminDialog';
import { useAdminBar } from '../components/AdminLayout';
import AdminTable from '../components/AdminTable';
import { useAdminToast } from '../components/AdminToast';
import CompanyLink from '../components/CompanyLink';
import HeadCard from '../components/HeadCard';
import { MONEY_COLUMNS } from '../components/moneyColumns';
import { AdminPage, Badge, Empty, FilterBar, LoadFailed, ManyUploads, PageLoading, SearchField, Segmented } from '../components/PageParts';
import { parseSort, sortText, useAddress, useTypedSearch } from '../listAddress';
import useCanEdit from '../useCanEdit';
import { PossiblyFake } from './doubts';
import MatchCard, { reviewsText } from './MatchCard';
import './companies.scss';

// Admin → Companies: every company, by its details or by its credits and money; the suspended ones; the deleted ones;
// and those that may be a deleted one come back. What the page shows is in the address, so coming back to it finds it as it was.

const VIEWS = [
  { id: 'basics', label: 'Basics' },
  { id: 'money', label: 'Credits & money' },
];
const SIZES = Object.keys(COMPANY_SIZE_LABEL);

const place = (c) => [c.location, c.country].filter(Boolean).join(', ');
const time = (date) => (date ? +new Date(date) : null);
const dateCell = (date) => <span className="nowrap">{shortDate(date)}</span>;

const NAME = {
  id: 'name',
  label: 'Company',
  width: '27%',
  sortBy: (c) => c.name,
  cell: (c) => (
    <CompanyLink company={c}>
      <span className="sub">{c.email}</span>
      {c.memberFound && c.memberFound !== c.email && <span className="sub">On the team: {c.memberFound}</span>}
    </CompanyLink>
  ),
};
const LOCATION = { id: 'location', label: 'Location', sortBy: place, cell: (c) => place(c) || '—' };
const INDUSTRY = { id: 'industry', label: 'Industry', sortBy: (c) => c.industry, cell: (c) => c.industry || '—' };
const REVIEWS = { id: 'reviews', label: 'Reviews', desc: true, sortBy: (c) => c.reviews.averageRating, cell: (c) => reviewsText(c.reviews) };
const REGISTERED = { id: 'registered', label: 'Registered', desc: true, sortBy: (c) => time(c.createdAt), cell: (c) => dateCell(c.createdAt) };

const BASIC_COLUMNS = [
  NAME,
  LOCATION,
  INDUSTRY,
  { id: 'size', label: 'Size', desc: true, sortBy: (c) => (c.size ? SIZES.indexOf(c.size) : null), cell: (c) => <span className="nowrap">{COMPANY_SIZE_LABEL[c.size] || '—'}</span> },
  { id: 'team', label: 'Team', right: true, desc: true, sortBy: (c) => c.teamSize, cell: (c) => c.teamSize },
  REVIEWS,
  REGISTERED,
  {
    id: 'profile',
    cell: (c) => (
      <div className="badges">
        {c.suspendedAt
          ? <Badge dot tone="red">Suspended</Badge>
          : c.missingFields.length > 0 && <Badge dot tone="amber" title="Some of the company’s own details are missing">Profile incomplete</Badge>}
        {c.doubts.length > 0 && <PossiblyFake doubts={c.doubts} />}
        {c.uploadFlagged && <ManyUploads />}
      </div>
    ),
  },
];
const SUSPENDED_COLUMNS = [
  { ...NAME, width: '25%' },
  { id: 'suspended', label: 'Suspended', desc: true, sortBy: (c) => time(c.suspendedAt), cell: (c) => dateCell(c.suspendedAt) },
  { id: 'why', label: 'Reason', width: '35%', cell: (c) => c.suspendedReason },
  LOCATION,
  REGISTERED,
];
const DELETED_COLUMNS = [
  { ...NAME, width: '25%' },
  LOCATION,
  INDUSTRY,
  { id: 'deleted', label: 'Deleted', desc: true, sortBy: (c) => time(c.deletedAt), cell: (c) => dateCell(c.deletedAt) },
  { id: 'reason', label: 'Reason', sortBy: (c) => DELETION_REASON_LABEL[c.deletionReason], cell: (c) => DELETION_REASON_LABEL[c.deletionReason] || '—' },
  REVIEWS,
  REGISTERED,
];

// Picked beside a customer's status: { id: [name, is it that] }.
const MARKS = {
  incomplete: ['Profile incomplete', (c) => c.missingFields.length > 0],
  fake: ['Possibly fake', (c) => c.doubts.length > 0],
};
const hasStatus = (status) => (c) => status === 'all' || (MARKS[status] ? MARKS[status][1](c) : c.money?.status === status);
const statusOptions = (items) => [
  ['all', 'All statuses'],
  ...Object.entries(COMPANY_STATUS).map(([id, { label }]) => [id, label]),
  ...Object.entries(MARKS).map(([id, [label]]) => [id, label]),
].map(([value, label]) => ({ value, label: `${label} (${num(items.filter(hasStatus(value)).length)})` }));

/** A row of MONEY_COLUMNS out of a row of the directory. */
const asCustomer = (c) => ({ ...c.money, id: c.id, name: c.name, logoUrl: c.logoUrl, rating: c.reviews.averageRating, reviewCount: c.reviews.total });

const LISTS = {
  active: { label: 'All companies', columns: BASIC_COLUMNS, empty: 'No companies found.' },
  suspended: { label: 'Suspended companies', columns: SUSPENDED_COLUMNS, empty: 'No company is suspended.' },
  deleted: { label: 'Deleted companies', columns: DELETED_COLUMNS, empty: 'No companies found.' },
};

/** `list`: a key of LISTS. Only the whole list has a status to pick, and the money columns. */
const DirectoryList = ({ directory, list, shown, show }) => {
  const { items, limit, counts, q } = directory;
  const [typed, setTyped] = useTypedSearch(shown.q, (q) => show({ q }));
  const { label, columns, empty } = LISTS[list];
  const whole = list === 'active';
  const inMoney = whole && shown.view === 'money';
  const rows = whole ? items.filter(hasStatus(shown.status)).filter((c) => !inMoney || c.money) : items;
  const total = counts[list];

  return (
    <>
      <FilterBar>
        <SearchField label="Search name, email, website or tax ID…" value={typed} onChange={(e) => setTyped(e.target.value)} />
        {whole && <Select className="pick" aria-label="Status" value={shown.status} onChange={(status) => show({ status })} options={statusOptions(items)} />}
      </FilterBar>
      <div className="showing">
        <span>
          {items.length >= limit && !shown.q
            ? `Showing ${num(rows.length)} of the newest ${num(limit)} companies, out of ${num(total)}. Search to find the others.`
            : `Showing ${num(rows.length)} of ${count(total, 'company', 'companies')}`}
        </span>
        {whole && <Segmented label="Columns" options={VIEWS} value={shown.view} onChange={(view) => show({ view, sort: '' })} />}
      </div>
      <div className={`fading${q !== shown.q ? ' refetching' : ''}`}>
        <AdminTable
          label={label}
          size="wide"
          columns={inMoney ? MONEY_COLUMNS : columns}
          rows={inMoney ? rows.map(asCustomer) : rows}
          sort={parseSort(shown.sort)}
          onSort={(sort) => show({ sort: sortText(sort) })}
          opens={(c) => `/admin/companies/${c.id}`}
          empty={q ? 'No companies found.' : empty}
          emptyIcon="Building2"
        />
      </div>
    </>
  );
};

const AdminCompanies = () => {
  const [shown, show] = useAddress({ show: 'active', q: '', status: 'all', view: 'basics', sort: '' });
  const tab = ['suspended', 'deleted', 'matches'].includes(shown.show) ? shown.show : 'active';
  const [directory, setDirectory] = useState(null); // the answer, with the tab and the search it belongs to
  const [counts, setCounts] = useState(null);
  const [matches, setMatches] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(null); // { id, same }: the decision being saved
  const [dialog, confirm] = useAdminConfirm();
  const canEdit = useCanEdit();
  const toast = useAdminToast();

  useAdminBar({ pendingMatches: counts?.pendingMatches });

  // The directory also brings the tabs' counts, so it is asked for on every tab.
  useEffect(() => {
    let current = true;
    setFailed(false);
    const lists = [getCompanyDirectory({ status: tab === 'matches' ? 'active' : tab, search: shown.q })];
    if (tab === 'matches') lists.push(getCompanyMatches());
    Promise.all(lists)
      .then(([data, pairs]) => {
        if (!current) return;
        setCounts(data.counts);
        setDirectory({ tab, q: shown.q, ...data });
        if (pairs) setMatches(pairs);
      })
      .catch(() => current && setFailed(true));
    return () => { current = false; };
  }, [tab, shown.q, attempt]);

  const decide = async (match, same) => {
    const { company, deletedCompany } = match;
    const n = deletedCompany.reviews?.total || 0;
    if (same) {
      const sure = await confirm({
        icon: 'Link2',
        title: `Are ${company.name} and ${deletedCompany.name} the same company?`,
        text: n > 0
          ? `${deletedCompany.name}’s ${count(n, 'review')} ${n === 1 ? 'moves' : 'move'} to ${company.name}. Where a candidate reviewed both, their newer review is kept. This can’t be undone.`
          : 'There are no reviews to move. This can’t be undone.',
        confirmLabel: n > 0 ? `Yes, move ${count(n, 'review')}` : 'Yes, same company',
      });
      if (!sure) return;
    }
    setBusy({ id: match.id, same });
    try {
      if (same) {
        const { movedReviews: moved, reviewsReviewedTwice: twice } = await confirmCompanyMatch(match.id);
        const kept = twice > 0 ? ` ${count(twice, 'candidate')} had reviewed both: their newer review was kept.` : '';
        toast(`${moved > 0 ? `${count(moved, 'review')} moved to ${company.name}.` : `${company.name} and ${deletedCompany.name} are now marked as the same company.`}${kept}`);
      } else {
        await rejectCompanyMatch(match.id);
        toast(`Marked as different companies — ${company.name} won’t be suggested with ${deletedCompany.name} again.`);
      }
      setMatches((prev) => prev.filter((m) => m.id !== match.id));
      setCounts((prev) => ({ ...prev, pendingMatches: Math.max(0, prev.pendingMatches - 1) }));
    } catch (err) {
      toast.failed(errorText(err, 'Could not save the decision — please try again.'));
    } finally {
      setBusy(null);
    }
  };

  const tabs = [
    { id: 'active', label: 'All companies', icon: 'Building2', count: counts?.active },
    { id: 'suspended', label: 'Suspended', icon: 'Ban', count: counts?.suspended },
    { id: 'deleted', label: 'Deleted companies', icon: 'Trash2', count: counts?.deleted },
    { id: 'matches', label: 'Possible matches', icon: 'Link2', count: counts?.pendingMatches, hot: true },
  ];
  const loaded = directory?.tab === tab && (tab !== 'matches' || matches);

  return (
    <AdminPage>
      {dialog}
      <HeadCard
        icon="Building2"
        title="Companies"
        sub="Every company on Talentmon — active, suspended, deleted, and deleted ones that may have registered again."
        label="Company lists"
        tabs={tabs}
        of={['company', 'companies']}
        failed={failed}
        value={tab}
        onChange={(next) => show({ show: next, q: '', status: 'all', sort: '' })}
      />

      <ContentSwap id={failed ? 'failed' : tab === 'matches' ? `matches|${!matches?.length}` : tab} className="lists" fallback={<PageLoading />}>
        {failed ? (
          <LoadFailed onRetry={() => setAttempt((n) => n + 1)}>{tab === 'matches' ? 'The possible matches couldn’t be loaded.' : 'The companies couldn’t be loaded.'}</LoadFailed>
        ) : !loaded ? (
          null
        ) : tab !== 'matches' ? (
          <DirectoryList key={tab} directory={directory} list={tab} shown={shown} show={show} />
        ) : !matches.length ? (
          <section className="card"><Empty good icon="CircleCheck">No possible matches waiting.</Empty></section>
        ) : (
          <LiveList className="lists">
            {matches.map((match) => <MatchCard key={match.id} match={match} canEdit={canEdit} saving={busy?.id === match.id && busy} onDecide={decide} />)}
          </LiveList>
        )}
      </ContentSwap>
    </AdminPage>
  );
};

export default AdminCompanies;
