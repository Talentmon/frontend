import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { cn } from 'utils/cn';
import ContentSwap from 'components/ui/ContentSwap';
import useSlidingThumb from 'hooks/useSlidingThumb';
import RatingStars from '../../my-ratings/components/RatingStars';
import PublicReviewCard from '../PublicReviewCard';
import CompanyHeader from './CompanyHeader';
import CategoryBars from './CategoryBars';
import RingStat, { recommendSub, salarySub, wageTone } from './RingStat';
import useAboutLayout from './useAboutLayout';
import useEvenRows from './useEvenRows';
import { plural } from '../utils';
import {
  ArrowIcon,
  BuildingIcon,
  PeopleIcon,
  CalendarIcon,
  HiredIcon,
  ThumbUpIcon,
  DollarIcon,
  CheckIcon,
  GlobeIcon,
  MailIcon,
  PinIcon,
  PhoneIcon,
  DocIcon,
} from './icons';
import { formatNumber } from 'utils/numbers';
import styles from '../styles/companyDetails.module.scss';

// The company card, per the 2026-12-13 "CandCompanyAbout3" design, in the
// app's fonts: header, numbers band, and the About / Reputation tabs. The
// candidate's company page shows it, and so does the company's own "Preview
// profile" (how candidates see it). On the page the whole About tab fits a
// 1080p laptop screen without a scroll (browser, taskbar and the app bar taken off).

// ===== Numbers band (under the header, on both tabs) =====

const Stat = ({ icon, value, label }) => (
  <div className={styles.stat}>
    <span className={styles.statIcon} aria-hidden="true">{icon}</span>
    <div className={styles.statText}>
      <span className={styles.statValue}>{value}</span>
      <span className={styles.statLabel}>{label}</span>
    </div>
  </div>
);

const Numbers = ({ company }) => (
  <div className={styles.statsWrap}>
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
  </div>
);

// ===== About =====

/** "Main street 10, Belgrade": the city after the street, unless it's already there. */
const fullAddress = (c) =>
  c.location && !c.address.toLowerCase().includes(c.location.toLowerCase()) ? `${c.address}, ${c.location}` : c.address;

const AboutTab = ({ company }) => {
  const benefitCount = company.benefits?.length || 0;
  const hasBenefits = benefitCount > 0;
  // From four benefits the column beside the overview would make the page
  // taller than a screen: they go under it instead, in one row.
  const benefitsRow = benefitCount >= 4;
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
    company.address && { key: 'address', icon: <PinIcon size={17} />, label: 'Address', value: fullAddress(company) },
    company.phone && { key: 'phone', icon: <PhoneIcon />, label: 'Phone', value: company.phone, href: `tel:${company.phone.replace(/\s/g, '')}` },
  ].filter(Boolean);
  const hasLegal = company.registrationNumber || company.pib;

  const rootRef = useRef(null);
  const listRef = useRef(null);
  const headRef = useRef(null);
  const titleRef = useRef(null);
  const legalRef = useRef(null);
  const legalMovable = Boolean(hasLegal) && contacts.length > 0;
  const legalUp = useAboutLayout({ rootRef, listRef, headRef, titleRef, legalRef, legalMovable, watch: company });
  // With no contacts there is nothing under the title: they stay beside it.
  const legalInHead = !legalMovable || legalUp;

  const legal = hasLegal && (
    <div ref={legalRef} className={cn(styles.legal, !legalInHead && styles.legalBelow)}>
      {company.registrationNumber && (
        <span className={styles.legalChip}><DocIcon />Registration no.<strong>{company.registrationNumber}</strong></span>
      )}
      {company.pib && (
        <span className={styles.legalChip}><DocIcon />Tax ID<strong>{company.pib}</strong></span>
      )}
    </div>
  );

  return (
    <div className={styles.about} ref={rootRef}>
      <div className={cn(styles.aboutGrid, (!hasBenefits || benefitsRow) && styles.aboutGridSolo)}>
        <section className={styles.overview}>
          <span className={styles.quote} aria-hidden="true">”</span>
          <div className={styles.overviewHead}>
            <span className={styles.overviewIcon} aria-hidden="true"><BuildingIcon size={19} /></span>
            <div className={styles.overviewTitles}>
              <span className={styles.eyebrow}>Overview</span>
              <h2 className={styles.h2}>About the company</h2>
            </div>
            {company.memberSince && (
              <span className={styles.since}>
                <CalendarIcon size={13} width={2} />On Talentmon since<strong>{company.memberSince}</strong>
              </span>
            )}
          </div>
          {company.about ? (
            <p className={styles.aboutText}>{company.about}</p>
          ) : (
            <p className={cn(styles.aboutText, styles.aboutEmpty)}>No description yet.</p>
          )}
        </section>

        {hasBenefits && (
          <section className={cn(styles.benefits, benefitsRow && styles.benefitsRow)}>
            <h2 className={cn(styles.eyebrow, styles.benefitsTitle)}>
              Benefits <span className={styles.benefitsCount}>{benefitCount}</span>
            </h2>
            <ul className={styles.benefitList} ref={listRef}>
              {company.benefits.map((b) => (
                <li key={b} className={styles.benefit}>
                  <span className={styles.benefitCheck} aria-hidden="true"><CheckIcon /></span>
                  <span className={styles.benefitName}>{b}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {(contacts.length > 0 || hasLegal) && (
        <section className={styles.contact}>
          <div className={styles.contactHead} ref={headRef}>
            <h2 className={styles.eyebrow} ref={titleRef}>Contact &amp; details</h2>
            {legalInHead && legal}
          </div>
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
          {!legalInHead && legal}
        </section>
      )}
    </div>
  );
};

// ===== Reputation =====

/** "See all reviews": a link to the reviews page, or (`onClick`) the company's own Reputation tab. */
const SeeAllReviews = ({ to, state, onClick }) =>
  onClick ? (
    <button type="button" className={styles.ghostBtn} onClick={onClick}>
      See all reviews<ArrowIcon />
    </button>
  ) : (
    <Link to={to} state={state} className={styles.ghostBtn}>
      See all reviews<ArrowIcon />
    </Link>
  );

const ReputationTab = ({ company, reviews, seeAll }) => {
  const rated = company.totalReviews > 0;
  const gridRef = useEvenRows(reviews);
  return (
    <div className={styles.rep}>
      <div className={styles.repOverview}>
        <div className={styles.repAvg}>
          <span className={styles.repAvgNum}>{rated ? company.rating.toFixed(1) : '—'}</span>
          <div className={styles.repAvgSide}>
            <RatingStars value={company.rating} size={13} />
            <span className={styles.repAvgText}>
              Average · <strong>{rated ? plural(company.totalReviews, 'review', 'reviews') : 'No reviews yet'}</strong>
            </span>
          </div>
        </div>
        <CategoryBars company={company} className={styles.repCats} />
      </div>

      <section className={styles.latest}>
        <div className={styles.latestHead}>
          <h2 className={styles.latestTitle}>
            Latest reviews
            {rated && <span className={styles.latestCount}>{reviews.length} of {formatNumber(company.totalReviews)}</span>}
          </h2>
          {rated && seeAll && <SeeAllReviews {...seeAll} />}
        </div>
        {reviews.length === 0 ? (
          <div className={styles.noReviews}>
            <span className={styles.noReviewsTitle}>No reviews yet</span>
            <span className={styles.noReviewsText}>Reviews come from candidates this company has unlocked.</span>
          </div>
        ) : (
          <div ref={gridRef} className={styles.reviewGrid}>
            {reviews.map((review) => (
              <PublicReviewCard key={review.id} review={review} companyName={company.name} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

// ===== Card =====

/**
 * `company` in the companyToDetails shape, `reviews` (the two latest) in the
 * reviewToFrontend shape. `seeAll` = `{ to, state }` for a link, or `{ onClick }`; without it there is no
 * "See all reviews" (the candidate landing's example). `nameAs`: the name's heading, where the page has its own h1.
 */
const CompanyProfileCard = ({ company, reviews, seeAll, initialTab = 'about', nameAs }) => {
  const [tab, setTab] = useState(initialTab);
  const tabsRef = useSlidingThumb(tab);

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
    <section className={styles.card}>
      <CompanyHeader company={company} nameAs={nameAs} />
      <Numbers company={company} />
      <div className={styles.tabs} role="tablist" aria-label="Company" ref={tabsRef}>
        <button {...tabProps('about')}>About the company</button>
        <button {...tabProps('reputation')}>
          Reputation<span className={styles.tabCount}>{formatNumber(company.totalReviews)}</span>
        </button>
      </div>

      <div className={styles.body} id="company-tabpanel" role="tabpanel" aria-labelledby={`company-tab-${tab}`}>
        <ContentSwap id={tab}>
          {tab === 'about' ? <AboutTab company={company} /> : <ReputationTab company={company} reviews={reviews} seeAll={seeAll} />}
        </ContentSwap>
      </div>
    </section>
  );
};

export default CompanyProfileCard;
