import { cn } from 'utils/cn';
import { shownCats } from '../PublicReviewCard';
import { plural } from '../utils';
import styles from '../styles/companyDetails.module.scss';

// The category averages (2026-12-13 designs): the name and the number over a
// thin bar. Two a row at the top of "See all reviews"; one row beside the
// average on the profile's Reputation tab (`className` = styles.repCats).
const CategoryBars = ({ company, className }) => {
  const rated = company.totalReviews > 0;
  const cats = shownCats(company.categoryRatings);
  return (
    <div className={cn(styles.allCats, className)} style={{ '--cols': cats.length }}>
      {cats.map((cat) => {
        const value = company.categoryRatings[cat.key] ?? 0;
        return (
          <div key={cat.key} className={styles.allCat}>
            <div className={styles.allCatHead}>
              <span className={styles.allCatLabel}>
                {cat.label}
                {/* Benefits are optional: how many rated them, when not all did. */}
                {cat.optional && company.benefitsCount > 0 && company.benefitsCount < company.totalReviews && (
                  <span className={styles.catCount} title={`Rated in ${plural(company.benefitsCount, 'review', 'reviews')}`}>
                    {' '}({company.benefitsCount})
                  </span>
                )}
              </span>
              <strong className={styles.allCatNum}>{rated ? value.toFixed(1) : '—'}</strong>
            </div>
            <span className={styles.allCatBar} aria-hidden="true">
              <span style={{ width: `${rated ? (value / 5) * 100 : 0}%` }} />
            </span>
          </div>
        );
      })}
    </div>
  );
};

export default CategoryBars;
