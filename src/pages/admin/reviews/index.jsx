import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import Icon from 'components/AppIcon';
import { errorText, getReviewReports, resolveReviewReport, shortDate } from '../adminApi';
import { useAdminConfirm } from '../components/AdminDialog';
import { useAdminBar } from '../components/AdminLayout';
import { useAdminToast } from '../components/AdminToast';
import { AdminPage, Avatar, Badge, Empty, IconTile, LoadFailed, Note, PageHead, PageLoading, Stars, Tabs } from '../components/PageParts';
import { useAddress } from '../listAddress';
import useCanEdit from '../useCanEdit';
import './reviews.scss';

// Admin → Reviews: companies' reports of reviews that break the rules (insults, discrimination, personal data, spam,
// not about the company). Removing takes the review off the company's profile and out of its numbers; the candidate
// sees why and can rewrite it once. Removing the rewrite is final: a new review only a year later.

const DECIDED = { REMOVED: { label: 'Removed' }, KEPT: { label: 'Kept', tone: 'green' } };

const AspectRating = ({ label, value }) => (
  <div>
    <span className="muted">{label}</span>
    {value && <Stars value={value} small />}
    <b>{value ? `${value}/5` : 'not rated'}</b>
  </div>
);

const Verdict = ({ yes, icon, children }) => <Badge tone={yes ? 'green' : 'red'}><Icon name={icon} size={15} aria-hidden="true" />{children}</Badge>;

const Reply = ({ reply }) => {
  const byCompany = reply.author === 'COMPANY';
  return (
    <div className={`reply${byCompany ? '' : ' candidate'}`}>
      <div className="item-line"><b>{byCompany ? 'Company’s reply' : 'Candidate’s answer'}</b><span className="muted small">{shortDate(reply.createdAt)}</span></div>
      <p className="typed">{reply.text}</p>
    </div>
  );
};

/** The review as the candidate wrote it, with what the two sides said under it. */
const Review = ({ review }) => (
  <div className="reported">
    <div className="reported-head">
      <IconTile icon="UserRound" tone="grey" />
      <div>
        <b>Review{review.roleTitle && ` · ${review.roleTitle}`}</b>
        <span className="sub">Posted {shortDate(review.createdAt)}{review.revisedAt && ` · updated ${shortDate(review.revisedAt)}`}</span>
      </div>
      <div className="score s"><b>{review.stars.toFixed(1)}</b><Stars value={review.stars} small /></div>
    </div>
    <div className="aspects">
      <AspectRating label="Hiring process" value={review.ratingProcess} />
      <AspectRating label="Communication" value={review.ratingComms} />
      <AspectRating label="Work culture" value={review.ratingCulture} />
      <AspectRating label="Benefits" value={review.ratingBenefits} />
    </div>
    <p className="typed">{review.comment || <span className="muted">No comment — only stars.</span>}</p>
    <div className="badges">
      <Verdict yes={review.minWageRespected} icon={review.minWageRespected ? 'CircleCheck' : 'X'}>Salary minimum: {review.minWageRespected ? 'honored' : 'not honored'}</Verdict>
      {review.recommend !== null && <Verdict yes={review.recommend} icon={review.recommend ? 'ThumbsUp' : 'ThumbsDown'}>Recommends: {review.recommend ? 'yes' : 'no'}</Verdict>}
    </div>
    {review.replies.map((r) => <Reply key={r.createdAt} reply={r} />)}
  </div>
);

const ReportCard = ({ report, canEdit, busy, onDecide }) => {
  const { company, review } = report;
  const open = report.status === 'OPEN';
  const decision = DECIDED[report.status];
  return (
    <section className="card post">
      <div className="post-head">
        <Avatar id={company.id} name={company.name} size="m" />
        <div>
          <Link className="name-link" to={`/admin/companies/${company.id}`}>{company.name}</Link>
          <span className="sub">reported a review on {shortDate(report.createdAt)}</span>
        </div>
        <span className="badges"><Badge tone="red">{report.reasonLabel}</Badge>{decision && <Badge dot tone={decision.tone}>{decision.label}</Badge>}</span>
      </div>

      <div className="report">
        <p className="typed"><b>Company’s note:</b> {report.details || '—'}</p>
        {open && review.rewrittenAt && (
          <Note tone="red">
            Rewritten on {shortDate(review.rewrittenAt)} after an earlier removal. Removing it again is final: the candidate can write a new review only a year later.
          </Note>
        )}
        <Review review={review} />
      </div>

      {open && canEdit && (
        <div className="card-foot">
          <span className="judge muted small">Judge the text against the rules only — not who is right. Both sides get a notification.</span>
          <div className="actions">
            <button type="button" className="btn danger" disabled={busy} onClick={() => onDecide(report, 'REMOVE')}><Icon name="Trash2" size={17} />Remove review</button>
            <button type="button" className="btn primary" disabled={busy} onClick={() => onDecide(report, 'KEEP')}><Icon name="Check" size={17} />Keep review</button>
          </div>
        </div>
      )}
      {decision && <div className="card-foot muted">{decision.label} on {shortDate(report.resolvedAt)}</div>}
    </section>
  );
};

const AdminReviews = () => {
  const [shown, show] = useAddress({ show: 'OPEN' });
  const tab = shown.show === 'RESOLVED' ? 'RESOLVED' : 'OPEN';
  const [reports, setReports] = useState(null); // { OPEN, RESOLVED }
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dialog, confirm] = useAdminConfirm();
  const canEdit = useCanEdit();
  const toast = useAdminToast();

  const load = useCallback(() => {
    setFailed(false);
    return Promise.all([getReviewReports('OPEN'), getReviewReports('RESOLVED')])
      .then(([OPEN, RESOLVED]) => setReports({ OPEN, RESOLVED }))
      .catch(() => setFailed(true));
  }, []);
  useEffect(() => { load(); }, [load]);

  useAdminBar({ openReports: reports?.OPEN.length });

  const decide = async (report, decision) => {
    const remove = decision === 'REMOVE';
    if (remove) {
      const sure = await confirm({
        icon: 'Trash2',
        danger: true,
        title: 'Remove this review?',
        text: [
          `It comes off ${report.company.name}’s profile and out of its rating, and you can’t put it back. Both sides get a notification with the reason: ${report.reasonLabel}.`,
          report.review.rewrittenAt
            ? 'The candidate already rewrote it once, so this is final: they can write a new review only a year from now.'
            : 'The candidate can rewrite it once.',
        ],
        confirmLabel: 'Remove review',
      });
      if (!sure) return;
    }
    setBusy(true);
    try {
      await resolveReviewReport(report.id, decision);
      toast(`${remove ? 'Removed' : 'Kept'} — both sides have been notified.`);
      // Both lists again: every other report of the same review was decided with it.
      await load();
    } catch (err) {
      toast.failed(errorText(err, 'Could not save — please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const items = reports?.[tab];
  return (
    <AdminPage>
      {dialog}
      <PageHead title="Reported reviews" sub="Companies can report a review only for breaking a rule. Remove it if it does; otherwise keep it." />
      <Tabs
        label="Report lists"
        tabs={[
          { id: 'OPEN', label: 'To decide', icon: 'Flag', count: reports?.OPEN.length, hot: true },
          { id: 'RESOLVED', label: 'Decided (last 50)', icon: 'CircleCheck', count: reports?.RESOLVED.length },
        ]}
        value={tab}
        onChange={(id) => show({ show: id })}
      />

      {failed ? <LoadFailed onRetry={load}>The reports couldn’t be loaded.</LoadFailed> : !items ? <PageLoading /> : (
        <>
          {!items.length && <section className="card"><Empty good icon="CircleCheck">{tab === 'OPEN' ? 'Nothing to decide — no open reports.' : 'No decided reports yet.'}</Empty></section>}
          <div className="posts">
            {items.map((r) => <ReportCard key={r.id} report={r} canEdit={canEdit} busy={busy} onDecide={decide} />)}
          </div>
        </>
      )}
    </AdminPage>
  );
};

export default AdminReviews;
