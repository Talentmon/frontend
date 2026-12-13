import { cn } from 'utils/cn';
import RatingStars from '../../my-ratings/components/RatingStars';
import { plural } from '../utils';
import styles from '../styles/companyDetails.module.scss';

// The gold box with the company's average: in the page header, and a little
// smaller (`small`) on "See all reviews".
const RatingBox = ({ company, small = false }) => {
  const rated = company.totalReviews > 0;
  return (
    <div className={cn(styles.ratingBox, small && styles.ratingBoxSmall)}>
      <span className={styles.ratingNum}>{rated ? company.rating.toFixed(1) : '—'}</span>
      <div className={styles.ratingSide}>
        <RatingStars value={company.rating} size={small ? 15 : 16} />
        <span className={styles.ratingText}>
          Company rating · <strong>{rated ? plural(company.totalReviews, 'review', 'reviews') : 'No reviews yet'}</strong>
        </span>
      </div>
    </div>
  );
};

export default RatingBox;
