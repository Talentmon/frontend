import { cn } from 'utils/cn';
import { formatNumber } from 'utils/numbers';
import { plural } from '../utils';
import styles from '../styles/companyDetails.module.scss';

// A percentage as a ring with an icon in it, the number, the label and a
// small line under it: Recommend and Salary minimum honored, in the profile's
// numbers band (sizes scale with it), on "See all reviews" and (`fixed`) on
// the company's Reputation settings (the design's sizes).

const RING_R = 23;
const RING_C = 2 * Math.PI * RING_R;

// Same thresholds as the company list: red at 60% and below, gold under 85%.
export const wageTone = (pct) => (pct == null ? 'none' : pct <= 60 ? 'red' : pct < 85 ? 'gold' : 'green');

/** "3 of 4 candidates" under Recommend; nothing while an older backend sends no counts. */
export const recommendSub = (c) => {
  if (c.recommendRate == null) return 'No answers yet';
  if (c.recommendCount == null || c.recommendAnswered == null) return '';
  return `${formatNumber(c.recommendCount)} of ${plural(c.recommendAnswered, 'candidate', 'candidates')}`;
};

/** "3 of 4 reviews" under Salary minimum honored. */
export const salarySub = (c) => {
  if (c.minWageRate == null) return 'No reviews yet';
  if (c.minWageCount == null) return '';
  return `${formatNumber(c.minWageCount)} of ${plural(c.totalReviews, 'review', 'reviews')}`;
};

export const percent = (pct) => (pct == null ? '—' : `${pct}%`);

const RingStat = ({ pct, tone, icon, label, sub, fixed = false }) => (
  <div className={cn(styles.ringStat, styles[tone], fixed && styles.ringFixed)}>
    <span className={styles.ring} aria-hidden="true">
      <svg width="58" height="58" viewBox="0 0 58 58">
        <circle cx="29" cy="29" r={RING_R} className={styles.ringTrack} />
        {pct > 0 && (
          <circle
            cx="29"
            cy="29"
            r={RING_R}
            className={styles.ringBar}
            strokeDasharray={`${(pct / 100) * RING_C} ${RING_C}`}
            transform="rotate(-90 29 29)"
          />
        )}
      </svg>
      <span className={styles.ringIcon}>{icon}</span>
    </span>
    <div className={styles.statText}>
      <span className={styles.ringValue}>{percent(pct)}</span>
      <span className={styles.ringLabel}>{label}</span>
      {sub && <span className={styles.ringSub}>{sub}</span>}
    </div>
  </div>
);

export default RingStat;
