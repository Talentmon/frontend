import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import LiveList from 'components/ui/LiveList';
import { count, errorText, getAllReviews, getReviewReports, resolveReviewReport, shortDate } from '../adminApi';
import { useAdminConfirm } from '../components/AdminDialog';
import { useAdminBar } from '../components/AdminLayout';
import { useAdminToast } from '../components/AdminToast';
import HeadCard from '../components/HeadCard';
import {
  AdminPage,
  Avatar,
  Badge,
  Empty,
  FilterBar,
  IconTile,
  LoadFailed,
  MoreFoot,
  Note,
  PageLoading,
  SearchField,
  Stars,
} from '../components/PageParts';
import { useAddress, useTypedSearch } from '../listAddress';
import useCanEdit from '../useCanEdit';
import RemoveTextDialog from './RemoveTextDialog';
import { afterRemoval, TEXT, textOf } from './texts';
import './reviews.scss';

// Admin → Reviews: reports of texts that break the rules (insults, discrimination, personal data, spam, off the
// subject), and every review there is. A company reports a review or a candidate's answer, a candidate the company's
// reply. Removing takes the text off the company's profile; whoever wrote it sees why and can write it once more. The
// second removal is final. An admin can remove a text nobody reported, too.

const DECIDED = { REMOVED: { label: 'Removed' }, KEPT: { label: 'Kept', tone: 'green' } };

const AspectRating = ({ label, value }) => (
  <div>
    <span className="muted">{label}</span>
    {value && <Stars value={value} small />}
    <b>{value ? `${value}/5` : 'not rated'}</b>
  </div>
);

const Verdict = ({ yes, icon, children }) => <Badge tone={yes ? 'green' : 'red'}><Icon name={icon} size={15} aria-hidden="true" />{children}</Badge>;

const RemoveButton = ({ what, onClick }) => (
  <button type="button" className="btn compact" aria-label={`Remove the ${TEXT[what].name}`} onClick={onClick}><Icon name="Trash2" size={15} />Remove</button>
);

/** `onRemove` puts a Remove button on it; `marked`: the text a report is about. */
const Reply = ({ reply, marked, onRemove }) => {
  const byCompany = reply.author === 'COMPANY';
  return (
    <div className={`reply${byCompany ? '' : ' candidate'}${marked ? ' marked' : ''}`}>
      <div className="item-line">
        <b>{byCompany ? 'Company’s reply' : 'Candidate’s answer'}{reply.rewritten && <span className="muted"> · written again after a removal</span>}</b>
        <span className="muted small">{shortDate(reply.createdAt)}</span>
      </div>
      <p className="typed">{reply.text}</p>
      {onRemove && <div className="reply-foot"><RemoveButton what={textOf(reply)} onClick={() => onRemove(reply)} /></div>}
    </div>
  );
};

/** The review as the candidate wrote it, with what the two sides said under it. `replyId`: the reply reported, not the review. */
const Review = ({ review, replyId, onRemove }) => (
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
      {onRemove && <span className="review-remove"><RemoveButton what="REVIEW" onClick={() => onRemove(null)} /></span>}
    </div>
    {review.replies.map((r) => <Reply key={r.id} reply={r} marked={r.id === replyId} onRemove={onRemove} />)}
  </div>
);

/** Whether the text a report is about was already written again after a removal: removing it is final then. */
const isSecond = ({ review, replyId }) => (replyId ? !!review.replies.find((r) => r.id === replyId)?.rewritten : !!review.rewrittenAt);

/** `busy`: a decision is being saved, on this card or another one; `saving`: this one's. */
const ReportCard = ({ report, canEdit, busy, saving, onDecide }) => {
  const { company, review, target } = report;
  const open = report.status === 'OPEN';
  const decision = DECIDED[report.status];
  const { name } = TEXT[target];
  const said = report.byAdmin
    ? `${report.admin || 'A former admin'} removed the ${name} without a report`
    : `${target === 'REPLY' ? 'The candidate reported its reply' : `reported a ${name}`} on ${shortDate(report.createdAt)}`;
  return (
    <section className="card post">
      <div className="post-head">
        <Avatar id={company.id} name={company.name} size="m" />
        <div>
          <Link className="name-link" to={`/admin/companies/${company.id}`}>{company.name}</Link>
          <span className="sub">{said}</span>
        </div>
        <span className="badges"><Badge tone="red">{report.reasonLabel}</Badge>{decision && <Badge dot tone={decision.tone}>{decision.label}</Badge>}</span>
      </div>

      <div className="report">
        {!report.byAdmin && <p className="typed"><b>{target === 'REPLY' ? 'Candidate’s' : 'Company’s'} note:</b> {report.details || '—'}</p>}
        {open && isSecond(report) && (
          <Note tone="red">
            {target === 'REVIEW'
              ? `Rewritten on ${shortDate(review.rewrittenAt)} after an earlier removal. Removing it again is final: the candidate can write a new review only a year later.`
              : `Written again after an earlier removal. Removing it again is final: no new ${target === 'REPLY' ? 'reply' : 'answer'} until the candidate updates the review.`}
          </Note>
        )}
        <Review review={review} replyId={report.replyId} />
      </div>

      {open && canEdit && (
        <div className="card-foot">
          <span className="judge muted small">Judge the text against the rules only — not who is right. Both sides get a notification.</span>
          <div className="actions">
            <button type="button" className="btn danger" disabled={busy} onClick={() => onDecide(report, 'REMOVE')}><Icon name="Trash2" size={17} />{saving === 'REMOVE' ? 'Removing…' : `Remove ${TEXT[target].short}`}</button>
            <button type="button" className="btn primary" disabled={busy} onClick={() => onDecide(report, 'KEEP')}><Icon name="Check" size={17} />{saving === 'KEEP' ? 'Saving…' : `Keep ${TEXT[target].short}`}</button>
          </div>
        </div>
      )}
      {decision && <div className="card-foot muted">{decision.label} on {shortDate(report.resolvedAt)}</div>}
    </section>
  );
};

/** Every review on the companies' profiles, or on one company's (`company` in the address): asked for while their tab is `open`. */
const useAllReviews = (open, { q, company: companyId }) => {
  const [list, setList] = useState(null); // the answer, with what was asked for
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  const toast = useAdminToast();
  const asked = `${companyId}|${q}`;
  const latest = useRef(asked); // an answer to an earlier search is left aside

  const load = useCallback(() => {
    latest.current = asked;
    const current = () => latest.current === asked;
    setFailed(false);
    return getAllReviews({ companyId, search: q, page: 1 })
      .then((data) => current() && setList({ asked, ...data }))
      .catch(() => current() && setFailed(true));
  }, [companyId, q, asked]);
  useEffect(() => {
    if (open) load();
    else setList(null);
  }, [open, load]);

  const more = () => {
    setLoading(true);
    getAllReviews({ companyId, search: q, page: list.page + 1 })
      .then((next) => latest.current === asked && setList((prev) => ({ ...prev, ...next, items: [...prev.items, ...next.items.filter((n) => !prev.items.some((p) => p.review.id === n.review.id))] })))
      .catch(() => toast.failed('Could not load more reviews — please try again.'))
      .finally(() => setLoading(false));
  };

  return { list, stale: list?.asked !== asked, failed, load, loading, more };
};

/** `reviews` from useAllReviews. */
const AllReviews = ({ reviews: { list, stale, load, loading, more }, shown, show, canEdit }) => {
  const { q, company: companyId } = shown;
  const [removing, setRemoving] = useState(null); // { company, review, reply }
  const [typed, setTyped] = useTypedSearch(q, (next) => show({ q: next }));
  const toast = useAdminToast();

  const removed = (what) => {
    setRemoving(null);
    toast(`The ${TEXT[what].name} is removed, and ${TEXT[what].writer} has been told.`);
    load();
  };

  return (
    <>
      <FilterBar>
        <SearchField label="Search company or text…" value={typed} onChange={(e) => setTyped(e.target.value)} />
        {companyId && (
          <button type="button" className="btn compact" onClick={() => show({ company: '' })}>Only {list.company?.name || 'one company'}<Icon name="X" size={15} aria-label="show every company" /></button>
        )}
      </FilterBar>
      <div className="showing"><span>{count(list.total, 'review')} on companies’ profiles</span></div>
      {!list.items.length && <section className="card"><Empty icon="Star">{q || companyId ? 'No such reviews.' : 'Nobody has reviewed a company yet.'}</Empty></section>}
      <LiveList className={`posts fading${stale ? ' refetching' : ''}`} aria-busy={stale}>
        {list.items.map(({ company, review }) => (
          <section key={review.id} className="card post">
            <div className="post-head">
              <Avatar id={company.id} name={company.name} size="m" />
              <div>
                <Link className="name-link" to={`/admin/companies/${company.id}`}>{company.name}</Link>
                {company.deletedAt && <span className="sub">Deleted company</span>}
              </div>
            </div>
            <div className="report"><Review review={review} onRemove={canEdit && ((reply) => setRemoving({ company, review, reply }))} /></div>
          </section>
        ))}
      </LiveList>
      <MoreFoot shown={list.items.length} total={list.total} loading={loading} onMore={more} />
      {removing && <RemoveTextDialog {...removing} onClose={() => setRemoving(null)} onDone={removed} />}
    </>
  );
};

const AdminReviews = () => {
  const [shown, show] = useAddress({ show: 'OPEN', q: '', company: '' });
  const tab = ['RESOLVED', 'ALL'].includes(shown.show) ? shown.show : 'OPEN';
  const all = useAllReviews(tab === 'ALL', shown);
  const [reports, setReports] = useState(null); // { OPEN, RESOLVED }
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(null); // { id, decision } being saved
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
      const { short } = TEXT[report.target];
      const sure = await confirm({
        icon: 'Trash2',
        danger: true,
        title: `Remove this ${short}?`,
        text: [
          `It comes off ${report.company.name}’s profile${report.target === 'REVIEW' ? ' and out of its rating' : ''}, and you can’t put it back. Both sides get a notification with the reason: ${report.reasonLabel}.`,
          afterRemoval(report.target, isSecond(report), report.review),
        ],
        confirmLabel: `Remove ${short}`,
      });
      if (!sure) return;
    }
    setBusy({ id: report.id, decision });
    try {
      await resolveReviewReport(report.id, decision);
      toast(`${remove ? 'Removed' : 'Kept'} — both sides have been notified.`);
      // Both lists again: every other report of the same text was decided with it.
      await load();
    } catch (err) {
      toast.failed(errorText(err, 'Could not save — please try again.'));
    } finally {
      setBusy(null);
    }
  };

  const items = reports?.[tab];
  return (
    <AdminPage>
      {dialog}
      <HeadCard
        icon="Star"
        title="Reviews"
        sub="A review, a company’s reply or a candidate’s answer can be reported only for breaking a rule. Remove it if it does; otherwise keep it."
        label="Review lists"
        tabs={[
          { id: 'OPEN', label: 'To decide', icon: 'Flag', count: reports?.OPEN.length, hot: true },
          { id: 'RESOLVED', label: 'Decided (last 50)', icon: 'CircleCheck', count: reports?.RESOLVED.length },
          { id: 'ALL', label: 'All reviews', icon: 'Star', sub: 'On companies’ profiles' },
        ]}
        of={['report']}
        failed={failed}
        value={tab}
        onChange={(id) => show({ show: id, q: '', company: '' })}
      />

      <ContentSwap id={(tab === 'ALL' ? all.failed : failed) ? 'failed' : `${tab}|${!items?.length}`} className="lists" fallback={<PageLoading kind="posts" />}>
        {tab === 'ALL' ? (
          all.failed ? <LoadFailed onRetry={all.load}>The reviews couldn’t be loaded.</LoadFailed> : all.list && <AllReviews reviews={all} shown={shown} show={show} canEdit={canEdit} />
        ) : failed ? <LoadFailed onRetry={load}>The reports couldn’t be loaded.</LoadFailed> : items && (
          <>
            {!items.length && <section className="card"><Empty good icon="CircleCheck">{tab === 'OPEN' ? 'Nothing to decide — no open reports.' : 'No decided reports yet.'}</Empty></section>}
            <LiveList className="posts">
              {items.map((r) => <ReportCard key={r.id} report={r} canEdit={canEdit} busy={!!busy} saving={busy?.id === r.id && busy.decision} onDecide={decide} />)}
            </LiveList>
          </>
        )}
      </ContentSwap>
    </AdminPage>
  );
};

export default AdminReviews;
