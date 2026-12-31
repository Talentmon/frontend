import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import ContentSwap from 'components/ui/ContentSwap';
import Select from 'components/ui/Select';
import Skeleton, { Bone, BoneLines, BoneValue } from 'components/ui/Skeleton';
import { scrollBehavior, scrollPageToTop } from 'components/ui/appScroll';
import { cn } from 'utils/cn';
import { getCompanyById, getCompanyReviews, companyToDetails, reviewToFrontend } from '../companiesApi';
import PublicReviewCard from './PublicReviewCard';
import CategoryBars from './components/CategoryBars';
import RatingBox from './components/RatingBox';
import RingStat, { recommendSub, salarySub, wageTone } from './components/RingStat';
import CompanyMissing from './components/CompanyMissing';
import useEvenRows from './components/useEvenRows';
import { BackIcon, DollarIcon, ThumbUpIcon } from './components/icons';
import { formatNumber } from 'utils/numbers';
import styles from './styles/companyDetails.module.scss';

// Two cards a row, so an even number a page.
const PAGE_SIZE = 10;

const RATING_OPTIONS = [
  { value: '', label: 'Any rating' },
  { value: '5', label: '5 stars' },
  { value: '4', label: '4+ stars' },
  { value: '3', label: '3+ stars' },
];

const WAGE_OPTIONS = [
  { value: '', label: 'Any review' },
  { value: 'yes', label: 'Salary minimum honored' },
  { value: 'no', label: 'Salary minimum not honored' },
];

const HeadLoading = () => (
  <Skeleton label="Loading the company…" className={cn(styles.card, styles.allCard, styles.allLoading)}>
    <div className={styles.loadingHead}>
      <Bone w={56} h={56} r={16} />
      <BoneLines widths={['16%', '30%']} h={14} />
      <Bone w={190} h={56} r={14} />
    </div>
    <Bone h={118} r={16} />
    <Bone w="46%" h={40} r={10} />
  </Skeleton>
);

const ReviewsLoading = () => (
  <Skeleton label="Loading reviews…" className={styles.allGrid}>
    {Array.from({ length: 4 }, (_, i) => (
      <div key={i} className={cn(styles.card, styles.reviewLoading)}>
        <BoneLines widths={['44%', '28%']} />
        <Bone h={92} r={14} />
        <BoneLines widths={['100%', '94%', '62%']} />
      </div>
    ))}
  </Skeleton>
);

// All of a company's reviews, per the 2026-12-13 "CandCompanyReviews" design:
// a card with the company and its rating, a band with the category bars and
// the two rings, and the filters; the review cards under it, two a row.
const CompanyDetailsReviews = () => {
  const { companyId } = useParams();
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);

  const [dept, setDept] = useState('');
  const [minRating, setMinRating] = useState('');
  const [wage, setWage] = useState('');
  const [page, setPage] = useState(1);

  const [reviews, setReviews] = useState([]);
  const [departments, setDepartments] = useState([]);
  // null until the first answer: the cards then stay put while a filter reloads.
  const [total, setTotal] = useState(null);
  const [totalPages, setTotalPages] = useState(1);
  const [failed, setFailed] = useState(false);
  const [companyError, setCompanyError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  // Which filters and page the cards are for: while others load, the old cards stay, faded.
  const [loadedKey, setLoadedKey] = useState(null);
  const askedKey = [companyId, dept, minRating, wage, page].join('|');
  const gridRef = useEvenRows(reviews);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getCompanyById(companyId)
      .then((c) => {
        if (!cancelled) setCompany(companyToDetails(c));
      })
      .catch((err) => {
        if (cancelled) return;
        setCompany(null);
        setCompanyError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [companyId, attempt]);

  useEffect(() => {
    if (!company) return undefined;
    let cancelled = false;
    getCompanyReviews(companyId, {
      department: dept || undefined,
      minRating: minRating || undefined,
      wage: wage || undefined,
      page,
      limit: PAGE_SIZE,
    })
      .then((data) => {
        if (cancelled) return;
        setReviews(data.items.map(reviewToFrontend));
        setDepartments(data.departments || []);
        setTotal(data.total);
        setTotalPages(data.totalPages);
        setFailed(false);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoadedKey(askedKey);
      });
    return () => {
      cancelled = true;
    };
  }, [companyId, company, dept, minRating, wage, page, askedKey]);

  const updateFilter = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const resetFilters = () => {
    setDept('');
    setMinRating('');
    setWage('');
    setPage(1);
  };

  const goToPage = (next) => {
    setPage(next);
    scrollPageToTop(scrollBehavior());
  };

  const hasActiveFilters = dept || minRating || wage;
  // "Showing 2 of 4 reviews": the filters' matches of all the company's reviews.
  const allCount = Math.max(company?.totalReviews ?? 0, total ?? 0);

  // A filter: a button only as wide as its label, warm once something is picked.
  const filterProps = (value, setter, label) => ({
    className: cn(styles.filter, value && styles.filterOn),
    value,
    onChange: updateFilter(setter),
    'aria-label': label,
    fitOptions: true,
  });

  if (!loading && !company) return <CompanyMissing error={companyError} onRetry={() => setAttempt((n) => n + 1)} />;

  return (
    <div className={styles.page}>
      {!loading && <title>{`Reviews · ${company.name} · Talentmon`}</title>}

      <main className={styles.main}>
        <Link to={`/company-details/${companyId}`} state={{ tab: 'reputation' }} className={styles.back}>
          <BackIcon />Back to company profile
        </Link>

        <ContentSwap id={company?.id} fallback={<HeadLoading />}>
        {!loading && <section className={cn(styles.card, styles.allCard)}>
          <div className={styles.allHead}>
            <div className={styles.allTop}>
              <div className={styles.allIdentity}>
                <span className={cn(styles.logo, styles.allLogo)} style={{ background: company.color }} aria-hidden="true">
                  {company.initial}
                </span>
                <div className={styles.allTitles}>
                  <span className={styles.eyebrow}>All reviews</span>
                  <h1 className={styles.allName}>{company.name}</h1>
                </div>
              </div>
              <RatingBox company={company} small />
            </div>

            <div className={styles.allStats}>
              <CategoryBars company={company} />
              <span className={cn(styles.allLine, styles.allLineCats)} aria-hidden="true" />
              <RingStat
                pct={company.recommendRate}
                tone={company.recommendRate == null ? 'none' : 'gold'}
                icon={<ThumbUpIcon />}
                label="Recommend"
                sub={recommendSub(company)}
              />
              <span className={styles.allLine} aria-hidden="true" />
              <RingStat
                pct={company.minWageRate}
                tone={wageTone(company.minWageRate)}
                icon={<DollarIcon />}
                label="Salary minimum honored"
                sub={salarySub(company)}
              />
            </div>
          </div>

          <div className={styles.allFilters}>
            <Select
              {...filterProps(dept, setDept, 'Department')}
              placeholder="All departments"
              options={['', ...departments].map((d) => ({ value: d, label: d || 'All departments' }))}
            />
            <Select {...filterProps(minRating, setMinRating, 'Rating')} placeholder="Any rating" options={RATING_OPTIONS} />
            <Select {...filterProps(wage, setWage, 'Salary minimum')} placeholder="Any review" options={WAGE_OPTIONS} />
            {hasActiveFilters && (
              <button type="button" className={styles.clearBtn} onClick={resetFilters}>Clear filters</button>
            )}
            {(total !== null || !failed) && (
              <BoneValue ready={total !== null} w={150} className={styles.allCount}>
                Showing <strong>{formatNumber(total ?? 0)}</strong> of <strong>{formatNumber(allCount ?? 0)}</strong> {allCount === 1 ? 'review' : 'reviews'}
              </BoneValue>
            )}
          </div>
        </section>}
        </ContentSwap>

        <ContentSwap id={failed ? 'failed' : askedKey} fallback={<ReviewsLoading />}>
        {loadedKey !== askedKey ? null : failed ? (
          <p className={styles.stateText}>The reviews could not be loaded. Try again later.</p>
        ) : reviews.length === 0 ? (
          <div className={cn(styles.noReviews, styles.allEmpty)}>
            <span className={styles.noReviewsTitle}>
              {hasActiveFilters ? 'No reviews match the selected filters' : 'No reviews yet'}
            </span>
            {hasActiveFilters && (
              <button type="button" className={styles.ghostBtn} onClick={resetFilters}>Clear filters</button>
            )}
          </div>
        ) : (
          <div ref={gridRef} className={styles.allGrid}>
            {reviews.map((review) => (
              <PublicReviewCard key={review.id} review={review} companyName={company.name} />
            ))}
          </div>
        )}
        </ContentSwap>

        {totalPages > 1 && (
          <div className={styles.pager}>
            <button type="button" className={styles.ghostBtn} disabled={page === 1} onClick={() => goToPage(page - 1)}>
              Previous
            </button>
            <span className={styles.pagerText}>Page {page} of {totalPages}</span>
            <button type="button" className={styles.ghostBtn} disabled={page === totalPages} onClick={() => goToPage(page + 1)}>
              Next
            </button>
          </div>
        )}
      </main>
    </div>
  );
};

export default CompanyDetailsReviews;
