import { useEffect, useMemo, useRef } from 'react';
import useDialogFocus from 'hooks/useDialogFocus';
import Icon from 'components/AppIcon';
import { closing } from 'components/ui/closing';
import CompanyProfileCard from '../../../candidate/company-details/components/CompanyProfileCard';
import { companyVisual, memberSinceLabel } from '../../../candidate/companiesApi';
import { COMPANY_SIZE_OPTIONS, WORK_MODE_OPTIONS } from '../companyApi';
import styles from '../styles/company.module.scss';

/**
 * The form as it is now (saved or not) and the Reputation numbers, in the
 * shape the candidates' company page uses (companyToDetails), so the preview
 * is that page's card. Candidates see the initial on a colour, never a logo.
 */
const toDetails = (companyData, reputationData) => {
  const c = companyData || {};
  const r = reputationData || {};
  const label = (options, value) => options.find((o) => o.value === value)?.label || '';
  return {
    id: c.id,
    name: c.name || '',
    industry: c.industry || '',
    location: c.location || '',
    hiringCountries: c.hiringCountries || [],
    website: c.website || '',
    // The public contact email, never the login one (as on the candidates' page).
    email: c.contactEmail || '',
    phone: c.phone || '',
    address: c.address || '',
    pib: c.pib || '',
    registrationNumber: c.registrationNumber || '',
    workMode: label(WORK_MODE_OPTIONS, c.workMode),
    flexibleHours: !!c.flexibleHours,
    // "1–50 employees" → "1–50", the backend's sizeLabel.
    employeesRange: label(COMPANY_SIZE_OPTIONS, c.size).replace(/\s*employees\s*$/i, ''),
    founded: c.foundedYear || '',
    about: c.description || '',
    benefits: c.benefits || [],
    rating: r.overallRating || 0,
    totalReviews: r.totalReviews || 0,
    categoryRatings: r.categoryRatings || { process: 0, comms: 0, culture: 0, benefits: null },
    benefitsCount: r.benefitsCount || 0,
    hires: r.successfulHires || 0,
    recommendRate: r.recommendationRate ?? null,
    minWageRate: r.minWageRate ?? null,
    recommendCount: r.recommendCount ?? null,
    recommendAnswered: r.recommendAnswered ?? null,
    minWageCount: r.minWageCount ?? null,
    hiring: !!c.activelyHiring,
    mine: false,
    memberSince: memberSinceLabel(c.createdAt),
    ...companyVisual(c.id, c.name),
  };
};

/** One review of the Reputation tab in the candidates' page shape (reviewToFrontend). */
const toPublicReview = (review) => ({
  id: review.id,
  hired: review.hired,
  role: review.position,
  dept: review.department,
  rating: review.rating,
  cats: review.cats,
  text: review.comment,
  minWageRespected: review.minWageRespected,
  date: review.reviewDate,
  updated: review.updatedDate,
  recommend: review.recommend,
  reply: review.reply,
  rejoinder: review.rejoinder,
});

// "Preview profile": the company card exactly as candidates see it on the
// company page. "See all reviews" opens this page's Reputation tab.
const PublicProfilePreview = ({ companyData, reputationData, isVisible, onClose, onSeeAllReviews }) => {
  // Focus moves into the preview and stays there (Escape is handled below).
  const dialogRef = useRef(null);
  useDialogFocus(dialogRef, { active: !!isVisible });

  useEffect(() => {
    if (!isVisible) return;
    const handleKeyDown = (e) => {
      if (e?.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, onClose]);

  // Kept between renders: the About tab lays itself out again when the company changes.
  const company = useMemo(() => toDetails(companyData, reputationData), [companyData, reputationData]);
  // The two latest, as on the candidates' page.
  const reviews = useMemo(() => (reputationData?.reviews || []).slice(0, 2).map(toPublicReview), [reputationData]);

  if (!isVisible) return null;

  return (
    <div
      ref={closing}
      className={styles.overlay}
      onClick={(e) => { if (e?.target === e?.currentTarget) onClose?.(); }}
    >
      <div ref={dialogRef} className={styles.pmodal} role="dialog" aria-modal="true" aria-labelledby="ppModalTitle">
        <div className={styles.pmodalHead}>
          <span className={styles.pmodalIcon} aria-hidden="true">
            <Icon name="Eye" size={17} />
          </span>
          <div className={styles.pmodalTitles}>
            <div className={styles.pmodalTitleRow}>
              <h3 id="ppModalTitle">Public company profile</h3>
              <span className={styles.pmodalBadge}>Preview</span>
            </div>
            <p>This is how candidates see your company on the platform.</p>
          </div>
          <button type="button" className={styles.pmodalClose} onClick={onClose} aria-label="Close">
            <Icon name="X" size={17} />
          </button>
        </div>

        {/* The About tab measures this scroll area, not the page's (useAboutLayout). */}
        <div className={styles.pmodalBody} data-scroll-area>
          <div className={styles.pmodalPage} data-scroll-page>
            <CompanyProfileCard
              company={company}
              reviews={reviews}
              seeAll={{ onClick: onSeeAllReviews }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default PublicProfilePreview;
