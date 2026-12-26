import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import Icon from 'components/AppIcon';
import { useConfirmDialog } from 'components/ui/ConfirmDialog';
import {
  CANDIDATE_STATE,
  candidateDeletionLabel,
  companyVisual,
  dateTime,
  errorText,
  getCandidatePage,
  getMe,
  missingParts,
  shortDate,
  showCandidate,
} from '../adminApi';
import AdminLoadError from '../components/AdminLoadError';
import SupportRequestsCard from '../components/SupportRequestsCard';
import CandidateCv from './CandidateCv';
import HideProfileDialog from './HideProfileDialog';
import '../styles.scss';
import '../companies/companies.scss';
import '../companies/companyPage.scss';
import './candidates.scss';

// Admin → Candidates → one candidate: whether companies can find them and why not, how far they got with
// companies, the whole CV (on a click, on record), and hiding a profile that isn't genuine. A deleted
// account has no name, contact or CV any more: only its code, the reason and who unlocked it.

const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// The candidate's own status (My CV → Your status).
const STATUS_LABEL = { ACTIVE: 'Actively looking', OPEN: 'Open to offers', OFF: 'Not interested' };

// How far a company got with the candidate (its Purchased page).
const STAGE = {
  NEW: { label: 'Just unlocked', tone: 'never' },
  CONTACTED: { label: 'Contacted', tone: 'watch' },
  INTERVIEWED: { label: 'Interviewed', tone: 'watch' },
  HIRED: { label: 'Hired', tone: 'active' },
  REJECTED: { label: 'Rejected', tone: 'dormant' },
};

/** Why companies can't find the candidate; nothing while they can. */
const WhyNot = ({ state, missing, hidden }) => {
  if (state === 'hiddenByUs') {
    return <div className="note red mb"><b>Hidden from companies on {shortDate(hidden.at)}.</b> The reason the candidate reads: “{hidden.reason}”</div>;
  }
  if (state === 'notLooking') return <div className="note plain mb"><b>Companies can’t find this candidate:</b> their own status is Not interested.</div>;
  if (state === 'hidden') return <div className="note plain mb"><b>Companies can’t find this candidate:</b> they hid the profile from every company.</div>;
  if (state === 'incomplete') return <div className="note amber mb"><b>Companies can’t find this candidate yet.</b> Still missing on the CV: {missingParts(missing)}.</div>;
  return null;
};

const Kpis = ({ candidate, missing, reach, unlocks }) => {
  const hires = unlocks.filter((u) => u.hire).length;
  const stats = [
    { label: 'Opened the CV', n: reach.views },
    { label: 'Saved it', n: reach.saves },
    { label: 'Unlocked it', n: reach.unlocks },
    { label: 'Hired', n: hires },
  ];
  return (
    <div className="kpis five">
      <div className="kpi hero">
        <div className="kl">CV strength</div>
        <div className="kn">{candidate.profileStrength}%</div>
        <div className="kd">{missing.length ? `${count(missing.length, 'part')} missing for Search` : 'has all that Search needs'}</div>
      </div>
      {stats.map(({ label, n }) => (
        <div key={label} className="kpi">
          <div className="kl">{label}</div>
          <div className="kn">{n}</div>
          <div className="kd">{n === 1 ? 'company' : 'companies'}</div>
        </div>
      ))}
    </div>
  );
};

const Unlocks = ({ unlocks }) => (
  <div className="card">
    <div className="card-h"><h3>Companies that unlocked the CV</h3><span className="tag">{unlocks.length || ''}</span></div>
    {!unlocks.length && <p className="csub" style={{ margin: 0 }}>None so far.</p>}
    <ul className="cp-list">
      {unlocks.map(({ id, at, company, status, hire }) => (
        <li key={id}>
          <div>
            <Link className="co-link" to={`/admin/companies/${company.id}`}>{company.name}</Link>
            {company.deletedAt && <span className="pill deleted" style={{ marginLeft: 6 }}>Deleted</span>}
            {hire && <span className="co-sub">Hired {shortDate(hire.hireDate)}{hire.position && ` as ${hire.position}`}</span>}
          </div>
          <div className="cp-right">
            {STAGE[status] && <span className={`pill ${STAGE[status].tone}`}>{STAGE[status].label}</span>}
            <span className="co-sub">Unlocked {shortDate(at)}</span>
          </div>
        </li>
      ))}
    </ul>
  </div>
);

const Account = ({ candidate }) => (
  <div className="card">
    <div className="card-h"><h3>Account</h3></div>
    <dl className="cd-facts">
      <div><dt>Email</dt><dd>{candidate.email}</dd></div>
      <div><dt>Status</dt><dd>{STATUS_LABEL[candidate.status]}</dd></div>
      <div><dt>Registered</dt><dd>{shortDate(candidate.createdAt)}</dd></div>
      <div><dt>Last sign-in</dt><dd>{candidate.lastSignInAt ? shortDate(candidate.lastSignInAt) : 'not recorded'}</dd></div>
      <div><dt>Code</dt><dd className="mono" title="What a company sees instead of the name until it unlocks the CV">{candidate.anonCode}</dd></div>
    </dl>
  </div>
);

const NeverFoundBy = ({ exclusions: { currentEmployer, blocked, employers, everyoneWorkedFor } }) => {
  const rows = [
    currentEmployer && { key: 'current', what: currentEmployer, why: 'Current employer' },
    ...blocked.map((b, i) => ({ key: `b${b.id || i}`, what: b.id ? <Link className="co-link" to={`/admin/companies/${b.id}`}>{b.name || 'A company'}</Link> : b.name, why: 'Blocked' })),
    ...employers.map((name) => ({ key: `e${name}`, what: name, why: 'Hidden employer' })),
    everyoneWorkedFor && { key: 'all', what: 'Every employer on the CV', why: 'Privacy setting' },
  ].filter(Boolean);
  return (
    <div className="card">
      <div className="card-h"><h3>Never found by</h3></div>
      {rows.length ? (
        <ul className="cp-list">
          {rows.map((r) => <li key={r.key}><div><b>{r.what}</b></div><div className="cp-right"><span className="co-sub">{r.why}</span></div></li>)}
        </ul>
      ) : <p className="csub" style={{ margin: 0 }}>The candidate hides from no company.</p>}
    </div>
  );
};

const AdminRecord = ({ admins: { openings, changes } }) => (
  <div className="card">
    <div className="card-h"><h3>What admins did</h3></div>
    {!openings.length && !changes.length && <p className="csub" style={{ margin: 0 }}>Nobody has opened the CV or hidden the profile.</p>}
    {openings.length > 0 && (
      <ul className="cp-list">
        {openings.map((o, i) => (
          <li key={i}>
            <div><b>{o.by || 'A former admin'}</b><span className="co-sub">Opened the CV {o.count === 1 ? 'once' : `${o.count} times`}</span></div>
            <div className="cp-right"><span className="co-sub">{o.count > 1 && 'last '}{dateTime(o.lastAt)}</span></div>
          </li>
        ))}
      </ul>
    )}
    {changes.length > 0 && (
      <ul className={`cp-list${openings.length ? ' cd-changes' : ''}`}>
        {changes.map((c) => (
          <li key={c.id}>
            <div><b>{c.by || 'A former admin'}</b><span className="co-sub">{c.action === 'HIDDEN' ? `Hid the profile: ${c.note}` : 'Showed it again'}</span></div>
            <div className="cp-right"><span className="co-sub">{dateTime(c.createdAt)}</span></div>
          </li>
        ))}
      </ul>
    )}
  </div>
);

const CandidatePage = () => {
  const { candidateId } = useParams();
  const { state: from } = useLocation();
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(null); // 'missing' | 'error'
  const [canEdit, setCanEdit] = useState(false);
  const [cvOpen, setCvOpen] = useState(false);
  const [hiding, setHiding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(null);
  const [confirmDialog, askConfirm] = useConfirmDialog();

  const load = useCallback(
    () =>
      getCandidatePage(candidateId)
        .then((page) => { setData(page); setFailed(null); })
        .catch((err) => setFailed([400, 404].includes(err?.response?.status) ? 'missing' : 'error')),
    [candidateId],
  );

  useEffect(() => {
    setData(null);
    setFlash(null);
    setCvOpen(false);
    load();
  }, [load]);

  // An analyst reads; owners and admins also hide a profile.
  useEffect(() => {
    getMe().then((me) => setCanEdit(me.role !== 'ANALYST')).catch(() => {});
  }, []);

  // The opening is on record now: the page's own list of them too.
  const cvOpened = () => {
    setCvOpen(true);
    load();
  };

  const hidden = ({ bookmarksRemoved }) => {
    setHiding(false);
    setFlash({
      kind: 'ok',
      text: `Hidden from companies, and the candidate has been told.${bookmarksRemoved ? ` It came off ${count(bookmarksRemoved, 'company’s', 'companies’')} Bookmarked.` : ''}`,
    });
    load();
  };

  const showAgain = async () => {
    const ok = await askConfirm({
      title: 'Show this profile to companies again?',
      message: 'Search follows the candidate’s own status and CV again, and the candidate is told. The companies that had it in Bookmarked have to save it again.',
      confirmLabel: 'Show it again',
    });
    if (!ok) return;
    setBusy(true);
    setFlash(null);
    try {
      await showCandidate(candidateId);
      await load();
      setFlash({ kind: 'ok', text: 'Not hidden any more, and the candidate has been told.' });
    } catch (err) {
      setFlash({ kind: 'err', text: errorText(err, 'Could not show the profile — please try again.') });
    } finally {
      setBusy(false);
    }
  };

  const candidate = data?.candidate;
  const deleted = !!candidate?.deletedAt;
  const name = candidate && (deleted ? candidate.anonCode : candidate.name || 'No name yet');
  const visual = candidate && companyVisual(candidate.id, candidate.name || candidate.anonCode);
  const state = data?.state && CANDIDATE_STATE[data.state];

  return (
    <div className="admin-panel">
      {confirmDialog}
      <main className="page">
        <div className="wrap">
          {/* Back to the tab and search the page was opened from. */}
          <Link className="cp-back" to={`/admin/candidates${from?.list || ''}`}><Icon name="ArrowLeft" size={16} />Candidates</Link>

          {failed === 'missing' && <div className="card"><p className="dir-empty" style={{ padding: 0 }}>There is no such candidate.</p></div>}
          {failed === 'error' && <AdminLoadError text="The candidate couldn’t be loaded." onRetry={load} />}
          {!data && !failed && <p className="dir-empty">Loading…</p>}

          {data && (
            <>
              <div className="phead">
                <div className="cp-who">
                  <span className="co-logo" style={{ background: visual.color }}>{deleted ? '–' : visual.initial}</span>
                  <div>
                    <h1>{name}</h1>
                    <p>
                      {[candidate.roleTitle, [candidate.location, candidate.country].filter(Boolean).join(', '), `${candidate.roleTitle || candidate.location ? 'r' : 'R'}egistered ${shortDate(candidate.createdAt)}`].filter(Boolean).join(' · ')}
                    </p>
                    <div className="cp-pills">
                      {state && <span className={`pill ${state.tone}`}>{state.label}</span>}
                      {deleted && <span className="pill deleted">Deleted {shortDate(candidate.deletedAt)}</span>}
                      {candidate.uploadFlagged && <span className="pill low" title="Uploaded files unusually often, worth a look">Many uploads</span>}
                    </div>
                  </div>
                </div>
                {canEdit && !deleted && (
                  <div className="cd-actions">
                    {candidate.hidden
                      ? <button type="button" className="btn-yes" disabled={busy} onClick={showAgain}>{busy ? 'Saving…' : 'Show it to companies again'}</button>
                      : <button type="button" className="btn-no" onClick={() => setHiding(true)}>Hide the profile</button>}
                  </div>
                )}
              </div>

              {flash && <div className={`flash ${flash.kind}`} role="status">{flash.text}</div>}

              {deleted ? (
                <>
                  <div className="note plain mb">
                    <p><b>Why they left:</b> {candidateDeletionLabel(candidate.deletionReason)}{candidate.deletionComment && <>, “{candidate.deletionComment}”</>}</p>
                    <p>The name, the contact and the CV were deleted with the account.</p>
                  </div>
                  <Unlocks unlocks={data.unlocks} />
                </>
              ) : (
                <>
                  <WhyNot state={data.state} missing={data.missing} hidden={candidate.hidden} />
                  <Kpis candidate={candidate} missing={data.missing} reach={data.reach} unlocks={data.unlocks} />
                  <div className={`cd-cols${cvOpen ? ' open' : ''}`}>
                    <div className="cd-main">
                      {data.unlocks.length > 0 && <Unlocks unlocks={data.unlocks} />}
                      <CandidateCv key={candidateId} candidateId={candidateId} onOpened={cvOpened} />
                    </div>
                    <aside className="cd-side" aria-label="About the account">
                      <Account candidate={candidate} />
                      <NeverFoundBy exclusions={data.neverFoundBy} />
                      <SupportRequestsCard support={data.support} empty="They haven’t written to support." />
                      <AdminRecord admins={data.admins} />
                    </aside>
                  </div>
                </>
              )}

              {hiding && <HideProfileDialog candidate={candidate} onClose={() => setHiding(false)} onDone={hidden} />}
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default CandidatePage;
