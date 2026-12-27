import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import {
  CANDIDATE_STATE,
  candidateDeletionLabel,
  companyVisual,
  getCandidateDirectory,
  missingParts,
  shortDate,
} from '../adminApi';
import { AdminPage, CardHead, Empty, Flash, MoreFoot, PageHead, SearchField, Tabs } from '../components/PageParts';
import './candidates.scss';

// Admin → Candidates: everyone with an account, by whether companies can find them in Search and what
// keeps the others out, and the deleted accounts with the reason each one gave. A row opens the
// candidate's page. The tab and the search are in the address, so coming back finds them again.

const TABS = [
  { id: 'all', label: 'All candidates', icon: 'Users', sub: 'Everyone with an account. Click one to see why companies can or can’t find them, and the CV.' },
  { id: 'inSearch', label: 'Show in Search', icon: 'Search', sub: 'Companies can find them: the CV has everything Search needs, and nobody hides it.' },
  { id: 'incomplete', label: 'Unfinished CV', icon: 'FilePen', sub: 'Companies can’t find them yet: the CV lacks something Search needs.' },
  { id: 'notLooking', label: 'Not interested', icon: 'UserMinus', sub: 'They set their own status to Not interested, which takes them out of Search.' },
  // An old setting without a screen now: the tab shows only while somebody still has it.
  { id: 'hidden', label: 'Hidden by choice', icon: 'EyeOff', sub: 'They hid their profile from every company.', onlyWithSome: true },
  { id: 'hiddenByUs', label: 'Hidden by Talentmon', icon: 'ShieldOff', sub: 'Hidden from companies on this page. Each candidate has been told why.' },
  { id: 'deleted', label: 'Deleted', icon: 'Trash2', sub: 'The CV and the contact details went with the account. What stays is the code, the reason and who unlocked it.' },
];

const place = (c) => [c.location, c.country].filter(Boolean).join(', ') || '—';

const Rows = ({ show, items }) => {
  const navigate = useNavigate();
  const { search } = useLocation();
  const deleted = show === 'deleted';
  const open = (id) => navigate(`/admin/candidates/${id}`, { state: { list: search } });

  return (
    <div className="tbl-scroll">
      <table className="cd-table">
        <thead>
          {deleted ? (
            <tr><th>Candidate</th><th>Registered</th><th>Deleted</th><th>Reason</th><th>Comment</th><th className="num">Unlocked by</th></tr>
          ) : (
            <tr><th>Candidate</th><th>Position</th><th>Location</th><th>In Search</th><th className="num">CV strength</th><th className="num">Unlocked by</th><th>Registered</th><th>Last sign-in</th></tr>
          )}
        </thead>
        <tbody>
          {/* The whole row opens the page; the name is its link, for the keyboard and a new tab. */}
          {items.map((c) => {
            const name = deleted ? c.anonCode : c.name || 'No name yet';
            const visual = companyVisual(c.id, c.name || c.anonCode);
            const state = CANDIDATE_STATE[c.state];
            return (
              <tr key={c.id} className="dir-row" onClick={() => open(c.id)}>
                <td>
                  <div className="co-cell">
                    {!deleted && <span className="co-logo" style={{ background: visual.color }}>{visual.initial}</span>}
                    <div>
                      <Link className="co-link" to={`/admin/candidates/${c.id}`} state={{ list: search }} onClick={(e) => e.stopPropagation()}>{name}</Link>
                      {!deleted && <span className="co-sub">{c.email}</span>}
                    </div>
                  </div>
                </td>
                {deleted ? (
                  <>
                    <td className="cd-date">{shortDate(c.createdAt)}</td>
                    <td className="cd-date">{shortDate(c.deletedAt)}</td>
                    <td>{candidateDeletionLabel(c.deletionReason)}</td>
                    <td className="cd-comment">{c.deletionComment || <span className="muted">—</span>}</td>
                    <td className="num">{c.unlockCount}</td>
                  </>
                ) : (
                  <>
                    <td>{c.roleTitle || <span className="muted">—</span>}</td>
                    <td>{place(c)}</td>
                    <td className="cd-state">
                      <span className={`pill ${state.tone}`}>{state.label}</span>
                      {c.uploadFlagged && <span className="pill red" title="Uploaded files unusually often, worth a look">Many uploads</span>}
                      {c.hidden && <span className="co-sub">{c.hidden.reason}</span>}
                      {!c.hidden && c.missing.length > 0 && <span className="co-sub">Missing: {missingParts(c.missing)}</span>}
                    </td>
                    <td className="num">{c.profileStrength}%</td>
                    <td className="num">{c.unlockCount}</td>
                    <td className="cd-date">{shortDate(c.createdAt)}</td>
                    <td className="cd-date">{shortDate(c.lastSignInAt)}</td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

const AdminCandidates = () => {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t.id === params.get('show')) || TABS[0];
  const query = params.get('q') || '';
  const [typed, setTyped] = useState(query);
  const [list, setList] = useState(null); // the answer, with the tab it belongs to
  const [counts, setCounts] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const go = (show, q) => {
    const next = {};
    if (show !== 'all') next.show = show;
    if (q) next.q = q;
    setParams(next, { replace: true });
  };

  // What is typed goes into the address, and so into the request, once the typing stops.
  useEffect(() => {
    const q = typed.trim();
    if (q === query) return undefined;
    const timer = setTimeout(() => go(tab.id, q), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed]);

  useEffect(() => {
    let current = true;
    setError('');
    getCandidateDirectory({ show: tab.id, search: query, page: 1 })
      .then((data) => {
        if (!current) return;
        setList({ show: tab.id, query, ...data });
        setCounts(data.counts);
      })
      .catch(() => current && setError('Could not load the candidates — please refresh.'));
    return () => { current = false; };
  }, [tab.id, query]);

  const switchTab = (id) => {
    setTyped('');
    go(id, '');
  };

  const shown = list?.show === tab.id ? list : null;
  const more = async () => {
    setLoadingMore(true);
    setError('');
    try {
      const next = await getCandidateDirectory({ show: tab.id, search: query, page: shown.page + 1 });
      // Another tab or search meanwhile: this page belongs to a list that isn't on screen.
      setList((prev) => (prev.show === shown.show && prev.query === shown.query
        ? { ...prev, ...next, items: [...prev.items, ...next.items.filter((c) => !prev.items.some((p) => p.id === c.id))] }
        : prev));
    } catch {
      setError('Could not load more candidates — please try again.');
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <AdminPage>
      <PageHead title="Candidates" sub="Who companies can find in Search, what keeps the others out, and why accounts were deleted." />

      <Tabs
        label="Which candidates"
        tabs={TABS.filter((t) => !t.onlyWithSome || t.id === tab.id || counts?.[t.id] > 0).map((t) => ({ ...t, count: counts?.[t.id] }))}
        value={tab.id}
        onChange={switchTab}
      />

      {error && <Flash kind="err">{error}</Flash>}

      <div className="card tbl-card">
        <CardHead icon={tab.icon} title={tab.label} sub={tab.sub}>
          <SearchField
            label="Search candidates"
            placeholder={tab.id === 'deleted' ? 'Search code…' : 'Name, email, phone or code…'}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
        </CardHead>
        {tab.id === 'deleted' && shown?.deletionReasons?.length > 0 && (
          <div className="cd-reasons">
            <span className="muted">Why they left:</span>
            {shown.deletionReasons.map((r) => (
              <span key={r.reason || 'none'} className="pill">{candidateDeletionLabel(r.reason)} <b>{r.count}</b></span>
            ))}
          </div>
        )}
        {!shown && !error && <p className="loading">Loading…</p>}
        {shown && !shown.items.length && <Empty icon={query ? 'SearchX' : tab.icon}>{query ? 'Nobody matches the search.' : 'Nobody here.'}</Empty>}
        {shown?.items.length > 0 && (
          <>
            <Rows show={tab.id} items={shown.items} />
            {shown.items.length < shown.total && <MoreFoot shown={shown.items.length} total={shown.total} loading={loadingMore} onMore={more} />}
          </>
        )}
      </div>
    </AdminPage>
  );
};

export default AdminCandidates;
