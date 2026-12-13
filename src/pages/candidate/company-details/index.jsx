import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { cn } from 'utils/cn';
import RatingStars from '../my-ratings/components/RatingStars';
import { getCompanyById, getCompanyReviews, companyToDetails, reviewToFrontend } from '../companiesApi';
import PublicReviewCard, { shownCats } from './PublicReviewCard';
import CompanyHeader from './components/CompanyHeader';
import PageState from './components/PageState';
import { plural } from './utils';
import {
  BackIcon,
  ArrowIcon,
  BuildingIcon,
  PeopleIcon,
  CalendarIcon,
  HiredIcon,
  ThumbUpIcon,
  DollarIcon,
  CardIcon,
  CheckIcon,
  GlobeIcon,
  MailIcon,
  PinIcon,
  PhoneIcon,
  DocIcon,
} from './components/icons';
import styles from './styles/companyDetails.module.scss';

// The company page (candidate side), per the 2026-12-13 "CandCompanyAbout"
// design, in the app's fonts.

// Same thresholds as the company list: red at 60% and below, gold under 85%.
const wageTone = (pct) => (pct == null ? 'none' : pct <= 60 ? 'red' : pct < 85 ? 'gold' : 'green');

const RING_R = 23;
const RING_C = 2 * Math.PI * RING_R;

/** "3 of 4 candidates" under Recommend; nothing while an older backend sends no counts. */
const recommendSub = (c) => {
  if (c.recommendRate == null) return 'No answers yet';
  if (c.recommendCount == null || c.recommendAnswered == null) return '';
  return `${c.recommendCount} of ${plural(c.recommendAnswered, 'candidate', 'candidates')}`;
};

/** "3 of 4 reviews" under Salary minimum honored. */
const salarySub = (c) => {
  if (c.minWageRate == null) return 'No reviews yet';
  if (c.minWageCount == null) return '';
  return `${c.minWageCount} of ${plural(c.totalReviews, 'review', 'reviews')}`;
};

const percent = (pct) => (pct == null ? '—' : `${pct}%`);

// ===== About =====

const Stat = ({ icon, value, label }) => (
  <div className={styles.stat}>
    <span className={styles.statIcon} aria-hidden="true">{icon}</span>
    <div className={styles.statText}>
      <span className={styles.statValue}>{value}</span>
      <span className={styles.statLabel}>{label}</span>
    </div>
  </div>
);

const RingStat = ({ pct, tone, icon, label, sub }) => (
  <div className={cn(styles.ringStat, styles[tone])}>
    <span className={styles.ring} aria-hidden="true">
      <svg width="58" height="58" viewBox="0 0 58 58">
        <circle cx="29" cy="29" r={RING_R} className={styles.ringTrack} />
        {pct > 0 && (
          <circle
            cx="29"
            cy="29"
            r={RING_R}
            className={styles.ringBar}
            strokeDasharray={`${(pct / 100) * RING_C} ${RING_C}`}
            transform="rotate(-90 29 29)"
          />
        )}
      </svg>
      <span className={styles.ringIcon}>{icon}</span>
    </span>
    <div className={styles.statText}>
      <span className={styles.ringValue}>{percent(pct)}</span>
      <span className={styles.ringLabel}>{label}</span>
      {sub && <span className={styles.ringSub}>{sub}</span>}
    </div>
  </div>
);

const AboutTab = ({ company }) => {
  const hasBenefits = company.benefits?.length > 0;
  const website = company.website && (company.website.startsWith('http') ? company.website : `https://${company.website}`);
  const contacts = [
    company.website && {
      key: 'web',
      icon: <GlobeIcon />,
      label: 'Website',
      // "nordlight-test.com": the link keeps the https://, the text doesn't.
      value: company.website.replace(/^https?:\/\//i, '').replace(/\/$/, ''),
      href: website,
      external: true,
    },
    company.email && { key: 'mail', icon: <MailIcon />, label: 'Email', value: company.email, href: `mailto:${company.email}` },
    company.address && { key: 'address', icon: <PinIcon size={17} />, label: 'Address', value: company.address },
    company.phone && { key: 'phone', icon: <PhoneIcon />, label: 'Phone', value: company.phone, href: `tel:${company.phone.replace(/\s/g, '')}` },
  ].filter(Boolean);
  const hasLegal = company.registrationNumber || company.pib;

  return (
    <div className={styles.about}>
      <div className={styles.stats}>
        <Stat icon={<PeopleIcon size={19} />} value={company.employeesRange || '—'} label="Employees" />
        <Stat icon={<CalendarIcon size={19} />} value={company.founded || '—'} label="Founded" />
        <Stat icon={<HiredIcon />} value={company.hires} label="Hires" />
        <span className={styles.statsDivider} aria-hidden="true" />
        <RingStat
          pct={company.recommendRate}
          tone={company.recommendRate == null ? 'none' : 'gold'}
          icon={<ThumbUpIcon />}
          label="Recommend"
          sub={recommendSub(company)}
        />
        <RingStat
          pct={company.minWageRate}
          tone={wageTone(company.minWageRate)}
          icon={<DollarIcon />}
          label="Salary minimum honored"
          sub={salarySub(company)}
        />
      </div>

      <div className={cn(styles.aboutGrid, !hasBenefits && styles.aboutGridSolo)}>
        <section className={styles.overview}>
          <span className={styles.quote} aria-hidden="true">”</span>
          <div className={styles.overviewHead}>
            <span className={styles.overviewIcon} aria-hidden="true"><BuildingIcon size={19} /></span>
            <div className={styles.overviewTitles}>
              <span className={styles.eyebrow}>Overview</span>
              <h2 className={styles.h2}>About the company</h2>
            </div>
          </div>
          {company.about ? (
            <p className={styles.aboutText}>{company.about}</p>
          ) : (
            <p className={cn(styles.aboutText, styles.aboutEmpty)}>No description yet.</p>
          )}
        </section>

        {hasBenefits && (
          <section className={styles.benefits}>
            <h2 className={cn(styles.eyebrow, styles.benefitsTitle)}>
              Benefits <span className={styles.benefitsCount}>{company.benefits.length}</span>
            </h2>
            <ul className={styles.benefitList}>
              {company.benefits.map((b) => (
                <li key={b} className={styles.benefit}>
                  <span className={styles.benefitCheck} aria-hidden="true"><CheckIcon /></span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {(contacts.length > 0 || hasLegal) && (
        <section className={styles.contact}>
          <h2 className={styles.eyebrow}>Contact &amp; details</h2>
          {contacts.length > 0 && (
            <ul className={styles.contactGrid}>
              {contacts.map((c) => (
                <li key={c.key} className={styles.contactItem}>
                  <span className={styles.contactIcon} aria-hidden="true">{c.icon}</span>
                  <span className={styles.contactText}>
                    <span className={styles.contactLabel}>{c.label}</span>
                    {c.href ? (
                      <a
                        className={cn(styles.contactValue, styles.contactLink)}
                        href={c.href}
                        title={c.value}
                        {...(c.external ? { target: '_blank', rel: 'noreferrer' } : {})}
                      >
                        {c.value}
                      </a>
                    ) : (
                      <span className={styles.contactValue} title={c.value}>{c.value}</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {hasLegal && (
            <div className={cn(styles.legal, contacts.length === 0 && styles.legalAlone)}>
              {company.registrationNumber && (
                <span className={styles.legalChip}><DocIcon />Registration no.<strong>{company.registrationNumber}</strong></span>
              )}
              {company.pib && (
                <span className={styles.legalChip}><DocIcon />Tax ID<strong>{company.pib}</strong></span>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

// ===== Reputation =====

const Fact = ({ icon, label, sub, value, tone }) => (
  <div className={cn(styles.fact, styles[tone])}>
    <span className={styles.factIcon} aria-hidden="true">{icon}</span>
    <div className={styles.factText}>
      <span className={styles.factLabel}>{label}</span>
      {sub && <span className={styles.factSub}>{sub}</span>}
    </div>
    <span className={styles.factValue}>{value}</span>
  </div>
);

const ReputationTab = ({ company, reviews }) => {
  const rated = company.totalReviews > 0;
  return (
    <div className={styles.rep}>
      <div className={styles.repOverview}>
        <div className={styles.avgBox}>
          <span className={cn(styles.eyebrow, styles.eyebrowGold)}>Average rating</span>
          <span className={styles.avgNum}>{rated ? company.rating.toFixed(1) : '—'}</span>
          <RatingStars value={company.rating} size={18} />
          <span className={styles.avgText}>
            {rated ? <>from <strong>{plural(company.totalReviews, 'review', 'reviews')}</strong></> : 'No reviews yet'}
          </span>
        </div>

        <div className={styles.catBox}>
          <span className={styles.eyebrow}>By category</span>
          {shownCats(company.categoryRatings).map((cat) => {
            const value = company.categoryRatings[cat.key] ?? 0;
            return (
              <div key={cat.key} className={styles.catRow}>
                <span className={styles.catLabel}>
                  {cat.label}
                  {/* Benefits are optional: how many rated them, when not all did. */}
                  {cat.optional && company.benefitsCount > 0 && company.benefitsCount < company.totalReviews && (
                    <span className={styles.catCount} title={`Rated in ${plural(company.benefitsCount, 'review', 'reviews')}`}>
                      {' '}({company.benefitsCount})
                    </span>
                  )}
                </span>
                <span className={styles.catBar} aria-hidden="true">
                  <span style={{ width: `${rated ? (value / 5) * 100 : 0}%` }} />
                </span>
                <span className={styles.catNum}>{rated ? value.toFixed(1) : '—'}</span>
              </div>
            );
          })}
        </div>

        <div className={styles.facts}>
          <Fact
            icon={<ThumbUpIcon size={16} width={1.9} />}
            label="Recommend"
            sub={recommendSub(company)}
            value={percent(company.recommendRate)}
            tone={company.recommendRate == null ? 'none' : 'gold'}
          />
          <Fact
            icon={<CardIcon />}
            label="Salary minimum honored"
            sub={salarySub(company)}
            value={percent(company.minWageRate)}
            tone={wageTone(company.minWageRate)}
          />
          <Fact
            icon={<HiredIcon size={16} />}
            label="Hires on Talentmon"
            sub="Candidates hired so far"
            value={company.hires}
            tone="ink"
          />
        </div>
      </div>

      <section className={styles.latest}>
        <div className={styles.latestHead}>
          <h2 className={styles.latestTitle}>
            Latest reviews
            {rated && <span className={styles.latestCount}>{reviews.length} of {company.totalReviews}</span>}
          </h2>
          {rated && (
            <Link to={`/company-details/${company.id}/reviews`} className={styles.ghostBtn}>
              See all reviews<ArrowIcon />
            </Link>
          )}
        </div>
        {reviews.length === 0 ? (
          <div className={styles.noReviews}>
            <span className={styles.noReviewsTitle}>No reviews yet</span>
            <span className={styles.noReviewsText}>Reviews come from candidates this company has unlocked.</span>
          </div>
        ) : (
          <div className={styles.reviewGrid}>
            {reviews.map((review) => (
              <PublicReviewCard key={review.id} review={review} companyName={company.name} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

// ===== Page =====

const CompanyDetails = () => {
  const { companyId } = useParams();
  const location = useLocation();
  const [company, setCompany] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  // "Back to company profile" on the reviews page comes back to Reputation.
  const [tab, setTab] = useState(location.state?.tab === 'reputation' ? 'reputation' : 'about');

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

  const tabProps = (key) => ({
    type: 'button',
    role: 'tab',
    id: `company-tab-${key}`,
    'aria-selected': tab === key,
    'aria-controls': 'company-tabpanel',
    className: cn(styles.tab, tab === key && styles.tabOn),
    onClick: () => setTab(key),
  });

  return (
    <div className={styles.page}>
      <title>{`${company.name} · Talentmon`}</title>

      <main className={styles.main}>
        <Link to="/company-list" className={styles.back}>
          <BackIcon />Back to company list
        </Link>

        <section className={styles.card}>
          <div className={styles.top}>
            <CompanyHeader company={company} />
            <div className={styles.tabs} role="tablist" aria-label="Company">
              <button {...tabProps('about')}>About the company</button>
              <button {...tabProps('reputation')}>
                Reputation<span className={styles.tabCount}>{company.totalReviews}</span>
              </button>
            </div>
          </div>

          <div className={styles.body} id="company-tabpanel" role="tabpanel" aria-labelledby={`company-tab-${tab}`}>
            {tab === 'about' ? <AboutTab company={company} /> : <ReputationTab company={company} reviews={reviews} />}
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

export default CompanyDetails;
