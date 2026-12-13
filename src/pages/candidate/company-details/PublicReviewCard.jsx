import { useState } from 'react';
import { cn } from 'utils/cn';
import RatingStars from '../my-ratings/components/RatingStars';
import {
  PersonIcon,
  BuildingIcon,
  CalendarIcon,
  ThumbUpIcon,
  ThumbDownIcon,
  CommentIcon,
  ChevronIcon,
  HonoredIcon,
  NotHonoredIcon,
} from './components/icons';
import styles from './styles/companyDetails.module.scss';

// The review categories (backend review-rules.ts); benefits are optional and
// shown only when rated, so a card has 3 or 4 columns.
export const REVIEW_CATS = [
  { key: 'process', label: 'Hiring process' },
  { key: 'comms', label: 'Communication' },
  { key: 'culture', label: 'Work culture' },
  { key: 'benefits', label: 'Benefits', optional: true },
];

/** The categories to show: benefits only when rated (by this review, or by anyone for averages). */
export const shownCats = (cats) => REVIEW_CATS.filter((c) => !c.optional || cats?.[c.key]);

// One review on the public company page (profile and "See all reviews"), per
// the 2026-12-13 design: who wrote it (anonymous, or one the company hired),
// the stars they gave, the salary line, and under "Show comments" the
// company's one reply and the candidate's one answer to it.
const PublicReviewCard = ({ review, companyName }) => {
  const [open, setOpen] = useState(false);
  const cats = shownCats(review.cats);
  const comments = (review.reply ? 1 : 0) + (review.rejoinder ? 1 : 0);
  const sub = [review.dept, 'Anonymous candidate'].filter(Boolean).join(' · ');

  return (
    <article className={styles.rv}>
      <header className={styles.rvHead}>
        <div className={styles.rvWho}>
          <span className={styles.rvAvatar} aria-hidden="true"><PersonIcon /></span>
          <div className={styles.rvWhoText}>
            <div className={styles.rvRoleRow}>
              <h3 className={styles.rvRole}>{review.role || 'Candidate'}</h3>
              {review.hired && <span className={styles.rvHired}>Hired</span>}
            </div>
            <span className={styles.rvSub}>{sub}</span>
          </div>
        </div>
        <div className={styles.rvScore}>
          <span className={styles.rvScoreNum}>{review.rating.toFixed(1)}</span>
          <RatingStars value={review.rating} size={13} />
        </div>
      </header>

      <div className={styles.rvCats} style={{ '--cols': cats.length }}>
        {cats.map((cat) => (
          <div key={cat.key} className={styles.rvCat}>
            <span className={styles.rvCatLabel}>{cat.label}</span>
            <RatingStars value={review.cats[cat.key] ?? 0} size={12} />
          </div>
        ))}
      </div>

      {review.text && <p className={styles.rvText}>{review.text}</p>}

      <div className={styles.rvRow}>
        <span className={cn(styles.rvWage, !review.minWageRespected && styles.rvWageBad)}>
          {review.minWageRespected ? <HonoredIcon /> : <NotHonoredIcon />}
          {review.minWageRespected ? 'Salary minimum honored' : 'Salary minimum not honored'}
        </span>
        {comments > 0 && (
          <button type="button" className={styles.rvToggle} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <CommentIcon />
            {open ? 'Hide comments' : 'Show comments'}
            <span className={styles.rvToggleCount}>{comments}</span>
            <span className={cn(styles.rvChevron, open && styles.rvChevronOpen)}><ChevronIcon /></span>
          </button>
        )}
      </div>

      {/* Always rendered, so it can slide open and shut (as on My ratings);
          inert while shut. data-grows: useEvenRows leaves it out of the row's
          height, so the card beside this one doesn't grow with it. */}
      {comments > 0 && (
        <div className={cn(styles.rvThreadWrap, open && styles.rvThreadWrapOpen)} inert={!open} data-grows="">
          <div className={styles.rvThreadInner}>
            <div className={styles.rvThread}>
              {review.reply && (
                <div className={styles.rvReply}>
                  <div className={styles.rvReplyHead}>
                    <span className={styles.rvReplyWho}><BuildingIcon size={14} width={2} />Reply from {companyName}</span>
                    <span className={styles.rvReplyDate}>{review.reply.date}</span>
                  </div>
                  <p className={styles.rvReplyText}>{review.reply.text}</p>
                </div>
              )}
              {review.rejoinder && (
                <div className={cn(styles.rvReply, styles.rvAnswer)}>
                  <div className={styles.rvReplyHead}>
                    <span className={styles.rvReplyWho}><PersonIcon size={14} width={2} />Candidate’s answer</span>
                    <span className={styles.rvReplyDate}>{review.rejoinder.date}</span>
                  </div>
                  <p className={styles.rvReplyText}>{review.rejoinder.text}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <footer className={styles.rvFoot}>
        <span className={styles.rvDate}>
          <CalendarIcon size={13} width={2} />
          {review.date}
          {review.updated && ` · Updated ${review.updated}`}
        </span>
        {review.recommend === true && (
          <span className={styles.rvRec}><ThumbUpIcon size={13} />Recommend</span>
        )}
        {review.recommend === false && (
          <span className={cn(styles.rvRec, styles.rvRecNo)}><ThumbDownIcon />Don’t recommend</span>
        )}
      </footer>
    </article>
  );
};

export default PublicReviewCard;
