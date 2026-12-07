import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { getCompanyById, getCompanyReviews, companyToDetails, reviewToFrontend } from '../companiesApi';
import Select from 'components/ui/Select';
import Stars from './Stars';
import PublicReviewCard from './PublicReviewCard';
import './styles.scss';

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
    return (
      <div className="cpf-page">
        <main className="page">
          <div className="wrap cpf-notfound">
            <p>Loading…</p>
          </div>
        </main>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="cpf-page">
        <main className="page">
          <div className="wrap cpf-notfound">
            <h2>Company not found</h2>
            <Link to="/company-list" className="btn-back">Back to company list</Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="cpf-page">
      <title>{`Reviews · ${company.name} · Talentmon`}</title>

      <main className="page">
        <div className="wrap">
          <Link to={`/company-details/${company.id}`} className="cpf-back">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5m7-7-7 7 7 7" /></svg>
            Back to company profile
          </Link>

          <article className="card">
            {/* identity */}
            <div className="co">
              <div className="co-logo" style={{ background: company.color }}>{company.initial}</div>
              <div className="co-main">
                <h2 className="co-name">{company.name}</h2>
                <div className="co-meta">All reviews</div>
              </div>
              <div className="co-rating">
                <div className="co-stars">
                  <Stars rating={company.rating} />
                  <span className="num">{company.rating.toFixed(1)}</span>
                </div>
                <div className="co-reviews">{company.totalReviews} reviews</div>
              </div>
            </div>

            {/* filters */}
            <div className="rev-filters">
              <Select
                value={dept}
                onChange={updateFilter(setDept)}
                placeholder="All departments"
                options={['', ...departments].map((d) => ({ value: d, label: d || 'All departments' }))}
              />
              <Select value={minRating} onChange={updateFilter(setMinRating)} placeholder="Any rating" options={RATING_OPTIONS} />
              <Select value={wage} onChange={updateFilter(setWage)} placeholder="Any review" options={WAGE_OPTIONS} />
              {hasActiveFilters && (
                <button type="button" className="cpf-seeall" onClick={resetFilters}>Clear filters</button>
              )}
              <span className="rev-filter-count">{reviewsLoading ? '…' : `${total} review${total === 1 ? '' : 's'}`}</span>
            </div>

            {reviewsLoading ? (
              <div className="rev-empty">
                <p>Loading reviews…</p>
              </div>
            ) : reviews.length === 0 ? (
              <div className="rev-empty">
                <p>No reviews match the selected filters.</p>
              </div>
            ) : (
              <div className="rev">
                {reviews.map((review) => (
                  <PublicReviewCard key={review.id} review={review} companyName={company.name} />
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <div className="rev-pagination">
                <button type="button" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
                <span>Page {page} of {totalPages}</span>
                <button type="button" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
              </div>
            )}
          </article>
        </div>
      </main>
    </div>
  );
};

export default CompanyDetailsReviews;
