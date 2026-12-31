import { Link } from 'react-router';
import { cn } from 'utils/cn';
import RatingStars from '../my-ratings/components/RatingStars';
import styles from './styles/companyList.module.scss';

// Same thresholds as the company page: red at 60% and below, amber under 85%.
const wageTone = (pct) => (pct <= 60 ? 'red' : pct < 85 ? 'amber' : 'green');

const PinIcon = () => (
  <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z" />
    <circle cx="12" cy="11" r="2.2" />
  </svg>
);

const PeopleIcon = () => (
  <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3.5 19c0-3 2.5-5.2 5.5-5.2s5.5 2.2 5.5 5.2" />
    <path d="M16 5.2a3 3 0 0 1 0 5.6M17.5 13.9c1.9.6 3 2.4 3 5.1" />
  </svg>
);

const LockIcon = () => (
  <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
);

const ArrowIcon = () => (
  <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

/** One company on the list; the whole card is the link. `example`: a made-up one (the candidate landing), with no page to open. */
const CompanyCard = ({ c, example = false }) => {
  const Tag = example ? 'div' : Link;
  const hasSalary = typeof c.minWageRate === 'number';
  return (
    <Tag to={example ? undefined : `/company-details/${c.id}`} className={styles.card}>
      <div className={styles.cardBody}>
        <div className={styles.cardTop}>
          <span className={styles.logo} style={{ background: c.color }} aria-hidden="true">{c.initial}</span>
          <div className={styles.nameBox}>
            <h2 className={styles.name} title={c.name}>{c.name}</h2>
            {c.industry && <span className={styles.industry}>{c.industry}</span>}
          </div>
          {c.mine ? (
            <span className={cn(styles.chip, styles.mine)} title="Your employer can't see your profile">
              <LockIcon />Your employer
            </span>
          ) : c.hiring ? (
            <span className={cn(styles.chip, styles.hiring)}>
              <span className={styles.hiringDot} aria-hidden="true" />Hiring
            </span>
          ) : null}
        </div>

        {(c.location || c.sizeLabel) && (
          <div className={styles.meta}>
            {c.location && (
              <span className={styles.metaItem} title={c.location}><PinIcon /><span>{c.location}</span></span>
            )}
            {c.sizeLabel && (
              <span className={cn(styles.metaItem, styles.metaSize)}><PeopleIcon /><span>{c.sizeLabel} employees</span></span>
            )}
          </div>
        )}

        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Company rating</span>
            {c.rated ? (
              <span className={styles.ratingRow}>
                <span className={styles.statNum}>{c.rating.toFixed(1)}</span>
                <RatingStars value={c.rating} size={12} />
              </span>
            ) : (
              <span className={styles.statNone}>No ratings yet</span>
            )}
          </div>
          <div className={cn(styles.stat, styles.statSalary, hasSalary && styles[wageTone(c.minWageRate)])}>
            <span className={styles.statLabel}>Salary minimum honored</span>
            {hasSalary ? (
              <span className={styles.salaryRow}>
                <span className={styles.statNum}>{c.minWageRate}%</span>
                <span className={styles.bar} aria-hidden="true"><span style={{ width: `${c.minWageRate}%` }} /></span>
              </span>
            ) : (
              <span className={styles.statNone}>No data yet</span>
            )}
          </div>
        </div>
      </div>

      <span className={styles.view}>
        View company
        <span className={styles.arrow}><ArrowIcon /></span>
      </span>
    </Tag>
  );
};

export default CompanyCard;
