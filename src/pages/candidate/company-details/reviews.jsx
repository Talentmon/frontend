import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import Select from 'components/ui/Select';
import { cn } from 'utils/cn';
import { getCompanyById, getCompanyReviews, companyToDetails, reviewToFrontend } from '../companiesApi';
import PublicReviewCard from './PublicReviewCard';
import CompanyHeader from './components/CompanyHeader';
import PageState from './components/PageState';
import { BackIcon, CalendarIcon } from './components/icons';
import { plural } from './utils';
import styles from './styles/companyDetails.module.scss';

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

// All of a company's reviews, in the company page's card (2026-12-13 design):
// the same header, then filters, the review cards and the pages.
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
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [reviewsLoading, setReviewsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getCompanyById(companyId)
      .then((c) => {
        if (!cancelled) setCompany(companyToDetails(c));
      })
      .catch(() => {
        if (!cancelled) setCompany(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [companyId]);

  useEffect(() => {
    if (!company) return undefined;
    let cancelled = false;
    setReviewsLoading(true);
    getCompanyReviews(companyId, {
      department: dept || undefined,
      minRating: minRating || undefined,
      wage: wage || undefined,
      page,
    })
      .then((data) => {
        if (cancelled) return;
        setReviews(data.items.map(reviewToFrontend));
        setDepartments(data.departments || []);
        setTotal(data.total);
        setTotalPages(data.totalPages);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setReviewsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [companyId, company, dept, minRating, wage, page]);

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

  const hasActiveFilters = dept || minRating || wage;

  if (loading) {
    return <PageState><p className={styles.stateText}>Loading…</p></PageState>;
  }

  if (!company) {
    return (
      <PageState>
        <h2 className={styles.stateTitle}>Company not found</h2>
        <Link to="/company-list" className={styles.ghostBtn}>Back to company list</Link>
      </PageState>
    );
  }

  return (
    <div className={styles.page}>
      <title>{`Reviews · ${company.name} · Talentmon`}</title>

      <main className={styles.main}>
        <Link to={`/company-details/${company.id}`} state={{ tab: 'reputation' }} className={styles.back}>
          <BackIcon />Back to company profile
        </Link>

        <section className={styles.card}>
          <div className={styles.top}>
            <CompanyHeader company={company} />
            <div className={styles.tabs}>
              <h2 className={cn(styles.tab, styles.tabOn)}>
                All reviews<span className={styles.tabCount}>{company.totalReviews}</span>
              </h2>
            </div>
          </div>

          <div className={styles.body}>
            <div className={styles.allReviews}>
              <div className={styles.filters}>
                <Select
                  className={styles.filter}
                  value={dept}
                  onChange={updateFilter(setDept)}
                  placeholder="All departments"
                  aria-label="Department"
                  options={['', ...departments].map((d) => ({ value: d, label: d || 'All departments' }))}
                />
                <Select
                  className={styles.filter}
                  value={minRating}
                  onChange={updateFilter(setMinRating)}
                  placeholder="Any rating"
                  aria-label="Rating"
                  options={RATING_OPTIONS}
                />
                <Select
                  className={styles.filter}
                  value={wage}
                  onChange={updateFilter(setWage)}
                  placeholder="Any review"
                  aria-label="Salary minimum"
                  options={WAGE_OPTIONS}
                />
                {hasActiveFilters && (
                  <button type="button" className={styles.clearBtn} onClick={resetFilters}>Clear filters</button>
                )}
                <span className={styles.filterCount}>{reviewsLoading ? '…' : plural(total, 'review', 'reviews')}</span>
              </div>

              {reviewsLoading ? (
                <p className={styles.stateText}>Loading reviews…</p>
              ) : reviews.length === 0 ? (
                <div className={styles.noReviews}>
                  <span className={styles.noReviewsTitle}>
                    {hasActiveFilters ? 'No reviews match the selected filters' : 'No reviews yet'}
                  </span>
                  {hasActiveFilters && (
                    <button type="button" className={styles.ghostBtn} onClick={resetFilters}>Clear filters</button>
                  )}
                </div>
              ) : (
                <div className={styles.reviewGrid}>
                  {reviews.map((review) => (
                    <PublicReviewCard key={review.id} review={review} companyName={company.name} />
                  ))}
                </div>
              )}

              {totalPages > 1 && (
                <div className={styles.pager}>
                  <button type="button" className={styles.ghostBtn} disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
                    Previous
                  </button>
                  <span className={styles.pagerText}>Page {page} of {totalPages}</span>
                  <button type="button" className={styles.ghostBtn} disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>
                    Next
                  </button>
                </div>
              )}
            </div>
          </div>

          {company.memberSince && (
            <footer className={styles.since}>
              <CalendarIcon size={13} width={2} />On Talentmon since {company.memberSince}
            </footer>
          )}
        </section>
      </main>
    </div>
  );
};

export default CompanyDetailsReviews;
