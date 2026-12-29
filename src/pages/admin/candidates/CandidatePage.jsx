import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import Icon from 'components/AppIcon';
import {
  CANDIDATE_STATE,
  candidateDeletionLabel,
  count,
  errorText,
  getCandidatePage,
  missingParts,
  shortDate,
  showCandidate,
} from '../adminApi';
import { useAdminConfirm } from '../components/AdminDialog';
import AdminRecord from '../components/AdminRecord';
import { useAdminToast } from '../components/AdminToast';
import {
  AdminPage,
  Avatar,
  BackLink,
  Badge,
  CardHead,
  Empty,
  LoadFailed,
  ManyUploads,
  Note,
  PageLoading,
  StrengthRing,
  Strip,
} from '../components/PageParts';
import SupportRequestsCard from '../components/SupportRequestsCard';
import { useWayBack } from '../listAddress';
import useCanEdit from '../useCanEdit';
import CandidateCv from './CandidateCv';
import DeleteCandidateDialog from './DeleteCandidateDialog';
import HideProfileDialog from './HideProfileDialog';
import './candidates.scss';

// Admin → Candidates → one candidate: whether companies can find them and why not, how far they got with
// companies, the whole CV (on a click, on record), and hiding a profile that isn't genuine. A deleted
// account has no name, contact or CV any more: only its code, the reason and who unlocked it.

// The candidate's own status (My CV → Your status).
const STATUS_LABEL = { ACTIVE: 'Actively looking', OPEN: 'Open to offers', OFF: 'Not interested' };

// How far a company got with the candidate (its Purchased page), and how many of the four steps that is.
const STAGE = {
  NEW: { label: 'Just unlocked', tone: 'blue', step: 1 },
  CONTACTED: { label: 'Contacted', tone: 'amber', step: 2 },
  INTERVIEWED: { label: 'Interviewed', tone: 'amber', step: 3 },
  HIRED: { label: 'Hired', tone: 'green', step: 4 },
  REJECTED: { label: 'Rejected', step: 4 },
};
const STEPS = [1, 2, 3, 4];

/** Why companies can't find the candidate, or why the account was deleted; nothing while they can. */
const StateNote = ({ data: { candidate, state, missing } }) => {
  if (candidate.deletedAt) {
    if (candidate.deletionReason === 'TALENTMON') return <Note tone="plain">Talentmon deleted the account: “{candidate.deletionComment}”</Note>;
    return <Note tone="plain">Why they left: {candidateDeletionLabel(candidate.deletionReason)}{candidate.deletionComment && `, “${candidate.deletionComment}”`}</Note>;
  }
  if (state === 'hiddenByUs') {
    return <Note tone="red" icon="EyeOff">Hidden from companies on {shortDate(candidate.hidden.at)}. The reason the candidate reads: “{candidate.hidden.reason}”</Note>;
  }
  if (state === 'notLooking') return <Note tone="plain">Companies can’t find this candidate: their own status is Not interested.</Note>;
  if (state === 'hidden') return <Note tone="plain">Companies can’t find this candidate: they hid the profile from every company.</Note>;
  if (state === 'incomplete') return <Note tone="amber">Companies can’t find this candidate yet. Still missing on the CV: {missingParts(missing)}.</Note>;
  return null;
};

const reachCells = ({ reach, unlocks }) => [
  { label: 'Opened the CV', icon: 'Eye', tone: 'blue', value: reach.views },
  { label: 'Saved it', icon: 'Bookmark', value: reach.saves },
  { label: 'Unlocked it', icon: 'LockOpen', tone: 'violet', value: reach.unlocks },
  { label: 'Hired', icon: 'Award', tone: 'green', value: unlocks.filter((u) => u.hire).length },
].map((cell) => ({ ...cell, hint: cell.value === 1 ? 'company' : 'companies' }));

const Head = ({ data, children }) => {
  const { candidate, missing } = data;
  const deleted = !!candidate.deletedAt;
  const state = deleted ? { label: 'Deleted' } : CANDIDATE_STATE[data.state];
  const place = [candidate.location, candidate.country].filter(Boolean).join(', ');
  return (
    <section className="card">
      <div className="profile-head">
        <Avatar id={candidate.id} name={candidate.name || candidate.anonCode} size="xl" />
        <div className="profile-name">
          <div>
            <h1>{deleted ? candidate.anonCode : candidate.name || 'No name yet'}</h1>
            <Badge dot tone={state.tone}>{state.label}</Badge>
            {!deleted && candidate.uploadFlagged && <ManyUploads />}
          </div>
          <div className="meta">
            {candidate.roleTitle && <span><Icon name="Briefcase" size={16} aria-hidden="true" />{candidate.roleTitle}</span>}
            {place && <span><Icon name="MapPin" size={16} aria-hidden="true" />{place}</span>}
            <span><Icon name="Clock" size={16} aria-hidden="true" />registered {shortDate(candidate.createdAt)}{deleted && ` · deleted ${shortDate(candidate.deletedAt)}`}</span>
          </div>
        </div>
        {!deleted && (
          <div className="score">
            <StrengthRing percent={candidate.profileStrength} size={54} />
            <div><b>CV strength</b><span className="sub">{missing.length ? `${count(missing.length, 'part')} missing for Search` : 'has all that Search needs'}</span></div>
          </div>
        )}
        {children}
      </div>
      {!deleted && <Strip inset cells={reachCells(data)} />}
    </section>
  );
};

const Unlocks = ({ unlocks }) => (
  <section className="card">
    <CardHead icon="LockOpen" title="Companies that unlocked the CV" tag={unlocks.length} />
    <div className="card-body items">
      {!unlocks.length && <p className="muted">No company has unlocked it yet.</p>}
      {unlocks.map(({ id, at, company, status, hire }) => {
        const stage = STAGE[status];
        return (
          <div key={id} className="item">
            <Avatar id={company.id} name={company.name} />
            <div className="item-text">
              <Link className="name-link" to={`/admin/companies/${company.id}`}>{company.name}</Link>
              <span className="sub">
                {company.deletedAt && 'Deleted company · '}Unlocked {shortDate(at)}
                {hire && ` · Hired ${shortDate(hire.hireDate)}${hire.position ? ` as ${hire.position}` : ''}`}
              </span>
            </div>
            {stage && (
              <div>
                <Badge dot tone={stage.tone}>{stage.label}</Badge>
                <span className="stages" aria-hidden="true">{STEPS.map((step) => <i key={step} className={step <= stage.step ? stage.tone || 'grey' : undefined} />)}</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  </section>
);

const Account = ({ candidate, onDelete }) => (
  <section className="card">
    <CardHead icon="UserRound" title="Account" />
    <div className="card-body">
      <dl className="account">
        <div><dt>Email</dt><dd>{candidate.email}</dd></div>
        <div><dt>Status</dt><dd>{STATUS_LABEL[candidate.status]}</dd></div>
        <div><dt>Registered</dt><dd>{shortDate(candidate.createdAt)}</dd></div>
        <div><dt>Last sign-in</dt><dd>{candidate.lastSignInAt ? shortDate(candidate.lastSignInAt) : 'not recorded'}</dd></div>
        <div><dt>Code</dt><dd title="What a company sees instead of the name until it unlocks the CV">{candidate.anonCode}</dd></div>
      </dl>
      {onDelete && <button type="button" className="btn compact danger delete-account" onClick={onDelete}><Icon name="Trash2" size={15} />Delete the account</button>}
    </div>
  </section>
);

const NeverFoundBy = ({ exclusions: { currentEmployer, blocked, employers, everyoneWorkedFor } }) => {
  const rows = [
    currentEmployer && { key: 'current', what: currentEmployer, why: 'Current employer' },
    ...blocked.map((b, i) => ({ key: `b${b.id || i}`, what: b.id ? <Link className="name-link" to={`/admin/companies/${b.id}`}>{b.name || 'A company'}</Link> : b.name, why: 'Blocked' })),
    ...employers.map((name) => ({ key: `e${name}`, what: name, why: 'Hidden employer' })),
    everyoneWorkedFor && { key: 'all', what: 'Every employer on the CV', why: 'Privacy setting' },
  ].filter(Boolean);
  return (
    <section className="card">
      <CardHead icon="EyeOff" title="Never found by" />
      <div className="card-body items">
        {!rows.length && <p className="muted">The candidate hides from no company.</p>}
        {rows.map((r) => <div key={r.key} className="item"><b className="item-text">{r.what}</b><Badge>{r.why}</Badge></div>)}
      </div>
    </section>
  );
};

const ADMIN_ACTION = {
  HIDDEN: { icon: 'EyeOff', what: 'Hid the profile' },
  SHOWN: { icon: 'Eye', what: 'Showed the profile again' },
  DELETED: { icon: 'Trash2', what: 'Deleted the account' },
  PHOTO_REMOVED: { icon: 'ImageOff', what: 'Removed the photo' },
};
const adminRows = ({ openings, changes }) => [
  ...openings.map((o, i) => ({ key: `o${i}`, icon: 'Eye', by: o.by, at: o.lastAt, what: `Opened the CV ${o.count === 1 ? 'once' : `${o.count} times`}` })),
  ...changes.map((c) => ({ key: c.id, by: c.by, at: c.createdAt, why: c.note, ...ADMIN_ACTION[c.action] })),
].sort((a, b) => new Date(b.at) - new Date(a.at));

const OneCandidate = ({ candidateId }) => {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(null); // 'missing' | 'error'
  const [hiding, setHiding] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dialog, confirm] = useAdminConfirm();
  const canEdit = useCanEdit();
  const toast = useAdminToast();

  const load = useCallback(
    () =>
      getCandidatePage(candidateId)
        .then((page) => { setData(page); setFailed(null); })
        .catch((err) => setFailed([400, 404].includes(err?.response?.status) ? 'missing' : 'error')),
    [candidateId],
  );
  useEffect(() => { load(); }, [load]);

  const hidden = ({ bookmarksRemoved }) => {
    setHiding(false);
    toast(`Hidden from companies, and the candidate has been told.${bookmarksRemoved ? ` It came off ${count(bookmarksRemoved, 'company’s', 'companies’')} Bookmarked.` : ''}`);
    load();
  };

  const accountDeleted = () => {
    setDeleting(false);
    toast('The account is deleted.');
    load();
  };

  const showAgain = async () => {
    const sure = await confirm({
      icon: 'Eye',
      title: 'Show this profile to companies again?',
      text: 'Search follows the candidate’s own status and CV again, and the candidate is told. The companies that had it in Bookmarked have to save it again.',
      confirmLabel: 'Show it again',
    });
    if (!sure) return;
    setBusy(true);
    try {
      await showCandidate(candidateId);
      await load();
      toast('Not hidden any more, and the candidate has been told.');
    } catch (err) {
      toast.failed(errorText(err, 'Could not show the profile — please try again.'));
    } finally {
      setBusy(false);
    }
  };

  if (failed === 'missing') return <section className="card"><Empty icon="UserX">There is no such candidate.</Empty></section>;
  if (failed === 'error') return <LoadFailed onRetry={load}>The candidate couldn’t be loaded.</LoadFailed>;
  if (!data) return <PageLoading kind="page" />;

  const { candidate, unlocks } = data;
  const deleted = !!candidate.deletedAt;
  return (
    <>
      {dialog}
      <Head data={data}>
        {canEdit && !deleted && (
          <div className="actions">
            {candidate.hidden
              ? <button type="button" className="btn primary" disabled={busy} onClick={showAgain}><Icon name="Eye" size={18} />{busy ? 'Saving…' : 'Show it to companies again'}</button>
              : <button type="button" className="btn" onClick={() => setHiding(true)}><Icon name="EyeOff" size={18} />Hide the profile</button>}
            <Link className="btn" to="/admin/notifications" state={{ account: { kind: 'CANDIDATE', id: candidate.id, name: candidate.name || candidate.anonCode, email: candidate.email } }}><Icon name="Megaphone" size={18} />Notify</Link>
          </div>
        )}
      </Head>
      <StateNote data={data} />
      {deleted ? (
        <>
          <Unlocks unlocks={unlocks} />
          {data.admins.changes.length > 0 && <AdminRecord rows={adminRows(data.admins)} />}
        </>
      ) : (
        <div className="cols cv">
          <div className="stack">
            <Unlocks unlocks={unlocks} />
            {/* The opening is on record now: the page's own list of them too. */}
            <CandidateCv candidateId={candidateId} canEdit={canEdit} onChange={load} />
          </div>
          <div className="stack">
            <Account candidate={candidate} onDelete={canEdit && (() => setDeleting(true))} />
            <NeverFoundBy exclusions={data.neverFoundBy} />
            <SupportRequestsCard support={data.support} from="CANDIDATE" empty="They haven’t written to support." />
            <AdminRecord rows={adminRows(data.admins)} empty="Nobody has opened the CV or hidden the profile." />
          </div>
        </div>
      )}
      {deleting && <DeleteCandidateDialog data={data} onClose={() => setDeleting(false)} onDone={accountDeleted} />}
      {hiding && <HideProfileDialog candidate={candidate} onClose={() => setHiding(false)} onDone={hidden} />}
    </>
  );
};

const CandidatePage = () => {
  const { candidateId } = useParams();
  return (
    <AdminPage>
      <BackLink to={useWayBack('/admin/candidates')}>Candidates</BackLink>
      <OneCandidate key={candidateId} candidateId={candidateId} />
    </AdminPage>
  );
};

export default CandidatePage;
