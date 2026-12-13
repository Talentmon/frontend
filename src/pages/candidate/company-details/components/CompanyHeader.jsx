import { cn } from 'utils/cn';
import RatingStars from '../../my-ratings/components/RatingStars';
import { plural } from '../utils';
import { BuildingIcon, PinIcon, PeopleIcon, ClockIcon, LockIcon } from './icons';
import styles from '../styles/companyDetails.module.scss';

// The top of the company card: logo, name, Hiring (or "Your employer"),
// industry · city · size, work mode + flexible hours, and the rating box.
const CompanyHeader = ({ company }) => {
  const meta = [
    company.industry && { key: 'industry', icon: <BuildingIcon />, text: company.industry },
    company.location && { key: 'city', icon: <PinIcon />, text: company.location },
    company.employeesRange && { key: 'size', icon: <PeopleIcon />, text: `${company.employeesRange} employees` },
  ].filter(Boolean);
  const rated = company.totalReviews > 0;

  return (
    <div className={styles.head}>
      <div className={styles.identity}>
        <span className={styles.logo} style={{ background: company.color }} aria-hidden="true">{company.initial}</span>
        <div className={styles.nameBox}>
          <div className={styles.nameRow}>
            <h1 className={styles.name}>{company.name}</h1>
            {company.mine ? (
              <span className={cn(styles.chip, styles.mine)} title="Your employer can't see your profile">
                <LockIcon />Your employer
              </span>
            ) : company.hiring ? (
              <span className={cn(styles.chip, styles.hiring)}>
                <span className={styles.hiringDot} aria-hidden="true" />Hiring
              </span>
            ) : null}
          </div>
          {meta.length > 0 && (
            <div className={styles.meta}>
              {meta.map((m, i) => (
                <span key={m.key} className={styles.metaGroup}>
                  {i > 0 && <span className={styles.metaDot} aria-hidden="true" />}
                  <span className={styles.metaItem}>{m.icon}{m.text}</span>
                </span>
              ))}
            </div>
          )}
          {(company.workMode || company.flexibleHours) && (
            <div className={styles.pills}>
              {company.workMode && (
                <span className={cn(styles.pill, styles.pillGold)}><PinIcon size={13} width={2} />{company.workMode}</span>
              )}
              {company.flexibleHours && (
                <span className={cn(styles.pill, styles.pillBlue)}><ClockIcon />Flexible working hours</span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className={styles.ratingBox}>
        <span className={styles.ratingNum}>{rated ? company.rating.toFixed(1) : '—'}</span>
        <div className={styles.ratingSide}>
          <RatingStars value={company.rating} size={16} />
          <span className={styles.ratingText}>
            Company rating · <strong>{rated ? plural(company.totalReviews, 'review', 'reviews') : 'No reviews yet'}</strong>
          </span>
        </div>
      </div>
    </div>
  );
};

export default CompanyHeader;
