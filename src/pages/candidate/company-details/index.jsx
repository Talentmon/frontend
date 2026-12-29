import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { getCompanyById, getCompanyReviews, companyToDetails, reviewToFrontend } from '../companiesApi';
import CompanyProfileCard from './components/CompanyProfileCard';
import CompanyMissing from './components/CompanyMissing';
import { BackIcon } from './components/icons';
import ContentSwap from 'components/ui/ContentSwap';
import Skeleton, { Bone, BoneLines } from 'components/ui/Skeleton';
import { cn } from 'utils/cn';
import styles from './styles/companyDetails.module.scss';

// The company page (candidate side): the company card (components/CompanyProfileCard),
// which the company's own "Preview profile" shows too.

const CompanyLoading = () => (
  <Skeleton label="Loading the company…" className={cn(styles.card, styles.cardLoading)}>
    <div className={styles.loadingHead}>
      <Bone w={76} h={76} r={20} />
      <BoneLines widths={['34%', '22%']} h={14} />
    </div>
    <Bone h={118} r={18} />
    <Bone w={260} h={36} r={10} />
    <BoneLines widths={['100%', '96%', '98%', '92%', '58%']} />
    <Bone h={150} r={18} />
  </Skeleton>
);

const CompanyDetails = () => {
  const { companyId } = useParams();
  const location = useLocation();
  const [company, setCompany] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([getCompanyById(companyId), getCompanyReviews(companyId, { limit: 2 })])
      .then(([c, revData]) => {
        if (cancelled) return;
        setCompany(companyToDetails(c));
        setReviews(revData.items.map(reviewToFrontend));
      })
      .catch((err) => {
        if (cancelled) return;
        setCompany(null);
        setError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [companyId, attempt]);

  if (!loading && !company) return <CompanyMissing error={error} onRetry={() => setAttempt((n) => n + 1)} />;

  return (
    <div className={styles.page}>
      {!loading && <title>{`${company.name} · Talentmon`}</title>}

      <main className={styles.main}>
        <Link to="/company-list" className={styles.back}>
          <BackIcon />Back to company list
        </Link>

        <ContentSwap id={company?.id} fallback={<CompanyLoading />}>
          {!loading && (
            <CompanyProfileCard
              key={company.id}
              company={company}
              reviews={reviews}
              seeAll={{ to: `/company-details/${company.id}/reviews` }}
              // "Back to company profile" on the reviews page comes back to Reputation.
              initialTab={location.state?.tab === 'reputation' ? 'reputation' : 'about'}
            />
          )}
        </ContentSwap>
      </main>
    </div>
  );
};

export default CompanyDetails;
