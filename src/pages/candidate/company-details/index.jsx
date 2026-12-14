import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { getCompanyById, getCompanyReviews, companyToDetails, reviewToFrontend } from '../companiesApi';
import CompanyProfileCard from './components/CompanyProfileCard';
import PageState from './components/PageState';
import { BackIcon } from './components/icons';
import styles from './styles/companyDetails.module.scss';

// The company page (candidate side): the company card (components/CompanyProfileCard),
// which the company's own "Preview profile" shows too.

const CompanyDetails = () => {
  const { companyId } = useParams();
  const location = useLocation();
  const [company, setCompany] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([getCompanyById(companyId), getCompanyReviews(companyId, { limit: 2 })])
      .then(([c, revData]) => {
        if (cancelled) return;
        setCompany(companyToDetails(c));
        setReviews(revData.items.map(reviewToFrontend));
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
      <title>{`${company.name} · Talentmon`}</title>

      <main className={styles.main}>
        <Link to="/company-list" className={styles.back}>
          <BackIcon />Back to company list
        </Link>

        <CompanyProfileCard
          company={company}
          reviews={reviews}
          seeAll={{ to: `/company-details/${company.id}/reviews` }}
          // "Back to company profile" on the reviews page comes back to Reputation.
          initialTab={location.state?.tab === 'reputation' ? 'reputation' : 'about'}
        />
      </main>
    </div>
  );
};

export default CompanyDetails;
