import { useState } from 'react';
import Unfold from 'components/ui/Unfold';
import { cn } from 'utils/cn';
import SectionHead from './SectionHead';
import ReviewCard from './ReviewCard';
import { shownCats } from '../../../candidate/company-details/PublicReviewCard';
import RatingStars from '../../../candidate/my-ratings/components/RatingStars';
import RingStat, { recommendSub, salarySub, wageTone } from '../../../candidate/company-details/components/RingStat';
import {
  ChevronIcon,
  CommentIcon,
  DollarIcon,
  GiftIcon,
  ListCheckIcon,
  PeopleIcon,
  ThumbUpIcon,
} from '../../../candidate/company-details/components/icons';
import { plural } from '../../../candidate/company-details/utils';
import { formatNumber } from 'utils/numbers';
import styles from '../styles/company.module.scss';

// Settings → Reputation, per the 2026-12-14 "CompanyReputation" design: the
// overall card (average, the 5…1 split, Recommend and Salary minimum rings,
// the category averages) and the ratings, one a row, each with Reply / Report.

// Newest ratings shown before "Show all ratings".
const PREVIEW_COUNT = 2;

const CAT_ICONS = {
  process: <ListCheckIcon />,
  comms: <CommentIcon />,
  culture: <PeopleIcon size={15} />,
  benefits: <GiftIcon />,
};

const STAR_PATH = 'M12 2.8l2.75 5.6 6.15.9-4.45 4.35 1.05 6.12L12 16.87l-5.5 2.9 1.05-6.12L3.1 9.3l6.15-.9z';

/** The small star after a row's number: gold, grey on a row nobody gave. */
const RowStar = ({ on }) => (
  <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" className={on ? styles.repRowStarOn : styles.repRowStarOff}>
    <path d={STAR_PATH} />
  </svg>
);

const ReputationManagementTab = ({ reputationData, companyName, onChange }) => {
  const [showAll, setShowAll] = useState(false);
  const reviews = reputationData?.reviews || [];
  const total = reputationData?.totalReviews || 0;
  const rated = total > 0;
  const average = reputationData?.overallRating ?? 0;

  // The rings read the public page's field names.
  const rates = {
    totalReviews: total,
    recommendRate: reputationData?.recommendationRate ?? null,
    recommendCount: reputationData?.recommendCount ?? null,
    recommendAnswered: reputationData?.recommendAnswered ?? null,
    minWageRate: reputationData?.minWageRate ?? null,
    minWageCount: reputationData?.minWageCount ?? null,
  };

  // Benefits are optional: their tile only once a review rates them.
  const ratings = reputationData?.categoryRatings || {};
  const cats = shownCats(ratings);
  const shown = showAll ? reviews : reviews.slice(0, PREVIEW_COUNT);

  return (
    <div className={styles.stack}>
      <section className={styles.card}>
        <SectionHead icon="Star" title="Overall reputation" subtitle="How candidates rate working with you" />

        <div className={styles.repBody}>
          <div className={styles.repTop}>
            <div className={styles.repAvg}>
              <span className={styles.repAvgNum}>{rated ? average.toFixed(1) : '—'}</span>
              <RatingStars value={average} size={18} />
              <span className={styles.repAvgText}>
                {rated ? <>Based on <strong>{plural(total, 'rating', 'ratings')}</strong></> : 'No ratings yet'}
              </span>
            </div>

            <div className={styles.repSplit}>
              {[5, 4, 3, 2, 1].map((star) => {
                const count = reputationData?.ratingBreakdown?.[star] || 0;
                return (
                  <div key={star} className={styles.repRow}>
                    <span className={styles.repRowLabel}>{star}<RowStar on={count > 0} /></span>
                    <span className={styles.repRowBar} aria-hidden="true">
                      <span style={{ width: `${rated ? (count / total) * 100 : 0}%` }} />
                    </span>
                    <span className={cn(styles.repRowNum, count === 0 && styles.repRowNumZero)}>{formatNumber(count)}</span>
                  </div>
                );
              })}
            </div>

            <span className={styles.repLine} aria-hidden="true" />

            <div className={styles.repRings}>
              <RingStat
                fixed
                pct={rates.recommendRate}
                tone={rates.recommendRate == null ? 'none' : 'gold'}
                icon={<ThumbUpIcon />}
                label="Recommend the company"
                sub={recommendSub(rates)}
              />
              <RingStat
                fixed
                pct={rates.minWageRate}
                tone={wageTone(rates.minWageRate)}
                icon={<DollarIcon />}
                label="Salary minimum honored"
                sub={salarySub(rates)}
              />
            </div>
          </div>

          <div className={styles.repCats} style={{ '--cols': cats.length === 4 ? 2 : cats.length }}>
            {cats.map((cat) => {
              const value = ratings[cat.key] ?? 0;
              return (
                <div key={cat.key} className={styles.repCat}>
                  <div className={styles.repCatHead}>
                    <span className={styles.repCatName}>
                      <span className={styles.repCatIcon} aria-hidden="true">{CAT_ICONS[cat.key]}</span>
                      <span className={styles.repCatText}>
                        {cat.label}
                        {cat.optional && (
                          <span className={styles.repCatSub}>{formatNumber(reputationData.benefitsCount)} of {formatNumber(total)} rated</span>
                        )}
                      </span>
                    </span>
                    <span className={styles.repCatNum}>{rated ? value.toFixed(1) : '—'}</span>
                  </div>
                  <span className={styles.repCatBar} aria-hidden="true">
                    <span style={{ width: `${rated ? (value / 5) * 100 : 0}%` }} />
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className={styles.card}>
        <SectionHead
          icon="MessageSquareQuote"
          title="Ratings"
          subtitle={`Candidates rate you after your hiring process with them. You can reply once to each rating, publicly, as ${companyName || 'your company'}.`}
          aside={reviews.length > PREVIEW_COUNT && (
            <button type="button" className={styles.repToggle} aria-expanded={showAll} onClick={() => setShowAll((v) => !v)}>
              {showAll ? 'Show fewer' : `Show all ratings (${formatNumber(reviews.length)})`}
              <span className={cn(styles.repToggleChevron, showAll && styles.repToggleChevronUp)}><ChevronIcon size={14} /></span>
            </button>
          )}
        />

        {reviews.length === 0 ? (
          <div className={styles.repEmpty}>
            <span className={styles.repEmptyTitle}>No ratings yet</span>
            <span className={styles.repEmptyText}>Ratings come from candidates you have unlocked.</span>
          </div>
        ) : (
          <Unfold when={showAll} className={styles.repList}>
            {shown.map((review) => (
              <ReviewCard key={review.id} review={review} companyName={companyName} onChange={onChange} />
            ))}
          </Unfold>
        )}
      </section>
    </div>
  );
};

export default ReputationManagementTab;
