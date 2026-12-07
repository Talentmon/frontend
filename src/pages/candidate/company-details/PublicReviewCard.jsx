import Stars from './Stars';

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

const ThumbsUpIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 10v12M15 5.88 14 10h6.29a2 2 0 0 1 1.94 2.5l-2.34 9A2 2 0 0 1 18 23H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L13 2a3.13 3.13 0 0 1 3 3.88Z" /></svg>
);

const ThumbsDownIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 14V2M9 18.12 10 14H3.71a2 2 0 0 1-1.94-2.5l2.34-9A2 2 0 0 1 6 1h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L11 22a3.13 3.13 0 0 1-3-3.88Z" /></svg>
);

// One review on the public company page (profile and "See all reviews"): who
// wrote it (a candidate, or one the company hired), the stars they gave, the
// company's one reply and the candidate's one answer to it.
const PublicReviewCard = ({ review, companyName }) => (
  <div className="rev-card">
    <div className="rev-top">
      <div>
        <div className="rev-role">{review.role || 'Candidate'}</div>
        <div className="rev-dept">
          {review.hired && <span className="rev-hired">Hired</span>}
          {review.dept}
        </div>
      </div>
      <div className="rev-overall">
        <span className="rev-overall-num">{review.rating.toFixed(1)}</span>
        <span className="rev-stars" aria-label={`${review.rating} out of 5`}>
          <Stars rating={review.rating} />
        </span>
      </div>
    </div>

    <div className="rev-cats">
      {shownCats(review.cats).map((cat) => (
        <div key={cat.key} className="rev-cat">
          <span className="rev-cat-label">{cat.label}</span>
          <span className="rev-stars" aria-label={`${cat.label}: ${review.cats[cat.key]} out of 5`}>
            <Stars rating={review.cats[cat.key] ?? 0} />
          </span>
        </div>
      ))}
    </div>

    {review.text && <p className="rev-text">{review.text}</p>}

    <div className={`rev-wage ${review.minWageRespected ? 'ok' : 'bad'}`}>
      {review.minWageRespected ? '✓ Salary minimum from profile: honored' : '✗ Salary minimum from profile: not honored'}
    </div>

    <div className="rev-foot">
      <div className="rev-date">
        {review.date}
        {review.updated && ` · Updated ${review.updated}`}
      </div>
      {review.recommend === true && (
        <span className="rev-rec yes"><ThumbsUpIcon />Recommend</span>
      )}
      {review.recommend === false && (
        <span className="rev-rec no"><ThumbsDownIcon />Don&apos;t recommend</span>
      )}
    </div>

    {review.reply && (
      <div className="rev-reply">
        <div className="rev-reply-head">Reply from {companyName}<span>{review.reply.date}</span></div>
        <p>{review.reply.text}</p>
      </div>
    )}
    {review.rejoinder && (
      <div className="rev-reply own">
        <div className="rev-reply-head">The candidate’s answer<span>{review.rejoinder.date}</span></div>
        <p>{review.rejoinder.text}</p>
      </div>
    )}
  </div>
);

/**
 * The company's average per category (3 columns, 4 once anyone rated
 * benefits), in the same grey strip as a review card's categories.
 */
export const CategoryAverages = ({ ratings, benefitsCount }) => (
  <div className="rev-cats rev-cats-avg">
    {shownCats(ratings).map((cat) => (
      <div key={cat.key} className="rev-cat">
        <span className="rev-cat-label">
          {cat.label}
          {cat.optional && benefitsCount ? ` (${benefitsCount})` : ''}
        </span>
        <span className="rev-cat-num">{(ratings[cat.key] ?? 0).toFixed(1)}</span>
        <span className="rev-stars" aria-label={`${cat.label}: ${ratings[cat.key]} out of 5`}>
          <Stars rating={ratings[cat.key] ?? 0} />
        </span>
      </div>
    ))}
  </div>
);

export default PublicReviewCard;
