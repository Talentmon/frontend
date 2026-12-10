import { useId } from 'react';
import styles from '../styles/myRatings.module.scss';

// The page's stars, per the 2026-12-09 "My ratings" design: rounded to the
// nearest half, a half star is the gold one clipped to its left side. The
// rating modal keeps its own (StarInput, Stars).
const PATH = 'M12 2.8l2.75 5.6 6.15.9-4.45 4.35 1.05 6.12L12 16.87l-5.5 2.9 1.05-6.12L3.1 9.3l6.15-.9z';

/** "3.6", "4" — the number as the stars' name says it. */
const spoken = (value) => String(Math.round(value * 10) / 10);

const RatingStars = ({ value = 0, size = 15 }) => {
  const clipId = `half${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const halves = Math.round(value * 2);
  return (
    <span className={styles.rStars} role="img" aria-label={`${spoken(value)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const full = halves >= n * 2;
        const half = !full && halves === n * 2 - 1;
        return (
          <svg key={n} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
            {half && (
              <defs>
                <clipPath id={clipId}>
                  <rect x="0" y="0" width="12" height="24" />
                </clipPath>
              </defs>
            )}
            <path d={PATH} className={full ? styles.rStarOn : styles.rStarOff} />
            {half && <path d={PATH} className={styles.rStarOn} clipPath={`url(#${clipId})`} />}
          </svg>
        );
      })}
    </span>
  );
};

/** One small gold star, for the company average chip. */
export const StarDot = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATH} className={styles.rStarOn} />
  </svg>
);

/** The solid star in the text colour, on the gold "Rate company" button. */
export const StarSolid = ({ size = 17 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATH} fill="currentColor" />
  </svg>
);

/** A white star with a gold rim: the five still to give on a "To rate" card. */
export const StarEmpty = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATH} className={styles.rStarEmpty} />
  </svg>
);

export default RatingStars;
