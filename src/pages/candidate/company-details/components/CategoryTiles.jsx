import { shownCats } from '../PublicReviewCard';
import { plural } from '../utils';
import styles from '../styles/companyDetails.module.scss';

// Reputation's "By category": one tile a category, its average and a bar
// (2026-12-13 "CandCompanyAbout3" design). "See all reviews" keeps the bars
// (CategoryBars).
const CategoryTiles = ({ company }) => {
  const rated = company.totalReviews > 0;
  const cats = shownCats(company.categoryRatings);
  return (
    <div className={styles.catTiles} style={{ '--cols': cats.length }}>
      {cats.map((cat) => {
        const value = company.categoryRatings[cat.key] ?? 0;
        return (
          <div key={cat.key} className={styles.catTile}>
            <div className={styles.catTileHead}>
              <span className={styles.catTileLabel}>
                {cat.label}
                {/* Benefits are optional: how many rated them, when not all did. */}
                {cat.optional && company.benefitsCount > 0 && company.benefitsCount < company.totalReviews && (
                  <span className={styles.catCount} title={`Rated in ${plural(company.benefitsCount, 'review', 'reviews')}`}>
                    {' '}({company.benefitsCount})
                  </span>
                )}
              </span>
              <span className={styles.catTileNum}>{rated ? value.toFixed(1) : '—'}</span>
            </div>
            <span className={styles.catTileBar} aria-hidden="true">
              <span style={{ width: `${rated ? (value / 5) * 100 : 0}%` }} />
            </span>
          </div>
        );
      })}
    </div>
  );
};

export default CategoryTiles;
