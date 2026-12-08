import { useState } from 'react';
import Icon from 'components/AppIcon';
import SectionHead from './SectionHead';
import { shownCats } from '../../../candidate/company-details/PublicReviewCard';
import Stars from '../../../candidate/company-details/Stars';
import ReviewCard from './ReviewCard';
import './previewStars.css';
import styles from '../styles/company.module.scss';

// Newest ratings shown before "Show all ratings".
const PREVIEW_COUNT = 2;

const pct = (value) => (value == null ? '—' : `${value}%`);

const ReputationManagementTab = ({ reputationData, companyName, onChange }) => {
  const [showAll, setShowAll] = useState(false);
  const reviews = reputationData?.reviews || [];
  const total = reputationData?.totalReviews || 0;

  // Average per category: 3 tiles, 4 once a review rates benefits (they are optional).
  const CAT_ICONS = { process: 'ListChecks', comms: 'MessagesSquare', culture: 'Users', benefits: 'Gift' };
  const ratings = reputationData?.categoryRatings || {};
  const catStats = total
    ? shownCats(ratings).map((cat) => ({
        key: cat.key,
        icon: CAT_ICONS[cat.key],
        value: (ratings[cat.key] ?? 0).toFixed(1),
        label: cat.optional ? `${cat.label} · ${reputationData.benefitsCount} of ${total} rated` : cat.label,
      }))
    : [];

  return (
    <div className={styles.stack}>
      {/* Overall Rating */}
      <div className={styles.card}>
        <SectionHead icon="Star" title="Overall reputation" subtitle="How candidates rate working with you" />

        <div className={styles.repTop}>
          <div className={styles.repScore}>
            <div className={styles.repBig}>{(reputationData?.overallRating ?? 0).toFixed(1)}</div>
            {/* Same stars as the ratings below (and the public page): exact fill, e.g. 3.8 = 3 full + 80%. */}
            <div className={styles.repStars}>
              <span className="ppStars" aria-label={`${(reputationData?.overallRating ?? 0).toFixed(1)} out of 5`}>
                <Stars rating={reputationData?.overallRating ?? 0} />
              </span>
            </div>
            <p className={styles.repBased}>Based on {total} {total === 1 ? 'rating' : 'ratings'}</p>
          </div>

          <div className={styles.repBreak}>
            {[5, 4, 3, 2, 1]?.map(star => {
              const count = reputationData?.ratingBreakdown?.[star] || 0;
              const percentage = total ? (count / total) * 100 : 0;

              return (
                <div key={star} className={styles.repRow}>
                  <span className={styles.repRowLab}><span className={styles.repRowDigit}>{star}</span><Icon name="Star" size={11} /></span>
                  <span className={styles.repBar}><i style={{ width: `${percentage}%` }} /></span>
                  <span className={styles.repNum}>{count}</span>
                </div>
              );
            })}
          </div>

          <div className={styles.repRight}>
            <div className={styles.repPct}>{pct(reputationData?.recommendationRate)}</div>
            <p className={styles.repPl}>Recommend the company</p>
            <div className={styles.repPct}>{pct(reputationData?.minWageRate)}</div>
            <p className={styles.repPl}>Salary minimum honored</p>
          </div>
        </div>

        {catStats.length > 0 && (
        <div className={`${styles.repStats} ${styles.repKinds}`}>
          {catStats.map((s) => (
            <div key={s.key} className={styles.rstat}>
              <div className={styles.ri}><Icon name={s.icon} size={17} /></div>
              <div className={styles.rn}>{s.value}</div>
              <div className={styles.rl}>{s.label}</div>
            </div>
          ))}
        </div>
        )}
      </div>

      {/* Recent Reviews */}
      <div className={styles.card}>
        <SectionHead
          icon="MessageSquareQuote"
          title="Recent ratings"
          subtitle="Reply once to each one — signed as your company, final once published"
          aside={reviews.length > PREVIEW_COUNT && (
            <button type="button" className={styles.linkBtn} onClick={() => setShowAll((v) => !v)}>
              {showAll ? 'Show fewer' : `Show all ratings (${reviews.length})`}
            </button>
          )}
        />

        {reviews.length === 0 && (
          <p style={{ color: '#8693A0', fontSize: '.9rem', padding: '18px 0' }}>No ratings yet.</p>
        )}
        {reviews.length > 0 && (
          <div className={`${styles.dRevGrid} ${styles.dRevGridTight}`}>
            {(showAll ? reviews : reviews.slice(0, PREVIEW_COUNT)).map((review) => (
              <ReviewCard key={review.id} review={review} companyName={companyName} onChange={onChange} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ReputationManagementTab;
