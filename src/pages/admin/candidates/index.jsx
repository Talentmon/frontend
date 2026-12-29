import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import ContentSwap from 'components/ui/ContentSwap';
import Unfold from 'components/ui/Unfold';
import {
  CANDIDATE_DELETION_REASONS,
  CANDIDATE_STATE,
  candidateDeletionLabel,
  count,
  getCandidateDirectory,
  missingParts,
  shortDate,
} from '../adminApi';
import AdminTable from '../components/AdminTable';
import { useAdminToast } from '../components/AdminToast';
import HeadCard from '../components/HeadCard';
import { AdminPage, Avatar, Badge, LoadFailed, ManyUploads, MoreFoot, PageLoading, SearchField, StrengthRing } from '../components/PageParts';
import { parseSort, sortText, useAddress, useListPlace, useTypedSearch } from '../listAddress';
import './candidates.scss';

// Admin → Candidates: everyone with an account, by whether companies can find them in Search and what keeps the
// others out, and the deleted accounts with the reason each one gave. What the page shows is in the address, so
// coming back to it finds it as it was.

const TABS = [
  { id: 'all', label: 'All candidates', icon: 'Users', tip: 'Everyone with an account.' },
  { id: 'inSearch', label: 'Show in Search', icon: 'Search', tip: 'Companies find these candidates in Search.' },
  { id: 'incomplete', label: 'Unfinished CV', icon: 'Pencil', tip: 'Something is missing on the CV, so companies can’t find them yet.' },
  { id: 'notLooking', label: 'Not interested', icon: 'Minus', tip: 'They chose this status themselves.' },
  // An old setting without a screen now: the tab shows only while somebody still has it.
  { id: 'hidden', label: 'Hidden by choice', icon: 'EyeOff', tip: 'They hid the profile from every company.', onlyWithSome: true },
  { id: 'hiddenByUs', label: 'Hidden by Talentmon', icon: 'ShieldCheck', tip: 'An admin hid the profile, with a reason the candidate can read.' },
  { id: 'deleted', label: 'Deleted', icon: 'Trash2', tip: 'Deleted accounts. No name, contact or CV is kept.' },
];

const CandidateLink = ({ candidate, children }) => (
  <Link className="name-link" to={`/admin/candidates/${candidate.id}`} state={useListPlace()}>{children}</Link>
);
const dateCell = (date) => <span className="nowrap">{shortDate(date)}</span>;
const UNLOCKS = { id: 'unlocks', label: 'Unlocked by', right: true, desc: true, sortBy: true, cell: (c) => c.unlockCount };
const REGISTERED = { id: 'registered', label: 'Registered', desc: true, sortBy: true, cell: (c) => dateCell(c.createdAt) };

// The ids are the names the backend sorts by.
const COLUMNS = [
  {
    id: 'name',
    label: 'Candidate',
    width: '21%',
    sortBy: true,
    cell: (c) => (
      <div className="who-cell">
        <Avatar id={c.id} name={c.name || c.anonCode} />
        <div>
          <div className="badges">
            <CandidateLink candidate={c}>{c.name || 'No name yet'}</CandidateLink>
            {c.uploadFlagged && <ManyUploads />}
          </div>
          <span className="sub">{c.email}</span>
        </div>
      </div>
    ),
  },
  { id: 'position', label: 'Position', width: '14%', sortBy: true, cell: (c) => c.roleTitle || '—' },
  { id: 'location', label: 'Location', width: '15%', sortBy: true, cell: (c) => [c.location, c.country].filter(Boolean).join(', ') || '—' },
  {
    id: 'state',
    label: 'In Search',
    width: '19%',
    sortBy: true,
    cell: ({ state, hidden, missing }) => (
      <div className="candidate-state">
        <Badge dot tone={CANDIDATE_STATE[state].tone}>{CANDIDATE_STATE[state].label}</Badge>
        {hidden ? <span className="sub">{hidden.reason}</span> : missing.length > 0 && <span className="sub">Missing: {missingParts(missing)}</span>}
      </div>
    ),
  },
  { id: 'strength', label: 'CV strength', right: true, desc: true, sortBy: true, cell: (c) => <StrengthRing percent={c.profileStrength} /> },
  UNLOCKS,
  REGISTERED,
  { id: 'lastSignIn', label: 'Last sign-in', desc: true, sortBy: true, cell: (c) => dateCell(c.lastSignInAt) },
];
const DELETED_COLUMNS = [
  { id: 'name', label: 'Candidate', width: '14%', sortBy: true, cell: (c) => <CandidateLink candidate={c}>{c.anonCode}</CandidateLink> },
  REGISTERED,
  { id: 'deleted', label: 'Deleted', desc: true, sortBy: true, cell: (c) => dateCell(c.deletedAt) },
  { id: 'reason', label: 'Reason', sortBy: true, cell: (c) => candidateDeletionLabel(c.deletionReason) },
  { id: 'comment', label: 'Comment', width: '32%', sortBy: true, cell: (c) => (c.deletionComment ? `“${c.deletionComment}”` : '—') },
  UNLOCKS,
];

const WhyTheyLeft = ({ reasons }) => (
  <section className="card why-left">
    <b>Why they left:</b>
    {CANDIDATE_DELETION_REASONS.map((reason) => {
      const n = reasons.find((r) => r.reason === reason)?.count || 0;
      return <Badge key={reason} tone={n > 0 && 'amber'}>{candidateDeletionLabel(reason)}<b>{n}</b></Badge>;
    })}
  </section>
);

const AdminCandidates = () => {
  const [shown, show] = useAddress({ show: 'all', q: '', sort: '' });
  const tab = TABS.find((t) => t.id === shown.show) || TABS[0];
  const sort = parseSort(shown.sort);
  const [typed, setTyped] = useTypedSearch(shown.q, (q) => show({ q }));
  const [list, setList] = useState(null); // the answer, with the tab, search and order it belongs to
  const [counts, setCounts] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const toast = useAdminToast();

  const load = (page) => getCandidateDirectory({ show: tab.id, search: shown.q, sort, page });
  const key = [tab.id, shown.q, shown.sort].join('|');

  useEffect(() => {
    let current = true;
    setFailed(false);
    load(1)
      .then((data) => {
        if (!current) return;
        setList({ key, tab: tab.id, ...data });
        setCounts(data.counts);
      })
      .catch(() => current && setFailed(true));
    return () => { current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `load` reads what `key` holds
  }, [key, attempt]);

  const more = async () => {
    setLoadingMore(true);
    try {
      const next = await load(list.page + 1);
      // Another tab, search or order meanwhile: this page belongs to a list that isn't on screen.
      setList((prev) => (prev.key === key ? { ...prev, ...next, items: [...prev.items, ...next.items.filter((c) => !prev.items.some((p) => p.id === c.id))] } : prev));
    } catch {
      toast.failed('Could not load more candidates — please try again.');
    } finally {
      setLoadingMore(false);
    }
  };

  const switchTab = (id) => {
    setTyped('');
    show({ show: id, q: '', sort: '' });
  };

  const deleted = tab.id === 'deleted';
  const { items, total, deletionReasons } = list || {};
  return (
    <AdminPage>
      <HeadCard
        icon="Users"
        title="Candidates"
        sub="Who companies can find in Search, what keeps the others out, and why accounts were deleted."
        label="Candidate lists"
        tabs={TABS.filter((t) => !t.onlyWithSome || t.id === tab.id || counts?.[t.id] > 0).map((t) => ({ ...t, count: counts?.[t.id] }))}
        of={['candidate']}
        byName
        failed={failed}
        value={tab.id}
        onChange={switchTab}
      />

      <ContentSwap id={failed ? 'failed' : tab.id} className="lists" fallback={<PageLoading />}>
        {failed ? (
          <LoadFailed onRetry={() => setAttempt((n) => n + 1)}>The candidates couldn’t be loaded.</LoadFailed>
        ) : list?.tab === tab.id && (
          <>
            {deleted && deletionReasons.length > 0 && <WhyTheyLeft reasons={deletionReasons} />}
            <section className="card filter-bar">
              <SearchField label={deleted ? 'Search code…' : 'Name, email, phone or code…'} value={typed} onChange={(e) => setTyped(e.target.value)} />
            </section>
            <div className="showing">
              <span>Showing {items.length} of {count(counts[tab.id], 'candidate')}</span>
              <span className="small">{tab.tip}</span>
            </div>
            <div className={`fading${list.key !== key ? ' refetching' : ''}`}>
              <Unfold key={tab.id} when={list.page}>
                <AdminTable
                  label={tab.label}
                  size="wide"
                  columns={deleted ? DELETED_COLUMNS : COLUMNS}
                  rows={items}
                  sort={sort}
                  onSort={(next) => show({ sort: sortText(next) })}
                  presorted
                  opens={(c) => `/admin/candidates/${c.id}`}
                  empty={shown.q ? 'Nobody matches the search.' : 'Nobody here.'}
                  emptyIcon="Users"
                />
              </Unfold>
            </div>
            <MoreFoot key={tab.id} shown={items.length} total={total} loading={loadingMore} onMore={more} />
          </>
        )}
      </ContentSwap>
    </AdminPage>
  );
};

export default AdminCandidates;
