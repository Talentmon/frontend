import { shownCats } from '../PublicReviewCard';
import { plural } from '../utils';
import styles from '../styles/companyDetails.module.scss';

// The category averages as bars, at the top of "See all reviews" (small, by
// its wrapper's class). Reputation on the profile shows them as tiles (CategoryTiles).
const CategoryBars = ({ company }) => {
  const rated = company.totalReviews > 0;
  return shownCats(company.categoryRatings).map((cat) => {
    const value = company.categoryRatings[cat.key] ?? 0;
    return (
      <div key={cat.key} className={styles.catRow}>
        <span className={styles.catLabel}>
          {cat.label}
          {/* Benefits are optional: how many rated them, when not all did. */}
          {cat.optional && company.benefitsCount > 0 && company.benefitsCount < company.totalReviews && (
            <span className={styles.catCount} title={`Rated in ${plural(company.benefitsCount, 'review', 'reviews')}`}>
              {' '}({company.benefitsCount})
            </span>
          )}
        </span>
        <span className={styles.catBar} aria-hidden="true">
          <span style={{ width: `${rated ? (value / 5) * 100 : 0}%` }} />
        </span>
        <span className={styles.catNum}>{rated ? value.toFixed(1) : '—'}</span>
      </div>
    );
  });
};

export default CategoryBars;
