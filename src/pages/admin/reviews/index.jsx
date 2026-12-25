import { useEffect, useState } from 'react';
import { useConfirmDialog } from 'components/ui/ConfirmDialog';
import { useAdminBar } from '../components/AdminLayout';
import { getOpenReportCount, getReviewReports, resolveReviewReport, companyVisual, shortDate } from '../adminApi';
import '../styles.scss';
import '../companies/companies.scss';
import '../suggestions/suggestions.scss';
import './reviews.scss';

// The review's own answers, as the candidate gave them.
const answers = (review) => [
  ['Hiring process', `${review.ratingProcess}/5`],
  ['Communication', `${review.ratingComms}/5`],
  ['Work culture', `${review.ratingCulture}/5`],
  ['Benefits', review.ratingBenefits ? `${review.ratingBenefits}/5` : 'not rated'],
  ['Salary minimum', review.minWageRespected ? 'honored' : 'not honored'],
  ['Recommends', review.recommend == null ? '—' : review.recommend ? 'yes' : 'no'],
];

const errorText = (err, fallback) => {
  const message = err?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

const DECIDED = { REMOVED: 'Removed', KEPT: 'Kept' };

const ReportCard = ({ report, onDecided }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmDialog, askConfirm] = useConfirmDialog();
  const { review } = report;
  const visual = companyVisual(report.company.id, report.company.name);

  const decide = async (decision) => {
    if (decision === 'REMOVE') {
      const ok = await askConfirm({
        title: 'Remove this review?',
        message: `It comes off ${report.company.name}’s profile and out of its rating, and you can’t put it back. Both sides get a notification with the reason: ${report.reasonLabel}.\n\n${review.rewrittenAt
          ? 'The candidate already rewrote it once, so this is final: they can write a new review only a year from now.'
          : 'The candidate can rewrite it once.'}`,
        confirmLabel: 'Remove review',
        tone: 'danger',
      });
      if (!ok) return;
    }
    setBusy(true);
    setError('');
    try {
      await resolveReviewReport(report.id, decision);
      onDecided(report.id);
    } catch (err) {
      setError(errorText(err, 'Could not save — please try again.'));
      setBusy(false);
    }
  };

  return (
    <div className="card sg-card">
      {confirmDialog}
      <div className="sg-head">
        <div className="co-cell">
          <span className="co-logo" style={{ background: visual.color }}>{visual.initial}</span>
          <div>
            <b>{report.company.name}</b>
            <span className="co-sub">reported a review on {shortDate(report.createdAt)}</span>
          </div>
        </div>
        <div className="sg-meta">
          <span className="rr-reason">{report.reasonLabel}</span>
          {report.status !== 'OPEN' && <span className={`pill ${report.status === 'REMOVED' ? 'deleted' : 'dormant'}`}>{DECIDED[report.status]}</span>}
        </div>
      </div>

      {report.details && <p className="rr-details"><b>Company’s note:</b> {report.details}</p>}
      {report.status === 'OPEN' && review.rewrittenAt && (
        <p className="rr-rewritten">
          <b>Rewritten</b> on {shortDate(review.rewrittenAt)} after an earlier removal. Removing it again is final: the
          candidate can write a new review only a year later.
        </p>
      )}

      <div className="rr-review">
        <div className="rr-review-head">
          <span>Review{review.roleTitle ? ` · ${review.roleTitle}` : ''}</span>
          <b>{review.stars.toFixed(1)} ★</b>
        </div>
        <div className="rr-answers">
          {answers(review).map(([label, value]) => (
            <span key={label}>{label}: <b>{value}</b></span>
          ))}
        </div>
        <p className="sg-text">{review.comment || <span className="muted">No comment — only stars.</span>}</p>
        {review.replies.map((r) => (
          <p key={r.createdAt} className="rr-reply">
            <b>{r.author === 'COMPANY' ? 'Company’s reply' : 'Candidate’s answer'}</b> · {shortDate(r.createdAt)}<br />
            {r.text}
          </p>
        ))}
        <span className="muted" style={{ fontSize: '.78rem' }}>
          Posted {shortDate(review.createdAt)}{review.revisedAt ? ` · updated ${shortDate(review.revisedAt)}` : ''}
        </span>
      </div>

      {report.status === 'OPEN' && (
        <div className="match-actions">
          <span className="muted" style={{ fontSize: '.8rem' }}>
            Judge the text against the rules only — not who is right. Both sides get a notification.
          </span>
          <div className="match-btns">
            <button type="button" className="btn-no" disabled={busy} onClick={() => decide('KEEP')}>Keep review</button>
            <button type="button" className="btn-del" disabled={busy} onClick={() => decide('REMOVE')}>Remove review</button>
          </div>
        </div>
      )}
      {error && <div className="flash err" style={{ margin: '12px 0 0' }}>{error}</div>}
    </div>
  );
};

/**
 * Admin → Reviews: companies' reports of reviews that break the rules
 * (insults, discrimination, personal data, spam, not about the company).
 * Removing takes the review off the company's profile and out of its numbers;
 * the candidate sees why and can rewrite it once. Removing the rewrite is
 * final: a new review only a year later.
 */
const AdminReviews = () => {
  const [tab, setTab] = useState('OPEN');
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  // For the badge in the admin bar, whichever tab is open.
  const [openCount, setOpenCount] = useState(undefined);

  useEffect(() => {
    getOpenReportCount().then(setOpenCount).catch(() => {});
  }, []);

  useEffect(() => {
    setItems(null);
    setError('');
    getReviewReports(tab)
      .then(setItems)
      .catch(() => setError('Could not load reports — please refresh.'));
  }, [tab]);

  useAdminBar({ openReports: openCount });

  const decided = (id) => {
    setItems((list) => list.filter((r) => r.id !== id));
    setOpenCount((n) => (n ? n - 1 : 0));
  };

  return (
    <div className="admin-panel">
      <main className="page">
        <div className="wrap">
          <div className="phead">
            <div>
              <h1>Reported reviews</h1>
              <p>Companies can report a review only for breaking a rule. Remove it if it does; otherwise keep it.</p>
            </div>
          </div>

          <div className="tabs">
            {[{ id: 'OPEN', label: 'To decide' }, { id: 'RESOLVED', label: 'Decided (last 50)' }].map((t) => (
              <button key={t.id} type="button" className={`tab${tab === t.id ? ' on' : ''}`} onClick={() => setTab(t.id)}>
                {t.label}
                {t.id === 'OPEN' && openCount !== undefined && <span className={`tcount${openCount ? ' hot' : ''}`}>{openCount}</span>}
              </button>
            ))}
          </div>

          {error && <div className="flash err">{error}</div>}
          {items === null && !error && <p className="dir-empty">Loading…</p>}
          {items && items.length === 0 && (
            <div className="card">
              <p className="dir-empty" style={{ padding: 0 }}>
                {tab === 'OPEN' ? 'Nothing to decide — no open reports.' : 'No decided reports yet.'}
              </p>
            </div>
          )}

          {items?.map((r) => <ReportCard key={r.id} report={r} onDecided={decided} />)}
        </div>
      </main>
    </div>
  );
};

export default AdminReviews;
